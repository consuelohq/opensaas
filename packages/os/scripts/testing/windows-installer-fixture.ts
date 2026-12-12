// Serve the release worker and a signed Windows archive built from this checkout.
import { createHash, generateKeyPairSync } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { buildWorkerSource, materializeHostedBootstrap } from '../../../workspace/scripts/os-release-install';
import { buildRuntimeBundle } from '../lib/distribution/runtime-bundle';
import { createEd25519ChannelSigner } from '../lib/distribution/release-channels';
import { createWorkspaceEdgeNodeHeaders } from '../lib/workspace-edge-node-auth';
import { provisionLocalOs } from '../lib/install-state';
import { generateWorkspaceDeviceKeyPair } from '../lib/workspace-device-login-client';

const root = resolve(import.meta.dirname, '../..');
const now = new Date().toISOString();
const version = '1.2.3';
const bundle = await buildRuntimeBundle({
  sourceRoot: root,
  sourceCommit: process.env.GITHUB_SHA ?? 'windows-setup-acceptance',
  minimumUpdaterVersion: '0.1.0',
  architecture: 'x64',
  platform: 'windows',
  version,
  vendoredSources: [{
    path: 'scripts/server/vendor/diff-cockpit.ts',
    sourcePath: resolve(root, '../diff-cockpit/src/index.ts'),
  }],
  migrations: [{ id: '2026-08-13-reconcile-caddy-worker-pool', path: 'scripts/migrations/reconcile-caddy-worker-pool.ts' }],
});
const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const keyId = 'windows-acceptance';
const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
const signer = createEd25519ChannelSigner({
  keyId, publicKeyPem,
  privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
});
const { manifest } = bundle;
const asset = 'consuelo-os-windows-x64.tar.gz';
const objectKey = 'bundles/' + manifest.bundleId + '/' + asset;
const pointer = signer.sign({
  kind: 'consuelo-os-channel-manifest',
  schemaVersion: 1, channel: 'stable', sourceChannel: 'beta', version,
  sourceCommit: manifest.sourceCommit, bundleId: manifest.bundleId,
  releaseFingerprint: manifest.releaseFingerprint, revision: 1, promotedAt: now,
  evidence: [{ kind: 'test', reference: 'native-windows-installer' }],
  platforms: [{
    architecture: 'x64', platform: 'windows', bundleId: manifest.bundleId,
    archiveDigest: bundle.archiveDigest, cloudflareObjectKey: objectKey,
    githubAssetName: asset, capabilities: manifest.capabilities,
  }],
}, now);
const bootstrap = materializeHostedBootstrap(readFileSync(join(root, 'scripts/bootstrap.ps1'), 'utf8'), {
  CONSUELO_OS_RELEASE_SIGNING_KEY_ID: keyId, CONSUELO_OS_RELEASE_SIGNING_PUBLIC_KEY: publicKeyPem,
});
const workerSource = buildWorkerSource('', { domain: '127.0.0.1:46879', pathname: '/os' },
  'a'.repeat(64), bootstrap, JSON.stringify({ [keyId]: publicKeyPem }));
const { default: worker } = await import('data:text/javascript;base64,' + Buffer.from(workerSource).toString('base64'));
const bucket = {
  async get(key: string) {
    const body = key === 'channels/stable.json' ? JSON.stringify(pointer)
      : key === objectKey ? bundle.archiveBytes : null;
    return body === null ? null : { body, httpEtag: '"fixture"', writeHttpMetadata() {} };
  },
};
const server = Bun.serve({
  hostname: '127.0.0.1', port: 46879,
  fetch(request) { return worker.fetch(request, { CONSUELO_OS_RELEASES: bucket }); },
});

