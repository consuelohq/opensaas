import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createOsDeviceAuthorityHandler } from '../cloudflare/os-device-authority/src/app';
import {
  createMemoryDeviceGrantStore,
  DurableStore,
} from '../cloudflare/os-device-authority/src/stores';
import type { StorageLike } from '../cloudflare/os-device-authority/src/types';
import { createMemoryInstallControlPlaneRepository } from '../scripts/lib/install-control-plane';
import { createConnectorOriginHostname } from '../scripts/lib/connector-origin-hostname';
import { deriveWorkspaceEdgeNodeSecret } from '../scripts/lib/workspace-edge-node-auth';
import {
  CONSUELO_DEVICE_CODE_URL,
  CONSUELO_DEVICE_VERIFICATION_URL,
  CONSUELO_OAUTH_ACCESS_TOKEN_URL,
} from '../scripts/lib/workspace-device-authorization';
import {
  createInMemoryWorkspaceRouteD1,
  migrateWorkspaceRouteD1,
  resolveWorkspaceRouteFromD1,
  upsertWorkspaceHostnameInD1,
} from '../scripts/lib/workspace-cloudflare-d1-route-registry';
import {
  createDevicePublicKeyProof,
  devicePublicKeyProofPayload,
  devicePublicKeyThumbprint,
  generateWorkspaceDeviceKeyPair,
  type WorkspaceDeviceKeyPair,
} from '../scripts/lib/workspace-device-login-client';

const origin = 'https://os.consuelohq.com';
const approvalAssertionSecret = 'test-approval-assertion-secret';
const centralProxyConnectorOrigin = `https://${createConnectorOriginHostname({
  connectorId: 'connector_home_mac_mini',
  baseDomain: 'consuelohq.test',
})}`;

function b64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function authAssertion(input: {
  accountId: string;
  authMethod: string;
  expiresAt?: string;
}): Promise<string> {
  const payload = b64(
    new TextEncoder().encode(
      JSON.stringify({
        account_id: input.accountId,
        auth_method: input.authMethod,
        expires_at: input.expiresAt ?? '2026-06-13T00:10:00.000Z',
      }),
    ),
  );
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(approvalAssertionSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = b64(
    new Uint8Array(
      await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload)),
    ),
  );
  return `${payload}.${signature}`;
}

function form(data: Record<string, string>): {
  body: string;
  headers: HeadersInit;
} {
  return {
    body: new URLSearchParams(data).toString(),
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
  };
}

function createSharedDurableStorage(): StorageLike {
  const values = new Map<string, unknown>();
  return {
    async get<T>(key: string) {
      return values.get(key) as T | undefined;
    },
    async put<T>(key: string, value: T) {
      values.set(key, value);
    },
    async delete(key: string) {
      return values.delete(key);
    },
  };
}

async function startGrant(
  handler: (request: Request) => Promise<Response>,
): Promise<{
  codeJson: Record<string, string | number>;
  deviceKeyPair: WorkspaceDeviceKeyPair;
}> {
  const deviceKeyPair = generateWorkspaceDeviceKeyPair();
  const codeResponse = await handler(
    new Request(CONSUELO_DEVICE_CODE_URL, {
      method: 'POST',
      ...form({
        client_id: 'consuelo-os-installer',
        scope: 'workspace:read os:connector:register',
        workspace_name: 'testing',
        workspace_slug: 'testing',
        workspace_host: 'testing.consuelohq.com',
        workspace_id: 'untrusted-pre-auth-workspace-id',
        device_public_key_jwk: deviceKeyPair.publicKeyJwk,
        device_key_algorithm: 'Ed25519',
      }),
    }),
  );
  expect(codeResponse.status).toBe(200);
  return {
    codeJson: (await codeResponse.json()) as Record<string, string | number>,
    deviceKeyPair,
  };
}

async function proofFields(input: {
  clientId: string;
  deviceCode: string;
  deviceKeyPair: WorkspaceDeviceKeyPair;
}): Promise<Record<string, string>> {
  const thumbprint = await devicePublicKeyThumbprint(
    input.deviceKeyPair.publicKeyJwk,
  );
  const payload = devicePublicKeyProofPayload({
    clientId: input.clientId,
    deviceCode: input.deviceCode,
    devicePublicKeyThumbprint: thumbprint,
  });
  return {
    device_public_key_proof_payload: payload,
    device_public_key_proof: createDevicePublicKeyProof({
      deviceKeyPair: input.deviceKeyPair,
      payload,
    }),
  };
}

const googleFetch: typeof fetch = async (input) => {
  const url =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;
  if (url === 'https://oauth2.googleapis.com/token') {
    return new Response(
      JSON.stringify({ id_token: 'verified-google-id-token' }),
      {
        status: 200,
        headers: { 'content-type': 'application/json' },
      },
    );
  }
  if (url.startsWith('https://oauth2.googleapis.com/tokeninfo')) {
    return new Response(
      JSON.stringify({
        aud: 'test-google-client-id',
        sub: 'google-sub-123',
        email: 'ko@example.com',
        email_verified: 'true',
      }),
      {
        status: 200,
        headers: { 'content-type': 'application/json' },
      },
    );
  }
  if (
    url.startsWith('https://chatgpt.com/oauth/') &&
    url.endsWith('/client.json')
  ) {
    return new Response(
      JSON.stringify({
        client_id: url,
        client_name: 'ChatGPT',
        redirect_uris: ['https://chatgpt.com/connector/oauth/callback'],
      }),
      {
        status: 200,
        headers: { 'content-type': 'application/json' },
      },
    );
  }
  return new Response(JSON.stringify({ error: 'unexpected_google_fetch' }), {
    status: 500,
  });
};

async function createVerifiedCanonicalDirectory(input?: {
  userId?: string;
  workspaceId?: string;
}) {
  const repository = createMemoryInstallControlPlaneRepository();
  await repository.upsertUser({
    userId: input?.userId ?? 'user_canonical_123',
    email: 'ko@example.com',
    workspaceIds: [input?.workspaceId ?? 'workspace_testing'],
    workspaceMembershipVerifiedAt: '2026-06-13T00:00:00.000Z',
    createdAt: '2026-06-12T00:00:00.000Z',
    updatedAt: '2026-06-13T00:00:00.000Z',
  });
  return repository;
}

type CapturedRouteRegistry = {
  statements: string[];
  binding: {
    exec(sql: string): Promise<unknown>;
  };
};

type CapturedWorkspaceConnectorProvisioner = {
  calls: Array<{
    workspaceId: string;
    workspaceSlug: string;
    workspaceHost: string;
    connectorId: string;
  }>;
  provisioner(input: {
    workspaceId: string;
    workspaceSlug: string;
    workspaceHost: string;
    connectorId: string;
  }): Promise<{
    connectorId: string;
    cloudflareTunnelToken: string;
    tunnelOriginUrl: string;
    localServiceUrl: string;
  }>;
};

function createCapturedRouteRegistry(): CapturedRouteRegistry {
  const statements: string[] = [];
  return {
    statements,
    binding: {
      async exec(sql: string): Promise<unknown> {
        statements.push(sql);
        return { success: true };
      },
    },
  };
}

function createCapturedWorkspaceConnectorProvisioner(): CapturedWorkspaceConnectorProvisioner {
  const calls: CapturedWorkspaceConnectorProvisioner['calls'] = [];
  return {
    calls,
    async provisioner(input) {
      calls.push(input);
      const connectorLabel = input.connectorId.replace(/_/g, '-');
      return {
        connectorId: input.connectorId,
        cloudflareTunnelToken: `cloudflare_tunnel_token_fixture_${connectorLabel}`,
        tunnelOriginUrl: `https://${createConnectorOriginHostname({
          connectorId: input.connectorId,
          baseDomain: 'consuelohq.com',
        })}`,
        localServiceUrl: 'http://127.0.0.1:46321',
      };
    },
  };
}

async function seedGoogleAccountWorkspace(
  store: ReturnType<typeof createMemoryDeviceGrantStore>,
  input: {
    workspaceId?: string;
    workspaceSlug: string;
    workspaceHost: string;
    homeNodeId?: string;
  },
): Promise<void> {
  await store.putAccountWorkspace({
    accountId: 'google:google-sub-123',
    ...(input.workspaceId ? { workspaceId: input.workspaceId } : {}),
    workspaceSlug: input.workspaceSlug,
    workspaceHost: input.workspaceHost,
    ...(input.homeNodeId ? { homeNodeId: input.homeNodeId } : {}),
    updatedAt: Date.parse('2026-06-13T00:00:00.000Z'),
  });
}

const failingGoogleTokenFetch: typeof fetch = async (input) => {
  const url =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;
  if (url === 'https://oauth2.googleapis.com/token') {
    return new Response(JSON.stringify({ error: 'invalid_client' }), {
      status: 401,
      headers: { 'content-type': 'application/json' },
    });
  }
  return new Response(JSON.stringify({ error: 'unexpected_google_fetch' }), {
    status: 500,
  });
};

