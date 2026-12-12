#!/usr/bin/env bun

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';

import {
  findManifestEntry,
  getPackageRoot,
} from './lib/manifest';
import { validateManifestGuardrails } from './lib/local-guardrails';
import {
  assessDangerousMaterial,
  dangerousMaterialError,
} from './lib/dangerous-material-policy';
import {
  claimSteeringGuardDecision,
  ensureRuntimePaths,
  getRuntimePaths,
  recordExecutionFinished,
  recordExecutionStarted,
} from './lib/runtime-state';
import {
  acquireSitePageLease,
  getSitesPaths,
  materializeSites,
  prepareSitePagePatch,
  publishSitePage,
  releaseSitePageLease,
  sitePageLeaseStatus,
} from './lib/sites';
import type { SitePageKind } from './lib/sites';
import { readArtifactCatalog } from './lib/artifacts';
import { loadOsConfig, readLocalNodeIdentity } from './lib/install-state';
import { runConfigurationOverlayCommand } from './lib/settings-overlay-command';
import { readSteeringSnapshot } from './lib/steering-snapshot-cache';
import { recordToolTraceSafely } from './lib/trace-persistence';
import type { McpNodeRoutingContext } from './lib/mcp-node-routing';
import type { CallInput, CallOutput, SkillContext } from './lib/types';

function writeStdout(value: string): void {
  process.stdout.write(value);
}

function writeStderr(value: string): void {
  process.stderr.write(`${value}\n`);
}