// Exercise a connected installation against a private loopback transport fixture.
// The public installer first verifies both actual vendor executables. Only this
// disposable CI phase substitutes a local tunnel process: no real Cloudflare
// credentials or public routes are created, and production has no test override.
async function acceptConnectedWorkspace(environment: NodeJS.ProcessEnv): Promise<void> {
  if (process.platform !== 'win32' || process.env.RUNNER_ENVIRONMENT !== 'github-hosted' || !process.env.RUNNER_TEMP) {
    throw new Error('Connected Windows acceptance requires a disposable GitHub-hosted Windows runner.');
  }
  const profile = process.env.USERPROFILE;
  if (!profile || !profile.toLowerCase().includes('consuelo setup test')) throw new Error('Expected the disposable Windows profile.');
  const home = join(profile, '.consuelo');
  const bun = join(home, 'bin', 'bun.exe');
  const caddy = join(home, 'bin', 'caddy.exe');
  const cloudflared = join(home, 'bin', 'cloudflared.exe');
  const runtime = join(home, 'runtime', 'current');
  const marker = join(home, 'consuelo.yaml');
  const generated = join(home, 'node', 'security', 'generated');
  const tokenPath = join(generated, 'cloudflared-tunnel.token');
  const configPath = join(generated, 'workspace-node-heartbeat.json');
  const fixtureToken = 'windows-connected-acceptance-only';
  const workspaceHost = 'windows-acceptance.consuelohq.com';
  const digest = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
  const realTunnelHash = '5253e66f1f493c4e13539749f1aa86fd0c61e3072900fec29a44ba046a6d97e2';
  try {
    if (digest(cloudflared) !== realTunnelHash || digest(caddy) !== '5cb9ab71e5756ce72840b8234177a2f40c8b4ab47a806b8e841e2b784e9df62b') {
      throw new Error('Public Windows installer did not persist the verified native connector executables.');
    }
  } catch (error: unknown) {
    throw new Error('Could not verify the installed Windows connector dependencies', { cause: error });
  }
  const run = async (command: string[], env = environment) => {
    const child = Bun.spawn(command, { env, cwd: root, stdin: 'ignore', stdout: 'inherit', stderr: 'inherit' });
    if (await child.exited !== 0) throw new Error(`Connected Windows acceptance command failed: ${command[0]}`);
  };
  await run([cloudflared, 'version']);
  await run([caddy, 'version']);
  const stopAgent = () => run([join(home, 'bin', 'Consuelo.Windows.Service.exe'), '--stop', '--config', join(home, 'node', 'service', 'windows-service.json')]);
  const fixture = mkdtempSync(join(process.env.RUNNER_TEMP, 'consuelo-connected-'));
  const originalTunnel = join(fixture, 'cloudflared.original.exe');
  const certPath = join(fixture, 'ca.pem');
  const keyPath = join(fixture, 'key.pem');
  const source = join(fixture, 'connector-fixture.ts');
  const fixtureExe = join(fixture, 'connector-fixture.exe');
  let proxy: ReturnType<typeof Bun.serve> | undefined;
  let signedRequests = 0;
  try {
    await stopAgent();
    const openssl = Bun.which('openssl.exe') ?? join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Git', 'usr', 'bin', 'openssl.exe');
    await run([openssl, 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1', '-addext', 'basicConstraints=critical,CA:TRUE', '-keyout', keyPath, '-out', certPath]);
    writeFileSync(source, `import {readFileSync} from 'node:fs';
const args=process.argv;
const token=args[args.indexOf('--token-file')+1];
const upstream=args[args.indexOf('--url')+1];
if(!args.includes('tunnel')||!args.includes('run')||!args.includes('--no-autoupdate')||!args.includes('--token-file')||readFileSync(token,'utf8').trim()!==${JSON.stringify(fixtureToken)}||upstream!=='http://127.0.0.1:46320') throw new Error('Unexpected connector invocation');
Bun.serve({hostname:'127.0.0.1',port:46880,async fetch(request){
  try {
    const url=new URL(request.url); const headers=new Headers(request.headers);
    headers.set('host',${JSON.stringify(workspaceHost)}); headers.delete('content-length'); headers.delete('connection');
    headers.set('accept-encoding','identity');
    const response=await fetch(new URL(url.pathname+url.search,upstream),{method:request.method,headers,body:request.method==='GET'||request.method==='HEAD'?undefined:await request.arrayBuffer()});
    const responseHeaders=new Headers(response.headers);
    responseHeaders.delete('content-encoding'); responseHeaders.delete('content-length'); responseHeaders.delete('transfer-encoding');
    return new Response(response.body,{status:response.status,headers:responseHeaders});
  } catch {
    return new Response('Fixture ingress unavailable',{status:503});
  }
}});`);
    await run([process.execPath, 'build', '--compile', '--outfile', fixtureExe, source]);
    renameSync(cloudflared, originalTunnel);
    copyFileSync(fixtureExe, cloudflared);
    if (readFileSync(marker, 'utf8').trim() !== 'version: 1') throw new Error('Expected the isolated local-only acceptance marker.');
    rmSync(marker);
    const keys = generateWorkspaceDeviceKeyPair();
    provisionLocalOs({ home, userHome: profile, platform: 'win32', mode: 'local', recoveryPackageRoot: runtime, workspaceBootstrap: {
      workspaceId: 'workspace_windows_acceptance', workspaceSlug: 'windows-acceptance', workspaceHost,
      connectorId: 'connector_windows_acceptance', connectorTransport: 'cloudflare-tunnel',
      nodeId: 'node_windows_acceptance', nodeName: 'Windows acceptance', nodeRole: 'home',
      nodePublicKeyJwk: keys.publicKeyJwk, nodeSigningKeyJwk: keys.signingKeyJwk,
      authorityOrigin: 'https://127.0.0.1:46881', cloudflareTunnelToken: fixtureToken,
      edgeRequestSigningSecret: 'wen_windows_acceptance_fixture_secret',
    } });
    const steering = join(profile, 'Consuelo', 'Steering');
    mkdirSync(steering, { recursive: true });
    writeFileSync(join(steering, 'windows-test.md'), 'signed-in-user-steering-marker');
    const project = join(profile, 'Projects', 'Windows sample');
    mkdirSync(project, { recursive: true });
    writeFileSync(join(project, 'input.txt'), 'signed-in-user-read-marker');
    const heartbeat = JSON.parse(readFileSync(configPath, 'utf8'));
    writeFileSync(configPath, JSON.stringify({ ...heartbeat, connectorHealthUrl: 'https://127.0.0.1:46881/health' }));
    const tokenDigest = digest(tokenPath);
    const configDigest = digest(configPath);
    proxy = Bun.serve({ hostname: '127.0.0.1', port: 46881, tls: { cert: Bun.file(certPath), key: Bun.file(keyPath) }, async fetch(request) {
      const url = new URL(request.url);
      if (url.pathname !== '/health' && url.pathname !== '/mcp') return new Response('Fixture authority unavailable', { status: 503 });
      try {
        const headers = new Headers(request.headers);
        headers.delete('content-length'); headers.delete('connection');
        headers.set('accept-encoding', 'identity');
        const response = await fetch(new URL(url.pathname + url.search, 'http://127.0.0.1:46880'), { method: request.method, headers, body: request.method === 'GET' ? undefined : await request.arrayBuffer() });
        if (url.pathname === '/mcp' && response.ok) {
          const body = await response.clone().json().catch(() => null) as { result?: { tools?: unknown[] } } | null;
          if (Array.isArray(body?.result?.tools)) signedRequests += 1;
        }
        const responseHeaders = new Headers(response.headers);
        responseHeaders.delete('content-encoding');
        responseHeaders.delete('content-length');
        responseHeaders.delete('transfer-encoding');
        return new Response(response.body, { status: response.status, headers: responseHeaders });
      } catch { return new Response('Fixture tunnel unavailable', { status: 503 }); }
    } });
    // Actual lifecycle CLI -> user agent -> native Caddy -> simulated tunnel ->
    // signed MCP gate. The test CA is scoped to this child, never system trust.
    const env = { ...environment, HOME: profile, USERPROFILE: profile, CONSUELO_HOME: home, BUN_BIN: bun, CONSUELO_RELEASE_BASE_URL: server.url.origin + '/os/releases', NODE_EXTRA_CA_CERTS: certPath };
    await run([bun, join(runtime, 'scripts', 'lifecycle.ts'), 'install', '--home', home], env);
    if (signedRequests < 1) throw new Error('Connected Windows retry did not prove signed MCP through the supervised connector.');
    // Exercise real tools through the same authenticated ingress, including the
    // first directory read that failed under the old virtual account.
    const call = async (name: string, args: Record<string, unknown>) => {
      try {
        const body = JSON.stringify({ jsonrpc: '2.0', id: crypto.randomUUID(), method: 'tools/call', params: { name, arguments: args } });
        const headers = createWorkspaceEdgeNodeHeaders({
          signingSecret: 'wen_windows_acceptance_fixture_secret',
          workspaceId: 'workspace_windows_acceptance', nodeId: 'node_windows_acceptance',
          connectorId: 'connector_windows_acceptance', surface: 'os', method: 'POST',
          pathWithSearch: '/mcp', body, timestamp: String(Date.now()), nonce: crypto.randomUUID(),
        });
        const response = await fetch('http://127.0.0.1:46880/mcp', {
          method: 'POST', headers: { ...headers, 'content-type': 'application/json', accept: 'application/json' }, body,
          signal: AbortSignal.timeout(45000),
        });
        const payload = await response.json() as { result?: { isError?: boolean; content?: { text: string }[] } };
        const text = payload.result?.content?.[0]?.text;
        if (!response.ok || !text || payload.result?.isError) {
          const code = text && name === 'call' ? JSON.parse(text).code : 'MCP_ERROR';
          throw new Error(String(args.tool ?? name) + ' failed on Windows: HTTP ' + response.status + ' ' + code);
        }
        return text;
      } catch (error: unknown) {
        throw new Error('Windows acceptance failed while invoking ' + String(args.tool ?? name), { cause: error });
      }
    };
    if (!(await call('get_steering', {})).includes('signed-in-user-steering-marker')) {
      throw new Error('get_steering missed the signed-in user’s visible Steering folder.');
    }
    const workSession = JSON.parse(await call('call', { tool: 'session.start', input: { kind: 'work', path: project } })).data?.workSession;
    if (!workSession) throw new Error('Missing Windows work session.');
    const read = await call('call', { tool: 'fs.read', workSession, input: { path: 'input.txt', full: true } });
    if (!read.includes('signed-in-user-read-marker')) throw new Error('Could not read a user project file.');
    await call('call', { tool: 'fs.write', workSession, input: { path: 'output.txt', content: 'edited-by-agent' } });
    if (readFileSync(join(project, 'output.txt'), 'utf8') !== 'edited-by-agent') throw new Error('User project edit missing.');
    await call('call', { tool: 'fs.apply_patch', workSession, input: {
      patchText: ['*** Begin Patch', '*** Update File: output.txt', '@@', '-edited-by-agent', '+patched-by-agent', '*** End Patch'].join('\n'),
    } });
    if (readFileSync(join(project, 'output.txt'), 'utf8').trim() !== 'patched-by-agent') throw new Error('User project patch missing.');
    process.stdout.write('Signed get_steering and work-session read, write and patch passed as a standard Windows user.\n');
    const unsigned = await fetch('http://127.0.0.1:46880/mcp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 'unsigned-fixture', method: 'tools/list' }) });
    const unsignedBody = await unsigned.json().catch(() => null) as { result?: { tools?: unknown[] } } | null;
    if (unsigned.ok && Array.isArray(unsignedBody?.result?.tools)) throw new Error('Unsigned MCP passed the connected Windows gateway.');
    if (digest(tokenPath) !== tokenDigest || digest(configPath) !== configDigest) throw new Error('Connected Windows retry changed existing connector credentials.');
    process.stdout.write('Connected Windows acceptance passed: native Caddy and supervised fixture transport, signed MCP readiness, unsigned rejection and credential preservation.\n');
  } finally {
    proxy?.stop(true);
    await stopAgent();
    if (existsSync(originalTunnel)) {
      rmSync(cloudflared, { force: true });
      renameSync(originalTunnel, cloudflared);
    }
    rmSync(fixture, { recursive: true, force: true });
  }
}

try {
  // Bun is launched by pwsh in CI; its Windows PowerShell child must not
  // inherit the PowerShell 7 module directory (incompatible with .NET Framework).
  const systemRoot = Object.entries(process.env).find(([name]) => name.toLowerCase() === 'systemroot')?.[1];
  if (!systemRoot) throw new Error('Windows SystemRoot is required for installer acceptance.');
  const legacyPowerShellRoot = join(systemRoot, 'System32', 'WindowsPowerShell', 'v1.0');
  const legacyEnvironment = Object.fromEntries(Object.entries(process.env).filter(([name]) => name.toLowerCase() !== 'psmodulepath'));
  const result = Bun.spawn([join(legacyPowerShellRoot, 'powershell.exe'), '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
    join(import.meta.dirname, 'windows-installer-acceptance.ps1'), '-Origin', server.url.origin], {
    env: { ...legacyEnvironment, PSModulePath: join(legacyPowerShellRoot, 'Modules'), CONSUELO_RELEASE_BASE_URL: server.url.origin + '/os/releases' },
    stdin: 'inherit', stdout: 'inherit', stderr: 'inherit',
  });
  process.exitCode = await result.exited;
  if (process.exitCode === 0) await acceptConnectedWorkspace(legacyEnvironment);
} finally {
  server.stop(true);
}
