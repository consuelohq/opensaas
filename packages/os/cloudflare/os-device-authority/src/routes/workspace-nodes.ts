import type { Hono } from 'hono';

import {
  setDefaultWorkspaceNodeInD1,
  updateWorkspaceNodeTargetInD1,
} from '../../../../scripts/lib/workspace-cloudflare-d1-route-registry';
import { deriveWorkspaceEdgeNodeSecret } from '../../../../scripts/lib/workspace-edge-node-auth';
import { heartbeatNodeDisplayName } from '../../../../scripts/lib/node-display-names';
import { json } from '../http';
import { normalizeWorkspaceAgentNames } from '../services/agents';
import { reconcileWorkspaceRouteState } from '../services/connectors';
import {
  safeWorkspaceNode,
  WORKSPACE_NODE_HEARTBEAT_TTL_MS,
  WORKSPACE_NODE_SIGNATURE_MAX_AGE_MS,
  workspaceDefaultNodeId,
  workspaceNodeId,
  workspaceNodeListPayload,
  workspaceNodeReadiness,
} from '../services/nodes';
import type {
  AccountWorkspace,
  DeviceAuthorityRuntime,
  McpOAuthAccessToken,
  WorkspaceNode,
} from '../types';
import { b64Decode, hasGrantedScope, hash } from '../utils';
import { bearerToken } from '../services/mcp-proxy';
import { authenticateInternalWorkspaceSession } from './web-auth';
import { buildManagedCloudPublicCatalog } from '../services/managed-cloud-pricing';
import {
  ManagedCloudBillingError,
  startManagedCloudNodeCheckout,
} from '../services/managed-cloud-billing';
import { publicManagedCloudProvisioningJob } from '../../../../scripts/lib/managed-cloud-provisioning';

const jsonHeaders = { 'cache-control': 'no-store' } as const;

function errorResponse(
  status: number,
  code: string,
  message: string,
): Response {
  return json({ error: { code, message } }, { status, headers: jsonHeaders });
}

function serviceUnavailableResponse(): Response {
  return errorResponse(
    503,
    'WORKSPACE_NODE_SERVICE_UNAVAILABLE',
    'Workspace node state is temporarily unavailable.',
  );
}