function safeJson(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

// Human-facing steering is not a transport payload. Keep the original structured
// runtime identity authoritative, but avoid JSON punctuation in its display.
// Only unambiguous single-line scalars may omit quotes; delimiters, fences and
// control characters remain JSON-escaped to prevent steering injection.
export function formatSteeringRuntimeIdentity(value: unknown): string {
  const render = (item: unknown, depth: number): string => {
    const pad = '  '.repeat(depth);
    if (item === null) return 'null';
    if (typeof item === 'string') {
      const safePlainScalar = item.length > 0
        && item.trim() === item
        && /^[A-Za-z0-9_./:@~ -]+$/.test(item)
        && !/^(?:true|false|null|undefined)$/i.test(item)
        && !/^-?\d+(?:\.\d+)?$/.test(item);
      return safePlainScalar
        ? item
        : JSON.stringify(item).replaceAll('`', '\\u0060').replaceAll('<', '\\u003c');
    }
    if (typeof item === 'number' || typeof item === 'boolean') {
      return JSON.stringify(item);
    }
    if (Array.isArray(item)) {
      if (item.length === 0) return '[]';
      return `[\n${item.map((entry, i) =>
        `${'  '.repeat(depth + 1)}${render(entry, depth + 1)}${i < item.length - 1 ? ',' : ''}`
      ).join('\n')}\n${pad}]`;
    }
    if (typeof item === 'object') {
      const fields = Object.entries(item as Record<string, unknown>);
      if (fields.length === 0) return '{}';
      return `{\n${fields.map(([name, entry], i) => {
        const key = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)
          ? name
          : JSON.stringify(name);
        return `${'  '.repeat(depth + 1)}${key}: ${render(entry, depth + 1)}${i < fields.length - 1 ? ',' : ''}`;
      }).join('\n')}\n${pad}}`;
    }
    return 'null';
  };
  return render(value, 0);
}

function readIfExists(filePath: string): string {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
}

function visibleSteeringDir(): string {
  const userHome = process.env.CONSUELO_USER_HOME?.trim() || os.homedir();
  return path.join(userHome, 'Consuelo', 'Steering');
}

function createTraceId(): string {
  return `trc_${randomUUID().replaceAll('-', '').slice(0, 12)}`;
}

function envPresence(nodeRouting?: McpNodeRoutingContext): Record<string, unknown> {
  const graphqlUrl = process.env.CONSUELO_GRAPHQL_URL;
  const paths = getRuntimePaths();
  const config = loadOsConfig(paths.home);
  const localNode = readLocalNodeIdentity(paths.home);
  const trustedNodeRouting = nodeRouting &&
    (!config?.workspace?.id || nodeRouting.workspaceId === config.workspace.id) &&
    (!localNode?.nodeId || nodeRouting.currentNodeId === localNode.nodeId)
    ? nodeRouting
    : undefined;
  const workspace = config?.workspace
    ? {
        id: config.workspace.id,
        slug: config.workspace.slug,
        host: config.workspace.host,
      }
    : trustedNodeRouting?.workspaceId
      ? { id: trustedNodeRouting.workspaceId }
      : process.env.CONSUELO_WORKSPACE_ID
      ? { id: process.env.CONSUELO_WORKSPACE_ID }
      : null;
  return {
    workspace,
    node: localNode
      ? {
          id: localNode.nodeId,
          name: localNode.nodeName,
          ...(localNode.nodeRole ? { role: localNode.nodeRole } : {}),
        }
      : null,
    ...(trustedNodeRouting
      ? {
          routing: {
            currentNodeId: trustedNodeRouting.currentNodeId,
            defaultNodeId: trustedNodeRouting.defaultNodeId ?? null,
            routeSource: trustedNodeRouting.routeSource,
            offlineNodeCount: trustedNodeRouting.nodes.filter(
              (node) => node.presence === 'offline',
            ).length,
            availableNodes: trustedNodeRouting.nodes
              .filter((node) => node.presence !== 'offline')
              .map((node) => ({
                nodeId: node.nodeId,
                displayName: node.displayName,
                ...(node.role ? { role: node.role } : {}),
                ...(node.platform ? { platform: node.platform } : {}),
                ...(node.channel ? { channel: node.channel } : {}),
                ...(node.osVersion ? { osVersion: node.osVersion } : {}),
                ...(node.mcpProtocolVersion
                  ? { mcpProtocolVersion: node.mcpProtocolVersion }
                  : {}),
                ...(node.readiness ? { readiness: node.readiness } : {}),
                ...(node.compatibility ? { compatibility: node.compatibility } : {}),
                ...(node.presence ? { presence: node.presence } : {}),
                ...(node.state ? { state: node.state } : {}),
              })),
          },
        }
      : {}),
    graphqlUrlHost: graphqlUrl ? new URL(graphqlUrl).host : null,
    hasGraphqlApiKey: Boolean(process.env.CONSUELO_INTERNAL_GRAPHQL_API_KEY),
    consueloHome: paths.home,
    sqlitePath: paths.dbPath,
    artifactStorage: 'local',
  };
}

export type SitesCommandResult = {
  ok: boolean;
  command: string;
  home: string;
  sitesDir: string;
  indexPath: string;
  artifactsIndexPath: string;
  artifactsDataPath: string;
  tracesIndexPath: string;
  diffsIndexPath: string;
  docsIndexPath: string;
  configurationIndexPath: string;
  toolsIndexPath: string;
  nodesIndexPath: string;
  environmentsIndexPath: string;
  secretsIndexPath: string;
  url: string;
  artifacts: number;
  generatedAt: string | null;
  indexExists: boolean;
  artifactsIndexExists: boolean;
  artifactsDataExists: boolean;
  tracesIndexExists: boolean;
  diffsIndexExists: boolean;
  docsIndexExists: boolean;
  configurationIndexExists: boolean;
  toolsIndexExists: boolean;
  nodesIndexExists: boolean;
  environmentsIndexExists: boolean;
  secretsIndexExists: boolean;
  message: string;
  pagesDir?: string;
  pagesRegistryPath?: string;
  pageId?: string;
  pagePath?: string;
  sectionId?: string;
  agentId?: string | null;
  leaseAction?: 'acquire' | 'release' | 'status';
  leasesPath?: string;
  leases?: unknown[];
  rebased?: boolean;
  stagedTarget?: string;
  contentPath?: string;
  pageTitle?: string;
  pageKind?: SitePageKind;
  currentVersionId?: string | null;
  publishedVersionId?: string | null;
  requiredBaseVersion?: string | null;
  versionCount?: number;
  currentPath?: string;
  versionPath?: string;
  renderTemplate?: ReaderSiteTemplate;
  inputPath?: string;
  outputPath?: string;
  rendered?: boolean;
  rendererStdout?: string;
  actions?: Array<{ type: string; path: string; status: string; message: string }>;
  error?: { code: string; message: string };
};

export type RunSitesCommandOptions = {
  home?: string;
  openUrl?: boolean;
};

function hasFlag(args: readonly string[], flag: string): boolean {
  return args.includes(flag);
}

function readFlagValue(args: readonly string[], flag: string): string | null {
  const index = args.indexOf(flag);
  if (index === -1) return null;
  const value = args[index + 1];
  return value && !value.startsWith('-') ? value : null;
}

type ReaderSiteTemplate = 'spec' | 'plan' | 'guide';

function sitePageKind(value: string | null): SitePageKind {
  const kind = value ?? 'uncategorized';
  if (['spec', 'plan', 'guide', 'trace', 'diff', 'artifact', 'uncategorized'].includes(kind)) return kind as SitePageKind;
  throw new Error(`Unsupported Sites page kind: ${kind}`);
}

function readerSiteTemplate(value: string | null): ReaderSiteTemplate | null {
  if (value === 'spec' || value === 'plan' || value === 'guide') return value;
  return null;
}

function repoRootFromOsPackage(): string {
  return path.resolve(getPackageRoot(), '..', '..');
}

function textFromBytes(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return Buffer.from(value as Uint8Array).toString('utf8');
}

function renderReaderContent(template: ReaderSiteTemplate, input: string, output: string): { ok: boolean; stdout: string; error?: string } {
  const repoRoot = repoRootFromOsPackage();
  const renderProcess = Bun.spawnSync(['bun', 'run', 'artifact:render', '--', '--template', template, '--input', input, '--out', output], { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
  const stdout = textFromBytes(renderProcess.stdout).trim();
  const stderr = textFromBytes(renderProcess.stderr).trim();
  return { ok: renderProcess.exitCode === 0 && fs.existsSync(output), stdout, error: stderr || stdout || `artifact:render exited with ${renderProcess.exitCode}` };
}

function firstSitesSubcommand(args: readonly string[]): string {
  return args.find((arg) => !arg.startsWith('-')) ?? 'status';
}

function runtimePathsForHome(home?: string): { home: string; dbPath: string } {
  if (home) return { home, dbPath: path.join(home, 'consuelo.db') };
  const paths = getRuntimePaths();
  return { home: paths.home, dbPath: paths.dbPath };
}

function workspaceHostForSites(home: string): string | null {
  const config = loadOsConfig(home);
  return config?.workspace?.host ?? config?.security?.gateway?.workspaceHost ?? null;
}

function sitesStatusResult(command: string, home: string, dbPath: string): SitesCommandResult {
  const sitesPaths = getSitesPaths(home);
  const currentData = readArtifactCatalog(home);
  const artifacts = currentData.entries.length;
  return {
    ok: true,
    command,
    home,
    sitesDir: sitesPaths.sitesDir,
    indexPath: sitesPaths.indexPath,
    pagesDir: sitesPaths.pagesDir,
    pagesRegistryPath: sitesPaths.pagesRegistryPath,
    artifactsIndexPath: sitesPaths.artifactsIndexPath,
    artifactsDataPath: sitesPaths.artifactsDataPath,
    tracesIndexPath: sitesPaths.tracesIndexPath,
    diffsIndexPath: sitesPaths.diffsIndexPath,
    docsIndexPath: sitesPaths.docsIndexPath,
    configurationIndexPath: sitesPaths.configurationIndexPath,
    toolsIndexPath: sitesPaths.toolsIndexPath,
    nodesIndexPath: sitesPaths.nodesIndexPath,
    environmentsIndexPath: sitesPaths.environmentsIndexPath,
    secretsIndexPath: sitesPaths.secretsIndexPath,
    url: pathToFileURL(sitesPaths.indexPath).href,
    artifacts,
    generatedAt: currentData.updatedAt,
    indexExists: fs.existsSync(sitesPaths.indexPath),
    artifactsIndexExists: fs.existsSync(sitesPaths.artifactsIndexPath),
    artifactsDataExists: fs.existsSync(sitesPaths.artifactsDataPath),
    tracesIndexExists: fs.existsSync(sitesPaths.tracesIndexPath),
    diffsIndexExists: fs.existsSync(sitesPaths.diffsIndexPath),
    docsIndexExists: fs.existsSync(sitesPaths.docsIndexPath),
    configurationIndexExists: fs.existsSync(sitesPaths.configurationIndexPath),
    toolsIndexExists: fs.existsSync(sitesPaths.toolsIndexPath),
    nodesIndexExists: fs.existsSync(sitesPaths.nodesIndexPath),
    environmentsIndexExists: fs.existsSync(sitesPaths.environmentsIndexPath),
    secretsIndexExists: fs.existsSync(sitesPaths.secretsIndexPath),
    message: `Sites index: ${sitesPaths.indexPath}`,
  };
}

export async function runSitesCommand(
  args: readonly string[],
  options: RunSitesCommandOptions = {},
): Promise<SitesCommandResult> {
  const command = firstSitesSubcommand(args);
  const paths = runtimePathsForHome(options.home);

  if (command === 'path') return sitesStatusResult(command, paths.home, paths.dbPath);
  if (command === 'status') return sitesStatusResult(command, paths.home, paths.dbPath);

  if (command === 'refresh') {
    const result = materializeSites({
      home: paths.home,
      dbPath: paths.dbPath,
      dryRun: hasFlag(args, '--dry-run'),
      workspaceHost: workspaceHostForSites(paths.home),
    });
    return {
      ...sitesStatusResult(command, paths.home, paths.dbPath),
      artifacts: result.data.entries.length,
      generatedAt: result.data.updatedAt,
      actions: result.actions,
      message: `Sites refreshed: ${result.indexPath}`,
    };
  }

  if (command === 'render') {
    const templateValue = readFlagValue(args, '--template');
    const template = readerSiteTemplate(templateValue);
    const input = readFlagValue(args, '--input');
    const output = readFlagValue(args, '--out');
    const status = sitesStatusResult(command, paths.home, paths.dbPath);
    if (!template || !input || !output) {
      return {
        ...status,
        ok: false,
        renderTemplate: template ?? undefined,
        inputPath: input ?? undefined,
        outputPath: output ?? undefined,
        rendered: false,
        error: { code: 'INVALID_SITES_RENDER_ARGS', message: 'sites render requires --template <spec|plan|guide>, --input, and --out' },
        message: 'Invalid Sites render arguments.',
      };
    }

    const repoRoot = repoRootFromOsPackage();
    const renderProcess = Bun.spawnSync([
      'bun',
      'run',
      'artifact:render',
      '--',
      '--template',
      template,
      '--input',
      input,
      '--out',
      output,
    ], { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
    const stdout = textFromBytes(renderProcess.stdout).trim();
    const stderr = textFromBytes(renderProcess.stderr).trim();
    const rendered = fs.existsSync(output);
    const ok = renderProcess.exitCode === 0 && rendered;
    return {
      ...status,
      ok,
      pageKind: template,
      renderTemplate: template,
      inputPath: input,
      outputPath: output,
      rendered,
      rendererStdout: stdout || undefined,
      message: ok ? `Sites reader page rendered: ${output}` : 'Sites reader render failed.',
      error: ok ? undefined : { code: 'SITES_RENDER_FAILED', message: stderr || stdout || `artifact:render exited with ${renderProcess.exitCode}` },
    };
  }


  if (command === 'patch') {
    const pagePath = readFlagValue(args, '--page') ?? readFlagValue(args, '--path');
    const sectionId = readFlagValue(args, '--section');
    const input = readFlagValue(args, '--input');
    const agentId = readFlagValue(args, '--agent');
    const status = sitesStatusResult(command, paths.home, paths.dbPath);
    if (!pagePath || !sectionId || !input) return { ...status, ok: false, error: { code: 'INVALID_SITES_PATCH_ARGS', message: 'sites patch requires --page, --section, and --input' }, message: 'Invalid Sites patch arguments.' };
    const prepared = prepareSitePagePatch({ home: paths.home, pagePath, sectionId, input, baseVersion: readFlagValue(args, '--base-version') ?? readFlagValue(args, '--base-revision'), forcePublish: hasFlag(args, '--force-publish'), agentId });
    if (!prepared.ok) return { ...status, ok: false, pageId: prepared.pageId, pagePath: prepared.path, sectionId: prepared.sectionId, currentVersionId: prepared.currentVersionId, requiredBaseVersion: prepared.currentVersionId, rebased: prepared.rebased, error: prepared.error, message: prepared.message };
    const template = readerSiteTemplate(prepared.kind);
    let renderResult: { ok: boolean; stdout: string; error?: string } | null = null;
    if (template) {
      renderResult = renderReaderContent(template, prepared.contentPath, path.join(prepared.stagedTarget, 'index.html'));
      if (!renderResult.ok) return { ...status, ok: false, pageId: prepared.pageId, pagePath: prepared.path, pageKind: prepared.kind ?? undefined, sectionId: prepared.sectionId, currentVersionId: prepared.currentVersionId, requiredBaseVersion: prepared.currentVersionId, rebased: prepared.rebased, stagedTarget: prepared.stagedTarget, contentPath: prepared.contentPath, rendered: false, error: { code: 'SITES_PATCH_RENDER_FAILED', message: renderResult.error ?? 'artifact:render failed' }, message: 'Sites patch render failed.' };
    }
    const result = publishSitePage({ home: paths.home, dbPath: paths.dbPath, target: prepared.stagedTarget, pagePath, title: prepared.title ?? prepared.pageId, kind: prepared.kind ?? 'uncategorized', baseVersion: prepared.currentVersionId, forcePublish: hasFlag(args, '--force-publish'), agentId, changedSectionIds: [prepared.sectionId] });
    return { ...status, ok: result.ok, pageId: result.pageId, pagePath: result.path, pageTitle: result.title, pageKind: result.kind, sectionId: prepared.sectionId, currentVersionId: result.currentVersionId, publishedVersionId: result.publishedVersionId, requiredBaseVersion: result.requiredBaseVersion, versionCount: result.versionCount, currentPath: result.currentPath, versionPath: result.versionPath, rebased: prepared.rebased, stagedTarget: prepared.stagedTarget, contentPath: prepared.contentPath, rendered: renderResult ? renderResult.ok : undefined, rendererStdout: renderResult?.stdout || undefined, message: result.ok ? `Sites section patched: ${prepared.path}#${prepared.sectionId}` : result.message, error: result.error };
  }

  if (command === 'lease') {
    const action = args.find((arg, index) => index > 0 && !arg.startsWith('-')) ?? 'status';
    const pagePath = readFlagValue(args, '--page') ?? readFlagValue(args, '--path');
    const sectionId = readFlagValue(args, '--section');
    const agentId = readFlagValue(args, '--agent');
    const status = sitesStatusResult(command, paths.home, paths.dbPath);
    if (action === 'status') {
      const result = sitePageLeaseStatus({ home: paths.home, pagePath, sectionId });
      return { ...status, ok: result.ok, pageId: result.pageId, sectionId: result.sectionId ?? undefined, agentId: result.agentId, leaseAction: result.leaseAction, leasesPath: result.leasesPath, leases: result.leases, message: result.message, error: result.error };
    }
    if (!pagePath || !sectionId) return { ...status, ok: false, error: { code: 'INVALID_SITES_LEASE_ARGS', message: 'sites lease requires --page and --section for acquire/release' }, message: 'Invalid Sites lease arguments.' };
    if (action === 'acquire') {
      if (!agentId) return { ...status, ok: false, pageId: pagePath, sectionId, error: { code: 'INVALID_SITES_LEASE_ARGS', message: 'sites lease acquire requires --agent' }, message: 'Invalid Sites lease arguments.' };
      const ttl = Number(readFlagValue(args, '--ttl-minutes') ?? '45');
      const result = acquireSitePageLease({ home: paths.home, pagePath, sectionId, agentId, ttlMinutes: Number.isFinite(ttl) ? ttl : 45 });
      return { ...status, ok: result.ok, pageId: result.pageId, sectionId: result.sectionId ?? undefined, agentId: result.agentId, leaseAction: result.leaseAction, leasesPath: result.leasesPath, leases: result.leases, message: result.message, error: result.error };
    }
    if (action === 'release') {
      const result = releaseSitePageLease({ home: paths.home, pagePath, sectionId, agentId, force: hasFlag(args, '--force-publish') });
      return { ...status, ok: result.ok, pageId: result.pageId, sectionId: result.sectionId ?? undefined, agentId: result.agentId, leaseAction: result.leaseAction, leasesPath: result.leasesPath, leases: result.leases, message: result.message, error: result.error };
    }
    return { ...status, ok: false, error: { code: 'INVALID_SITES_LEASE_ACTION', message: `Unsupported sites lease action: ${action}` }, message: 'Invalid Sites lease action.' };
  }

  if (command === 'publish') {
    const target = readFlagValue(args, '--target');
    const pagePath = readFlagValue(args, '--path');
    const title = readFlagValue(args, '--title') ?? readFlagValue(args, '--name');
    if (!target || !pagePath || !title) {
      return {
        ...sitesStatusResult(command, paths.home, paths.dbPath),
        ok: false,
        error: { code: 'INVALID_SITES_PUBLISH_ARGS', message: 'sites publish requires --target, --path, and --title or --name' },
        message: 'Invalid Sites publish arguments.',
      };
    }
    let kind: SitePageKind;
    try {
      kind = sitePageKind(readFlagValue(args, '--kind'));
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        ...sitesStatusResult(command, paths.home, paths.dbPath),
        ok: false,
        error: { code: 'INVALID_SITES_PUBLISH_KIND', message },
        message: 'Invalid Sites publish arguments.',
      };
    }
    const result = publishSitePage({
      home: paths.home,
      dbPath: paths.dbPath,
      target,
      pagePath,
      title,
      kind,
      baseVersion: readFlagValue(args, '--base-version') ?? readFlagValue(args, '--base-revision'),
      forcePublish: hasFlag(args, '--force-publish'),
      dryRun: hasFlag(args, '--dry-run'),
      agentId: readFlagValue(args, '--agent'),
      traceId: readFlagValue(args, '--trace'),
      changedSectionIds: (readFlagValue(args, '--sections') ?? '')
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
    });
    return {
      ...sitesStatusResult(command, paths.home, paths.dbPath),
      ok: result.ok,
      pageId: result.pageId,
      pagePath: result.path,
      pageTitle: result.title,
      pageKind: result.kind,
      currentVersionId: result.currentVersionId,
      publishedVersionId: result.publishedVersionId,
      requiredBaseVersion: result.requiredBaseVersion,
      versionCount: result.versionCount,
      pagesRegistryPath: result.registryPath,
      currentPath: result.currentPath,
      versionPath: result.versionPath,
      message: result.message,
      error: result.error,
    };
  }

  if (command === 'open') {
    const result = materializeSites({ home: paths.home, dbPath: paths.dbPath, dryRun: false, workspaceHost: workspaceHostForSites(paths.home) });
    if (options.openUrl !== false) {
      const openProcess = Bun.spawn(['open', result.indexPath], {
        stdout: 'ignore',
        stderr: 'pipe',
      });
      const exitCode = await openProcess.exited;
      if (exitCode !== 0) {
        const errorText = await new Response(openProcess.stderr).text();
        return {
          ...sitesStatusResult(command, paths.home, paths.dbPath),
          ok: false,
          error: { code: 'OPEN_FAILED', message: errorText.trim() || 'open command failed' },
          message: `Sites open failed: ${result.indexPath}`,
        };
      }
    }
    return {
      ...sitesStatusResult(command, paths.home, paths.dbPath),
      artifacts: result.data.entries.length,
      generatedAt: result.data.updatedAt,
      actions: result.actions,
      message: `Sites opened: ${result.indexPath}`,
    };
  }

  return {
    ...sitesStatusResult(command, paths.home, paths.dbPath),
    ok: false,
    error: {
      code: 'UNKNOWN_SITES_COMMAND',
      message: `Unknown sites command: ${command}`,
    },
    message: 'Unknown Sites command.',
  };
}

function renderSitesCommandResult(result: SitesCommandResult): string {
  return [
    result.message,
    `Path: ${result.indexPath}`,
    `Artifacts: ${result.artifactsIndexPath}`,
    `URL: ${result.url}`,
    `Artifact count: ${result.artifacts}`,
  ].join('\n');
}
export function getSteering(options: {
  forceSnapshotRefresh?: boolean;
  nodeRouting?: McpNodeRoutingContext;
} = {}): string {
  const runtimePaths = ensureRuntimePaths();
  const packageRoot = getPackageRoot();
  const runtimeIdentity = envPresence(options.nodeRouting);
  const sections = [
    '# Consuelo OS runtime context',
    '',
    '## Runtime identity',
    '',
    '```text',
    formatSteeringRuntimeIdentity(runtimeIdentity),
    '```',
  ];
  if (Object.hasOwn(runtimeIdentity, 'routing')) {
    sections.push(
      '',
      '## Workspace node routing',
      '',
      'Nodes are routing targets, not tools. Do not use `tools.search` to look for a node name.',
      'To execute on a non-default node, pass `nodeId` at the top level of `os.call` using the exact canonical `nodeId` from `routing.availableNodes` above. Do not put `nodeId` inside the selected tool `input`.',
      'Omit `nodeId` to use the workspace default node. If an explicit target is unknown, offline, or unavailable, fail closed instead of silently retrying on the default node.',
    );
  }
  if (process.platform === 'win32') {
    sections.push(
      '',
      '## Windows user files',
      '',
      'For files outside managed repositories, start session.start with kind "work" and the project directory. Pass workSession to fs.list, fs.read, fs.write and fs.apply_patch. Windows work sessions use these structured file tools because the code.call work-session sandbox requires macOS. Respect Windows access controls and ask the user before requesting additional permissions.',
    );
  }
  sections.push(readSteeringSnapshot({
    home: runtimePaths.home,
    packageRoot,
    visibleSteeringDir: visibleSteeringDir(),
    forceRefresh: options.forceSnapshotRefresh,
  }));
  return sections.join('\n');
}


const STEERING_GUARD_WINDOW_MS = Number.parseInt(
  process.env.CONSUELO_OS_STEERING_GUARD_WINDOW_MS ?? '300000',
  10,
);
const STEERING_FORCE_WINDOW_MS = Number.parseInt(
  process.env.CONSUELO_OS_STEERING_FORCE_WINDOW_MS ?? '300000',
  10,
);

type SteeringGuardDecision =
  | 'full'
  | 'soft_guard'
  | 'hard_guard'
  | 'cooldown'
  | 'forced_refresh'
  | 'refresh_rate_limited'
  | 'reason_required';

type SteeringGuardOptions = {
  callerKey?: string;
  now?: () => number;
};

function steeringNow(options: SteeringGuardOptions): number {
  return options.now ? options.now() : Date.now();
}

function steeringCallerKey(options: SteeringGuardOptions): string {
  const raw = [
    options.callerKey,
    process.env.CONSUELO_OS_STEERING_CALLER_KEY,
    process.env.CONSUELO_AGENT_RUN_ID,
    process.env.MCP_SESSION_ID,
    process.env.CLAUDE_CODE_SESSION_ID,
    `process:${process.pid}`,
  ].filter((value): value is string => Boolean(value)).join('|');
  return createHash('sha256').update(raw).digest('hex').slice(0, 32);
}

function recordStarted(traceId: string, name: string, input: unknown): void {
  recordExecutionStarted({ traceId, name, input });
}

function estimatedSteeringTokens(steering: string): number {
  return Math.max(1, Math.floor(steering.length / 4));
}

function finishSteeringExecution(args: {
  traceId: string;
  name: string;
  started: number;
  steering: string;
  decision: SteeringGuardDecision;
  code: string;
  reason?: string;
}): void {
  const durationMs = Date.now() - args.started;
  const outputTokens = estimatedSteeringTokens(args.steering);
  const result: Record<string, unknown> = {
    chars: args.steering.length,
    estimatedOutputTokens: outputTokens,
    content: args.steering,
    decision: args.decision,
  };
  if (args.reason !== undefined) result.reason = args.reason;
  recordExecutionFinished({
    traceId: args.traceId,
    status: 'succeeded',
    output: {
      ok: true,
      name: args.name,
      permission: 'read',
      traceId: args.traceId,
      durationMs,
      result,
      code: args.code,
    },
    durationMs,
  });
  recordToolTraceSafely({
    traceId: args.traceId,
    source: 'steering',
    tool: args.name,
    status: 'succeeded',
    ok: true,
    code: args.code,
    exitCode: 0,
    durationMs,
    input: args.reason !== undefined ? { reason: args.reason } : {},
    result: {
      content: args.steering,
      decision: args.decision,
      chars: args.steering.length,
      message: args.name === 'refresh_steering' ? 'steering refreshed' : 'steering loaded',
    },
    inputTokens: 0,
    outputTokens,
    totalTokens: outputTokens,
  });
}

function failSteeringToolTrace(args: {
  traceId: string;
  name: string;
  started: number;
  code: string;
  message: string;
  reason?: string;
}): void {
  recordToolTraceSafely({
    traceId: args.traceId,
    source: 'steering',
    tool: args.name,
    status: 'failed',
    ok: false,
    code: args.code,
    exitCode: 1,
    durationMs: Date.now() - args.started,
    input: args.reason !== undefined ? { reason: args.reason } : {},
    result: { message: args.message },
    stderr: args.message,
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
  });
}

function getSteeringGuardDecision(
  callerKey: string,
  traceId: string,
  options: SteeringGuardOptions,
): { decision: SteeringGuardDecision; attempt: number } {
  const nowMs = steeringNow(options);
  const result = claimSteeringGuardDecision({
    traceId,
    callerKey,
    tool: 'get_steering',
    windowMs: STEERING_GUARD_WINDOW_MS,
    nowMs,
    decisions: ['full', 'soft_guard', 'hard_guard', 'cooldown'],
  });
  return {
    decision: result.decision as SteeringGuardDecision,
    attempt: result.attempt,
  };
}

function getRefreshGuardDecision(
  callerKey: string,
  traceId: string,
  reason: string,
  options: SteeringGuardOptions,
): { decision: SteeringGuardDecision; attempt: number } {
  const nowMs = steeringNow(options);
  const result = claimSteeringGuardDecision({
    traceId,
    callerKey,
    tool: 'refresh_steering',
    windowMs: STEERING_FORCE_WINDOW_MS,
    nowMs,
    reason,
    decisions: ['forced_refresh', 'refresh_rate_limited'],
  });
  return {
    decision: result.decision as SteeringGuardDecision,
    attempt: result.attempt,
  };
}

function steeringGuardMessage(decision: SteeringGuardDecision, attempt: number): string {
  if (decision === 'soft_guard') {
    return `GET_STEERING_LOOP_GUARD

You already received full OS steering very recently in this pre-task bootstrap context.
Do not call get_steering again unless you are intentionally refreshing bootstrap context.

Read only the specific file you need:
- ~/Consuelo/Steering/system.md
- other user-authored ~/Consuelo/Steering/*.md files
- the active installed skill index in <CONSUELO_HOME>/components/installed-skills.json
- packages/os/manifests/generated/core.manifest.json

Useful alternatives:
- fs.read for exact files
- memory for repo/project memory
- tools.search for tool discovery

If you truly need a fresh full steering snapshot, call refresh_steering with a concrete reason.
Attempt in current window: ${attempt}
`;
  }
  if (decision === 'hard_guard') {
    return `GET_STEERING_RATE_LIMITED

Repeated get_steering calls look like a bootstrap loop. Full steering is withheld for this attempt.
Continue with existing steering context or call refresh_steering with a concrete reason.
Attempt in current window: ${attempt}
`;
  }
  return `GET_STEERING_COOLDOWN

Full steering is temporarily blocked because this caller repeatedly called get_steering in a short window.
Use targeted file reads or search instead of retrying get_steering.
Attempt in current window: ${attempt}
`;
}

function refreshSteeringMessage(decision: SteeringGuardDecision, attempt: number): string {
  if (decision === 'reason_required') {
    return 'REFRESH_STEERING_REASON_REQUIRED\n\nrefresh_steering requires a concrete reason. Do not call it just to retry get_steering.\n';
  }
  return `REFRESH_STEERING_RATE_LIMITED

refresh_steering was already used recently for this caller.
Continue with existing context or targeted file reads. Attempt in current window: ${attempt}
`;
}

export function executeGetSteering(
  buildSteering: () => string = getSteering,
  options: SteeringGuardOptions = {},
): string {
  ensureRuntimePaths();
  const started = Date.now();
  const traceId = createTraceId();
  recordStarted(traceId, 'get_steering', {});

  try {
    const callerKey = steeringCallerKey(options);
    const { decision, attempt } = getSteeringGuardDecision(callerKey, traceId, options);
    if (decision !== 'full') {
      const steering = steeringGuardMessage(decision, attempt);
      const code = decision === 'soft_guard'
        ? 'STEERING_LOOP_GUARD'
        : decision === 'hard_guard'
          ? 'STEERING_RATE_LIMITED'
          : 'STEERING_COOLDOWN';
      finishSteeringExecution({
        traceId,
        name: 'get_steering',
        started,
        steering,
        decision,
        code,
      });
      return steering;
    }

    const steering = buildSteering();
    finishSteeringExecution({
      traceId,
      name: 'get_steering',
      started,
      steering,
      decision: 'full',
      code: 'OK',
    });
    return steering;
  } catch (error: unknown) {
    const durationMs = Date.now() - started;
    const message = error instanceof Error ? error.message : 'OS bootstrap failed.';
    recordExecutionFinished({
      traceId,
      status: 'failed',
      errorCode: 'BOOTSTRAP_FAILED',
      errorMessage: message,
      durationMs,
    });
    failSteeringToolTrace({
      traceId,
      name: 'get_steering',
      started,
      code: 'BOOTSTRAP_FAILED',
      message,
    });
    throw error;
  }
}

export function executeRefreshSteering(
  reason: string,
  buildSteering: (() => string) | undefined = undefined,
  options: SteeringGuardOptions = {},
): string {
  ensureRuntimePaths();
  const started = Date.now();
  const traceId = createTraceId();
  const normalizedReason = reason.trim();
  recordStarted(traceId, 'refresh_steering', { reason: normalizedReason });

  try {
    if (!normalizedReason) {
      const steering = refreshSteeringMessage('reason_required', 1);
      finishSteeringExecution({
        traceId,
        name: 'refresh_steering',
        started,
        steering,
        decision: 'reason_required',
        code: 'REFRESH_REASON_REQUIRED',
        reason: '',
      });
      return steering;
    }

    const callerKey = steeringCallerKey(options);
    const { decision, attempt } = getRefreshGuardDecision(callerKey, traceId, normalizedReason, options);
    if (decision !== 'forced_refresh') {
      const steering = refreshSteeringMessage(decision, attempt);
      finishSteeringExecution({
        traceId,
        name: 'refresh_steering',
        started,
        steering,
        decision,
        code: 'REFRESH_RATE_LIMITED',
        reason: normalizedReason,
      });
      return steering;
    }

    const steering = buildSteering
      ? buildSteering()
      : getSteering({ forceSnapshotRefresh: true });
    finishSteeringExecution({
      traceId,
      name: 'refresh_steering',
      started,
      steering,
      decision: 'forced_refresh',
      code: 'OK',
      reason: normalizedReason,
    });
    return steering;
  } catch (error: unknown) {
    const durationMs = Date.now() - started;
    const message = error instanceof Error ? error.message : 'OS steering refresh failed.';
    recordExecutionFinished({
      traceId,
      status: 'failed',
      errorCode: 'REFRESH_STEERING_FAILED',
      errorMessage: message,
      durationMs,
    });
    failSteeringToolTrace({
      traceId,
      name: 'refresh_steering',
      started,
      code: 'REFRESH_STEERING_FAILED',
      message,
      reason: normalizedReason,
    });
    throw error;
  }
}

export function getRawSteering(): string {
  const runtimePaths = ensureRuntimePaths();
  const packageRoot = getPackageRoot();
  const sections = [
    '# Consuelo OS raw/operator steering',
    '',
    'This surface is for build, design, deployment, debugging, and internal operator agents.',
    'It intentionally preserves the proven workspace steering pattern so OS capabilities can be repurposed instead of rebuilt.',
    'Use this context for landing pages, Artifacts, GitHub, auth, deployment, file workflows, and operator/debug tasks.',
    '',
  ];
  sections.push(readSteeringSnapshot({
    home: runtimePaths.home,
    packageRoot,
    visibleSteeringDir: visibleSteeringDir(),
  }));
  const manifest = readIfExists(
    path.join(packageRoot, 'manifests', 'generated', 'tool.manifest.json'),
  );
  if (manifest)
    sections.push(
      '',
      '# canonical full tool manifest',
      '',
      '```json',
      manifest,
      '```',
    );
  return sections.join('\n');
}

function notFound(name: string): CallOutput {
  return {
    ok: false,
    name,
    permission: 'read',
    error: {
      code: 'SKILL_NOT_FOUND',
      message: `Skill "${name}" is not defined in the manifest.`,
    },
  };
}

async function runSkill(callInput: CallInput): Promise<CallOutput> {
  const entry = findManifestEntry(callInput.name);
  if (!entry) return notFound(callInput.name);

  const guardrailIssues = validateManifestGuardrails([entry]);
  if (guardrailIssues.length > 0) {
    return {
      ok: false,
      name: entry.name,
      permission: entry.permission,
      requiresApproval: entry.requiresApproval,
      error: {
        code: 'SKILL_GUARDRAIL_BLOCKED',
        message:
          guardrailIssues[0]?.message ??
          'Skill failed OS guardrail validation.',
        details: guardrailIssues,
      },
    };
  }

  if (entry.requiresApproval) {
    return {
      ok: false,
      name: entry.name,
      permission: entry.permission,
      requiresApproval: true,
      error: {
        code: 'APPROVAL_REQUIRED',
        message: `Skill "${entry.name}" requires explicit approval before execution.`,
      },
    };
  }

  const context: SkillContext = {
    traceId: callInput.traceId ?? createTraceId(),
    workspaceId: callInput.workspaceId ?? process.env.CONSUELO_WORKSPACE_ID,
    userId: callInput.userId ?? process.env.CONSUELO_USER_ID,
    manifestEntry: entry,
  };
  return {
    ok: false,
    name: entry.name,
    permission: entry.permission,
    requiresApproval: entry.requiresApproval,
    error: {
      code: 'SKILL_NOT_IMPLEMENTED',
      message: `Skill "${entry.name}" is declared but has no runner yet.`,
    },
  };
}

export async function executeCall(callInput: CallInput): Promise<CallOutput> {
  ensureRuntimePaths();
  const started = Date.now();
  const traceId = callInput.traceId ?? createTraceId();
  const workspaceId =
    callInput.workspaceId ?? process.env.CONSUELO_WORKSPACE_ID;
  const userId = callInput.userId ?? process.env.CONSUELO_USER_ID;

  const materialDecision = assessDangerousMaterial({
    source: 'executeCall decoded-input',
    value: callInput,
  });
  if (!materialDecision.allowed) {
    return {
      ok: false,
      name: callInput.name,
      permission: 'admin',
      traceId,
      durationMs: Date.now() - started,
      error: dangerousMaterialError(materialDecision),
    };
  }

  recordExecutionStarted({
    traceId,
    name: callInput.name,
    workspaceId,
    userId,
    input: callInput.input,
  });

  try {
    const output = await runSkill({
      ...callInput,
      traceId,
      workspaceId,
      userId,
    });
    output.traceId = traceId;
    output.durationMs = Date.now() - started;
    recordExecutionFinished({
      traceId,
      status: output.ok ? 'succeeded' : 'failed',
      output,
      durationMs: output.durationMs,
    });
    return output;
  } catch (error: unknown) {
    const output: CallOutput = {
      ok: false,
      name: callInput.name,
      permission: 'read',
      traceId,
      durationMs: Date.now() - started,
      error: {
        code: 'CALL_FAILED',
        message:
          error instanceof Error
            ? error.message.slice(0, 240)
            : 'OS call failed.',
      },
    };
    recordExecutionFinished({
      traceId,
      status: 'failed',
      output,
      durationMs: output.durationMs ?? Date.now() - started,
    });
    return output;
  }
}

export function parseCallInput(rawInput: string | undefined): CallInput {
  if (!rawInput) {
    throw new Error('call requires JSON input');
  }
  const parsed = JSON.parse(rawInput) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('call input must be an object');
  }
  const input = parsed as Partial<CallInput>;
  if (!input.name || typeof input.name !== 'string') {
    throw new Error('call input requires name');
  }
  return input as CallInput;
}

async function main(): Promise<void> {
  const rawArgs = process.argv.slice(1);
  const cliArgs = rawArgs[0]?.endsWith('os.ts') || rawArgs[0]?.endsWith('/os.ts')
    ? rawArgs.slice(1)
    : rawArgs;
  const [command, ...args] = cliArgs;
  const rawInput = args[0];

  if (command === 'get-steering') {
    writeStdout(executeGetSteering());
    return;
  }

  if (command === 'refresh-steering') {
    writeStdout(executeRefreshSteering(rawInput ?? ''));
    return;
  }

  if (command === 'get-raw-steering') {
    writeStdout(getRawSteering());
    return;
  }

  if (command === 'configuration' || command === 'settings') {
    try {
      const result = await runConfigurationOverlayCommand(args);
      if (hasFlag(args, '--json')) writeStdout(`${safeJson(result)}\n`);
      else writeStdout(`${result.message}\n`);
      if (!result.ok) process.exitCode = 1;
    } catch (error: unknown) {
      writeStderr(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    }
    return;
  }

  if (command === 'sites') {
    try {
      const result = await runSitesCommand(args);
      if (hasFlag(args, '--json')) writeStdout(`${safeJson(result)}
`);
      else writeStdout(`${renderSitesCommandResult(result)}
`);
      if (!result.ok) process.exitCode = 1;
    } catch (error: unknown) {
      writeStderr(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    }
    return;
  }

  if (command === 'call') {
    try {
      const result = await executeCall(parseCallInput(rawInput));
      writeStdout(`${safeJson(result)}\n`);
      if (!result.ok) process.exitCode = 1;
    } catch (error: unknown) {
      writeStderr(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    }
    return;
  }

  writeStdout(
    [
      'usage:',
      '  bun ./scripts/os.ts get-steering',
      '  bun ./scripts/os.ts get-raw-steering',
      '  bun ./scripts/os.ts sites path [--json]',
      '  bun ./scripts/os.ts sites status [--json]',
      '  bun ./scripts/os.ts sites refresh [--json]',
      '  bun ./scripts/os.ts sites open [--json]',
      '  bun ./scripts/os.ts sites publish --target <dir-or-file> --path /pages/<slug> --title <title> [--kind spec|plan|guide|trace|diff|artifact|uncategorized] [--base-version <id>] [--force-publish] [--json]',
      '  bun ./scripts/os.ts sites patch --page <slug> --section <id> --input <section.json> --base-version <id> [--agent <id>] [--json]',
      '  bun ./scripts/os.ts sites lease acquire|status|release --page <slug> --section <id> [--agent <id>] [--ttl-minutes 45] [--json]',
      '  bun ./scripts/os.ts configuration status [--json]',
      '  bun ./scripts/os.ts configuration disable-tool|enable-tool|disable-skill|enable-skill|disable-workflow|enable-workflow <name> [--json]',
      '  Legacy alias: settings',
      '',
    ].join('\n'),
  );
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    writeStderr(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
