import { closeSync, fstatSync, openSync, statSync, constants } from 'node:fs';
import path from 'node:path';
import { MacExecInput } from '../facade/schemas';
import { createToolResult, createTraceId, getErrorMessage } from '../facade/errors';
import { createBoundedOutputCaptures, truncateForEnvelope } from '../facade/execution-output';
import { runHostProcess } from '../facade/host-process';
import type { ErrorCode, ToolResult } from '../facade/types';

export const DEFAULT_MAC_RESULT_CHARS = 20_000;
const DEFAULT_MAC_TIMEOUT_MS = 300_000;

export type MacCallContext = {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  timeoutMs?: number;
  traceId?: string;
  requestId?: string;
  now?: () => number;
};

export type MacCallData = {
  stdout: string;
  stderr: string;
  cwd: string;
  executionMode: 'shell' | 'argv' | 'script';
  stdoutChars: number;
  stderrChars: number;
  truncated: boolean;
  stdoutLogPath?: string;
  stderrLogPath?: string;
  stdoutLogTruncated?: boolean;
  stderrLogTruncated?: boolean;
  stdoutLogError?: string;
  stderrLogError?: string;
  failureKind?: 'exit' | 'signal' | 'timeout' | 'runtime_missing' | 'spawn' | 'stdin' | 'invalid_cwd' | 'input_file';
  signal?: NodeJS.Signals;
  fallbackReason?: string;
  relatedTaskSession?: string;
};

export async function executeMacCall(rawInput: unknown, context: MacCallContext = {}): Promise<ToolResult<MacCallData | Record<string, unknown> | null>> {
  const startedAt = (context.now ?? Date.now)();
  const traceId = context.traceId ?? createTraceId();
  const parsed = MacExecInput.safeParse(rawInput);
  const requestId = context.requestId ?? (parsed.success ? parsed.data.requestId : undefined);
  const result = (ok: boolean, code: ErrorCode, message: string, data: MacCallData | Record<string, unknown> | null, exitCode = ok ? 0 : 1, stderr = '') =>
    createToolResult({ ok, code, message, data, exitCode, stderr: truncateForEnvelope(stderr, 2_000), durationMs: Math.max(0, (context.now ?? Date.now)() - startedAt), traceId, requestId, now: context.now });

  if (!parsed.success) return result(false, 'VALIDATION_ERROR', parsed.error.issues.map(issue => issue.message).join('; '), null);
  const input = parsed.data;
  if (input.dryRun) return result(true, 'DRY_RUN', 'dry run: command was validated but not executed', null);
  const cwd = path.resolve(context.cwd ?? process.cwd(), input.cwd ?? '.');
  const executionMode = input.executable ? 'argv' : input.scriptFile ? 'script' : 'shell';
  const attribution = {
    ...(input.fallbackReason ? { fallbackReason: input.fallbackReason } : {}),
    ...(input.relatedTaskSession ? { relatedTaskSession: input.relatedTaskSession } : {}),
  };
  const failure = (failureKind: NonNullable<MacCallData['failureKind']>, message: string) =>
    result(false, 'COMMAND_FAILED', message, { stdout: '', stderr: message, cwd, executionMode, stdoutChars: 0, stderrChars: message.length, truncated: false, failureKind, ...attribution }, 1, message);
  try {
    if (!statSync(cwd).isDirectory()) return failure('invalid_cwd', 'working directory is not a directory');
  } catch (error: unknown) {
    return failure('invalid_cwd', getErrorMessage(error));
  }

  let stdinFd: number | undefined;
  try {
    const command = input.executable || '/bin/sh';
    const args = input.executable ? input.args ?? [] : input.scriptFile ? [path.resolve(cwd, input.scriptFile), ...(input.args ?? [])] : ['-c', input.command ?? ''];
    try {
      if (input.scriptFile && !statSync(path.resolve(cwd, input.scriptFile)).isFile()) throw new Error('scriptFile must be a regular file');
      if (input.stdinFile) {
        stdinFd = openSync(path.resolve(cwd, input.stdinFile), constants.O_RDONLY | constants.O_NONBLOCK);
        if (!fstatSync(stdinFd).isFile()) throw new Error('stdinFile must be a regular file');
      }
    } catch (error: unknown) {
      return failure('input_file', getErrorMessage(error));
    }

    const timeoutMs = context.timeoutMs ?? input.timeout ?? DEFAULT_MAC_TIMEOUT_MS;
    const run = await runHostProcess(command, args, {
      cwd, env: context.env ?? process.env, stdin: input.stdin, stdinFd,
      timeoutMs, captures: createBoundedOutputCaptures(input.maxResultChars ?? DEFAULT_MAC_RESULT_CHARS),
    });
    const failureKind = run.timedOut ? 'timeout' : run.runtimeMissing ? 'runtime_missing'
      : run.spawnError ? 'spawn' : run.stdinError ? 'stdin' : run.signal ? 'signal'
      : run.exitCode !== 0 ? 'exit' : undefined;
    const data: MacCallData = {
      stdout: run.stdout.text, stderr: run.stderr.text, cwd, executionMode,
      stdoutChars: run.stdout.chars, stderrChars: run.stderr.chars,
      truncated: run.stdout.truncated || run.stderr.truncated,
      ...(run.stdout.logPath ? { stdoutLogPath: run.stdout.logPath, stdoutLogTruncated: run.stdout.logTruncated } : {}),
      ...(run.stderr.logPath ? { stderrLogPath: run.stderr.logPath, stderrLogTruncated: run.stderr.logTruncated } : {}),
      ...(run.stdout.logError ? { stdoutLogError: run.stdout.logError } : {}),
      ...(run.stderr.logError ? { stderrLogError: run.stderr.logError } : {}),
      ...(failureKind ? { failureKind } : {}),
      ...(run.signal ? { signal: run.signal } : {}),
      ...attribution,
    };
    if (failureKind === 'timeout') return result(false, 'TIMEOUT', 'mac command timed out after ' + timeoutMs + 'ms', data, run.exitCode, data.stderr);
    if (failureKind === 'runtime_missing') return result(false, 'CLI_MISSING', 'mac executable was not found', data, run.exitCode, data.stderr);
    if (failureKind) return result(false, 'COMMAND_FAILED', 'mac command failed: ' + failureKind, data, run.exitCode, data.stderr);
    return result(true, 'OK', 'mac command completed', data, 0, data.stderr);
  } finally {
    if (stdinFd !== undefined) closeSync(stdinFd);
  }
}
