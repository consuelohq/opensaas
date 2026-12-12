import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { runtimeLinkTypeForPlatform } from '../scripts/lib/lifecycle/runtime-links';
import {
  runtimeBundleIdFromDirectoryName,
  runtimeReleaseDirectoryName,
} from '../scripts/lib/lifecycle/runtime-release-path';
import {
  assertSupportedWindowsHost,
  createWindowsServiceController,
  resolveWindowsPlatformPaths,
  type WindowsPlatformFileSystem,
  type WindowsProcessResult,
} from '../scripts/lib/windows-platform';

const osRoot = resolve(import.meta.dirname, '..');

function createMemoryFileSystem(
  existing: string[] = [],
): WindowsPlatformFileSystem & {
  directories: string[];
  files: Map<string, string>;
  removed: string[];
} {
  const paths = new Set(existing);
  const directories: string[] = [];
  const files = new Map<string, string>();
  const removed: string[] = [];
  return {
    directories,
    files,
    removed,
    exists(path) {
      return paths.has(path) || files.has(path);
    },
    mkdir(path) {
      directories.push(path);
      paths.add(path);
    },
    writeFile(path, contents) {
      files.set(path, contents);
      paths.add(path);
    },
    remove(path) {
      removed.push(path);
      files.delete(path);
      paths.delete(path);
    },
  };
}

describe('Windows platform preflight and paths', () => {
  it('supports current x64 Windows client/server builds and rejects unsupported hosts', () => {
    expect(() =>
      assertSupportedWindowsHost({
        architecture: 'x64',
        build: 26100,
        platform: 'win32',
        productName: 'Windows Server 2025',
      }),
    ).not.toThrow();

    expect(() =>
      assertSupportedWindowsHost({
        architecture: 'arm64',
        build: 26100,
        platform: 'win32',
        productName: 'Windows 11',
      }),
    ).toThrow(/x64/i);
    expect(() =>
      assertSupportedWindowsHost({
        architecture: 'x64',
        build: 17763,
        platform: 'win32',
        productName: 'Windows Server 2019',
      }),
    ).toThrow(/unsupported Windows build 17763/i);
    expect(() =>
      assertSupportedWindowsHost({
        architecture: 'x64',
        build: 26100,
        platform: 'linux',
        productName: 'Linux',
      }),
    ).toThrow(/requires native Windows/i);
  });

  it('maps the logical Consuelo home onto arbitrary Windows user profiles with spaces', () => {
    const paths = resolveWindowsPlatformPaths({
      userProfile: 'D:\\Profiles\\Ko User',
    });

    expect(paths.home).toBe('D:\\Profiles\\Ko User\\.consuelo');
    expect(paths.runtimeCurrent).toBe(
      'D:\\Profiles\\Ko User\\.consuelo\\runtime\\current',
    );
    expect(paths.serviceConfig).toBe(
      'D:\\Profiles\\Ko User\\.consuelo\\node\\service\\windows-service.json',
    );
    expect(paths.logs).toBe('D:\\Profiles\\Ko User\\.consuelo\\node\\logs');
  });

  it('uses directory junctions for Windows activation without changing POSIX links', () => {
    expect(runtimeLinkTypeForPlatform('win32')).toBe('junction');
    expect(runtimeLinkTypeForPlatform('darwin')).toBe('dir');
    expect(runtimeLinkTypeForPlatform('linux')).toBe('dir');
  });

  it('maps digest identities to PATH-safe release directories on every platform without changing bundle identity', () => {
    const bundleId = `sha256:${'a'.repeat(64)}`;
    const directoryName = `sha256-${'a'.repeat(64)}`;

    expect(runtimeReleaseDirectoryName(bundleId, 'win32')).toBe(directoryName);
    expect(runtimeReleaseDirectoryName(bundleId, 'darwin')).toBe(directoryName);
    expect(runtimeReleaseDirectoryName(bundleId, 'linux')).toBe(directoryName);
    expect(runtimeBundleIdFromDirectoryName(directoryName, 'win32')).toBe(
      bundleId,
    );
    expect(runtimeBundleIdFromDirectoryName(directoryName, 'darwin')).toBe(
      bundleId,
    );
    expect(runtimeBundleIdFromDirectoryName(directoryName, 'linux')).toBe(
      bundleId,
    );
    expect(runtimeBundleIdFromDirectoryName(bundleId, 'darwin')).toBe(bundleId);
    expect(runtimeBundleIdFromDirectoryName(bundleId, 'linux')).toBe(bundleId);
  });
});

