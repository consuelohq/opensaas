const REDACTED = '[REDACTED]';
const REDACTED_SECRET = '[REDACTED_SECRET]';
const REDACTED_RAW_PAYLOAD = '[REDACTED_RAW_PAYLOAD]';

const SENSITIVE_KEY_PATTERN = /(?:password|passphrase|secret|token|api[_-]?key|authorization|cookie|credential|private[_-]?key|client[_-]?secret|session|jwt)/i;
const RAW_PAYLOAD_KEY_PATTERN = /^(?:raw|rawPayload|rawBody|requestBody|responseBody|body|payload|stdin)$/i;
const SENSITIVE_QUERY_KEY_PATTERN = /(?:password|passphrase|secret|token|api[_-]?key|authorization|cookie|credential|private[_-]?key|client[_-]?secret|session|jwt)/i;
const LOG_CORRELATION_STRING_KEYS = new Set([
  'traceId',
  'trace_id',
  'mcpTraceId',
  'mcp_trace_id',
  'requestId',
  'request_id',
  'recordId',
]);
const TRACE_SAFE_STRING_KEYS = new Set([
  'traceId',
  'trace_id',
  'mcpTraceId',
  'mcp_trace_id',
  'requestId',
  'request_id',
  'recordId',
  'principalKey',
  'taskSession',
  'task_session',
  'branch',
  'worktree',
  'stdoutLogPath',
  'stderrLogPath',
  'rawLogPath',
]);
const TRACE_TOKEN_COUNT_KEY_PATTERN = /^(?:input|output|total|reasoning(?:_?output)?|cached|cache_?read)_?tokens?$/i;

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPrivateConversationPayload(value: Record<string, unknown>, key: string): boolean {
  return (key === 'history' || key === 'handoff')
    && (value.action === 'history' || value.action === 'handoff')
    && typeof value.conversationId === 'string'
    && typeof value.provider === 'string';
}

function traceRecord(value: unknown): Record<string, unknown> | undefined {
  return isPlainObject(value) ? value as Record<string, unknown> : undefined;
}

// These bundled script names are also public executor aliases. Keep this check independent of
// the active node manifest so it can redact rejected calls and historical provider events.
function privateCompositionName(tool: unknown): unknown {
  if (tool === 'computer-use') return 'computer.use';
  if (tool === 'code-run') return 'code.run';
  return tool;
}

/** Follow trusted facade composition metadata, including rejected and legacy batches. */
export function hasPrivateComputerUse(tool: string, input: unknown, result?: unknown, depth = 0): boolean {
  const name = privateCompositionName(tool);
  if (name === 'computer.use' || depth > 64) return true;
  if (name !== 'code.run' && name !== 'batch') return false;
  const data = traceRecord(traceRecord(result)?.data);
  if (name === 'code.run') {
    if (data?.privateComputerUse === true || !Array.isArray(data?.operations)) return true;
    return data.operations.some(item => {
      const operation = privateCompositionName(traceRecord(item)?.tool);
      return operation === 'computer.use' || (operation === 'batch' && data.privateComputerUse !== false);
    });
  }
  const steps = traceRecord(input)?.steps;
  const results = Array.isArray(data?.results) ? data.results : [];
  return Array.isArray(steps) && steps.some((item, index) => {
    const step = traceRecord(item);
    if (!step || typeof step.tool !== 'string') return false;
    return hasPrivateComputerUse(step.tool, step.input, results[index], depth + 1)
      || (step.args !== step.input && hasPrivateComputerUse(step.tool, step.args, results[index], depth + 1));
  });
}

function approximateBytes(value) {
  try {
    return Buffer.byteLength(typeof value === 'string' ? value : JSON.stringify(value));
  } catch {
    return 0;
  }
}

function looksLikeSensitiveKey(key) {
  return SENSITIVE_KEY_PATTERN.test(key);
}

function looksLikeRawPayloadKey(key) {
  return RAW_PAYLOAD_KEY_PATTERN.test(key);
}

