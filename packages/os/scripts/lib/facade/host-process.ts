import { spawn } from 'node:child_process';
import { constants } from 'node:os';
import { PROCESS_TERMINATION_GRACE_MS, registerProcessTreeCleanup, shouldUseDetachedProcessGroup, terminateProcessTree } from './process-tree';
import { createUnboundedOutputCapture, type CapturedStream, type ProcessOutputCaptures } from './execution-output';

export type HostProcessOptions = {
  cwd: string;
  env: NodeJS.ProcessEnv;
  timeoutMs: number;
  stdin?: string;
  stdinFd?: number;
  captures?: ProcessOutputCaptures;
};

export type HostProcessResult = {
  stdout: CapturedStream;
  stderr: CapturedStream;
  exitCode: number;
  timedOut: boolean;
  runtimeMissing: boolean;
  signal?: NodeJS.Signals;
  spawnError?: string;
  stdinError?: string;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function errorCode(error: unknown): string | undefined {
  return typeof error === 'object' && error !== null && 'code' in error
    && typeof error.code === 'string' ? error.code : undefined;
}

// Policy-free runner. Callers choose the executable, environment and any sandbox.
// Never retry here: the process may already have performed side effects.
export function runHostProcess(command: string, args: string[], options: HostProcessOptions): Promise<HostProcessResult> {
  const stdout = options.captures?.stdout ?? createUnboundedOutputCapture();
  const stderr = options.captures?.stderr ?? createUnboundedOutputCapture();

  return new Promise((resolve) => {
    let child: ReturnType<typeof spawn>;
    try {
      child = spawn(command, args, {
        cwd: options.cwd,
        detached: shouldUseDetachedProcessGroup(),
        env: options.env,
        stdio: [options.stdinFd ?? 'pipe', 'pipe', 'pipe'],
      });
    } catch (error: unknown) {
      const message = errorMessage(error);
      stderr.append(message);
      resolve({
        stdout: stdout.finish(), stderr: stderr.finish(),
        exitCode: 1, timedOut: false, runtimeMissing: errorCode(error) === 'ENOENT',
        spawnError: message,
      });
      return;
    }

    let settled = false;
    let timedOut = false;
    let stdinError: string | undefined;
    let killTimer: NodeJS.Timeout | undefined;
    const cleanup = registerProcessTreeCleanup(child);

    const stop = (): void => {
      terminateProcessTree(child, 'SIGTERM');
      if (!killTimer) {
        killTimer = setTimeout(() => terminateProcessTree(child, 'SIGKILL'), PROCESS_TERMINATION_GRACE_MS);
      }
    };

    const timer = setTimeout(() => {
      timedOut = true;
      stop();
    }, options.timeoutMs);

    const complete = (code: number | null, signal: NodeJS.Signals | null, spawnError?: string, runtimeMissing = false): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (killTimer) clearTimeout(killTimer);
      // A shell can exit before a descendant that closed its stdio. Kill the
      // remaining group on interrupted calls even when close arrived early.
      if (timedOut || stdinError) terminateProcessTree(child, 'SIGKILL');
      cleanup();
      const exitCode = timedOut || stdinError || spawnError ? 1
        : signal ? 128 + (constants.signals[signal] ?? 0) : code ?? 1;
      resolve({
        stdout: stdout.finish(),
        stderr: stderr.finish(),
        exitCode,
        timedOut,
        runtimeMissing,
        ...(signal ? { signal } : {}),
        ...(spawnError ? { spawnError } : {}),
        ...(stdinError ? { stdinError } : {}),
      });
    };

    const failStdin = (error: unknown): void => {
      if (settled || stdinError || ['EPIPE', 'ERR_STREAM_DESTROYED'].includes(errorCode(error) || '')) return;
      stdinError = errorMessage(error);
      stderr.append('\n' + stdinError);
      clearTimeout(timer);
      stop();
    };

    child.stdout?.setEncoding('utf8');
    child.stderr?.setEncoding('utf8');
    child.stdout?.on('data', (chunk: string) => stdout.append(chunk));
    child.stderr?.on('data', (chunk: string) => stderr.append(chunk));
    child.stdin?.on('error', failStdin);
    child.once('error', (error: NodeJS.ErrnoException) => {
      stderr.append(errorMessage(error));
      complete(null, null, errorMessage(error), error.code === 'ENOENT');
    });
    child.once('close', (code, signal) => complete(code, signal));
    if (child.stdin) {
      try { child.stdin.end(options.stdin ?? ''); }
      catch (error: unknown) { failStdin(error); }
    }
  });
}