describe('Windows signed-in user adapter', () => {
  const host = {
    architecture: 'x64' as const,
    build: 26100,
    platform: 'win32' as const,
    productName: 'Windows Server 2025',
  };
  const home = 'D:\\Profiles\\Ko User\\.consuelo';
  const bunExecutable = `${home}\\bin\\bun.exe`;
  const serviceHostExecutable = `${home}\\bin\\Consuelo.Windows.Service.exe`;

  it('fails unsupported hosts before any filesystem or service mutation', async () => {
    const calls: Array<{ command: string; args: string[] }> = [];
    const fileSystem = createMemoryFileSystem([
      bunExecutable,
      serviceHostExecutable,
    ]);
    const controller = createWindowsServiceController({
      bunExecutable,
      currentUserSid: 'S-1-5-21-1000',
      fileSystem,
      home,
      host: { ...host, architecture: 'arm64' },
      run: async (command, args) => {
        calls.push({ command, args });
        return { exitCode: 0, stdout: '', stderr: '' };
      },
      serviceHostExecutable,
    });

    await expect(controller.install()).rejects.toThrow(/x64/i);
    expect(calls).toEqual([]);
    expect(fileSystem.directories).toEqual([]);
    expect(fileSystem.files.size).toBe(0);
  });

  function fixture() {
    const fileSystem = createMemoryFileSystem([bunExecutable, serviceHostExecutable]);
    const calls: string[] = [];
    let state = 4;
    const controller = createWindowsServiceController({
      host, home, bunExecutable, serviceHostExecutable, fileSystem,
      currentUserSid: 'S-1-5-21-1000',
      run: async (command, args) => {
        calls.push([command, ...args].join(' '));
        if (command === 'icacls.exe') return { exitCode: 0, stdout: '', stderr: '' };
        if (command !== serviceHostExecutable) throw new Error('unexpected machine command');
        if (args[0] === '--register' || args[0] === '--stop') state = 3;
        if (args[0] === '--start') state = 0;
        if (args[0] === '--unregister') state = 4;
        return { exitCode: args[0] === '--status' ? state : 0, stdout: '', stderr: '' };
      },
    });
    return { controller, calls, fileSystem };
  }

  it('binds to the real user and protects only the private installation', async () => {
    const { controller, calls, fileSystem } = fixture();
    await controller.install({ start: false });
    const config = JSON.parse([...fileSystem.files.values()][0]!);
    expect(config).toMatchObject({
      userSid: 'S-1-5-21-1000', bunExecutable, consueloHome: home,
      entrypoint: 'scripts/server/supervisor.ts',
    });
    expect(calls.join('\n')).toContain('--register');
    expect(calls.join('\n')).not.toMatch(/--start|NT SERVICE|sc\.exe|\/t\b/i);
    expect(calls.filter(x => x.startsWith('icacls'))).toEqual([
      'icacls.exe ' + home + ' /inheritance:r /grant:r *S-1-5-21-1000:(OI)(CI)F *S-1-5-18:(OI)(CI)F',
    ]);
  });

  it('supports restart, diagnostics and idempotent user-only uninstall', async () => {
    const { controller, fileSystem, calls } = fixture();
    await controller.install();
    expect((await controller.status()).state).toBe('running');
    const beforeRestart = calls.length;
    await controller.restart({ waitForCompletion: true });
    expect(calls.slice(beforeRestart).map(call => call.split(' --')[1]?.split(' ')[0])).toEqual(['status', 'stop', 'start']);
    expect((await controller.diagnostics()).state).toBe('running');
    const before = calls.length;
    await controller.uninstall({ dryRun: true });
    expect(calls).toHaveLength(before);
    await controller.uninstall();
    expect(calls.slice(before).join('\n')).toMatch(/--stop[\s\S]*--unregister/);
    expect(fileSystem.removed).toContain(serviceHostExecutable);
    expect(fileSystem.removed).not.toContain(home);
    await controller.uninstall();
    expect((await controller.status()).state).toBe('absent');
  });

  it('uninstalls only the managed copy when launched by an external Bun', async () => {
    const external = 'D:\\Programs\\bun.exe';
    const fileSystem = createMemoryFileSystem([external, serviceHostExecutable, bunExecutable]);
    const options = { home, host, fileSystem, bunExecutable: external, serviceHostExecutable,
      run: async () => ({ exitCode: 0, stdout: '', stderr: '' }) };
    await createWindowsServiceController(options).uninstall();
    expect(fileSystem.removed).toContain(bunExecutable);
    expect(fileSystem.removed).not.toContain(external);
    fileSystem.writeFile(resolveWindowsPlatformPaths({ userProfile: 'D:\\Profiles\\Ko User', home }).serviceConfig, '{}');
    await expect(createWindowsServiceController(options).uninstall()).rejects.toThrow(/missing/);
  });

  it('fails closed on an unbound identity, an unmanaged binary or native refusal', async () => {
    const fileSystem = createMemoryFileSystem([bunExecutable, serviceHostExecutable]);
    const options = {
      home, host, fileSystem, bunExecutable, serviceHostExecutable,
      run: async (): Promise<WindowsProcessResult> => ({ exitCode: 1, stdout: '', stderr: 'denied' }),
    };
    await expect(createWindowsServiceController(options).install()).rejects.toThrow(/SID/i);
    await expect(createWindowsServiceController({ ...options, bunExecutable: 'D:\\bun.exe' }).install()).rejects.toThrow(/inside/);
    await expect(createWindowsServiceController(options).restart()).rejects.toThrow(/denied/);
    expect(fileSystem.files.size).toBe(0);
  });
});

