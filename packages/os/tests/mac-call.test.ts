import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { executeTool } from '../scripts/lib/facade/executor';
import { createBoundedOutputCaptures } from '../scripts/lib/facade/execution-output';
import { redactTraceJson } from '../scripts/lib/redaction';

const call = (input: Record<string, unknown>, cwd: string, tool = 'mac.call') =>
  executeTool<Record<string, unknown>>(tool, { cwd, ...input }, { cwd, logMode: 'silent' });

describe('host execution modernization', () => {
  it('preserves arbitrary shell syntax and the legacy alias', async () => {
    const root = mkdtempSync(join(tmpdir(), 'mac-call-test-'));
    try {
      for (const tool of ['mac.call', 'mac.exec']) {
        const result = await call({ command: 'printf "%s" "$(printf hello)" | tr a-z A-Z' }, root, tool);
        expect(result.ok).toBe(true);
        expect(result.data).toMatchObject({ stdout: 'HELLO', stderr: '', cwd: root, executionMode: 'shell' });
      }
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it('passes literal argv and inline stdin without shell interpretation', async () => {
    const root = mkdtempSync(join(tmpdir(), 'mac-call-test-'));
    try {
      const result = await call({ executable: process.execPath, args: ['-e', 'process.stdin.on("data", c => process.stdout.write(c)); process.stdout.write(process.argv[1]);', 'a ; $(printf WRONG)'], stdin: ' input' }, root);
      expect(result.ok).toBe(true);
      expect(result.data).toMatchObject({ stdout: 'a ; $(printf WRONG) input', executionMode: 'argv' });
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it('accepts shell script and stdin files relative to cwd', async () => {
    const root = mkdtempSync(join(tmpdir(), 'mac-call-test-'));
    try {
      writeFileSync(join(root, 'script with spaces.sh'), 'printf "prefix:"; cat');
      writeFileSync(join(root, 'input.txt'), 'file contents');
      const result = await call({ scriptFile: 'script with spaces.sh', stdinFile: 'input.txt' }, root);
      expect(result.ok).toBe(true);
      expect(result.data).toMatchObject({ stdout: 'prefix:file contents', executionMode: 'script' });
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it('rejects ambiguous sources and preserves dry-run without side effects', async () => {
    const root = mkdtempSync(join(tmpdir(), 'mac-call-test-'));
    try {
      for (const input of [
        { command: 'true', executable: '/bin/true' },
        { command: 'true', stdin: '', stdinFile: 'input.txt' },
        { command: 'true', args: ['unexpected'] },
        { maxResultChars: 0, command: 'true' },
      ]) {
        expect((await call(input, root)).code).toBe('VALIDATION_ERROR');
      }
      const result = await call({ command: 'touch did-not-run', dryRun: true }, root);
      expect(result.code).toBe('DRY_RUN');
      expect(existsSync(join(root, 'did-not-run'))).toBe(false);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it('distinguishes nonzero exits, missing executables, signal termination and timeout', async () => {
    const root = mkdtempSync(join(tmpdir(), 'mac-call-test-'));
    try {
      const exit = await call({ command: 'printf error >&2; exit 7' }, root);
      expect(exit).toMatchObject({ ok: false, code: 'COMMAND_FAILED', exitCode: 7, data: { stderr: 'error', failureKind: 'exit' } });
      const missing = await call({ executable: join(root, 'not-an-executable') }, root);
      expect(missing).toMatchObject({ ok: false, code: 'CLI_MISSING', data: { failureKind: 'runtime_missing' } });
      const signal = await call({ command: 'kill -TERM $$' }, root);
      expect(signal).toMatchObject({ ok: false, code: 'COMMAND_FAILED', data: { failureKind: 'signal', signal: 'SIGTERM' } });
      const timeout = await call({ command: 'printf started; sleep 10', timeout: 120 }, root);
      expect(timeout).toMatchObject({ ok: false, code: 'TIMEOUT', data: { failureKind: 'timeout', stdout: 'started' } });
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it('bounds both output streams and keeps private full logs when truncated', async () => {
    const root = mkdtempSync(join(tmpdir(), 'mac-call-test-'));
    let logDir: string | undefined;
    try {
      const result = await call({ executable: process.execPath, args: ['-e', 'process.stdout.write("x".repeat(10000)); process.stderr.write("y".repeat(10000));'], maxResultChars: 128 }, root);
      expect(result.ok).toBe(true);
      expect(result.data).toMatchObject({ truncated: true, stdoutChars: 10000, stderrChars: 10000 });
      expect(String(result.data.stdout).length).toBeLessThanOrEqual(128);
      expect(String(result.data.stderr).length).toBeLessThanOrEqual(128);
      const stdoutLog = String(result.data.stdoutLogPath);
      const stderrLog = String(result.data.stderrLogPath);
      logDir = join(stdoutLog, '..');
      expect(readFileSync(stdoutLog, 'utf8')).toBe('x'.repeat(10000));
      expect(readFileSync(stderrLog, 'utf8')).toBe('y'.repeat(10000));
      if (process.platform !== 'win32') {
        expect(statSync(logDir).mode & 0o077).toBe(0);
        expect(statSync(stdoutLog).mode & 0o077).toBe(0);
      }
    } finally {
      if (logDir && logDir !== '.') rmSync(logDir, { recursive: true, force: true });
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('caps retained logs independently from the returned head and tail', () => {
    const captures = createBoundedOutputCaptures(64, 96);
    const first = 'a'.repeat(40);
    const second = 'b'.repeat(40);
    const third = 'c'.repeat(120);
    captures.stdout.append(first);
    captures.stdout.append(second);
    captures.stdout.append(third);
    const result = captures.stdout.finish();
    try {
      expect(result).toMatchObject({ chars: 200, truncated: true, logTruncated: true });
      expect(result.text.length).toBeLessThanOrEqual(64);
      expect(result.text.startsWith('a')).toBe(true);
      expect(result.text.endsWith('c')).toBe(true);
      expect(readFileSync(result.logPath!, 'utf8')).toBe((first + second + third).slice(0, 96));
      expect(captures.stderr.finish()).toEqual({ text: '', chars: 0, truncated: false });
    } finally {
      if (result.logPath) rmSync(join(result.logPath, '..'), { recursive: true, force: true });
    }
  });

  it('terminates timed-out descendants that ignore SIGTERM and close their output', async () => {
    const root = mkdtempSync(join(tmpdir(), 'mac-call-test-'));
    try {
      const result = await call({ command: '(trap "" TERM; sleep 1; touch escaped) >/dev/null 2>&1 & printf child-started; sleep 10', timeout: 150 }, root);
      expect(result).toMatchObject({ code: 'TIMEOUT', data: { stdout: 'child-started' } });
      await new Promise(resolve => setTimeout(resolve, 1_200));
      expect(existsSync(join(root, 'escaped'))).toBe(false);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it('retains non-authoritative trace attribution but not raw inline stdin', () => {
    const result = redactTraceJson({ stdin: 'private stdin contents', fallbackReason: 'recovery', relatedTaskSession: 'tsk_unavailable' });
    expect(result).toMatchObject({ fallbackReason: 'recovery', relatedTaskSession: 'tsk_unavailable' });
    expect(JSON.stringify(result)).not.toContain('private stdin contents');
  });

  it('allows optional fallback attribution without requiring or impersonating a task', async () => {
    const root = mkdtempSync(join(tmpdir(), 'mac-call-test-'));
    try {
      const result = await call({ command: 'printf recovered', fallbackReason: 'worktree routing unavailable', relatedTaskSession: 'tsk_unavailable' }, root);
      expect(result.ok).toBe(true);
      expect(result.data).toMatchObject({ stdout: 'recovered', fallbackReason: 'worktree routing unavailable', relatedTaskSession: 'tsk_unavailable' });
      const invalid = await call({ command: 'printf not-run', taskSession: 'tsk_unavailable' }, root);
      expect(invalid.code).toBe('TASK_SESSION_NOT_FOUND');
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
});
