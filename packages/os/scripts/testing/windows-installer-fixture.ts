// Serve the release worker and a signed Windows archive built from this checkout.
import { generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { buildWorkerSource, materializeHostedBootstrap } from '../../../workspace/scripts/os-release-install';
import { buildRuntimeBundle } from '../lib/distribution/runtime-bundle';
import { createEd25519ChannelSigner } from '../lib/distribution/release-channels';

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
} finally {
  server.stop(true);
}
