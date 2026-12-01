import { existsSync, realpathSync } from 'node:fs';
import { join } from 'node:path';

import { Effect } from 'effect';

import { runHostProcess } from '../facade/host-process';
import { resolveConsueloHomeLayout } from '../consuelo-home';

export type RunResult = {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
  runtimeMissing: boolean;
  containmentUnavailable: boolean;
};

export type RunRuntimeOptions = {
  cwd: string;
  env: NodeJS.ProcessEnv;
  stdin?: string;
  timeoutMs: number;
  writeBoundaryRoot?: string;
  scratchRoot?: string;
  requireContainment?: boolean;
  allowBoundaryWrites?: boolean;
};

const DARWIN_SANDBOX_EXEC = '/usr/bin/sandbox-exec';
const DARWIN_WRITE_CONTAINMENT_PROFILE = [
  '(version 1)',
  '(deny default)',
  '(allow process*)',
  '(allow file-read*)',
  '(deny file-read* (subpath (param "CONSUELO_KEYS_ROOT")) (subpath (param "CONSUELO_SECURITY_ROOT")) (subpath (param "CONSUELO_TUNNELS_ROOT")))',
  '(allow file-write* (subpath (param "WRITE_ROOT")) (subpath (param "SCRATCH_ROOT")) (literal "/dev/null"))',
  '(allow network*)',
  '(allow sysctl-read)',
  '(allow mach-lookup)',
  '(allow signal)',
  '(allow ipc-posix*)',
].join('');
const DARWIN_READ_CONTAINMENT_PROFILE = [
  '(version 1)',
  '(deny default)',
  '(allow process*)',
  '(allow file-read*)',
  '(deny file-read* (subpath (param "CONSUELO_KEYS_ROOT")) (subpath (param "CONSUELO_SECURITY_ROOT")) (subpath (param "CONSUELO_TUNNELS_ROOT")))',
  '(allow file-write* (subpath (param "SCRATCH_ROOT")) (literal "/dev/null"))',
  '(allow network*)',
  '(allow sysctl-read)',
  '(allow mach-lookup)',
  '(allow signal)',
  '(allow ipc-posix*)',
].join('');

function canonicalPath(value: string): string {
  return Effect.runSync(
    Effect.try({
      try: () => realpathSync(value),
      catch: () => value,
    }).pipe(Effect.catchAll((fallback) => Effect.succeed(fallback))),
  );
}

export const runRuntimeEffect = (command: string, args: string[], options: RunRuntimeOptions) => Effect.promise<RunResult>(() => {
  let spawnCommand = command;
  let spawnArgs = args;
  let spawnEnv = options.env;
  if (options.requireContainment === true) {
    if (
      process.platform !== 'darwin'
      || !existsSync(DARWIN_SANDBOX_EXEC)
      || !options.writeBoundaryRoot
      || !options.scratchRoot
    ) {
      return Promise.resolve({
        stdout: '',
        stderr: 'edit containment is unavailable on this node',
        exitCode: 1,
        timedOut: false,
        runtimeMissing: false,
        containmentUnavailable: true,
      });
    }

    const writeBoundaryRoot = canonicalPath(options.writeBoundaryRoot);
    const scratchRoot = canonicalPath(options.scratchRoot);
    const consueloHome = resolveConsueloHomeLayout(
      options.env.CONSUELO_HOME
        ?? options.env.WORKSPACE_DAEMON_CONSUELO_HOME
        ?? options.env.CONSUELO_OS_HOME,
    ).home;
    const keysRoot = canonicalPath(join(consueloHome, 'node', 'keys'));
    const securityRoot = canonicalPath(join(consueloHome, 'node', 'security', 'generated'));
    const tunnelsRoot = canonicalPath(join(consueloHome, 'node', 'tunnels'));
    spawnCommand = DARWIN_SANDBOX_EXEC;
    spawnArgs = [
      '-p',
      options.allowBoundaryWrites === true
        ? DARWIN_WRITE_CONTAINMENT_PROFILE
        : DARWIN_READ_CONTAINMENT_PROFILE,
      '-D',
      `WRITE_ROOT=${writeBoundaryRoot}`,
      '-D',
      `SCRATCH_ROOT=${scratchRoot}`,
      '-D',
      `CONSUELO_KEYS_ROOT=${keysRoot}`,
      '-D',
      `CONSUELO_SECURITY_ROOT=${securityRoot}`,
      '-D',
      `CONSUELO_TUNNELS_ROOT=${tunnelsRoot}`,
      command,
      ...args,
    ];
    spawnEnv = {
      ...options.env,
      TMPDIR: scratchRoot + '/',
      TMP: scratchRoot,
      TEMP: scratchRoot,
      XDG_CACHE_HOME: scratchRoot,
      PYTHONPYCACHEPREFIX: scratchRoot,
    };
  }

  return runHostProcess(spawnCommand, spawnArgs, {
    cwd: options.cwd,
    env: spawnEnv,
    stdin: options.stdin,
    timeoutMs: options.timeoutMs,
  }).then((run) => ({
    stdout: run.stdout.text,
    stderr: run.stderr.text,
    exitCode: run.exitCode,
    timedOut: run.timedOut,
    runtimeMissing: run.runtimeMissing,
    containmentUnavailable: false,
  }));
});
