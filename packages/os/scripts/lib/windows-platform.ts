import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { win32 } from 'node:path';

import type { LifecycleServiceController } from './lifecycle/types';

export const WINDOWS_SERVICE_NAME = 'ConsueloOS';
export const MINIMUM_WINDOWS_BUILD = 19045;

export type WindowsHostInfo = {
  platform: string;
  architecture: string;
  build: number;
  productName: string;
};

export type WindowsProcessResult = {
  exitCode: number;
  stdout: string;
  stderr: string;
};

export type WindowsProcessRunner = (
  command: string,
  args: string[],
) => Promise<WindowsProcessResult>;

export type WindowsPlatformFileSystem = {
  exists(path: string): boolean;
  mkdir(path: string): void;
  writeFile(path: string, contents: string): void;
  remove(path: string): void;
};

export type WindowsServiceStatus = {
  state:
    | 'absent'
    | 'stopped'
    | 'start-pending'
    | 'stop-pending'
    | 'running'
    | 'unknown';
  raw: string;
};

export type WindowsServiceController = LifecycleServiceController & {
  install(options?: { start?: boolean }): Promise<void>;
  status(): Promise<WindowsServiceStatus>;
  diagnostics(): Promise<{
    serviceName: string;
    state: WindowsServiceStatus['state'];
    bunExecutable: string;
    serviceHostExecutable: string;
    serviceConfig: string;
    runtimeCurrent: string;
    logs: string;
  }>;
};

const defaultFileSystem: WindowsPlatformFileSystem = {
  exists: existsSync,
  mkdir(path) {
    mkdirSync(path, { recursive: true });
  },
  writeFile(path, contents) {
    writeFileSync(path, contents, { encoding: 'utf8', mode: 0o600 });
  },
  remove(path) {
    rmSync(path, { force: true, recursive: true });
  },
};