function successfulWorkspaceRouteSetup() {
  const routeRegistry = createCapturedRouteRegistry();
  const connectorProvisioner = createCapturedWorkspaceConnectorProvisioner();
  return {
    workspaceRouteRegistry: routeRegistry.binding,
    workspaceConnectorProvisioner: connectorProvisioner.provisioner,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('os device authority worker', () => {
  it('should expose first-party OAuth authorization server metadata for ChatGPT MCP', async () => {
    const handler = createOsDeviceAuthorityHandler({
      store: createMemoryDeviceGrantStore(),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
    });

    const metadata = await handler(
      new Request(`${origin}/.well-known/oauth-authorization-server`),
    );
    const body = (await metadata.json()) as Record<string, unknown>;

    expect(metadata.status).toBe(200);
    expect(body).toMatchObject({
      issuer: origin,
      authorization_endpoint: `${origin}/oauth/authorize`,
      token_endpoint: `${origin}/oauth/token`,
      introspection_endpoint: `${origin}/oauth/introspect`,
      revocation_endpoint: `${origin}/oauth/revoke`,
      client_id_metadata_document_supported: true,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'],
    });
    expect(body.scopes_supported).not.toContain('workspace:nodes:manage');
    expect(body).not.toHaveProperty('registration_endpoint');
  });

  it('should advertise central OAuth protected resource metadata for os.consuelohq.com MCP', async () => {
    const handler = createOsDeviceAuthorityHandler({
      store: createMemoryDeviceGrantStore(),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
    });

    const metadata = await handler(
      new Request(origin + '/.well-known/oauth-protected-resource'),
    );
    const body = (await metadata.json()) as Record<string, unknown>;

    expect(metadata.status).toBe(200);
    expect(body).toMatchObject({
      resource: origin + '/mcp',
      authorization_servers: [origin],
      bearer_methods_supported: ['header'],
    });
    expect(body.scopes_supported).toEqual(
      expect.arrayContaining(['mcp:call', 'route:/mcp:read', 'tool:*:read']),
    );
    expect(body.scopes_supported).not.toContain('workspace:nodes:manage');
  });

  it('should require a bearer token on central MCP and advertise OAuth resource metadata', async () => {
    const handler = createOsDeviceAuthorityHandler({
      store: createMemoryDeviceGrantStore(),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
    });

    const response = await handler(new Request(origin + '/mcp'));

    expect(response.status).toBe(401);
    expect(response.headers.get('www-authenticate')).toBe(
      'Bearer resource_metadata="' +
        origin +
        '/.well-known/oauth-protected-resource"',
    );
  });

  it('should route MCP provider errors through a durable Google callback boundary', async () => {
    const storage = createSharedDurableStorage();
    const createHandler = () =>
      createOsDeviceAuthorityHandler({
        store: new DurableStore(storage),
        origin,
        now: () => Date.parse('2026-06-13T00:00:00.000Z'),
        googleOAuthClientId: 'test-google-client-id',
        googleOAuthClientSecret: 'test-google-client-secret',
      });
    const authorize = await createHandler()(
      new Request(
        `${origin}/oauth/authorize?${new URLSearchParams({
          response_type: 'code',
          client_id: 'chatgpt-consuelo-os',
          redirect_uri: 'https://chatgpt.com/connector/oauth/callback',
          scope: 'mcp:read',
          resource: origin + '/mcp',
          state: 'chatgpt-state',
          code_challenge: 'durable-boundary-challenge',
          code_challenge_method: 'S256',
        })}`,
      ),
    );
    const state = new URL(authorize.headers.get('location') ?? '').searchParams.get(
      'state',
    );
    expect(state).toMatch(/^mcp_oauth_state_/);
    await expect(
      new DurableStore(storage).byMcpOAuthState(state ?? ''),
    ).resolves.toMatchObject({ requestedState: 'chatgpt-state' });

    const callback = await createHandler()(
      new Request(
        `${origin}/login/google/callback?error=access_denied&state=${encodeURIComponent(state ?? '')}`,
      ),
    );

    expect(callback.status).toBe(302);
    const callbackUrl = new URL(callback.headers.get('location') ?? '');
    expect(callbackUrl.origin + callbackUrl.pathname).toBe(
      'https://chatgpt.com/connector/oauth/callback',
    );
    expect(callbackUrl.searchParams.get('error')).toBe('access_denied');
    expect(callbackUrl.searchParams.get('state')).toBe('chatgpt-state');
    await expect(
      new DurableStore(storage).byMcpOAuthState(state ?? ''),
    ).resolves.toBeUndefined();
  });

  it('should route web provider errors through a durable Google callback boundary', async () => {
    const storage = createSharedDurableStorage();
    const createHandler = () =>
      createOsDeviceAuthorityHandler({
        store: new DurableStore(storage),
        origin,
        now: () => Date.parse('2026-06-13T00:00:00.000Z'),
        googleOAuthClientId: 'test-google-client-id',
        googleOAuthClientSecret: 'test-google-client-secret',
      });
    const start = await createHandler()(
      new Request(`${origin}/login/google/start?purpose=web&intent=login&return_to=%2F`),
    );
    const state = new URL(start.headers.get('location') ?? '').searchParams.get(
      'state',
    );
    expect(state).toMatch(/^web_state_/);
    await expect(
      new DurableStore(storage).byWebOAuthState(state ?? ''),
    ).resolves.toMatchObject({ intent: 'login', returnPath: '/' });

    const callback = await createHandler()(
      new Request(
        `${origin}/login/google/callback?error=access_denied&state=${encodeURIComponent(state ?? '')}`,
      ),
    );

    expect(callback.status).toBe(400);
    expect(callback.headers.get('content-type')).toContain('application/json');
    await expect(callback.json()).resolves.toEqual({ error: 'invalid_login' });
    await expect(
      new DurableStore(storage).byWebOAuthState(state ?? ''),
    ).resolves.toBeUndefined();
  });

  it('should deny central MCP OAuth when the Google account has no workspace membership', async () => {
    const handler = createOsDeviceAuthorityHandler({
      store: createMemoryDeviceGrantStore(),
      installControlPlaneRepository: await createVerifiedCanonicalDirectory({
        workspaceId: 'workspace_missing',
      }),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      googleOAuthClientId: 'test-google-client-id',
      googleOAuthClientSecret: 'test-google-client-secret',
      fetchImpl: googleFetch,
    });
    const verifier = 'test-central-pkce-verifier';
    const challenge = b64(
      new Uint8Array(
        await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(verifier),
        ),
      ),
    );
    const authorize = await handler(
      new Request(
        origin +
          '/oauth/authorize?' +
          new URLSearchParams({
            response_type: 'code',
            client_id: 'chatgpt-consuelo-os',
            redirect_uri: 'https://chatgpt.com/connector/oauth/callback',
            scope: 'mcp:read mcp:call tool:*:read',
            resource: origin + '/mcp',
            state: 'chatgpt-state',
            code_challenge: challenge,
            code_challenge_method: 'S256',
          }),
      ),
    );
    const state = new URL(
      authorize.headers.get('location') ?? '',
    ).searchParams.get('state');

    const callback = await handler(
      new Request(
        origin +
          '/login/google/callback?code=google-code&state=' +
          encodeURIComponent(state ?? ''),
      ),
    );

    expect(callback.status).toBe(403);
    await expect(callback.json()).resolves.toMatchObject({
      error: 'access_denied',
      error_description:
        'No Consuelo OS workspace is connected for this Google account.',
    });
  });

  it('should fail closed when canonical identity is unavailable during MCP OAuth callback', async () => {
    const store = createMemoryDeviceGrantStore();
    await seedGoogleAccountWorkspace(store, {
      workspaceId: 'workspace_legacy_only',
      workspaceSlug: 'legacy-only',
      workspaceHost: 'legacy-only.consuelohq.com',
    });
    const handler = createOsDeviceAuthorityHandler({
      store,
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      googleOAuthClientId: 'test-google-client-id',
      googleOAuthClientSecret: 'test-google-client-secret',
      fetchImpl: googleFetch,
    });
    const challenge = b64(
      new Uint8Array(
        await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode('identity-unavailable-verifier'),
        ),
      ),
    );
    const authorize = await handler(
      new Request(
        `${origin}/oauth/authorize?${new URLSearchParams({
          response_type: 'code',
          client_id: 'chatgpt-consuelo-os',
          redirect_uri: 'https://chatgpt.com/connector/oauth/callback',
          scope: 'mcp:read',
          resource: origin + '/mcp',
          state: 'chatgpt-state',
          code_challenge: challenge,
          code_challenge_method: 'S256',
        })}`,
      ),
    );
    const state = new URL(authorize.headers.get('location') ?? '').searchParams.get(
      'state',
    );

    const callback = await handler(
      new Request(
        `${origin}/login/google/callback?code=google-code&state=${encodeURIComponent(state ?? '')}`,
      ),
    );
    expect(callback.status).toBe(503);
    await expect(callback.json()).resolves.toMatchObject({
      error: 'temporarily_unavailable',
      error_description: 'Consuelo identity is temporarily unavailable.',
    });
  });

  it.each([
    {
      condition: 'internal edge signing is configured',
      internalSigningSecret: 'test-edge-secret',
      expectSignature: true,
    },
    {
      condition:
        'the private connector uses OAuth introspection without internal edge signing',
      internalSigningSecret: undefined,
      expectSignature: false,
    },
  ])(
    'should resolve central MCP OAuth to the verified account workspace when $condition',
    async ({ internalSigningSecret, expectSignature }) => {
      const store = createMemoryDeviceGrantStore();
      await seedGoogleAccountWorkspace(store, {
        workspaceId: 'workspace_macbook_air_test',
        workspaceSlug: 'macbook-air-test',
        workspaceHost: 'macbook-air-test.consuelohq.com',
        homeNodeId: 'home-mac-mini',
      });

      const routeRegistry = createInMemoryWorkspaceRouteD1();
      await migrateWorkspaceRouteD1(routeRegistry);
      await upsertWorkspaceHostnameInD1(routeRegistry, {
        workspaceId: 'workspace_macbook_air_test',
        workspaceSlug: 'macbook-air-test',
        hostname: 'macbook-air-test.consuelohq.com',
        baseDomain: 'consuelohq.com',
        provider: 'cloudflare',
        owner: 'consuelo-os-cloud',
        status: 'active',
        routes: [
          {
            surface: 'os',
            pathPrefix: '/mcp',
            auth: 'signed-connector',
            status: 'active',
            target: {
              kind: 'os-connector',
              connectorId: 'connector_home_mac_mini',
              connectorStatus: 'connected',
              tunnelOriginUrl: centralProxyConnectorOrigin,
            },
          },
        ],
      });

      const fetchImpl: typeof fetch = async (input, init) => {
        const request =
          input instanceof Request ? input : new Request(input, init);
        if (request.url.startsWith(`${centralProxyConnectorOrigin}/mcp`)) {
          return new Response(
            JSON.stringify({
              url: request.url,
              method: request.method,
              headers: Object.fromEntries(request.headers.entries()),
              body: await request.text(),
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return await googleFetch(input, init);
      };

      const handler = createOsDeviceAuthorityHandler({
        store,
        installControlPlaneRepository: await createVerifiedCanonicalDirectory({
          workspaceId: 'workspace_macbook_air_test',
        }),
        origin,
        now: () => Date.parse('2026-06-13T00:00:00.000Z'),
        googleOAuthClientId: 'test-google-client-id',
        googleOAuthClientSecret: 'test-google-client-secret',
        fetchImpl,
        workspaceRouteRegistry: routeRegistry,
        workspaceEdgeInternalSigningSecret: internalSigningSecret,
      });
      const verifier = 'test-central-proxy-pkce-verifier';
      const challenge = b64(
        new Uint8Array(
          await crypto.subtle.digest(
            'SHA-256',
            new TextEncoder().encode(verifier),
          ),
        ),
      );
      const authorize = await handler(
        new Request(
          origin +
            '/oauth/authorize?' +
            new URLSearchParams({
              response_type: 'code',
              client_id: 'chatgpt-consuelo-os',
              redirect_uri: 'https://chatgpt.com/connector/oauth/callback',
              scope: 'mcp:read mcp:call tool:*:read',
              resource: origin + '/mcp',
              state: 'chatgpt-state',
              code_challenge: challenge,
              code_challenge_method: 'S256',
            }),
        ),
      );
      const state = new URL(
        authorize.headers.get('location') ?? '',
      ).searchParams.get('state');
      const callback = await handler(
        new Request(
          origin +
            '/login/google/callback?code=google-code&state=' +
            encodeURIComponent(state ?? ''),
        ),
      );
      const callbackLocation = new URL(callback.headers.get('location') ?? '');
      const code = callbackLocation.searchParams.get('code') ?? '';

      const tokenResponse = await handler(
        new Request(origin + '/oauth/token', {
          method: 'POST',
          ...form({
            grant_type: 'authorization_code',
            client_id: 'chatgpt-consuelo-os',
            redirect_uri: 'https://chatgpt.com/connector/oauth/callback',
            code,
            code_verifier: verifier,
            resource: origin + '/mcp',
          }),
        }),
      );
      const tokenJson = (await tokenResponse.json()) as Record<string, unknown>;
      expect(tokenResponse.status).toBe(200);
      expect(tokenJson.access_token).toMatch(/^coa_/);
      expect(tokenJson.refresh_token).toMatch(/^cor_/);

      const proxy = await handler(
        new Request(origin + '/mcp', {
          method: 'POST',
          headers: {
            authorization: 'Bearer ' + String(tokenJson.access_token),
            'content-type': 'application/json',
            'x-consuelo-workspace-id': 'attacker-controlled',
          },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
        }),
      );
      const proxied = (await proxy.json()) as {
        url: string;
        method: string;
        headers: Record<string, string>;
        body: string;
      };

      expect(proxy.status).toBe(200);
      expect(proxied.url).toBe(`${centralProxyConnectorOrigin}/mcp`);
      expect(proxied.method).toBe('POST');
      expect(proxied.headers['x-consuelo-workspace-id']).toBe(
        'workspace_macbook_air_test',
      );
      expect(proxied.headers['x-consuelo-hostname']).toBe(
        'macbook-air-test.consuelohq.com',
      );
      expect(proxied.headers['x-consuelo-route']).toBe('/mcp');
      expect(proxied.headers['x-consuelo-surface']).toBe('os');
      expect(proxied.headers['x-consuelo-connector-id']).toBe(
        'connector_home_mac_mini',
      );
      if (expectSignature) {
        expect(proxied.headers['x-consuelo-edge-timestamp']).toMatch(/^\d+$/);
        expect(proxied.headers['x-consuelo-edge-nonce']).toMatch(
          /^[-A-Za-z0-9_:.]+$/,
        );
        expect(proxied.headers['x-consuelo-edge-signature']).toMatch(
          /^sha256=[0-9a-f]{64}$/,
        );
      } else {
        expect(proxied.headers['x-consuelo-edge-timestamp']).toBeUndefined();
        expect(proxied.headers['x-consuelo-edge-nonce']).toBeUndefined();
        expect(proxied.headers['x-consuelo-edge-signature']).toBeUndefined();
      }
      expect(proxied.body).toContain('tools/list');

      const refreshResponse = await handler(
        new Request(origin + '/oauth/token', {
          method: 'POST',
          ...form({
            grant_type: 'refresh_token',
            client_id: 'chatgpt-consuelo-os',
            refresh_token: String(tokenJson.refresh_token),
            resource: origin + '/mcp',
          }),
        }),
      );
      const refreshJson = (await refreshResponse.json()) as Record<
        string,
        unknown
      >;
      expect(refreshResponse.status).toBe(200);
      expect(refreshJson.access_token).toMatch(/^coa_/);
      expect(refreshJson.access_token).not.toBe(tokenJson.access_token);
      expect(refreshJson.refresh_token).toMatch(/^cor_/);
      expect(refreshJson.refresh_token).not.toBe(tokenJson.refresh_token);

      const replayResponse = await handler(
        new Request(origin + '/oauth/token', {
          method: 'POST',
          ...form({
            grant_type: 'refresh_token',
            client_id: 'chatgpt-consuelo-os',
            refresh_token: String(tokenJson.refresh_token),
            resource: origin + '/mcp',
          }),
        }),
      );
      expect(replayResponse.status).toBe(400);
      await expect(replayResponse.json()).resolves.toMatchObject({
        error: 'invalid_grant',
      });

      const revokeResponse = await handler(
        new Request(origin + '/oauth/revoke', {
          method: 'POST',
          ...form({
            client_id: 'chatgpt-consuelo-os',
            token: String(refreshJson.refresh_token),
            token_type_hint: 'refresh_token',
          }),
        }),
      );
      expect(revokeResponse.status).toBe(200);

      const revokedResponse = await handler(
        new Request(origin + '/oauth/token', {
          method: 'POST',
          ...form({
            grant_type: 'refresh_token',
            client_id: 'chatgpt-consuelo-os',
            refresh_token: String(refreshJson.refresh_token),
            resource: origin + '/mcp',
          }),
        }),
      );
      expect(revokedResponse.status).toBe(400);
      await expect(revokedResponse.json()).resolves.toMatchObject({
        error: 'invalid_grant',
      });
    },
  );

  it('should support ChatGPT CIMD clients and enforce resource echo during MCP OAuth token exchange', async () => {
    const store = createMemoryDeviceGrantStore();
    const clientId =
      'https://chatgpt.com/oauth/consuelo-test-client/client.json';
    const workspaceSlug = 'dynamic-' + crypto.randomUUID().slice(0, 8);
    const workspaceHost = workspaceSlug + '.consuelohq.com';
    const workspaceId = `workspace_${workspaceSlug.replace(/-/g, '_')}`;
    const resource = 'https://' + workspaceHost + '/mcp';
    await seedGoogleAccountWorkspace(store, {
      workspaceId,
      workspaceSlug,
      workspaceHost,
    });
    const installControlPlaneRepository = await createVerifiedCanonicalDirectory({
      workspaceId,
    });
    const handler = createOsDeviceAuthorityHandler({
      store,
      installControlPlaneRepository,
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      googleOAuthClientId: 'test-google-client-id',
      googleOAuthClientSecret: 'test-google-client-secret',
      fetchImpl: async (input, init) => {
        const url =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.toString()
              : input.url;
        if (url === clientId) throw new Error('unexpected ChatGPT CIMD fetch');
        return await googleFetch(input, init);
      },
    });
    const verifier = 'test-cimd-pkce-verifier';
    const challenge = b64(
      new Uint8Array(
        await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(verifier),
        ),
      ),
    );
    const redirectUri =
      'https://chatgpt.com/connector/oauth/consuelo-test-client';

    const authorize = await handler(
      new Request(
        `${origin}/oauth/authorize?${new URLSearchParams({
          response_type: 'code',
          client_id: clientId,
          redirect_uri: redirectUri,
          scope: 'mcp:read mcp:call tool:*:read',
          resource,
          state: 'chatgpt-state',
          code_challenge: challenge,
          code_challenge_method: 'S256',
        })}`,
      ),
    );

    expect(authorize.status).toBe(302);
    const googleLocation = authorize.headers.get('location') ?? '';
    expect(googleLocation).toContain(
      'https://accounts.google.com/o/oauth2/v2/auth',
    );
    const googleUrl = new URL(googleLocation);
    expect(googleUrl.searchParams.get('redirect_uri')).toBe(
      `${origin}/login/google/callback`,
    );
    const state = googleUrl.searchParams.get('state');
    expect(state).toMatch(/^mcp_oauth_state_/);

    const callback = await handler(
      new Request(
        `${origin}/login/google/callback?code=google-code&state=${encodeURIComponent(state ?? '')}`,
      ),
    );
    expect(callback.status).toBe(302);
    const callbackLocation = new URL(callback.headers.get('location') ?? '');
    expect(callbackLocation.origin + callbackLocation.pathname).toBe(
      redirectUri,
    );
    const code = callbackLocation.searchParams.get('code') ?? '';
    expect(code).toMatch(/^coa_code_/);
    expect(callbackLocation.searchParams.get('iss')).toBe(origin);

    const mismatchedTokenResponse = await handler(
      new Request(`${origin}/oauth/token`, {
        method: 'POST',
        ...form({
          grant_type: 'authorization_code',
          client_id: clientId,
          redirect_uri: redirectUri,
          code,
          code_verifier: verifier,
          resource: 'https://other-workspace.consuelohq.com/mcp',
        }),
      }),
    );
    await expect(mismatchedTokenResponse.json()).resolves.toMatchObject({
      error: 'invalid_grant',
    });

    const tokenResponse = await handler(
      new Request(`${origin}/oauth/token`, {
        method: 'POST',
        ...form({
          grant_type: 'authorization_code',
          client_id: clientId,
          redirect_uri: redirectUri,
          code,
          code_verifier: verifier,
          resource,
        }),
      }),
    );
    const tokenJson = (await tokenResponse.json()) as Record<string, unknown>;
    expect(tokenResponse.status).toBe(200);
    expect(tokenJson).toMatchObject({
      token_type: 'Bearer',
      scope: 'mcp:read mcp:call tool:*:read route:/mcp:read',
    });
    expect(tokenJson.access_token).toMatch(/^coa_/);

    const introspection = await handler(
      new Request(`${origin}/oauth/introspect`, {
        method: 'POST',
        ...form({
          token: String(tokenJson.access_token),
          resource,
          scope: 'tool:status:read',
        }),
      }),
    );
    await expect(introspection.json()).resolves.toMatchObject({
      active: true,
      client_id: clientId,
      workspace_host: workspaceHost,
      resource,
      scopes: ['mcp:read', 'mcp:call', 'tool:*:read', 'route:/mcp:read'],
      sub: 'google:google-sub-123',
    });

    const writeScopeIntrospection = await handler(
      new Request(`${origin}/oauth/introspect`, {
        method: 'POST',
        ...form({
          token: String(tokenJson.access_token),
          resource,
          scope: 'tool:mac.process:write',
        }),
      }),
    );
    await expect(writeScopeIntrospection.json()).resolves.toMatchObject({
      active: true,
      client_id: clientId,
      workspace_host: workspaceHost,
      resource,
      scopes: ['mcp:read', 'mcp:call', 'tool:*:read', 'route:/mcp:read'],
    });
  });

  it('should use the canonical Consuelo account for ChatGPT CIMD reconnect', async () => {
    const store = createMemoryDeviceGrantStore();
    const canonicalUserId = 'user_canonical_123';
    const workspaceId = 'workspace_canonical';
    const workspaceSlug = 'canonical-workspace';
    const workspaceHost = `${workspaceSlug}.consuelohq.com`;
    await store.putAccountWorkspace({
      accountId: canonicalUserId,
      workspaceId,
      workspaceSlug,
      workspaceHost,
      updatedAt: Date.parse('2026-06-13T00:00:00.000Z'),
    });

    const clientId =
      'https://chatgpt.com/oauth/canonical-consuelo/client.json';
    const redirectUri =
      'https://chatgpt.com/connector/oauth/canonical-consuelo';
    const handler = createOsDeviceAuthorityHandler({
      store,
      installControlPlaneRepository: await createVerifiedCanonicalDirectory({
        userId: canonicalUserId,
        workspaceId,
      }),
      origin,
      now: () => Date.parse('2026-06-13T00:05:00.000Z'),
      googleOAuthClientId: 'test-google-client-id',
      googleOAuthClientSecret: 'test-google-client-secret',
      fetchImpl: googleFetch,
    });
    const verifier = 'canonical-cimd-pkce-verifier';
    const challenge = b64(
      new Uint8Array(
        await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(verifier),
        ),
      ),
    );
    const resource = `https://${workspaceHost}/mcp`;

    const authorize = await handler(
      new Request(
        `${origin}/oauth/authorize?${new URLSearchParams({
          response_type: 'code',
          client_id: clientId,
          redirect_uri: redirectUri,
          scope: 'mcp:read mcp:call tool:*:read',
          resource,
          state: 'canonical-chatgpt-state',
          code_challenge: challenge,
          code_challenge_method: 'S256',
        })}`,
      ),
    );
    expect(authorize.status).toBe(302);
    const googleUrl = new URL(authorize.headers.get('location') ?? '');
    const state = googleUrl.searchParams.get('state');
    expect(state).toMatch(/^mcp_oauth_state_/);

    const callback = await handler(
      new Request(
        `${origin}/login/google/callback?code=google-code&state=${encodeURIComponent(state ?? '')}`,
      ),
    );
    expect(callback.status).toBe(302);
    const callbackLocation = new URL(callback.headers.get('location') ?? '');
    expect(callbackLocation.origin + callbackLocation.pathname).toBe(redirectUri);
    const code = callbackLocation.searchParams.get('code') ?? '';
    expect(code).toMatch(/^coa_code_/);

    const tokenResponse = await handler(
      new Request(`${origin}/oauth/token`, {
        method: 'POST',
        ...form({
          grant_type: 'authorization_code',
          client_id: clientId,
          redirect_uri: redirectUri,
          code,
          code_verifier: verifier,
          resource,
        }),
      }),
    );
    expect(tokenResponse.status).toBe(200);
    const tokenJson = (await tokenResponse.json()) as Record<string, unknown>;
    const introspection = await handler(
      new Request(`${origin}/oauth/introspect`, {
        method: 'POST',
        ...form({
          token: String(tokenJson.access_token),
          resource,
          scope: 'tool:status:read',
        }),
      }),
    );
    await expect(introspection.json()).resolves.toMatchObject({
      active: true,
      client_id: clientId,
      workspace_host: workspaceHost,
      resource,
      sub: canonicalUserId,
    });
  });

  it('should reject a ChatGPT Client ID Metadata Document that does not bind the requested redirect URI', async () => {
    const store = createMemoryDeviceGrantStore();
    const clientId =
      'https://chatgpt.com/oauth/consuelo-test-client/client.json';
    const handler = createOsDeviceAuthorityHandler({
      store,
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      googleOAuthClientId: 'test-google-client-id',
      googleOAuthClientSecret: 'test-google-client-secret',
      fetchImpl: async (input, init) => {
        const url =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.toString()
              : input.url;
        if (url === clientId) throw new Error('unexpected ChatGPT CIMD fetch');
        return await googleFetch(input, init);
      },
    });

    const response = await handler(new Request(
      `${origin}/oauth/authorize?${new URLSearchParams({
        response_type: 'code',
        client_id: clientId,
        redirect_uri: 'https://chatgpt.com/connector/oauth/other-client',
        scope: 'mcp:read',
        resource: 'https://workspace.consuelohq.com/mcp',
        state: 'chatgpt-state',
        code_challenge: 'metadata-document-test-challenge',
        code_challenge_method: 'S256',
      })}`,
    ));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: 'invalid_client' });
  });

  it('should issue and introspect OAuth access tokens for workspace MCP resources through Google approval', async () => {
    const store = createMemoryDeviceGrantStore();
    await seedGoogleAccountWorkspace(store, {
      workspaceId: 'workspace_macbook_air_test',
      workspaceSlug: 'macbook-air-test',
      workspaceHost: 'macbook-air-test.consuelohq.com',
    });
    const handler = createOsDeviceAuthorityHandler({
      store,
      installControlPlaneRepository: await createVerifiedCanonicalDirectory({
        workspaceId: 'workspace_macbook_air_test',
      }),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      googleOAuthClientId: 'test-google-client-id',
      googleOAuthClientSecret: 'test-google-client-secret',
      fetchImpl: googleFetch,
    });
    const verifier = 'test-pkce-verifier';
    const challenge = b64(
      new Uint8Array(
        await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(verifier),
        ),
      ),
    );
    const authorize = await handler(
      new Request(
        `${origin}/oauth/authorize?${new URLSearchParams({
          response_type: 'code',
          client_id: 'chatgpt-consuelo-os',
          redirect_uri: 'https://chatgpt.com/connector/oauth/callback',
          scope: 'mcp:read mcp:call tool:*:read',
          resource: 'https://macbook-air-test.consuelohq.com/mcp',
          state: 'chatgpt-state',
          code_challenge: challenge,
          code_challenge_method: 'S256',
        })}`,
      ),
    );

    expect(authorize.status).toBe(302);
    const googleLocation = authorize.headers.get('location') ?? '';
    expect(googleLocation).toContain(
      'https://accounts.google.com/o/oauth2/v2/auth',
    );
    const googleUrl = new URL(googleLocation);
    expect(googleUrl.searchParams.get('redirect_uri')).toBe(
      `${origin}/login/google/callback`,
    );
    const state = googleUrl.searchParams.get('state');
    expect(state).toMatch(/^mcp_oauth_state_/);

    const callback = await handler(
      new Request(
        `${origin}/login/google/callback?code=google-code&state=${encodeURIComponent(state ?? '')}`,
      ),
    );
    expect(callback.status).toBe(302);
    const callbackLocation = new URL(callback.headers.get('location') ?? '');
    expect(callbackLocation.origin + callbackLocation.pathname).toBe(
      'https://chatgpt.com/connector/oauth/callback',
    );
    expect(callbackLocation.searchParams.get('state')).toBe('chatgpt-state');
    const code = callbackLocation.searchParams.get('code') ?? '';
    expect(code).toMatch(/^coa_code_/);

    const tokenResponse = await handler(
      new Request(`${origin}/oauth/token`, {
        method: 'POST',
        ...form({
          grant_type: 'authorization_code',
          client_id: 'chatgpt-consuelo-os',
          redirect_uri: 'https://chatgpt.com/connector/oauth/callback',
          code,
          code_verifier: verifier,
        }),
      }),
    );
    const tokenJson = (await tokenResponse.json()) as Record<string, unknown>;
    expect(tokenResponse.status).toBe(200);
    expect(tokenJson).toMatchObject({
      token_type: 'Bearer',
      scope: 'mcp:read mcp:call tool:*:read route:/mcp:read',
    });
    expect(tokenJson.access_token).toMatch(/^coa_/);

    const introspection = await handler(
      new Request(`${origin}/oauth/introspect`, {
        method: 'POST',
        ...form({
          token: String(tokenJson.access_token),
          resource: 'https://macbook-air-test.consuelohq.com/mcp',
          scope: 'tool:status:read',
        }),
      }),
    );
    await expect(introspection.json()).resolves.toMatchObject({
      active: true,
      client_id: 'chatgpt-consuelo-os',
      workspace_host: 'macbook-air-test.consuelohq.com',
      scope: 'mcp:read mcp:call tool:*:read route:/mcp:read',
      scopes: ['mcp:read', 'mcp:call', 'tool:*:read', 'route:/mcp:read'],
      sub: 'google:google-sub-123',
    });
  });

  it('should require workspace selection after Google approval when no pre-auth workspace was supplied', async () => {
    const handler = createOsDeviceAuthorityHandler({
      store: createMemoryDeviceGrantStore(),
      installControlPlaneRepository: await createVerifiedCanonicalDirectory({
        workspaceId: 'workspace_macbook_air_test',
      }),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      googleOAuthClientId: 'test-google-client-id',
      googleOAuthClientSecret: 'test-google-client-secret',
      fetchImpl: googleFetch,
    });
    const deviceKeyPair = generateWorkspaceDeviceKeyPair();
    const codeResponse = await handler(
      new Request(CONSUELO_DEVICE_CODE_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          scope: 'workspace:read os:connector:register',
          device_public_key_jwk: deviceKeyPair.publicKeyJwk,
          device_key_algorithm: 'Ed25519',
        }),
      }),
    );
    expect(codeResponse.status).toBe(200);
    const codeJson = (await codeResponse.json()) as Record<
      string,
      string | number
    >;

    const start = await handler(
      new Request(
        `${origin}/login/google/start?user_code=${String(codeJson.user_code).replace('-', '')}`,
      ),
    );
    const state = new URL(start.headers.get('location') ?? '').searchParams.get(
      'state',
    );
    const callback = await handler(
      new Request(
        `${origin}/login/google/callback?code=google-code&state=${encodeURIComponent(state ?? '')}`,
      ),
    );
    expect(callback.status).toBe(200);
    expect(callback.headers.get('set-cookie')).toContain(
      '__Host-consuelo_os_authority=',
    );
    await expect(callback.text()).resolves.toContain(
      'Return to your terminal to name this workspace',
    );

    const poll = await handler(
      new Request(CONSUELO_OAUTH_ACCESS_TOKEN_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(codeJson.device_code),
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
          ...(await proofFields({
            clientId: 'consuelo-os-installer',
            deviceCode: String(codeJson.device_code),
            deviceKeyPair,
          })),
        }),
      }),
    );
    expect(poll.status).toBe(400);
    await expect(poll.json()).resolves.toMatchObject({
      error: 'workspace_required',
      interval: 5,
    });
  });

  it('should register home, member, and reconnecting nodes for one account workspace', async () => {
    const handler = createOsDeviceAuthorityHandler({
      ...successfulWorkspaceRouteSetup(),
      store: createMemoryDeviceGrantStore(),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      approvalAssertionSecret,
    });

    const startNodeGrant = async (input: {
      nodeId?: string;
      nodeName?: string;
      deviceKeyPair?: WorkspaceDeviceKeyPair;
    }) => {
      const deviceKeyPair =
        input.deviceKeyPair ?? generateWorkspaceDeviceKeyPair();
      const formFields: Record<string, string> = {
        client_id: 'consuelo-os-installer',
        scope: 'workspace:read os:connector:register',
        device_public_key_jwk: deviceKeyPair.publicKeyJwk,
        device_key_algorithm: 'Ed25519',
      };
      if (input.nodeId) formFields.node_id = input.nodeId;
      if (input.nodeName) formFields.node_name = input.nodeName;
      const codeResponse = await handler(
        new Request(CONSUELO_DEVICE_CODE_URL, {
          method: 'POST',
          ...form(formFields),
        }),
      );
      expect(codeResponse.status).toBe(200);
      return {
        codeJson: (await codeResponse.json()) as Record<
          string,
          string | number
        >,
        deviceKeyPair,
      };
    };

    const approveWithAccount = async (userCode: string) => {
      const approve = await handler(
        new Request(`${origin}/login/device/approve`, {
          method: 'POST',
          headers: {
            'content-type': 'application/x-www-form-urlencoded',
            'x-consuelo-account-assertion': await authAssertion({
              accountId: 'account_google_123',
              authMethod: 'google',
              expiresAt: '2026-06-13T00:20:00.000Z',
            }),
          },
          body: new URLSearchParams({
            user_code: userCode.replace('-', ''),
          }).toString(),
        }),
      );
      expect(approve.status).toBe(200);
      return approve;
    };

    const pollApproved = async (input: {
      codeJson: Record<string, string | number>;
      deviceKeyPair: WorkspaceDeviceKeyPair;
    }) => {
      const poll = await handler(
        new Request(CONSUELO_OAUTH_ACCESS_TOKEN_URL, {
          method: 'POST',
          ...form({
            client_id: 'consuelo-os-installer',
            device_code: String(input.codeJson.device_code),
            grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
            ...(await proofFields({
              clientId: 'consuelo-os-installer',
              deviceCode: String(input.codeJson.device_code),
              deviceKeyPair: input.deviceKeyPair,
            })),
          }),
        }),
      );
      expect(poll.status).toBe(200);
      return (await poll.json()) as Record<string, unknown>;
    };

    const first = await startNodeGrant({
      nodeId: 'node-home',
      nodeName: 'Mac Mini',
    });
    await approveWithAccount(String(first.codeJson.user_code));
    const firstSelected = await handler(
      new Request(`${origin}/login/device/workspace`, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(first.codeJson.device_code),
          workspace_name: 'MacBook Air Test',
          workspace_slug: 'macbook-air-test',
          workspace_host: 'macbook-air-test.consuelohq.com',
          ...(await proofFields({
            clientId: 'consuelo-os-installer',
            deviceCode: String(first.codeJson.device_code),
            deviceKeyPair: first.deviceKeyPair,
          })),
        }),
      }),
    );
    expect(firstSelected.status).toBe(200);
    await expect(firstSelected.json()).resolves.toMatchObject({
      node_id: 'node-home',
      node_name: 'Mac mini',
      node_role: 'home',
      node_status: 'created',
      connector_id: 'connector_node_home',
    });

    const second = await startNodeGrant({ nodeName: 'MacBook Air' });
    await expect(
      (await approveWithAccount(String(second.codeJson.user_code))).json(),
    ).resolves.toMatchObject({
      status: 'approved',
    });
    const secondApproved = await pollApproved(second);
    expect(secondApproved).toMatchObject({
      workspace_slug: 'macbook-air-test',
      workspace_host: 'macbook-air-test.consuelohq.com',
      node_name: 'MacBook Air',
      node_role: 'member',
      node_status: 'created',
    });
    expect(secondApproved.node_id).toMatch(/^node_/);
    expect(secondApproved.node_id).not.toBe('node-home');

    const third = await startNodeGrant({
      nodeId: String(secondApproved.node_id),
      nodeName: 'MacBook Air',
      deviceKeyPair: second.deviceKeyPair,
    });
    await expect(
      (await approveWithAccount(String(third.codeJson.user_code))).json(),
    ).resolves.toMatchObject({
      status: 'approved',
    });
    await expect(pollApproved(third)).resolves.toMatchObject({
      node_id: secondApproved.node_id,
      node_name: 'MacBook Air',
      node_role: 'member',
      node_status: 'reconnected',
    });

    const duplicate = await startNodeGrant({ nodeName: 'MacBook Air' });
    await approveWithAccount(String(duplicate.codeJson.user_code));
    await expect(pollApproved(duplicate)).resolves.toMatchObject({
      node_name: 'MacBook Air 2',
      node_role: 'member',
      node_status: 'created',
    });
  });

  it('should require workspace selection after app-backed approval when no pre-auth workspace was supplied', async () => {
    const routeRegistry = createCapturedRouteRegistry();
    const connectorProvisioner = createCapturedWorkspaceConnectorProvisioner();
    const handler = createOsDeviceAuthorityHandler({
      store: createMemoryDeviceGrantStore(),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      approvalAssertionSecret,
      workspaceRouteRegistry: routeRegistry.binding,
      workspaceConnectorProvisioner: connectorProvisioner.provisioner,
    });
    const deviceKeyPair = generateWorkspaceDeviceKeyPair();
    const codeResponse = await handler(
      new Request(CONSUELO_DEVICE_CODE_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          scope: 'workspace:read os:connector:register',
          device_public_key_jwk: deviceKeyPair.publicKeyJwk,
          device_key_algorithm: 'Ed25519',
        }),
      }),
    );
    expect(codeResponse.status).toBe(200);
    const codeJson = (await codeResponse.json()) as Record<
      string,
      string | number
    >;

    const approve = await handler(
      new Request(`${origin}/login/device/approve`, {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-consuelo-account-assertion': await authAssertion({
            accountId: 'account_google_123',
            authMethod: 'google',
            expiresAt: '2026-06-13T00:20:00.000Z',
          }),
        },
        body: new URLSearchParams({
          user_code: String(codeJson.user_code).replace('-', ''),
        }).toString(),
      }),
    );
    expect(approve.status).toBe(200);
    await expect(approve.json()).resolves.toMatchObject({
      status: 'workspace_required',
      account_id: 'account_google_123',
      account_auth_method: 'google',
      device_public_key_bound: true,
    });
    expect(routeRegistry.statements).toHaveLength(0);

    const poll = await handler(
      new Request(CONSUELO_OAUTH_ACCESS_TOKEN_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(codeJson.device_code),
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
          ...(await proofFields({
            clientId: 'consuelo-os-installer',
            deviceCode: String(codeJson.device_code),
            deviceKeyPair,
          })),
        }),
      }),
    );
    expect(poll.status).toBe(400);
    await expect(poll.json()).resolves.toMatchObject({
      error: 'workspace_required',
      interval: 5,
    });

    const selected = await handler(
      new Request(`${origin}/login/device/workspace`, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(codeJson.device_code),
          workspace_name: 'MacBook Air Test',
          workspace_slug: 'macbook-air-test',
          workspace_host: 'macbook-air-test.consuelohq.com',
          ...(await proofFields({
            clientId: 'consuelo-os-installer',
            deviceCode: String(codeJson.device_code),
            deviceKeyPair,
          })),
        }),
      }),
    );
    expect(selected.status).toBe(200);
    const selectedJson = (await selected.json()) as Record<string, unknown>;
    expect(selectedJson).toMatchObject({
      workspace_slug: 'macbook-air-test',
      workspace_host: 'macbook-air-test.consuelohq.com',
      connector_id: 'connector_macbook_air_test',
      cloudflare_tunnel_token:
        'cloudflare_tunnel_token_fixture_connector-macbook-air-test',
    });
    expect(connectorProvisioner.calls).toEqual([
      {
        workspaceId: 'workspace_macbook_air_test',
        workspaceSlug: 'macbook-air-test',
        workspaceHost: 'macbook-air-test.consuelohq.com',
        connectorId: 'connector_macbook_air_test',
      },
    ]);
    expect(routeRegistry.statements).toHaveLength(1);
    expect(routeRegistry.statements[0]).toContain(
      'macbook-air-test.consuelohq.com',
    );
    expect(routeRegistry.statements[0]).toContain('workspace_connectors');
    expect(routeRegistry.statements[0]).toContain('connector_macbook_air_test');
    expect(routeRegistry.statements[0]).toContain('/mcp');
    expect(routeRegistry.statements[0]).toContain('os-connector');
    expect(routeRegistry.statements[0]).toContain(
      'https://c-8c2381a636d37000454ca2ea20503a0d.consuelohq.com',
    );
    expect(routeRegistry.statements[0]).not.toContain(
      'cloudflare_tunnel_token_fixture',
    );
    expect(routeRegistry.statements[0]).not.toContain(
      'workspace.consuelohq.com',
    );

    const secondKeyPair = generateWorkspaceDeviceKeyPair();
    const secondCodeResponse = await handler(
      new Request(CONSUELO_DEVICE_CODE_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          scope: 'workspace:read os:connector:register',
          device_public_key_jwk: secondKeyPair.publicKeyJwk,
          device_key_algorithm: 'Ed25519',
        }),
      }),
    );
    expect(secondCodeResponse.status).toBe(200);
    const secondCodeJson = (await secondCodeResponse.json()) as Record<
      string,
      string | number
    >;
    const secondApprove = await handler(
      new Request(`${origin}/login/device/approve`, {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-consuelo-account-assertion': await authAssertion({
            accountId: 'account_google_123',
            authMethod: 'google',
            expiresAt: '2026-06-13T00:20:00.000Z',
          }),
        },
        body: new URLSearchParams({
          user_code: String(secondCodeJson.user_code).replace('-', ''),
        }).toString(),
      }),
    );
    expect(secondApprove.status).toBe(200);
    await expect(secondApprove.json()).resolves.toMatchObject({
      status: 'approved',
      account_id: 'account_google_123',
      account_auth_method: 'google',
      device_public_key_bound: true,
    });
    expect(routeRegistry.statements).toHaveLength(2);
    expect(routeRegistry.statements[1]).toContain(
      'macbook-air-test.consuelohq.com',
    );
    expect(routeRegistry.statements[1]).not.toContain(
      'workspace.consuelohq.com',
    );
  });

  it('should reset a stale workspace enrollment so the next approval requires workspace selection', async () => {
    const store = new DurableStore(createSharedDurableStorage());
    const workspaceHost = 'trident.consuelohq.com';
    const workspaceId = 'workspace_trident';
    const accountId = 'account_google_123';
    const nowMs = Date.parse('2026-08-17T00:00:00.000Z');
    await store.putAccountWorkspace({
      accountId,
      workspaceId,
      workspaceSlug: 'trident',
      workspaceHost,
      homeNodeId: 'trident',
      defaultNodeId: 'trident',
      updatedAt: nowMs,
    });
    await store.putWorkspaceMembership({
      accountId,
      workspaceId,
      workspaceSlug: 'trident',
      workspaceHost,
      status: 'active',
      createdAt: nowMs,
      updatedAt: nowMs,
    });
    await store.putWorkspaceNode({
      accountId,
      workspaceId,
      workspaceSlug: 'trident',
      workspaceHost,
      nodeId: 'trident',
      nodeName: 'local',
      role: 'home',
      connectorId: 'connector_trident',
      connectorStatus: 'disconnected',
      state: 'active',
      devicePublicKeyThumbprint: 'thumbprint-trident',
      createdAt: nowMs,
      updatedAt: nowMs,
    });

    const routeRegistry = createInMemoryWorkspaceRouteD1();
    await migrateWorkspaceRouteD1(routeRegistry);
    await upsertWorkspaceHostnameInD1(routeRegistry, {
      workspaceId,
      workspaceSlug: 'trident',
      hostname: workspaceHost,
      baseDomain: 'consuelohq.com',
      provider: 'cloudflare',
      owner: 'consuelo-os-cloud',
      status: 'active',
      routes: [
        {
          surface: 'os',
          pathPrefix: '/',
          auth: 'signed-connector',
          status: 'active',
          target: {
            kind: 'os-connector',
            connectorId: 'connector_trident',
            connectorStatus: 'disconnected',
            tunnelOriginUrl: 'https://connector-trident.consuelohq.com',
          },
        },
      ],
    });

    const handler = createOsDeviceAuthorityHandler({
      store,
      origin,
      now: () => nowMs,
      approvalAssertionSecret,
      workspaceRouteRegistry: routeRegistry,
      operatorEnrollmentResetSecret: 'operator-reset-secret',
    });

    const deniedReset = await handler(
      new Request(`${origin}/internal/install-control-plane/enrollment/reset`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ workspace_host: workspaceHost, workspace_id: workspaceId }),
      }),
    );
    expect(deniedReset.status).toBe(403);

    const reset = await handler(
      new Request(`${origin}/internal/install-control-plane/enrollment/reset`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-consuelo-enrollment-reset-secret': 'operator-reset-secret',
        },
        body: JSON.stringify({ workspace_host: workspaceHost, workspace_id: workspaceId }),
      }),
    );
    expect(reset.status).toBe(200);
    await expect(reset.json()).resolves.toMatchObject({
      status: 'reset',
      workspace_host: workspaceHost,
      workspace_id: workspaceId,
      nodes_removed: 1,
      route_revoked: true,
    });
    await expect(store.byAccountWorkspace(accountId)).resolves.toBeUndefined();
    await expect(store.listWorkspaceMemberships(accountId)).resolves.toEqual([]);
    await expect(store.listWorkspaceNodesByHost(workspaceHost)).resolves.toEqual([]);
    await expect(
      resolveWorkspaceRouteFromD1(routeRegistry, { host: workspaceHost, path: '/' }),
    ).resolves.toMatchObject({
      allowed: false,
      status: 404,
      errorCode: 'WORKSPACE_HOSTNAME_NOT_FOUND',
    });

    const repeatedReset = await handler(
      new Request(`${origin}/internal/install-control-plane/enrollment/reset`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-consuelo-enrollment-reset-secret': 'operator-reset-secret',
        },
        body: JSON.stringify({ workspace_host: workspaceHost, workspace_id: workspaceId }),
      }),
    );
    expect(repeatedReset.status).toBe(200);
    await expect(repeatedReset.json()).resolves.toMatchObject({
      status: 'already_reset',
      workspace_host: workspaceHost,
      workspace_id: workspaceId,
      nodes_removed: 0,
      route_revoked: true,
    });

    const deviceKeyPair = generateWorkspaceDeviceKeyPair();
    const codeResponse = await handler(
      new Request(CONSUELO_DEVICE_CODE_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          scope: 'workspace:read os:connector:register',
          device_public_key_jwk: deviceKeyPair.publicKeyJwk,
          device_key_algorithm: 'Ed25519',
        }),
      }),
    );
    const codeJson = (await codeResponse.json()) as Record<string, string | number>;
    const approve = await handler(
      new Request(`${origin}/login/device/approve`, {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-consuelo-account-assertion': await authAssertion({
            accountId,
            authMethod: 'google',
            expiresAt: '2026-08-17T00:20:00.000Z',
          }),
        },
        body: new URLSearchParams({
          user_code: String(codeJson.user_code).replace('-', ''),
        }).toString(),
      }),
    );
    expect(approve.status).toBe(200);
    await expect(approve.json()).resolves.toMatchObject({
      status: 'workspace_required',
      account_id: accountId,
    });
  });

  it('should refuse an enrollment reset when one workspace host has multiple account owners', async () => {
    const store = createMemoryDeviceGrantStore();
    const workspaceHost = 'shared.consuelohq.com';
    const nowMs = Date.parse('2026-08-17T00:00:00.000Z');
    for (const [accountId, nodeId] of [
      ['account_a', 'node-a'],
      ['account_b', 'node-b'],
    ] as const) {
      await store.putWorkspaceNode({
        accountId,
        workspaceId: 'workspace_shared',
        workspaceSlug: 'shared',
        workspaceHost,
        nodeId,
        nodeName: nodeId,
        role: 'home',
        connectorStatus: 'disconnected',
        state: 'active',
        devicePublicKeyThumbprint: `thumbprint-${nodeId}`,
        createdAt: nowMs,
        updatedAt: nowMs,
      });
    }
    const routeRegistry = createInMemoryWorkspaceRouteD1();
    await migrateWorkspaceRouteD1(routeRegistry);
    const handler = createOsDeviceAuthorityHandler({
      store,
      origin,
      now: () => nowMs,
      workspaceRouteRegistry: routeRegistry,
      operatorEnrollmentResetSecret: 'operator-reset-secret',
    });

    const response = await handler(
      new Request(`${origin}/internal/install-control-plane/enrollment/reset`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-consuelo-enrollment-reset-secret': 'operator-reset-secret',
        },
        body: JSON.stringify({
          workspace_host: workspaceHost,
          workspace_id: 'workspace_shared',
        }),
      }),
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: 'ambiguous_enrollment_owner',
    });
    await expect(store.listWorkspaceNodesByHost(workspaceHost)).resolves.toHaveLength(2);
  });

  it('should register the approved workspace host route after auth-first workspace selection', async () => {
    const routeRegistry = createCapturedRouteRegistry();
    const connectorProvisioner = createCapturedWorkspaceConnectorProvisioner();
    const handler = createOsDeviceAuthorityHandler({
      store: createMemoryDeviceGrantStore(),
      installControlPlaneRepository: await createVerifiedCanonicalDirectory({
        workspaceId: 'workspace_macbook_air_test',
      }),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      googleOAuthClientId: 'test-google-client-id',
      googleOAuthClientSecret: 'test-google-client-secret',
      fetchImpl: googleFetch,
      workspaceRouteRegistry: routeRegistry.binding,
      workspaceConnectorProvisioner: connectorProvisioner.provisioner,
      defaultSiteSnapshot: {
        key: 'sites/platform/launcher/sha256-test/index.html',
        versionId: 'sha256-test',
      },
    });
    const deviceKeyPair = generateWorkspaceDeviceKeyPair();
    const codeResponse = await handler(
      new Request(CONSUELO_DEVICE_CODE_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          scope: 'workspace:read os:connector:register',
          device_public_key_jwk: deviceKeyPair.publicKeyJwk,
          device_key_algorithm: 'Ed25519',
        }),
      }),
    );
    expect(codeResponse.status).toBe(200);
    const codeJson = (await codeResponse.json()) as Record<
      string,
      string | number
    >;
    const start = await handler(
      new Request(
        `${origin}/login/google/start?user_code=${String(codeJson.user_code).replace('-', '')}`,
      ),
    );
    const state = new URL(start.headers.get('location') ?? '').searchParams.get(
      'state',
    );
    const callback = await handler(
      new Request(
        `${origin}/login/google/callback?code=google-code&state=${encodeURIComponent(state ?? '')}`,
      ),
    );
    expect(callback.status).toBe(200);

    const selected = await handler(
      new Request(`${origin}/login/device/workspace`, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(codeJson.device_code),
          workspace_name: 'MacBook Air Test',
          workspace_slug: 'macbook-air-test',
          workspace_host: 'macbook-air-test.consuelohq.com',
          ...(await proofFields({
            clientId: 'consuelo-os-installer',
            deviceCode: String(codeJson.device_code),
            deviceKeyPair,
          })),
        }),
      }),
    );
    expect(selected.status).toBe(200);
    const selectedJson = (await selected.json()) as Record<string, unknown>;
    expect(selectedJson).toMatchObject({
      workspace_slug: 'macbook-air-test',
      workspace_host: 'macbook-air-test.consuelohq.com',
      connector_id: 'connector_macbook_air_test',
      cloudflare_tunnel_token:
        'cloudflare_tunnel_token_fixture_connector-macbook-air-test',
    });
    expect(routeRegistry.statements).toHaveLength(1);
    expect(routeRegistry.statements[0]).toContain(
      'macbook-air-test.consuelohq.com',
    );
    expect(routeRegistry.statements[0]).toContain('workspace_connectors');
    expect(routeRegistry.statements[0]).toContain('connector_macbook_air_test');
    expect(routeRegistry.statements[0]).toContain('/mcp');
    expect(routeRegistry.statements[0]).toContain('os-connector');
    expect(routeRegistry.statements[0]).toContain('"pathPrefix":"/"');
    expect(routeRegistry.statements[0]).toContain(
      'sites/platform/launcher/sha256-test/index.html',
    );
    expect(routeRegistry.statements[0]).toContain('\"status\":\"disabled\"');
    expect(routeRegistry.statements[0]).toContain(
      '"pathPrefix":"/configuration"',
    );
    expect(routeRegistry.statements[0]).toContain('"pathPrefix":"/tools"');
    expect(routeRegistry.statements[0]).toContain(
      '"pathPrefix":"/environments"',
    );
    expect(routeRegistry.statements[0]).toContain('"pathPrefix":"/secrets"');
    expect(routeRegistry.statements[0]).not.toContain(
      'cloudflare_tunnel_token_fixture',
    );
    expect(routeRegistry.statements[0]).not.toContain(
      'workspace.consuelohq.com',
    );
  });

  it('should report connector provisioning readiness when required bindings exist', async () => {
    const routeRegistry = createCapturedRouteRegistry();
    const connectorProvisioner = createCapturedWorkspaceConnectorProvisioner();
    const cases = [
      {
        name: 'both bindings',
        workspaceRouteRegistry: routeRegistry.binding,
        workspaceConnectorProvisioner: connectorProvisioner.provisioner,
        expected: true,
      },
      {
        name: 'missing route registry',
        workspaceRouteRegistry: undefined,
        workspaceConnectorProvisioner: connectorProvisioner.provisioner,
        expected: false,
      },
      {
        name: 'missing connector provisioner',
        workspaceRouteRegistry: routeRegistry.binding,
        workspaceConnectorProvisioner: undefined,
        expected: false,
      },
    ];

    for (const testCase of cases) {
      const handler = createOsDeviceAuthorityHandler({
        store: createMemoryDeviceGrantStore(),
        origin,
        now: () => Date.parse('2026-06-13T00:00:00.000Z'),
        workspaceRouteRegistry: testCase.workspaceRouteRegistry,
        workspaceConnectorProvisioner: testCase.workspaceConnectorProvisioner,
      });

      const response = await handler(new Request(`${origin}/health`));

      expect(response.status, testCase.name).toBe(200);
      await expect(response.json(), testCase.name).resolves.toMatchObject({
        ok: true,
        connector_provisioning_configured: testCase.expected,
      });
    }
  });

  it('should report managed cloud billing readiness only when both Stripe secrets exist', async () => {
    const cases = [
      { stripeSecretKey: undefined, stripeWebhookSecret: undefined, expected: false },
      { stripeSecretKey: 'sk_test', stripeWebhookSecret: undefined, expected: false },
      { stripeSecretKey: undefined, stripeWebhookSecret: 'whsec_test', expected: false },
      { stripeSecretKey: 'sk_test', stripeWebhookSecret: 'whsec_test', expected: true },
    ];
    for (const testCase of cases) {
      const handler = createOsDeviceAuthorityHandler({
        store: createMemoryDeviceGrantStore(),
        origin,
        now: () => Date.parse('2026-06-13T00:00:00.000Z'),
        stripeSecretKey: testCase.stripeSecretKey,
        stripeWebhookSecret: testCase.stripeWebhookSecret,
      });
      const response = await handler(new Request(`${origin}/health`));
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        managed_cloud_billing_configured: testCase.expected,
      });
    }
  });

  it('should return a terminal failure when workspace connector provisioning fails', async () => {
    const entryPoints = [
      'Google OAuth callback',
      'workspace-selection POST',
      'direct approval',
    ] as const;
    const leakedCredentials = [
      'header-bearer-credential-fixture',
      'standalone-bearer-credential-fixture',
      'api-token-credential-fixture',
    ];

    for (const entryPoint of entryPoints) {
      const store = createMemoryDeviceGrantStore();
      const routeRegistry = createCapturedRouteRegistry();
      const deviceKeyPair = generateWorkspaceDeviceKeyPair();
      const handler = createOsDeviceAuthorityHandler({
        store,
        installControlPlaneRepository: await createVerifiedCanonicalDirectory({
          workspaceId: 'workspace_macbook_air_test',
        }),
        origin,
        now: () => Date.parse('2026-06-13T00:00:00.000Z'),
        approvalAssertionSecret,
        googleOAuthClientId: 'test-google-client-id',
        googleOAuthClientSecret: 'test-google-client-secret',
        fetchImpl: googleFetch,
        workspaceRouteRegistry: routeRegistry.binding,
        workspaceConnectorProvisioner: async () => {
          throw new Error(
            [
              'controlled connector provisioning failure',
              'Authorization: Bearer header-bearer-credential-fixture',
              'Bearer standalone-bearer-credential-fixture',
              'CLOUDFLARE_API_TOKEN=api-token-credential-fixture',
            ].join('\n'),
          );
        },
      });
      const codeResponse = await handler(
        new Request(CONSUELO_DEVICE_CODE_URL, {
          method: 'POST',
          ...form({
            client_id: 'consuelo-os-installer',
            scope: 'workspace:read os:connector:register',
            ...(entryPoint === 'workspace-selection POST'
              ? {}
              : {
                  workspace_name: 'MacBook Air Test',
                  workspace_slug: 'macbook-air-test',
                  workspace_host: 'macbook-air-test.consuelohq.com',
                }),
            device_public_key_jwk: deviceKeyPair.publicKeyJwk,
            device_key_algorithm: 'Ed25519',
          }),
        }),
      );
      expect(codeResponse.status, entryPoint).toBe(200);
      const codeJson = (await codeResponse.json()) as Record<
        string,
        string | number
      >;

      let failureResponse: Response;
      if (entryPoint === 'Google OAuth callback') {
        const start = await handler(
          new Request(
            `${origin}/login/google/start?user_code=${String(codeJson.user_code).replace('-', '')}`,
          ),
        );
        const state = new URL(
          start.headers.get('location') ?? '',
        ).searchParams.get('state');
        failureResponse = await handler(
          new Request(
            `${origin}/login/google/callback?code=google-code&state=${encodeURIComponent(state ?? '')}`,
          ),
        );
      } else {
        const approve = await handler(
          new Request(`${origin}/login/device/approve`, {
            method: 'POST',
            headers: {
              'content-type': 'application/x-www-form-urlencoded',
              'x-consuelo-account-assertion': await authAssertion({
                accountId: 'account_google_123',
                authMethod: 'google',
                expiresAt: '2026-06-13T00:20:00.000Z',
              }),
            },
            body: new URLSearchParams({
              user_code: String(codeJson.user_code).replace('-', ''),
            }).toString(),
          }),
        );
        if (entryPoint === 'direct approval') {
          failureResponse = approve;
        } else {
          expect(approve.status, entryPoint).toBe(200);
          await expect(approve.json(), entryPoint).resolves.toMatchObject({
            status: 'workspace_required',
          });
          failureResponse = await handler(
            new Request(`${origin}/login/device/workspace`, {
              method: 'POST',
              ...form({
                client_id: 'consuelo-os-installer',
                device_code: String(codeJson.device_code),
                workspace_name: 'MacBook Air Test',
                workspace_slug: 'macbook-air-test',
                workspace_host: 'macbook-air-test.consuelohq.com',
                ...(await proofFields({
                  clientId: 'consuelo-os-installer',
                  deviceCode: String(codeJson.device_code),
                  deviceKeyPair,
                })),
              }),
            }),
          );
        }
      }

      expect(failureResponse.status, entryPoint).toBe(502);
      const failureContentType =
        failureResponse.headers.get('content-type') ?? '';
      let failureText: string;
      if (failureContentType.includes('application/json')) {
        const failureBody = (await failureResponse.json()) as Record<
          string,
          unknown
        >;
        expect(failureBody, entryPoint).toMatchObject({
          error: 'workspace_route_setup_failed',
        });
        failureText = JSON.stringify(failureBody);
      } else {
        failureText = await failureResponse.text();
        expect(failureText, entryPoint).toContain(
          'Workspace route setup failed',
        );
      }
      expect(failureText, entryPoint).toContain(
        'controlled connector provisioning failure',
      );
      for (const credential of leakedCredentials) {
        expect(failureText, entryPoint).not.toContain(credential);
      }

      const poll = async () =>
        handler(
          new Request(CONSUELO_OAUTH_ACCESS_TOKEN_URL, {
            method: 'POST',
            ...form({
              client_id: 'consuelo-os-installer',
              device_code: String(codeJson.device_code),
              grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
              ...(await proofFields({
                clientId: 'consuelo-os-installer',
                deviceCode: String(codeJson.device_code),
                deviceKeyPair,
              })),
            }),
          }),
        );

      for (let attempt = 0; attempt < 2; attempt += 1) {
        const response = await poll();
        const body = (await response.json()) as Record<string, unknown>;
        expect(response.status, `${entryPoint} poll ${attempt + 1}`).toBe(400);
        expect(body, `${entryPoint} poll ${attempt + 1}`).toMatchObject({
          error: 'workspace_route_setup_failed',
          error_description: expect.stringContaining(
            'controlled connector provisioning failure',
          ),
        });
        expect(body.error, entryPoint).not.toBe('authorization_pending');
        for (const credential of leakedCredentials) {
          expect(JSON.stringify(body), entryPoint).not.toContain(credential);
        }
      }

      const persisted = await store.byUserCode(String(codeJson.user_code));
      expect(persisted, entryPoint).toMatchObject({
        status: 'failed',
        failureCode: 'workspace_route_setup_failed',
        failureMessage: expect.stringContaining(
          'controlled connector provisioning failure',
        ),
      });
      expect(persisted, entryPoint).not.toHaveProperty('connectorToken');
      expect(persisted, entryPoint).not.toHaveProperty('cloudflareTunnelToken');
      expect(persisted, entryPoint).not.toHaveProperty('accessToken');
      expect(
        await store.listWorkspaceNodes('account_google_123'),
        entryPoint,
      ).toEqual([]);
      for (const credential of leakedCredentials) {
        expect(JSON.stringify(persisted), entryPoint).not.toContain(credential);
      }
      expect(routeRegistry.statements, entryPoint).toEqual([]);
    }
  });

  it('should fail closed when route registry is configured without connector provisioning', async () => {
    const routeRegistry = createCapturedRouteRegistry();
    const handler = createOsDeviceAuthorityHandler({
      store: createMemoryDeviceGrantStore(),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      approvalAssertionSecret,
      workspaceRouteRegistry: routeRegistry.binding,
    });
    const deviceKeyPair = generateWorkspaceDeviceKeyPair();
    const codeResponse = await handler(
      new Request(CONSUELO_DEVICE_CODE_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          scope: 'workspace:read os:connector:register',
          workspace_name: 'MacBook Air Test',
          workspace_slug: 'macbook-air-test',
          workspace_host: 'macbook-air-test.consuelohq.com',
          device_public_key_jwk: deviceKeyPair.publicKeyJwk,
          device_key_algorithm: 'Ed25519',
        }),
      }),
    );
    expect(codeResponse.status).toBe(200);
    const codeJson = (await codeResponse.json()) as Record<
      string,
      string | number
    >;

    const approve = await handler(
      new Request(`${origin}/login/device/approve`, {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-consuelo-account-assertion': await authAssertion({
            accountId: 'account_google_123',
            authMethod: 'google',
            expiresAt: '2026-06-13T00:20:00.000Z',
          }),
        },
        body: new URLSearchParams({
          user_code: String(codeJson.user_code).replace('-', ''),
        }).toString(),
      }),
    );

    expect(approve.status).toBe(502);
    await expect(approve.json()).resolves.toMatchObject({
      error: 'workspace_route_setup_failed',
      message: expect.stringContaining(
        'workspace connector provisioning is not configured',
      ),
    });
    expect(routeRegistry.statements).toEqual([]);
  });

  it('should reuse an existing canonical account workspace during later auth-first installs', async () => {
    const routeRegistry = createCapturedRouteRegistry();
    const connectorProvisioner = createCapturedWorkspaceConnectorProvisioner();
    const store = createMemoryDeviceGrantStore();
    const handler = createOsDeviceAuthorityHandler({
      store,
      installControlPlaneRepository: await createVerifiedCanonicalDirectory({
        workspaceId: 'workspace_macbook_air_test',
      }),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      googleOAuthClientId: 'test-google-client-id',
      googleOAuthClientSecret: 'test-google-client-secret',
      fetchImpl: googleFetch,
      workspaceRouteRegistry: routeRegistry.binding,
      workspaceConnectorProvisioner: connectorProvisioner.provisioner,
    });

    const firstKeyPair = generateWorkspaceDeviceKeyPair();
    const firstCodeResponse = await handler(
      new Request(CONSUELO_DEVICE_CODE_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          scope: 'workspace:read os:connector:register',
          device_public_key_jwk: firstKeyPair.publicKeyJwk,
          device_key_algorithm: 'Ed25519',
        }),
      }),
    );
    const firstCodeJson = (await firstCodeResponse.json()) as Record<
      string,
      string | number
    >;
    const firstStart = await handler(
      new Request(
        `${origin}/login/google/start?user_code=${String(firstCodeJson.user_code).replace('-', '')}`,
      ),
    );
    const firstState = new URL(
      firstStart.headers.get('location') ?? '',
    ).searchParams.get('state');
    await handler(
      new Request(
        `${origin}/login/google/callback?code=google-code&state=${encodeURIComponent(firstState ?? '')}`,
      ),
    );
    await handler(
      new Request(`${origin}/login/device/workspace`, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(firstCodeJson.device_code),
          workspace_name: 'MacBook Air Test',
          workspace_slug: 'macbook-air-test',
          workspace_host: 'macbook-air-test.consuelohq.com',
          ...(await proofFields({
            clientId: 'consuelo-os-installer',
            deviceCode: String(firstCodeJson.device_code),
            deviceKeyPair: firstKeyPair,
          })),
        }),
      }),
    );

    const secondKeyPair = generateWorkspaceDeviceKeyPair();
    const secondCodeResponse = await handler(
      new Request(CONSUELO_DEVICE_CODE_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          scope: 'workspace:read os:connector:register',
          device_public_key_jwk: secondKeyPair.publicKeyJwk,
          device_key_algorithm: 'Ed25519',
        }),
      }),
    );
    const secondCodeJson = (await secondCodeResponse.json()) as Record<
      string,
      string | number
    >;
    const secondStart = await handler(
      new Request(
        `${origin}/login/google/start?user_code=${String(secondCodeJson.user_code).replace('-', '')}`,
      ),
    );
    const secondState = new URL(
      secondStart.headers.get('location') ?? '',
    ).searchParams.get('state');
    const secondCallback = await handler(
      new Request(
        `${origin}/login/google/callback?code=google-code&state=${encodeURIComponent(secondState ?? '')}`,
      ),
    );
    expect(secondCallback.status).toBe(200);

    const approved = await handler(
      new Request(CONSUELO_OAUTH_ACCESS_TOKEN_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(secondCodeJson.device_code),
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
          ...(await proofFields({
            clientId: 'consuelo-os-installer',
            deviceCode: String(secondCodeJson.device_code),
            deviceKeyPair: secondKeyPair,
          })),
        }),
      }),
    );
    expect(approved.status).toBe(200);
    await expect(approved.json()).resolves.toMatchObject({
      workspace_slug: 'macbook-air-test',
      workspace_host: 'macbook-air-test.consuelohq.com',
      cloudflare_tunnel_token: expect.stringMatching(
        /^cloudflare_tunnel_token_fixture_/,
      ),
    });
  });
  it('should register the approved workspace host route dynamically during Google approval', async () => {
    const routeRegistry = createCapturedRouteRegistry();
    const connectorProvisioner = createCapturedWorkspaceConnectorProvisioner();
    const handler = createOsDeviceAuthorityHandler({
      store: createMemoryDeviceGrantStore(),
      installControlPlaneRepository: await createVerifiedCanonicalDirectory({
        workspaceId: 'workspace_macbook_air_test',
      }),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      googleOAuthClientId: 'test-google-client-id',
      googleOAuthClientSecret: 'test-google-client-secret',
      fetchImpl: googleFetch,
      workspaceRouteRegistry: routeRegistry.binding,
      workspaceConnectorProvisioner: connectorProvisioner.provisioner,
      defaultSiteSnapshot: {
        key: 'sites/platform/launcher/sha256-test/index.html',
        versionId: 'sha256-test',
      },
    });
    const deviceKeyPair = generateWorkspaceDeviceKeyPair();
    const codeResponse = await handler(
      new Request(CONSUELO_DEVICE_CODE_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          scope: 'workspace:read os:connector:register',
          workspace_name: 'MacBook Air Test',
          workspace_slug: 'macbook-air-test',
          workspace_host: 'macbook-air-test.consuelohq.com',
          device_public_key_jwk: deviceKeyPair.publicKeyJwk,
          device_key_algorithm: 'Ed25519',
        }),
      }),
    );
    expect(codeResponse.status).toBe(200);
    const codeJson = (await codeResponse.json()) as Record<
      string,
      string | number
    >;

    const start = await handler(
      new Request(
        `${origin}/login/google/start?user_code=${String(codeJson.user_code).replace('-', '')}`,
      ),
    );
    const state = new URL(start.headers.get('location') ?? '').searchParams.get(
      'state',
    );

    const callback = await handler(
      new Request(
        `${origin}/login/google/callback?code=google-code&state=${encodeURIComponent(state ?? '')}`,
      ),
    );
    expect(callback.status).toBe(200);

    expect(routeRegistry.statements).toHaveLength(1);
    const routeSql = routeRegistry.statements[0];
    expect(routeSql).toContain('macbook-air-test.consuelohq.com');
    expect(routeSql).toContain('workspace_macbook_air_test');
    expect(routeSql).toContain('site-snapshot');
    expect(routeSql).toContain('workspace_connectors');
    expect(routeSql).toContain('connector_macbook_air_test');
    expect(routeSql).toContain('/mcp');
    expect(routeSql).toContain('os-connector');
    expect(routeSql).not.toContain('cloudflare_tunnel_token_fixture');
    expect(routeSql).toContain(
      'sites/platform/launcher/sha256-test/index.html',
    );
    expect(routeSql).not.toContain('testing.consuelohq.com');
    expect(routeSql).not.toContain('mac-air-test.consuelohq.com');

    const approved = await handler(
      new Request(CONSUELO_OAUTH_ACCESS_TOKEN_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(codeJson.device_code),
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
          ...(await proofFields({
            clientId: 'consuelo-os-installer',
            deviceCode: String(codeJson.device_code),
            deviceKeyPair,
          })),
        }),
      }),
    );
    expect(approved.status).toBe(200);
    await expect(approved.json()).resolves.toMatchObject({
      workspace_slug: 'macbook-air-test',
      workspace_host: 'macbook-air-test.consuelohq.com',
      cloudflare_tunnel_token:
        'cloudflare_tunnel_token_fixture_connector-macbook-air-test',
    });
  });

  it('should approve a pending OS device when Google OAuth callback succeeds', async () => {
    const handler = createOsDeviceAuthorityHandler({
      ...successfulWorkspaceRouteSetup(),
      store: createMemoryDeviceGrantStore(),
      installControlPlaneRepository: await createVerifiedCanonicalDirectory(),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      googleOAuthClientId: 'test-google-client-id',
      googleOAuthClientSecret: 'test-google-client-secret',
      fetchImpl: googleFetch,
    });
    const { codeJson, deviceKeyPair } = await startGrant(handler);

    const start = await handler(
      new Request(
        `${origin}/login/google/start?user_code=${String(codeJson.user_code).replace('-', '')}`,
      ),
    );
    expect(start.status).toBe(302);
    const location = start.headers.get('location') ?? '';
    expect(location).toContain('https://accounts.google.com/o/oauth2/v2/auth');
    expect(location).toContain('client_id=test-google-client-id');
    expect(location).toContain(
      encodeURIComponent(`${origin}/login/google/callback`),
    );
    const state = new URL(location).searchParams.get('state');
    expect(state).toMatch(/^state_/);

    const callback = await handler(
      new Request(
        `${origin}/login/google/callback?code=google-code&state=${encodeURIComponent(state ?? '')}`,
      ),
    );
    expect(callback.status).toBe(200);
    await expect(callback.text()).resolves.toContain('Device authorized');

    const approved = await handler(
      new Request(CONSUELO_OAUTH_ACCESS_TOKEN_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(codeJson.device_code),
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
          ...(await proofFields({
            clientId: 'consuelo-os-installer',
            deviceCode: String(codeJson.device_code),
            deviceKeyPair,
          })),
        }),
      }),
    );
    expect(approved.status).toBe(200);
    await expect(approved.json()).resolves.toMatchObject({
      workspace_slug: 'testing',
      workspace_host: 'testing.consuelohq.com',
      device_public_key_bound: true,
    });
  });

  it('should hide the device code box when terminal-return pages are rendered', async () => {
    const handler = createOsDeviceAuthorityHandler({
      ...successfulWorkspaceRouteSetup(),
      store: createMemoryDeviceGrantStore(),
      installControlPlaneRepository: await createVerifiedCanonicalDirectory(),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      googleOAuthClientId: 'test-google-client-id',
      googleOAuthClientSecret: 'test-google-client-secret',
      fetchImpl: googleFetch,
    });
    const { codeJson } = await startGrant(handler);

    const start = await handler(
      new Request(
        `${origin}/login/google/start?user_code=${String(codeJson.user_code).replace('-', '')}`,
      ),
    );
    const state = new URL(start.headers.get('location') ?? '').searchParams.get(
      'state',
    );
    const callback = await handler(
      new Request(
        `${origin}/login/google/callback?code=google-code&state=${encodeURIComponent(state ?? '')}`,
      ),
    );
    const html = await callback.text();

    expect(html).toContain('Device authorized');
    expect(html).toContain('return to your terminal');
    expect(html).not.toContain('data-device-code');
    expect(html).not.toContain(String(codeJson.user_code));
  });

  it('should call the default global fetch with the Cloudflare global receiver', async () => {
    const originalFetch = globalThis.fetch;
    vi.stubGlobal(
      'fetch',
      async function (this: unknown, input: RequestInfo | URL) {
        expect(this).toBe(globalThis);
        const url =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.toString()
              : input.url;
        if (url === 'https://oauth2.googleapis.com/token') {
          return new Response(
            JSON.stringify({ id_token: 'verified-google-id-token' }),
            {
              status: 200,
              headers: { 'content-type': 'application/json' },
            },
          );
        }
        if (url.startsWith('https://oauth2.googleapis.com/tokeninfo')) {
          return new Response(
            JSON.stringify({
              aud: 'test-google-client-id',
              sub: 'google-sub-123',
              email: 'ko@example.com',
              email_verified: 'true',
            }),
            {
              status: 200,
              headers: { 'content-type': 'application/json' },
            },
          );
        }
        return originalFetch.call(globalThis, input);
      },
    );

    const handler = createOsDeviceAuthorityHandler({
      ...successfulWorkspaceRouteSetup(),
      store: createMemoryDeviceGrantStore(),
      installControlPlaneRepository: await createVerifiedCanonicalDirectory(),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      googleOAuthClientId: 'test-google-client-id',
      googleOAuthClientSecret: 'test-google-client-secret',
    });
    const { codeJson } = await startGrant(handler);
    const start = await handler(
      new Request(
        `${origin}/login/google/start?user_code=${String(codeJson.user_code).replace('-', '')}`,
      ),
    );
    const state = new URL(start.headers.get('location') ?? '').searchParams.get(
      'state',
    );

    const callback = await handler(
      new Request(
        `${origin}/login/google/callback?code=google-code&state=${encodeURIComponent(state ?? '')}`,
      ),
    );
    expect(callback.status).toBe(200);
    await expect(callback.text()).resolves.toContain('Device authorized');
  });

  it('should reject Google OAuth callback when state is unknown', async () => {
    const handler = createOsDeviceAuthorityHandler({
      store: createMemoryDeviceGrantStore(),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      googleOAuthClientId: 'test-google-client-id',
      googleOAuthClientSecret: 'test-google-client-secret',
      fetchImpl: googleFetch,
    });
    const { codeJson, deviceKeyPair } = await startGrant(handler);

    const callback = await handler(
      new Request(
        `${origin}/login/google/callback?code=google-code&state=unknown-state`,
      ),
    );
    expect(callback.status).toBe(400);
    await expect(callback.text()).resolves.toContain(
      'Google approval session was not found.',
    );

    const stillPending = await handler(
      new Request(CONSUELO_OAUTH_ACCESS_TOKEN_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(codeJson.device_code),
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
          ...(await proofFields({
            clientId: 'consuelo-os-installer',
            deviceCode: String(codeJson.device_code),
            deviceKeyPair,
          })),
        }),
      }),
    );
    expect(stillPending.status).toBe(400);
    await expect(stillPending.json()).resolves.toMatchObject({
      error: 'authorization_pending',
    });
  });

  it('should keep the device grant pending when Google token exchange fails', async () => {
    const handler = createOsDeviceAuthorityHandler({
      store: createMemoryDeviceGrantStore(),
      origin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
      googleOAuthClientId: ' test-google-client-id ',
      googleOAuthClientSecret: ' test-google-client-secret ',
      fetchImpl: failingGoogleTokenFetch,
    });
    const { codeJson, deviceKeyPair } = await startGrant(handler);

    const start = await handler(
      new Request(
        `${origin}/login/google/start?user_code=${String(codeJson.user_code).replace('-', '')}`,
      ),
    );
    expect(start.status).toBe(302);
    const state = new URL(start.headers.get('location') ?? '').searchParams.get(
      'state',
    );
    expect(start.headers.get('location')).toContain(
      'client_id=test-google-client-id',
    );

    const callback = await handler(
      new Request(
        `${origin}/login/google/callback?code=google-code&state=${encodeURIComponent(state ?? '')}`,
      ),
    );
    expect(callback.status).toBe(502);
    await expect(callback.text()).resolves.toContain(
      'Google approval failed during token exchange (invalid_client)',
    );

    const stillPending = await handler(
      new Request(CONSUELO_OAUTH_ACCESS_TOKEN_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(codeJson.device_code),
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
          ...(await proofFields({
            clientId: 'consuelo-os-installer',
            deviceCode: String(codeJson.device_code),
            deviceKeyPair,
          })),
        }),
      }),
    );
    expect(stillPending.status).toBe(400);
    await expect(stillPending.json()).resolves.toMatchObject({
      error: 'authorization_pending',
    });
  });

  it('should render the Google approval link with the configured origin when viewing the device page', async () => {
    const customOrigin = 'https://preview-os.consuelohq.com';
    const handler = createOsDeviceAuthorityHandler({
      store: createMemoryDeviceGrantStore(),
      origin: customOrigin,
      now: () => Date.parse('2026-06-13T00:00:00.000Z'),
    });

    const response = await handler(
      new Request(`${customOrigin}/login/device?user_code=ABCD1234`),
    );
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain(
      `${customOrigin}/login/google/start?user_code=ABCD1234`,
    );
  });

  it('serves hardened GitHub-shaped device auth endpoints on os.consuelohq.com', async () => {
    let currentMs = Date.parse('2026-06-13T00:00:00.000Z');
    const workspaceEdgeSigningMasterSecret = 'test-workspace-edge-signing-master';
    const handler = createOsDeviceAuthorityHandler({
      ...successfulWorkspaceRouteSetup(),
      store: createMemoryDeviceGrantStore(),
      origin,
      now: () => currentMs,
      approvalAssertionSecret,
      workspaceEdgeInternalSigningSecret: workspaceEdgeSigningMasterSecret,
    });

    const { codeJson, deviceKeyPair } = await startGrant(handler);
    expect(codeJson.device_code).toMatch(/^dev_/);
    expect(codeJson.user_code).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(codeJson.verification_uri).toBe(CONSUELO_DEVICE_VERIFICATION_URL);
    expect(codeJson.verification_uri_complete).toContain(
      'https://os.consuelohq.com/login/device?user_code=',
    );
    expect(codeJson.expires_in).toBe(900);
    expect(codeJson.interval).toBe(5);

    const pending = await handler(
      new Request(CONSUELO_OAUTH_ACCESS_TOKEN_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(codeJson.device_code),
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
          ...(await proofFields({
            clientId: 'consuelo-os-installer',
            deviceCode: String(codeJson.device_code),
            deviceKeyPair,
          })),
        }),
      }),
    );
    expect(pending.status).toBe(400);
    await expect(pending.json()).resolves.toMatchObject({
      error: 'authorization_pending',
      interval: 5,
    });

    const page = await handler(
      new Request(String(codeJson.verification_uri_complete)),
    );
    expect(page.status).toBe(200);
    await expect(page.text()).resolves.toContain('Sign in to Consuelo OS');

    const forgedApprove = await handler(
      new Request(`${origin}/login/device/approve`, {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-consuelo-account-id': 'account_google_123',
          'x-consuelo-account-auth-method': 'google',
        },
        body: new URLSearchParams({
          user_code: String(codeJson.user_code).replace('-', ''),
        }).toString(),
      }),
    );
    expect(forgedApprove.status).toBe(401);
    await expect(forgedApprove.json()).resolves.toMatchObject({
      error: 'account_session_required',
    });

    currentMs += 6000;
    const stillPending = await handler(
      new Request(CONSUELO_OAUTH_ACCESS_TOKEN_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(codeJson.device_code),
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
          ...(await proofFields({
            clientId: 'consuelo-os-installer',
            deviceCode: String(codeJson.device_code),
            deviceKeyPair,
          })),
        }),
      }),
    );
    expect(stillPending.status).toBe(400);
    await expect(stillPending.json()).resolves.toMatchObject({
      error: 'authorization_pending',
    });

    const approve = await handler(
      new Request(`${origin}/login/device/approve`, {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-consuelo-account-assertion': await authAssertion({
            accountId: 'account_google_123',
            authMethod: 'google',
            expiresAt: '2026-06-13T00:20:00.000Z',
          }),
        },
        body: new URLSearchParams({
          user_code: String(codeJson.user_code).replace('-', ''),
        }).toString(),
      }),
    );
    expect(approve.status).toBe(200);
    await expect(approve.json()).resolves.toMatchObject({
      status: 'approved',
      account_id: 'account_google_123',
      account_auth_method: 'google',
      device_public_key_bound: true,
    });

    currentMs += 6000;
    const missingProof = await handler(
      new Request(CONSUELO_OAUTH_ACCESS_TOKEN_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(codeJson.device_code),
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
        }),
      }),
    );
    expect(missingProof.status).toBe(400);
    await expect(missingProof.json()).resolves.toMatchObject({
      error: 'invalid_device_public_key_proof',
    });

    const approved = await handler(
      new Request(CONSUELO_OAUTH_ACCESS_TOKEN_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(codeJson.device_code),
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
          ...(await proofFields({
            clientId: 'consuelo-os-installer',
            deviceCode: String(codeJson.device_code),
            deviceKeyPair,
          })),
        }),
      }),
    );
    expect(approved.status).toBe(200);
    const approvedJson = (await approved.json()) as Record<
      string,
      string | boolean
    >;
    expect(approvedJson.workspace_slug).toBe('testing');
    expect(approvedJson.workspace_host).toBe('testing.consuelohq.com');
    expect(approvedJson.connector_id).toBe('connector_testing');
    expect(approvedJson.edge_request_signing_secret).toBe(
      deriveWorkspaceEdgeNodeSecret({
        masterSecret: workspaceEdgeSigningMasterSecret,
        workspaceId: String(approvedJson.workspace_id),
        nodeId: String(approvedJson.node_id),
        connectorId: 'connector_testing',
      }),
    );
    expect(approvedJson.edge_request_signing_secret).not.toContain(
      workspaceEdgeSigningMasterSecret,
    );
    expect(approvedJson.connector_bootstrap_token).toMatch(/^cbt_/);
    expect(approvedJson.access_token).toMatch(/^osat_/);
    expect(approvedJson.device_public_key_thumbprint).toMatch(/^dpk_/);
    expect(approvedJson.device_public_key_bound).toBe(true);
    expect(JSON.stringify(approvedJson)).not.toMatch(
      /password|username|basic_auth/i,
    );
  });

  it('ignores a pre-auth workspace UUID and preserves the authenticated workspace UUID end to end', async () => {
    let currentMs = Date.parse('2026-06-13T00:00:00.000Z');
    const workspaceId = '1a99791c-b697-4877-8640-90e31d2b29ff';
    const accountId = 'account_google_123';
    const store = createMemoryDeviceGrantStore();
    await store.putAccountWorkspace({
      accountId,
      workspaceId,
      workspaceSlug: 'testing',
      workspaceHost: 'testing.consuelohq.com',
      updatedAt: currentMs,
    });
    const routeRegistry = createCapturedRouteRegistry();
    const connectorProvisioner = createCapturedWorkspaceConnectorProvisioner();
    const handler = createOsDeviceAuthorityHandler({
      store,
      origin,
      now: () => currentMs,
      approvalAssertionSecret,
      workspaceRouteRegistry: routeRegistry.binding,
      workspaceConnectorProvisioner: connectorProvisioner.provisioner,
    });
    const { codeJson, deviceKeyPair } = await startGrant(handler);

    const approve = await handler(
      new Request(`${origin}/login/device/approve`, {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'x-consuelo-account-assertion': await authAssertion({
            accountId,
            authMethod: 'google',
            expiresAt: '2026-06-13T00:20:00.000Z',
          }),
        },
        body: new URLSearchParams({
          user_code: String(codeJson.user_code).replace('-', ''),
        }).toString(),
      }),
    );
    expect(approve.status).toBe(200);

    currentMs += 6000;
    const approved = await handler(
      new Request(CONSUELO_OAUTH_ACCESS_TOKEN_URL, {
        method: 'POST',
        ...form({
          client_id: 'consuelo-os-installer',
          device_code: String(codeJson.device_code),
          grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
          ...(await proofFields({
            clientId: 'consuelo-os-installer',
            deviceCode: String(codeJson.device_code),
            deviceKeyPair,
          })),
        }),
      }),
    );
    expect(approved.status).toBe(200);
    await expect(approved.json()).resolves.toMatchObject({
      workspace_id: workspaceId,
      workspace_slug: 'testing',
      workspace_host: 'testing.consuelohq.com',
    });
    expect(connectorProvisioner.calls).toEqual([
      expect.objectContaining({ workspaceId }),
    ]);
    expect(routeRegistry.statements.join('\n')).toContain(workspaceId);
    await expect(store.listWorkspaceNodes(accountId)).resolves.toEqual([
      expect.objectContaining({ workspaceId }),
    ]);
    await expect(store.byAccountWorkspace(accountId)).resolves.toMatchObject({
      workspaceId,
    });
  });
});


describe('device authority deferred bookkeeping contract', () => {
  it('only exposes defer when Durable Object waitUntil is available', () => {
    const worker = readFileSync(resolve(import.meta.dirname, '../cloudflare/os-device-authority/src/worker.ts'), 'utf8');
    expect(worker).toContain('defer: state.waitUntil');
    expect(worker).not.toContain('else void promise.catch');
  });
});