describe('Windows native service and workflow source contracts', () => {
  it('composes Linux and Windows through the shared lifecycle service boundary', () => {
    const lifecycle = readFileSync(
      resolve(osRoot, 'scripts', 'lifecycle.ts'),
      'utf8',
    );

    expect(lifecycle).toContain('createLinuxPlatformAdapter');
    expect(lifecycle).toContain('createWindowsServiceController');
    expect(lifecycle).toContain("platform === 'linux'");
    expect(lifecycle).toContain("platform === 'win32'");
    expect(lifecycle).toContain('createDefaultLifecycleServiceController');
    expect(lifecycle).not.toContain("|| 'S-1-0-0'");
  });

  it('ships a per-user native host that owns the Bun process tree', () => {
    const service = readFileSync(
      resolve(osRoot, 'native', 'windows-service', 'Program.cs'),
      'utf8',
    );

    expect(service).not.toContain('ServiceBase');
    expect(service).toContain('Registry.CurrentUser');
    expect(service).toMatch(/CreateProcessW\(executable,[\s\S]*?IntPtr.Zero, false, CREATE_NO_WINDOW/);
    expect(service).toContain('CloseHandle(host.hProcess)');
    expect(service).toContain('TerminateProcess(host.hProcess');
    expect(service).toContain('ready.Set()');
    expect(service).toContain('ready.Reset()');
    expect(service).toContain('WindowsBuiltInRole.Administrator');
    expect(service).toContain('WindowsIdentity.GetCurrent()');
    expect(service).toContain('settings.UserSid');
    expect(service).not.toContain('EnvironmentVariables["USERPROFILE"] =');
    expect(service).toContain('JOB_OBJECT_LIMIT_BREAKAWAY_OK');
    expect(service).toContain('CREATE_BREAKAWAY_FROM_JOB');
    expect(service).toContain('--launch-lifecycle');
    expect(service).toContain('Path.Combine(settings.RuntimeCurrent, "scripts", "native-lifecycle-operation.ts")');
    expect(service).toContain('JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE');
    expect(service).toContain('UseShellExecute = false');
    expect(service).toContain('CreateNoWindow = true');
    expect(service).toContain('CONSUELO_HOME');
    expect(service).toContain('try { child.Kill(); }');
    expect(service).toContain('child.CancelOutputRead()');
    expect(service).toContain('child.CancelErrorRead()');
    expect(service).toContain('private readonly object logLock');
    expect(service).toContain('WriteLine(false, eventArgs.Data)');
    expect(service).toContain('WriteLine(true, eventArgs.Data)');
    expect(service).not.toMatch(/token|secret|password|credential/i);
  });

  it('provides predictable Debug and Release x64 service build outputs', () => {
    const project = readFileSync(
      resolve(
        osRoot,
        'native',
        'windows-service',
        'Consuelo.Windows.Service.csproj',
      ),
      'utf8',
    );

    expect(project).toContain("'Debug|x64'");
    expect(project).toContain('<OutputPath>bin\\Debug\\</OutputPath>');
    expect(project).toContain('<DebugType>full</DebugType>');
    expect(project).toContain("'Release|x64'");
  });

  it('runs the native Windows acceptance lane on windows-2025', () => {
    const workflow = readFileSync(
      resolve(
        osRoot,
        '..',
        '..',
        '.github',
        'workflows',
        'consuelo-os-distribution-environments.yaml',
      ),
      'utf8',
    );
    const nativeTestSelector = readFileSync(
      resolve(
        osRoot,
        '..',
        'workspace',
        'scripts',
        'ci',
        'run-changed-os-native-tests.mjs',
      ),
      'utf8',
    );

    expect(workflow).toContain('runner: windows-2025');
    expect(workflow).toContain('debian-linux-platform:');
    expect(workflow).toContain('tests/linux-platform.test.ts');
    expect(workflow).toContain('Build the Windows service host');
    expect(workflow).toContain('vswhere.exe');
    expect(workflow).toContain('Microsoft.Component.MSBuild');
    expect(workflow).toContain('Run native Windows platform acceptance');
    expect(workflow).toContain(
      'scripts/testing/windows-standard-user.ps1 -Test Platform',
    );
    const nativeAcceptance = workflow.indexOf(
      'Run native Windows platform acceptance',
    );
    const cleanup = workflow.indexOf(
      'Remove Windows service build intermediates',
    );
    const distributionContracts = workflow.indexOf(
      'Run selected native distribution contracts',
    );
    expect(cleanup).toBeGreaterThan(nativeAcceptance);
    expect(cleanup).toBeLessThan(distributionContracts);
    expect(workflow).toContain(
      'node packages/workspace/scripts/ci/run-changed-os-native-tests.mjs',
    );
    expect(nativeTestSelector).toContain("'tests/distribution'");
    expect(nativeTestSelector).toContain("'15000'");
    expect(workflow).toContain('packages/os/native/windows-service/bin');
    expect(workflow).toContain('packages/os/native/windows-service/obj');
  });

  it('keeps Windows heartbeats inside the user-managed runtime', () => {
    const installState = readFileSync(
      resolve(osRoot, 'scripts', 'lib', 'install-state.ts'),
      'utf8',
    );
    const serverMain = readFileSync(
      resolve(osRoot, 'scripts', 'server', 'main.ts'),
      'utf8',
    );

    expect(installState).not.toContain('workspace node heartbeat launchd service configured');
    expect(serverMain).toContain("process.platform === 'win32'");
    expect(serverMain).toContain('startWorkspaceNodeHeartbeatScheduler');
    expect(serverMain).toContain('workspace-node-heartbeat.json');
  });
});


describe('Windows native acceptance harness', () => {
  it('materializes the same supervisor entrypoint that the Windows service config launches', () => {
    const acceptance = readFileSync(
      resolve(osRoot, 'scripts/testing/windows-platform-acceptance.ps1'),
      'utf8',
    );

    expect(acceptance).toContain(
      "Join-Path $release 'scripts\\server\\supervisor.ts'",
    );
    expect(acceptance).not.toContain(
      "Join-Path $release 'scripts\\server\\main.ts'",
    );
  });
});