async function readJsonObject(request: Request): Promise<Record<string, unknown> | undefined> {
  try {
    if (!(request.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
      return undefined;
    }
    const value = await request.json();
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}

async function authenticateWorkspaceMember(
  request: Request,
  runtime: DeviceAuthorityRuntime,
  requiredScope = 'workspace:read',
): Promise<
  | { ok: true; token: McpOAuthAccessToken; workspace: AccountWorkspace }
  | { ok: false; response: Response }
> {
  try {
    const tokenValue = bearerToken(request);
    if (!tokenValue) {
      return {
        ok: false,
        response: errorResponse(401, 'UNAUTHORIZED', 'OAuth bearer token is required.'),
      };
    }
    const token = await runtime.store.byMcpOAuthAccessToken(await hash(tokenValue));
    if (!token || runtime.now() >= token.expiresAt) {
      return {
        ok: false,
        response: errorResponse(401, 'UNAUTHORIZED', 'OAuth bearer token is invalid or expired.'),
      };
    }
    if (!hasGrantedScope(token.scopes, requiredScope)) {
      return {
        ok: false,
        response: errorResponse(
          403,
          'MISSING_SCOPE',
          requiredScope === 'workspace:nodes:manage'
            ? 'Workspace node management access is required.'
            : 'Workspace read access is required.',
        ),
      };
    }
    const workspace = await runtime.store.byAccountWorkspace(token.accountId);
    const requestedHost = new URL(request.url).searchParams.get('workspace_host')?.trim().toLowerCase();
    if (
      !workspace ||
      workspace.workspaceHost !== token.workspaceHost ||
      (requestedHost && requestedHost !== workspace.workspaceHost)
    ) {
      return {
        ok: false,
        response: errorResponse(403, 'WORKSPACE_ACCESS_DENIED', 'The workspace is not available to this account.'),
      };
    }
    return { ok: true, token, workspace };
  } catch {
    return { ok: false, response: serviceUnavailableResponse() };
  }
}

export async function persistDefaultNode(input: {
  runtime: DeviceAuthorityRuntime;
  workspace: AccountWorkspace;
  nodeId: string;
}): Promise<void> {
  const previousDefaultNodeId = workspaceDefaultNodeId(input.workspace);
  try {
    if (input.runtime.workspaceRouteRegistry) {
      await setDefaultWorkspaceNodeInD1(input.runtime.workspaceRouteRegistry, {
        hostname: input.workspace.workspaceHost,
        nodeId: input.nodeId,
      });
    }
    try {
      await input.runtime.store.putAccountWorkspace({
        ...input.workspace,
        defaultNodeId: input.nodeId,
        updatedAt: input.runtime.now(),
      });
    } catch (error: unknown) {
      if (input.runtime.workspaceRouteRegistry && previousDefaultNodeId) {
        await setDefaultWorkspaceNodeInD1(input.runtime.workspaceRouteRegistry, {
          hostname: input.workspace.workspaceHost,
          nodeId: previousDefaultNodeId,
        });
      }
      throw error;
    }
  } catch (error: unknown) {
    throw new Error('workspace default node update failed', { cause: error });
  }
}

async function handleList(
  request: Request,
  runtime: DeviceAuthorityRuntime,
): Promise<Response> {
  try {
    const auth = await authenticateWorkspaceMember(request, runtime);
    if (!auth.ok) return auth.response;
    const nodes = await runtime.store.listWorkspaceNodes(auth.token.accountId);
    const currentNodeId = new URL(request.url).searchParams.get('current_node_id')?.trim() || undefined;
    if (
      currentNodeId &&
      !nodes.some(
        (node) =>
          node.nodeId === currentNodeId &&
          node.workspaceHost === auth.workspace.workspaceHost,
      )
    ) {
      return errorResponse(404, 'WORKSPACE_NODE_NOT_FOUND', 'The requested node was not found.');
    }
    return json(
      workspaceNodeListPayload({
        workspace: auth.workspace,
        nodes,
        nowMs: runtime.now(),
        ...(currentNodeId ? { currentNodeId } : {}),
      }),
      { headers: jsonHeaders },
    );
  } catch {
    return serviceUnavailableResponse();
  }
}

async function handleRename(
  request: Request,
  runtime: DeviceAuthorityRuntime,
  nodeId: string,
): Promise<Response> {
  try {
    const auth = await authenticateWorkspaceMember(
      request,
      runtime,
      'workspace:nodes:manage',
    );
    if (!auth.ok) return auth.response;
    const body = await readJsonObject(request);
    const displayName = typeof body?.displayName === 'string' ? body.displayName.trim() : '';
    if (!displayName || displayName.length > 80) {
      return errorResponse(400, 'INVALID_NODE_NAME', 'Node display name must be between 1 and 80 characters.');
    }
    const node = await runtime.store.byWorkspaceNode(auth.token.accountId, nodeId);
    if (!node || node.workspaceHost !== auth.workspace.workspaceHost) {
      return errorResponse(404, 'WORKSPACE_NODE_NOT_FOUND', 'The requested node was not found.');
    }
    const updated = {
      ...node,
      nodeName: displayName,
      displayName,
      updatedAt: runtime.now(),
    };
    await runtime.store.putWorkspaceNode(updated);
    return json({ node: safeWorkspaceNode(updated, runtime.now()) }, { headers: jsonHeaders });
  } catch {
    return serviceUnavailableResponse();
  }
}

async function handleSelectDefault(
  request: Request,
  runtime: DeviceAuthorityRuntime,
): Promise<Response> {
  try {
    const auth = await authenticateWorkspaceMember(
      request,
      runtime,
      'workspace:nodes:manage',
    );
    if (!auth.ok) return auth.response;
    const body = await readJsonObject(request);
    const nodeId = typeof body?.nodeId === 'string' ? body.nodeId.trim() : '';
    const node = nodeId
      ? await runtime.store.byWorkspaceNode(auth.token.accountId, nodeId)
      : undefined;
    if (
      !node ||
      node.workspaceHost !== auth.workspace.workspaceHost ||
      (node.state ?? 'active') !== 'active'
    ) {
      return errorResponse(404, 'WORKSPACE_NODE_NOT_FOUND', 'The requested active node was not found.');
    }
    const safeNode = safeWorkspaceNode(node, runtime.now());
    if (safeNode.readiness !== 'ready' || safeNode.compatibility !== 'compatible') {
      return errorResponse(
        409,
        'WORKSPACE_NODE_NOT_READY',
        'The requested node is not ready for OS execution.',
      );
    }
    await persistDefaultNode({ runtime, workspace: auth.workspace, nodeId });
    return json({ defaultNodeId: nodeId }, { headers: jsonHeaders });
  } catch {
    return serviceUnavailableResponse();
  }
}

async function handleRevoke(
  request: Request,
  runtime: DeviceAuthorityRuntime,
  nodeId: string,
): Promise<Response> {
  try {
    const auth = await authenticateWorkspaceMember(
      request,
      runtime,
      'workspace:nodes:manage',
    );
    if (!auth.ok) return auth.response;
    const node = await runtime.store.byWorkspaceNode(auth.token.accountId, nodeId);
    if (!node || node.workspaceHost !== auth.workspace.workspaceHost) {
      return errorResponse(404, 'WORKSPACE_NODE_NOT_FOUND', 'The requested node was not found.');
    }
    const nowMs = runtime.now();
    const revoked = await revokeWorkspaceNode(runtime, node, nowMs);

    return json({ node: safeWorkspaceNode(revoked, nowMs) }, { headers: jsonHeaders });
  } catch {
    return serviceUnavailableResponse();
  }
}

async function revokeWorkspaceNode(
  runtime: DeviceAuthorityRuntime,
  node: WorkspaceNode,
  nowMs: number,
): Promise<WorkspaceNode> {
  if ((node.state ?? 'active') === 'revoked') return node;
  const revoked: WorkspaceNode = {
    ...node,
    state: 'revoked',
    connectorStatus: 'disconnected',
    revokedAt: nowMs,
    updatedAt: nowMs,
  };
  if (runtime.workspaceRouteRegistry) {
    await updateWorkspaceNodeTargetInD1(runtime.workspaceRouteRegistry, {
      hostname: node.workspaceHost,
      nodeId: node.nodeId,
      state: 'revoked',
      connectorStatus: 'disconnected',
    });
  }
  try {
    await runtime.store.putWorkspaceNode(revoked);
  } catch (error: unknown) {
    if (runtime.workspaceRouteRegistry) {
      await updateWorkspaceNodeTargetInD1(runtime.workspaceRouteRegistry, {
        hostname: node.workspaceHost,
        nodeId: node.nodeId,
        state: node.state ?? 'active',
        connectorStatus: node.connectorStatus,
        lastSeenAt: node.lastSeenAt,
      });
    }
    throw error;
  }
  return revoked;
}

async function handleSelfRevoke(
  request: Request,
  runtime: DeviceAuthorityRuntime,
): Promise<Response> {
  if (!(request.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
    return errorResponse(400, 'INVALID_NODE_REVOCATION', 'A signed JSON node revocation is required.');
  }
  const payload = await request.text();
  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(payload);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('invalid');
    body = parsed as Record<string, unknown>;
  } catch {
    return errorResponse(400, 'INVALID_NODE_REVOCATION', 'A signed JSON node revocation is required.');
  }
  const workspaceId = typeof body.workspaceId === 'string' ? body.workspaceId.trim() : '';
  const nodeId = typeof body.nodeId === 'string' ? body.nodeId.trim() : '';
  const timestamp = typeof body.timestamp === 'number' ? body.timestamp : Number.NaN;
  const nonce = typeof body.nonce === 'string' ? body.nonce.trim() : '';
  const nowMs = runtime.now();
  if (
    !workspaceId ||
    !nodeId ||
    !Number.isFinite(timestamp) ||
    nonce.length < 8 ||
    nonce.length > 128 ||
    Math.abs(nowMs - timestamp) > WORKSPACE_NODE_SIGNATURE_MAX_AGE_MS
  ) {
    return errorResponse(
      400,
      'INVALID_NODE_REVOCATION',
      'Node revocation identity, timestamp, or nonce is invalid.',
    );
  }
  const node = await runtime.store.byWorkspaceNodeId(nodeId);
  if (!node || workspaceNodeId(node) !== workspaceId) {
    return errorResponse(404, 'WORKSPACE_NODE_NOT_FOUND', 'The requested node was not found.');
  }
  const signature = request.headers.get('x-consuelo-node-signature')?.trim() ?? '';
  if (!(await verifyNodeSignature(node, payload, signature))) {
    return errorResponse(401, 'INVALID_NODE_SIGNATURE', 'The node revocation signature is invalid.');
  }
  const claimed = await runtime.store.claimWorkspaceNodeNonce(
    nodeId,
    nonce,
    nowMs + WORKSPACE_NODE_SIGNATURE_MAX_AGE_MS,
    nowMs,
  );
  if (!claimed) {
    return errorResponse(409, 'NODE_REVOCATION_REPLAYED', 'The node revocation nonce was already used.');
  }
  try {
    const revoked = await revokeWorkspaceNode(runtime, node, nowMs);
    return json({ node: safeWorkspaceNode(revoked, nowMs) }, { headers: jsonHeaders });
  } catch {
    return serviceUnavailableResponse();
  }
}

async function verifyNodeSignature(
  node: WorkspaceNode,
  payload: string,
  signature: string,
): Promise<boolean> {
  try {
    if (!node.devicePublicKeyJwk || !signature) return false;
    const key = await crypto.subtle.importKey(
      'jwk',
      JSON.parse(node.devicePublicKeyJwk),
      { name: 'Ed25519' },
      false,
      ['verify'],
    );
    return await crypto.subtle.verify(
      { name: 'Ed25519' },
      key,
      b64Decode(signature),
      new TextEncoder().encode(payload),
    );
  } catch {
    return false;
  }
}

async function handleHeartbeat(
  request: Request,
  runtime: DeviceAuthorityRuntime,
): Promise<Response> {
  if (!(request.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
    return errorResponse(400, 'INVALID_HEARTBEAT', 'A signed JSON heartbeat is required.');
  }
  const payload = await request.text();
  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(payload);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('invalid');
    body = parsed as Record<string, unknown>;
  } catch {
    return errorResponse(400, 'INVALID_HEARTBEAT', 'A signed JSON heartbeat is required.');
  }
  const workspaceId = typeof body.workspaceId === 'string' ? body.workspaceId.trim() : '';
  const nodeId = typeof body.nodeId === 'string' ? body.nodeId.trim() : '';
  const timestamp = typeof body.timestamp === 'number' ? body.timestamp : Number.NaN;
  const nonce = typeof body.nonce === 'string' ? body.nonce.trim() : '';
  const connectorStatus =
    body.connectorStatus === 'connected' ||
    body.connectorStatus === 'disconnected'
      ? body.connectorStatus
      : undefined;
  const normalizedPlatformField = (value: unknown): string | undefined => {
    if (typeof value !== 'string') return undefined;
    const normalized = value.trim().toLowerCase();
    return /^[a-z0-9._-]{1,32}$/.test(normalized) ? normalized : undefined;
  };
  const hasPlatform = Object.hasOwn(body, 'platform');
  const platform = normalizedPlatformField(body.platform);
  const hasArchitecture = Object.hasOwn(body, 'architecture');
  const architecture = normalizedPlatformField(body.architecture);
  if ((hasPlatform && !platform) || (hasArchitecture && !architecture)) {
    return errorResponse(
      400,
      'INVALID_HEARTBEAT_PLATFORM',
      'Heartbeat platform and architecture must use safe platform identifiers.',
    );
  }
  const capabilities = Array.isArray(body.capabilities)
    ? [
        ...new Set(
          body.capabilities
            .filter((value): value is string => typeof value === 'string')
            .map((value) => value.trim())
            .filter(Boolean),
        ),
      ].sort()
    : [];
  if (capabilities.length > 32) {
    return errorResponse(
      400,
      'INVALID_HEARTBEAT_CAPABILITIES',
      'Heartbeat capabilities may contain at most 32 unique values.',
    );
  }
  const hasAgents = Object.hasOwn(body, 'agents');
  const agents = hasAgents
    ? normalizeWorkspaceAgentNames(body.agents)
    : undefined;
  if (hasAgents && agents === undefined) {
    return errorResponse(
      400,
      'INVALID_HEARTBEAT_AGENTS',
      'Heartbeat agents must contain only known agent identifiers.',
    );
  }
  const normalizedRuntimeField = (
    value: unknown,
    maximumLength: number,
  ): string | undefined => {
    if (typeof value !== 'string') return undefined;
    const normalized = value.trim();
    return normalized.length > 0 && normalized.length <= maximumLength
      ? normalized
      : undefined;
  };
  const hasOsVersion = Object.hasOwn(body, 'osVersion');
  const hasDeviceDisplayName = Object.hasOwn(body, 'deviceDisplayName');
  const deviceDisplayName = normalizedRuntimeField(body.deviceDisplayName, 40);
  const osVersion = normalizedRuntimeField(body.osVersion, 80);
  const hasBundleId = Object.hasOwn(body, 'bundleId');
  const bundleId = normalizedRuntimeField(body.bundleId, 160);
  const hasMcpProtocolVersion = Object.hasOwn(body, 'mcpProtocolVersion');
  const mcpProtocolVersion = normalizedRuntimeField(body.mcpProtocolVersion, 80);
  const hasMcpReady = Object.hasOwn(body, 'mcpReady');
  const mcpReady = typeof body.mcpReady === 'boolean' ? body.mcpReady : undefined;
  if (
    (hasOsVersion && !osVersion)
    || (hasDeviceDisplayName && !deviceDisplayName)
    || (hasBundleId && !bundleId)
    || (hasMcpProtocolVersion && !mcpProtocolVersion)
    || (hasMcpReady && mcpReady === undefined)
  ) {
    return errorResponse(
      400,
      'INVALID_HEARTBEAT_RUNTIME',
      'Heartbeat runtime identity or readiness is invalid.',
    );
  }
  const nowMs = runtime.now();
  if (
    !workspaceId ||
    !nodeId ||
    !connectorStatus ||
    !Number.isFinite(timestamp) ||
    nonce.length < 8 ||
    nonce.length > 128 ||
    Math.abs(nowMs - timestamp) > WORKSPACE_NODE_SIGNATURE_MAX_AGE_MS
  ) {
    return errorResponse(400, 'INVALID_HEARTBEAT', 'Heartbeat identity, timestamp, or nonce is invalid.');
  }
  const node = await runtime.store.byWorkspaceNodeId(nodeId);
  if (!node || workspaceNodeId(node) !== workspaceId) {
    return errorResponse(404, 'WORKSPACE_NODE_NOT_FOUND', 'The requested node was not found.');
  }
  if ((node.state ?? 'active') === 'revoked') {
    return errorResponse(403, 'WORKSPACE_NODE_REVOKED', 'The node has been revoked.');
  }
  const signature = request.headers.get('x-consuelo-node-signature')?.trim() ?? '';
  if (!(await verifyNodeSignature(node, payload, signature))) {
    return errorResponse(401, 'INVALID_NODE_SIGNATURE', 'The node heartbeat signature is invalid.');
  }
  const claimed = await runtime.store.claimWorkspaceNodeNonce(
    nodeId,
    nonce,
    nowMs + WORKSPACE_NODE_SIGNATURE_MAX_AGE_MS,
    nowMs,
  );
  if (!claimed) {
    return errorResponse(409, 'HEARTBEAT_REPLAYED', 'The node heartbeat nonce was already used.');
  }
  const existingDisplayName = node.displayName ?? node.nodeName;
  const namingPlatform = platform ?? node.platform;
  let displayName = heartbeatNodeDisplayName(existingDisplayName, namingPlatform, deviceDisplayName, []);
  if (displayName !== existingDisplayName) {
    const occupied = (await runtime.store.listWorkspaceNodes(node.accountId))
      .filter((candidate) => candidate.nodeId !== nodeId && candidate.workspaceHost === node.workspaceHost && candidate.state !== 'revoked')
      .map((candidate) => candidate.displayName ?? candidate.nodeName);
    displayName = heartbeatNodeDisplayName(existingDisplayName, namingPlatform, deviceDisplayName, occupied);
  }
  const updated: WorkspaceNode = {
    ...node,
    ...(displayName !== existingDisplayName ? { displayName } : {}),
    capabilities,
    ...(hasAgents ? { agents } : {}),
    ...(platform ? { platform } : {}),
    ...(architecture ? { architecture } : {}),
    osVersion: hasOsVersion ? osVersion : undefined,
    bundleId: hasBundleId ? bundleId : undefined,
    mcpProtocolVersion: hasMcpProtocolVersion ? mcpProtocolVersion : undefined,
    mcpReady: hasMcpReady ? mcpReady : undefined,
    connectorStatus,
    lastSeenAt: nowMs,
    updatedAt: nowMs,
  };
  let routeReady = false;
  if (runtime.workspaceRouteRegistry) {
    const workspace = await runtime.store.byAccountWorkspace(node.accountId);
    if (!workspace || workspace.workspaceHost !== node.workspaceHost) {
      return serviceUnavailableResponse();
    }
    const nodes = await runtime.store.listWorkspaceNodes(node.accountId);
    const desiredNodes = nodes.map((candidate) =>
      candidate.nodeId === nodeId ? updated : candidate,
    );
    try {
      const reconciliation = await reconcileWorkspaceRouteState({
        routeRegistry: runtime.workspaceRouteRegistry,
        workspace,
        nodes: desiredNodes,
        currentNodeId: nodeId,
        nowMs,
        defaultSiteSnapshot: runtime.defaultSiteSnapshot,
      });
      routeReady = reconciliation.routeReady;
      if (reconciliation.defaultNodeChanged) {
        await runtime.store.putAccountWorkspace({
          ...workspace,
          defaultNodeId: reconciliation.defaultNodeId,
          updatedAt: nowMs,
        });
      }
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        /exceeded D1's free tier daily row (read|write) limit/i.test(error.message)
      ) {
        return errorResponse(
          503,
          'WORKSPACE_ROUTE_QUOTA_EXCEEDED',
          'Workspace routing database daily quota is exhausted. Operator action or the next quota reset is required.',
        );
      }
      return errorResponse(
        503,
        'WORKSPACE_ROUTE_RECONCILIATION_FAILED',
        'Workspace connector route state could not be reconciled.',
      );
    }
    if (connectorStatus === 'connected' && !routeReady) {
      return errorResponse(
        503,
        'WORKSPACE_ROUTE_NOT_READY',
        'Workspace connector route is not ready for this node.',
      );
    }
  }
  try {
    await runtime.store.putWorkspaceNode(updated);
  } catch (error: unknown) {
    if (runtime.workspaceRouteRegistry) {
      await updateWorkspaceNodeTargetInD1(runtime.workspaceRouteRegistry, {
        hostname: node.workspaceHost,
        nodeId,
        connectorStatus: node.connectorStatus,
        state: node.state ?? 'active',
        lastSeenAt: node.lastSeenAt,
        heartbeatTtlMs: WORKSPACE_NODE_HEARTBEAT_TTL_MS,
      });
    }
    throw error;
  }
  if (
    connectorStatus === 'connected'
    && (!runtime.workspaceRouteRegistry || routeReady)
    && workspaceNodeReadiness(updated, nowMs) === 'ready'
  ) {
    await runtime.store.markManagedCloudProvisioningReadyByNode({ nodeId, nowMs });
  }
  const safeNode = safeWorkspaceNode(updated, nowMs);
  const connectorId = updated.connectorId?.trim();
  const workspace = await runtime.store.byAccountWorkspace(updated.accountId);
  const workspaceSnapshot = workspace && workspace.workspaceHost === updated.workspaceHost
    ? launcherWorkspaceNodeListPayload({
        workspace,
        nodes: (await runtime.store.listWorkspaceNodes(updated.accountId)).map((candidate) =>
          candidate.nodeId === updated.nodeId ? updated : candidate,
        ),
        nowMs,
        currentNodeId: nodeId,
      })
    : undefined;
  return json(
    {
      ...safeNode,
      routeReady,
      ...(workspaceSnapshot ? { workspace: workspaceSnapshot } : {}),
      ...(runtime.workspaceEdgeInternalSigningSecret?.trim() && connectorId
        ? {
            edgeRequestSigningSecret: deriveWorkspaceEdgeNodeSecret({
              masterSecret: runtime.workspaceEdgeInternalSigningSecret,
              workspaceId,
              nodeId,
              connectorId,
            }),
          }
        : {}),
    },
    { headers: jsonHeaders },
  );
}

function launcherWorkspaceNodeListPayload(input: {
  workspace: AccountWorkspace;
  nodes: WorkspaceNode[];
  nowMs: number;
  currentNodeId?: string;
}) {
  const payload = workspaceNodeListPayload(input);
  const sanitize = (node: typeof payload.nodes[number]) => {
    const { publicKeyThumbprint: _thumbprint, connectorId: _connectorId, ...safe } = node;
    return safe;
  };
  return {
    ...payload,
    currentNode: payload.currentNode ? sanitize(payload.currentNode) : null,
    nodes: payload.nodes.map(sanitize),
  };
}

async function handleInternalNodeList(
  request: Request,
  runtime: DeviceAuthorityRuntime,
): Promise<Response> {
  try {
    const auth = await authenticateInternalWorkspaceSession(request, runtime, { requireWorkspaceId: false });
    if (!auth.ok) return auth.response;
    const workspace = await runtime.store.byAccountWorkspace(auth.session.accountId);
    if (!workspace || workspace.workspaceHost !== auth.session.workspaceHost) {
      return errorResponse(403, 'WORKSPACE_ACCESS_DENIED', 'The workspace is not available to this session.');
    }
    const nodes = await runtime.store.listWorkspaceNodes(auth.session.accountId);
    return json(
      launcherWorkspaceNodeListPayload({ workspace, nodes, nowMs: runtime.now() }),
      { headers: jsonHeaders },
    );
  } catch {
    return serviceUnavailableResponse();
  }
}

async function handleInternalNodePricing(
  request: Request,
  runtime: DeviceAuthorityRuntime,
): Promise<Response> {
  try {
    const auth = await authenticateInternalWorkspaceSession(request, runtime, { requireWorkspaceId: false });
    if (!auth.ok) return auth.response;
    const workspace = await runtime.store.byAccountWorkspace(auth.session.accountId);
    if (!workspace || workspace.workspaceHost !== auth.session.workspaceHost) {
      return errorResponse(403, 'WORKSPACE_ACCESS_DENIED', 'The workspace is not available to this session.');
    }
    return json(
      buildManagedCloudPublicCatalog(
        runtime.managedCloudPricing,
        new URL(request.url).searchParams.get('region'),
      ),
      { headers: jsonHeaders },
    );
  } catch {
    return serviceUnavailableResponse();
  }
}

async function canonicalAccountEmail(
  runtime: DeviceAuthorityRuntime,
  accountId: string,
): Promise<string | undefined> {
  const repository = runtime.installControlPlaneRepository;
  if (!repository) return undefined;
  try {
    let cursor: string | undefined;
    do {
      const page = await repository.listUsers({
        nowMs: runtime.now(),
        limit: 100,
        ...(cursor ? { cursor } : {}),
      });
      const match = page.items.find((user) => user.userId === accountId);
      if (match?.email?.trim()) return match.email.trim();
      cursor = page.nextCursor;
    } while (cursor);
  } catch {
    return undefined;
  }
  return undefined;
}

async function handleInternalCreateProvisioning(
  request: Request,
  runtime: DeviceAuthorityRuntime,
): Promise<Response> {
  try {
    const auth = await authenticateInternalWorkspaceSession(request, runtime, { requireCsrf: true, requireWorkspaceId: false });
    if (!auth.ok) return auth.response;
    const workspace = await runtime.store.byAccountWorkspace(auth.session.accountId);
    if (!workspace || workspace.workspaceHost !== auth.session.workspaceHost) {
      return errorResponse(403, 'WORKSPACE_ACCESS_DENIED', 'The workspace is not available to this session.');
    }

    const body = await readJsonObject(request);
    if (body?.action === 'cancel') {
      const jobId = typeof body.jobId === 'string' ? body.jobId.trim() : '';
      const job = jobId ? await runtime.store.byManagedCloudProvisioningJob(jobId) : undefined;
      if (
        !job ||
        job.accountId !== auth.session.accountId ||
        job.workspaceHost !== workspace.workspaceHost
      ) {
        return errorResponse(404, 'MANAGED_CLOUD_PROVISIONING_NOT_FOUND', 'The provisioning request was not found.');
      }
      if (job.status !== 'requested') {
        return errorResponse(
          409,
          'MANAGED_CLOUD_PROVISIONING_ALREADY_STARTED',
          'This cloud node can no longer be cancelled from the workspace because provisioning already started.',
        );
      }
      const cancelled = await runtime.store.updateManagedCloudProvisioningJob({
        jobId: job.jobId,
        status: 'failed',
        nowMs: runtime.now(),
        errorCode: 'MANAGED_CLOUD_PROVISIONING_CANCELLED',
        errorMessage: 'Cloud node request was cancelled before provisioning started.',
      });
      if (!cancelled) {
        return errorResponse(409, 'MANAGED_CLOUD_PROVISIONING_CANCEL_FAILED', 'The cloud node request could not be cancelled.');
      }
      return json({ job: publicManagedCloudProvisioningJob(cancelled) }, { headers: jsonHeaders });
    }

    const workspaceId = workspace.workspaceId?.trim();
    if (!workspaceId) {
      return errorResponse(409, 'WORKSPACE_ID_UNAVAILABLE', 'This workspace is not ready for managed cloud checkout yet.');
    }
    const email = await canonicalAccountEmail(runtime, auth.session.accountId);
    if (!email) {
      return errorResponse(503, 'MANAGED_CLOUD_IDENTITY_UNAVAILABLE', 'Your verified account email is temporarily unavailable for cloud checkout.');
    }
    const planId = typeof body?.planId === 'string' ? body.planId.trim() : '';
    const region = typeof body?.region === 'string' ? body.region.trim() : '';
    const pricingVersion = typeof body?.pricingVersion === 'string' ? body.pricingVersion.trim() : '';
    const idempotencyKey = typeof body?.idempotencyKey === 'string' ? body.idempotencyKey.trim() : '';
    try {
      const checkout = await startManagedCloudNodeCheckout({
        runtime,
        accountId: auth.session.accountId,
        email,
        workspaceId,
        workspaceSlug: workspace.workspaceSlug,
        workspaceHost: workspace.workspaceHost,
        workspaceName: workspace.displayName,
        planId,
        region,
        pricingVersion,
        idempotencyKey,
      });
      const sessionId = checkout.stripeCheckoutSessionId?.trim();
      const url = checkout.stripeCheckoutUrl?.trim();
      if (!sessionId || !url) {
        return errorResponse(503, 'MANAGED_CLOUD_BILLING_UNAVAILABLE', 'Cloud checkout is temporarily unavailable.');
      }
      return json({
        checkout: {
          sessionId,
          url,
          planId: checkout.planId,
          region: checkout.region,
          pricingVersion: checkout.pricingVersion,
          monthlyPriceCents: checkout.monthlyPriceCents,
          currency: checkout.currency,
        },
      }, { headers: jsonHeaders });
    } catch (error: unknown) {
      if (error instanceof ManagedCloudBillingError) {
        return errorResponse(error.status, `MANAGED_CLOUD_${error.code}`, error.message);
      }
      throw error;
    }
  } catch {
    return serviceUnavailableResponse();
  }
}

async function handleInternalProvisioningStatus(
  request: Request,
  runtime: DeviceAuthorityRuntime,
): Promise<Response> {
  try {
    const auth = await authenticateInternalWorkspaceSession(request, runtime, { requireWorkspaceId: false });
    if (!auth.ok) return auth.response;
    const workspace = await runtime.store.byAccountWorkspace(auth.session.accountId);
    const jobId = new URL(request.url).searchParams.get('job_id')?.trim() ?? '';
    const job = jobId ? await runtime.store.byManagedCloudProvisioningJob(jobId) : undefined;
    if (!workspace || workspace.workspaceHost !== auth.session.workspaceHost || !job || job.accountId !== auth.session.accountId || job.workspaceHost !== workspace.workspaceHost) {
      return errorResponse(404, 'MANAGED_CLOUD_PROVISIONING_NOT_FOUND', 'The provisioning request was not found.');
    }
    return json({ job: publicManagedCloudProvisioningJob(job) }, { headers: jsonHeaders });
  } catch {
    return serviceUnavailableResponse();
  }
}

async function handleInternalSelectDefault(
  request: Request,
  runtime: DeviceAuthorityRuntime,
): Promise<Response> {
  try {
    const auth = await authenticateInternalWorkspaceSession(request, runtime, { requireCsrf: true, requireWorkspaceId: false });
    if (!auth.ok) return auth.response;
    const workspace = await runtime.store.byAccountWorkspace(auth.session.accountId);
    const body = await readJsonObject(request);
    const nodeId = typeof body?.nodeId === 'string' ? body.nodeId.trim() : '';
    const node = workspace && nodeId
      ? await runtime.store.byWorkspaceNode(auth.session.accountId, nodeId)
      : undefined;
    const safeNode = node ? safeWorkspaceNode(node, runtime.now()) : undefined;
    if (
      !workspace ||
      workspace.workspaceHost !== auth.session.workspaceHost ||
      !node ||
      node.workspaceHost !== workspace.workspaceHost ||
      (node.state ?? 'active') !== 'active' ||
      safeNode?.presence !== 'online'
    ) {
      return errorResponse(404, 'WORKSPACE_NODE_NOT_AVAILABLE', 'The requested online node was not found.');
    }
    if (safeNode.readiness !== 'ready' || safeNode.compatibility !== 'compatible') {
      return errorResponse(
        409,
        'WORKSPACE_NODE_NOT_READY',
        'The requested node is not ready for OS execution.',
      );
    }
    await persistDefaultNode({ runtime, workspace, nodeId });
    return json({ defaultNodeId: nodeId }, { headers: jsonHeaders });
  } catch {
    return serviceUnavailableResponse();
  }
}

export function registerWorkspaceNodeRoutes(
  app: Hono,
  runtime: DeviceAuthorityRuntime,
): void {
  app.get('/workspace/nodes', (context) => handleList(context.req.raw, runtime));
  app.get('/internal/workspace/nodes', (context) => handleInternalNodeList(context.req.raw, runtime));
  app.get('/internal/workspace/nodes/pricing', (context) => handleInternalNodePricing(context.req.raw, runtime));
  app.post('/internal/workspace/nodes/provision', (context) => handleInternalCreateProvisioning(context.req.raw, runtime));
  app.get('/internal/workspace/nodes/provisioning', (context) => handleInternalProvisioningStatus(context.req.raw, runtime));
  app.post('/internal/workspace/nodes/default', (context) => handleInternalSelectDefault(context.req.raw, runtime));
  app.post('/workspace/nodes/default', (context) =>
    handleSelectDefault(context.req.raw, runtime),
  );
  app.post('/workspace/nodes/heartbeat', (context) =>
    handleHeartbeat(context.req.raw, runtime),
  );
  app.post('/workspace/nodes/self/revoke', (context) =>
    handleSelfRevoke(context.req.raw, runtime),
  );
  app.patch('/workspace/nodes/:nodeId', (context) =>
    handleRename(context.req.raw, runtime, context.req.param('nodeId')),
  );
  app.post('/workspace/nodes/:nodeId/revoke', (context) =>
    handleRevoke(context.req.raw, runtime, context.req.param('nodeId')),
  );
}