async function defaultRunner(
  command: string,
  args: string[],
): Promise<WindowsProcessResult> {
  try {
    const proc = Bun.spawn([command, ...args], {
      stdout: 'pipe',
      stderr: 'pipe',
      env: process.env,
    });
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ]);
    return { exitCode, stdout, stderr };
  } catch (error: unknown) {
    throw new Error(
      `failed to execute Windows platform command: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}

export function detectWindowsHost(): WindowsHostInfo {
  const release = os.release();
  const buildText = release.split('.').at(-1) ?? '';
  const build = Number.parseInt(buildText, 10);
  return {
    platform: process.platform,
    architecture: os.arch(),
    build: Number.isFinite(build) ? build : 0,
    productName: 'Windows',
  };
}

export function assertSupportedWindowsHost(host: WindowsHostInfo): void {
  if (host.platform !== 'win32') {
    throw new Error(
      'Consuelo OS Windows support requires native Windows; WSL is not supported',
    );
  }
  if (host.architecture !== 'x64') {
    throw new Error(
      `Consuelo OS Windows support requires x64; received ${host.architecture}`,
    );
  }
  if (!Number.isInteger(host.build) || host.build < MINIMUM_WINDOWS_BUILD) {
    throw new Error(
      `unsupported Windows build ${host.build}; Windows 10 22H2, Windows 11, Windows Server 2022, or Windows Server 2025 is required`,
    );
  }
}

export function resolveWindowsPlatformPaths(input: {
  userProfile: string;
  home?: string;
}): {
  home: string;
  runtimeCurrent: string;
  serviceDirectory: string;
  serviceConfig: string;
  logs: string;
} {
  if (!input.userProfile.trim())
    throw new Error('Windows USERPROFILE is required');
  const home = input.home
    ? win32.resolve(input.home)
    : win32.join(input.userProfile, '.consuelo');
  const serviceDirectory = win32.join(home, 'node', 'service');
  return {
    home,
    runtimeCurrent: win32.join(home, 'runtime', 'current'),
    serviceDirectory,
    serviceConfig: win32.join(serviceDirectory, 'windows-service.json'),
    logs: win32.join(home, 'node', 'logs'),
  };
}

function failure(result: WindowsProcessResult, fallback: string): Error {
  return new Error(result.stderr.trim() || result.stdout.trim() || fallback);
}

function assertAbsoluteWindowsExecutable(path: string, label: string): void {
  if (!win32.isAbsolute(path))
    throw new Error(`${label} must be an absolute Windows path`);
}

function isWindowsPathWithin(parent: string, candidate: string): boolean {
  const normalizedParent = win32
    .resolve(parent)
    .replace(/[\\/]+$/, '')
    .toLowerCase();
  const normalizedCandidate = win32.resolve(candidate).toLowerCase();
  return normalizedCandidate.startsWith(`${normalizedParent}\\`);
}

function assertProtectedServiceExecutable(input: {
  home: string;
  path: string;
  label: string;
}): void {
  assertAbsoluteWindowsExecutable(input.path, input.label);
  if (!isWindowsPathWithin(input.home, input.path)) {
    throw new Error(
      `${input.label} must be inside the protected Consuelo home: ${input.home}`,
    );
  }
}

export function createWindowsServiceController(input: {
  home: string;
  bunExecutable: string;
  serviceHostExecutable: string;
  currentUserSid?: string;
  host?: WindowsHostInfo;
  serviceName?: string;
  run?: WindowsProcessRunner;
  fileSystem?: WindowsPlatformFileSystem;
}): WindowsServiceController {
  const host = input.host ?? detectWindowsHost();
  const run = input.run ?? defaultRunner;
  const fileSystem = input.fileSystem ?? defaultFileSystem;
  const serviceName = input.serviceName ?? WINDOWS_SERVICE_NAME;
  const paths = resolveWindowsPlatformPaths({
    userProfile: win32.dirname(input.home),
    home: input.home,
  });

  function checkPaths() {
    assertSupportedWindowsHost(host);
    for (const [path, label] of [
      [input.bunExecutable, 'Bun executable'],
      [input.serviceHostExecutable, 'Windows user host'],
    ] as const) {
      assertProtectedServiceExecutable({ home: paths.home, path, label });
    }
  }

  function operationFailure(operation: string, cause: unknown): Error {
    return new Error('Windows user agent ' + operation + ' failed: ' +
      (cause instanceof Error ? cause.message : String(cause)), { cause });
  }

  function control(action: string): Promise<WindowsProcessResult> {
    return run(input.serviceHostExecutable, [action, '--config', paths.serviceConfig]);
  }

  async function requireSuccess(action: string): Promise<void> {
    try {
      const result = await control(action);
      if (result.exitCode !== 0) {
        throw failure(result, 'Windows user agent ' + action + ' failed. Open Consuelo Setup normally from Downloads in the account that owns this installation.');
      }
    } catch (error: unknown) {
      throw operationFailure(action, error);
    }
  }

  async function queryStatus(): Promise<WindowsServiceStatus> {
    try {
      assertSupportedWindowsHost(host);
      assertProtectedServiceExecutable({ home: paths.home, path: input.serviceHostExecutable, label: 'Windows user host' });
      if (!fileSystem.exists(input.serviceHostExecutable)) return { state: 'absent', raw: '' };
      const result = await control('--status');
      const state = result.exitCode === 0 ? 'running' : result.exitCode === 3 ? 'stopped' : result.exitCode === 4 ? 'absent' : null;
      if (!state) throw failure(result, 'Unable to query the Windows user agent. Open Consuelo Setup from Downloads to migrate this installation.');
      return { state, raw: result.stdout };
    } catch (error: unknown) {
      throw operationFailure('status', error);
    }
  }

  async function preflight(): Promise<void> {
    try {
      checkPaths();
      if (!fileSystem.exists(input.bunExecutable) || !fileSystem.exists(input.serviceHostExecutable)) {
        throw new Error('Windows user host or Bun is missing. Open Consuelo Setup again.');
      }
      if ((await queryStatus()).state === 'absent') {
        throw new Error('Open Consuelo Setup from Downloads to enable startup for this Windows user.');
      }
    } catch (error: unknown) {
      throw operationFailure('preflight', error);
    }
  }

  return {
    preflight,
    async install(options = {}) {
      try {
        checkPaths();
        if (!fileSystem.exists(input.bunExecutable) || !fileSystem.exists(input.serviceHostExecutable)) {
          throw new Error('Windows user host or Bun is missing.');
        }
        const userSid = input.currentUserSid;
        if (!userSid || !/^S-1-5-21-(?:\d+-)*\d+$|^S-1-12-1-(?:\d+-)*\d+$/.test(userSid)) {
          throw new Error('Cannot bind the Windows agent without a valid user SID.');
        }
        fileSystem.mkdir(paths.home);
        const acl = await run('icacls.exe', [
          paths.home, '/inheritance:r', '/grant:r',
          '*' + userSid + ':(OI)(CI)F', '*S-1-5-18:(OI)(CI)F',
        ]);
        if (acl.exitCode !== 0) throw failure(acl, 'failed to protect the private Consuelo home');
        fileSystem.mkdir(paths.serviceDirectory);
        fileSystem.mkdir(paths.logs);
        fileSystem.writeFile(paths.serviceConfig, JSON.stringify({
          schemaVersion: 1,
          userSid,
          bunExecutable: input.bunExecutable,
          consueloHome: paths.home,
          runtimeCurrent: paths.runtimeCurrent,
          entrypoint: 'scripts/server/supervisor.ts',
          logs: paths.logs,
        }, null, 2) + '\n');
        await requireSuccess('--register');
        if (options.start !== false) {
          await requireSuccess('--stop');
          await requireSuccess('--start');
        }
      } catch (error: unknown) {
        throw operationFailure('installation', error);
      }
    },
    async restart() {
      try {
        await preflight();
        await requireSuccess('--stop');
        await requireSuccess('--start');
      } catch (error: unknown) {
        throw operationFailure('restart', error);
      }
    },
    status: queryStatus,
    async diagnostics() {
      try {
        const { state } = await queryStatus();
        return {
          serviceName, state, bunExecutable: input.bunExecutable,
          serviceHostExecutable: input.serviceHostExecutable,
          serviceConfig: paths.serviceConfig, runtimeCurrent: paths.runtimeCurrent, logs: paths.logs,
        };
      } catch (error: unknown) {
        throw operationFailure('diagnostics', error);
      }
    },
    async uninstall(options = {}) {
      try {
        if (options.dryRun) return;
        assertSupportedWindowsHost(host);
        assertProtectedServiceExecutable({ home: paths.home, path: input.serviceHostExecutable, label: 'Windows user host' });
        const ownedBun = win32.join(paths.home, 'bin', 'bun.exe');
        if (!fileSystem.exists(input.serviceHostExecutable)) {
          if (fileSystem.exists(paths.serviceConfig) || fileSystem.exists(ownedBun)) {
            throw new Error('Windows user host is missing. Open Consuelo Setup to repair it before uninstalling.');
          }
          return;
        }
        await requireSuccess('--stop');
        await requireSuccess('--unregister');
        for (const path of [paths.serviceConfig, input.serviceHostExecutable, ownedBun]) {
          fileSystem.remove(path);
        }
      } catch (error: unknown) {
        throw operationFailure('uninstall', error);
      }
    },
  };
}