function redactUrlQuery(value) {
  try {
    const parsed = new URL(value);
    let changed = false;
    for (const key of [...parsed.searchParams.keys()]) {
      if (SENSITIVE_QUERY_KEY_PATTERN.test(key)) {
        parsed.searchParams.set(key, REDACTED);
        changed = true;
      }
    }
    return changed ? parsed.toString() : value;
  } catch {
    return value;
  }
}

function redactHighConfidenceText(value) {
  let text = redactUrlQuery(String(value));
  text = text.replace(/Bearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, `Bearer ${REDACTED_SECRET}`);
  text = text.replace(/\b(sk|pk|rk|xox[baprs]|gh[pousr])_[A-Za-z0-9_=-]{12,}\b/g, REDACTED_SECRET);
  text = text.replace(/(?:\+?1[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/g, (match) => {
    const digits = match.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) return match;
    return `[REDACTED_PHONE:${digits.slice(-4)}]`;
  });
  return text;
}

export function redactText(value) {
  let text = redactHighConfidenceText(value);
  text = text.replace(/\b[A-Za-z0-9+/=_-]{40,}\b/g, (match) => {
    if (match.startsWith('trc_')) return match;
    return REDACTED_SECRET;
  });
  return text;
}

export function redactTraceText(value) {
  return redactHighConfidenceText(value);
}

function redactValueInternal(value, key, seen) {
  if (key && LOG_CORRELATION_STRING_KEYS.has(key) && typeof value === 'string') return value;
  if (key && looksLikeSensitiveKey(key)) return REDACTED_SECRET;
  if (key && looksLikeRawPayloadKey(key)) {
    return {
      redacted: true,
      type: REDACTED_RAW_PAYLOAD,
      bytes: approximateBytes(value),
    };
  }

  if (typeof value === 'string') return redactText(value);
  if (typeof value === 'bigint') return value.toString();
  if (value === null || value === undefined) return value;
  if (typeof value !== 'object') return value;

  if (seen.has(value)) return '[REDACTED_CIRCULAR]';
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redactValueInternal(item, undefined, seen));
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactText(value.message),
    };
  }

  if (!isPlainObject(value)) {
    return redactText(String(value));
  }

  const output = {};
  for (const [entryKey, entryValue] of Object.entries(value)) {
    output[entryKey] = isPrivateConversationPayload(value, entryKey) ? REDACTED_RAW_PAYLOAD : redactValueInternal(entryValue, entryKey, seen);
  }
  return output;
}

function redactTraceValueInternal(value, key, seen) {
  if (key === 'relatedTaskSession' && typeof value === 'string' && /^tsk_[A-Za-z0-9_-]{1,150}$/.test(value)) return value;
  if (key && TRACE_SAFE_STRING_KEYS.has(key) && typeof value === 'string') return value;
  if (key && TRACE_TOKEN_COUNT_KEY_PATTERN.test(key) && typeof value === 'number') return value;
  if (key && looksLikeSensitiveKey(key)) return REDACTED_SECRET;
  if (key && looksLikeRawPayloadKey(key)) {
    return {
      redacted: true,
      type: REDACTED_RAW_PAYLOAD,
      bytes: approximateBytes(value),
    };
  }

  if (typeof value === 'string') return redactTraceText(value);
  if (typeof value === 'bigint') return value.toString();
  if (value === null || value === undefined) return value;
  if (typeof value !== 'object') return value;

  if (seen.has(value)) return '[REDACTED_CIRCULAR]';
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redactTraceValueInternal(item, undefined, seen));
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactTraceText(value.message),
    };
  }

  if (!isPlainObject(value)) {
    return redactTraceText(String(value));
  }

  const output = {};
  for (const [entryKey, entryValue] of Object.entries(value)) {
    output[entryKey] = isPrivateConversationPayload(value, entryKey) ? REDACTED_RAW_PAYLOAD : redactTraceValueInternal(entryValue, entryKey, seen);
  }
  return output;
}

export function redactJson(value) {
  return redactValueInternal(value, undefined, new WeakSet());
}

export function redactTraceJson(value) {
  return redactTraceValueInternal(value, undefined, new WeakSet());
}

export function redactValue(value) {
  return redactJson(value);
}
