import { closeSync, mkdtempSync, openSync, writeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export type CapturedStream = {
  text: string;
  chars: number;
  truncated: boolean;
  logPath?: string;
  logTruncated?: boolean;
  logError?: string;
};

export type OutputCapture = {
  append: (text: string) => void;
  finish: () => CapturedStream;
};

export type ProcessOutputCaptures = { stdout: OutputCapture; stderr: OutputCapture };

export function truncateForEnvelope(value: string, maxResultChars: number): string {
  return compactOutput(value, value, value.length, maxResultChars);
}

function compactOutput(head: string, tail: string, total: number, limit: number): string {
  if (total <= limit) return head;
  let omittedChars = total;
  let marker = '';
  let remainingChars = limit;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    marker = '\n... omitted ' + omittedChars + ' chars ...\n';
    if (marker.length >= limit) return head.slice(0, limit);
    remainingChars = limit - marker.length;
    const next = total - remainingChars;
    if (next === omittedChars) break;
    omittedChars = next;
  }
  marker = '\n... omitted ' + omittedChars + ' chars ...\n';
  if (marker.length >= limit) return head.slice(0, limit);
  remainingChars = limit - marker.length;
  const headChars = Math.floor(remainingChars / 2);
  const tailChars = remainingChars - headChars;
  return head.slice(0, headChars) + marker + tail.slice(tail.length - tailChars);
}

export function createUnboundedOutputCapture(): OutputCapture {
  let text = '';
  return {
    append: (chunk) => { text += chunk; },
    finish: () => ({ text, chars: text.length, truncated: false }),
  };
}

export const MAX_RETAINED_OUTPUT_BYTES = 16 * 1024 * 1024;

// Keep only the head/tail in memory. Create private local logs lazily on overflow;
// never allow a noisy process to consume unlimited memory or disk in one call.
export function createBoundedOutputCaptures(
  limit: number,
  maxLogBytes = MAX_RETAINED_OUTPUT_BYTES,
): ProcessOutputCaptures {
  let dir: string | undefined;
  const getDir = () => dir ??= mkdtempSync(join(tmpdir(), 'consuelo-mac-call-'));

  function stream(name: string): OutputCapture {
    let head = '';
    let tail = '';
    let chars = 0;
    let fd: number | undefined;
    let logPath: string | undefined;
    let logBytes = 0;
    let logTruncated = false;
    let logError: string | undefined;
    let finished: CapturedStream | undefined;

    function retain(text: string): void {
      if (logError || logTruncated) return;
      try {
        if (fd === undefined) {
          const target = join(getDir(), name + '.log');
          fd = openSync(target, 'wx', 0o600);
          logPath = target;
        }
        const bytes = Buffer.from(text, 'utf8');
        const length = Math.min(bytes.length, maxLogBytes - logBytes);
        let offset = 0;
        while (offset < length) {
          const count = writeSync(fd, bytes, offset, length - offset);
          if (count === 0) throw new Error('output log write made no progress');
          offset += count;
          logBytes += count;
        }
        if (length < bytes.length) logTruncated = true;
      } catch (error: unknown) {
        logError = error instanceof Error ? error.message : String(error);
      }
    }

    return {
      append(chunk) {
        if (finished || !chunk.length) return;
        const previous = chars;
        chars += chunk.length;
        if (previous <= limit && chars > limit) {
          retain(head);
        }
        if (chars > limit) retain(chunk);
        if (head.length < limit) head += chunk.slice(0, limit - head.length);
        tail = chunk.length >= limit ? chunk.slice(-limit) : (tail + chunk).slice(-limit);
      },
      finish() {
        if (finished) return finished;
        if (fd !== undefined) {
          try { closeSync(fd); }
          catch (error: unknown) { logError ??= error instanceof Error ? error.message : String(error); }
          fd = undefined;
        }
        finished = {
          text: compactOutput(head, tail, chars, limit),
          chars,
          truncated: chars > limit,
          ...(logPath ? { logPath, logTruncated: logTruncated || Boolean(logError) } : {}),
          ...(logError ? { logError } : {}),
        };
        return finished;
      },
    };
  }

  return { stdout: stream('stdout'), stderr: stream('stderr') };
}
