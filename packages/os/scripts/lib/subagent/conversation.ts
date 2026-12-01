import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { redactText } from '../redaction';
import type { SubagentPolicy, SubagentProvider } from './runtime';

export type ConversationInfo = {
  conversationId: string;
  nativeId: string;
  provider: SubagentProvider;
  title: string;
  cwd: string;
  updatedAt: string;
  source?: string;
};
export type ConversationMessage = { role: 'user' | 'assistant'; text: string };
export type ConversationHistory = { messages: ConversationMessage[]; truncated: boolean };
export type ResolvedConversation = ConversationInfo & {
  file: string;
  storage: 'jsonl' | 'sqlite';
  storedPermission?: boolean;
};
export type ConversationResumePlan = { ok: true; command: string[]; env?: NodeJS.ProcessEnv } | { ok: false; message: string };

const require = createRequire(import.meta.url);
const MAX_FILES = 4000;
const MAX_HISTORY_BYTES = 2 * 1024 * 1024;
const MAX_HEAD_BYTES = 128 * 1024;
const MAX_MESSAGE_CHARS = 4000;
const MAX_HISTORY_CHARS = 24000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const OPENCODE_ID = /^ses_[a-zA-Z0-9_-]{1,128}$/;

type RecordValue = Record<string, unknown>;
function record(value: unknown): RecordValue | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as RecordValue : undefined;
}
function str(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}
function parse(value: string): RecordValue | undefined {
  try { return record(JSON.parse(value)); } catch { return undefined; }
}
function home(env: NodeJS.ProcessEnv): string {
  return path.resolve(env.HOME || env.USERPROFILE || os.homedir());
}
function codexHome(env: NodeJS.ProcessEnv): string {
  return path.resolve(env.CODEX_HOME || path.join(home(env), '.codex'));
}
function piRoot(env: NodeJS.ProcessEnv): string {
  return path.resolve(env.PI_CODING_AGENT_SESSION_DIR || path.join(env.PI_CODING_AGENT_DIR || path.join(home(env), '.pi', 'agent'), 'sessions'));
}
function opencodeDb(env: NodeJS.ProcessEnv): string {
  return path.join(env.XDG_DATA_HOME || path.join(home(env), '.local', 'share'), 'opencode', 'opencode.db');
}
function validId(provider: SubagentProvider, id: string): boolean {
  return provider === 'opencode' ? OPENCODE_ID.test(id) : UUID.test(id);
}
function scope(provider: SubagentProvider, env: NodeJS.ProcessEnv): string {
  const root = provider === 'codex' ? codexHome(env) : provider === 'pi' ? piRoot(env) : opencodeDb(env);
  return createHash('sha256').update(JSON.stringify([os.hostname(), home(env), env.CONSUELO_HOME || env.CONSUELO_OS_HOME || '', provider, root])).digest('hex').slice(0, 24);
}
function reference(provider: SubagentProvider, id: string, env: NodeJS.ProcessEnv): string {
  return 'cv_' + scope(provider, env) + '.' + id;
}
function nativeId(provider: SubagentProvider, ref: string, env: NodeJS.ProcessEnv): string | null {
  const prefix = 'cv_' + scope(provider, env) + '.';
  if (!ref.startsWith(prefix)) return null;
  const id = ref.slice(prefix.length);
  return validId(provider, id) ? id : null;
}
function within(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate);
  return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
}
function safeFile(root: string, file: string): string | undefined {
  try {
    const realRoot = fs.realpathSync(root);
    const realFile = fs.realpathSync(file);
    if (!within(realRoot, realFile) || !fs.statSync(realFile).isFile()) return undefined;
    return realFile;
  } catch { return undefined; }
}
function filesIn(root: string, suffix: string, needle?: string): string[] {
  if (!fs.existsSync(root)) return [];
  const files: { file: string; mtime: number }[] = [];
  const queue = [root];
  let visited = 0;
  while (queue.length && visited < MAX_FILES) {
    const dir = queue.pop()!;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (++visited > MAX_FILES) break;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) queue.push(file);
      else if (entry.isFile() && entry.name.endsWith(suffix) && (!needle || entry.name.includes(needle))) {
        const safe = safeFile(root, file);
        if (safe) files.push({ file: safe, mtime: fs.statSync(safe).mtimeMs });
      }
    }
  }
  return files.sort((a, b) => b.mtime - a.mtime).map(item => item.file);
}
function readWindow(file: string, maxBytes: number, tail: boolean): { rows: RecordValue[]; truncated: boolean } {
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size;
    const length = Math.min(size, maxBytes);
    const start = tail ? size - length : 0;
    const buffer = Buffer.alloc(length);
    const count = fs.readSync(fd, buffer, 0, length, start);
    const lines = buffer.subarray(0, count).toString('utf8').split(/\r?\n/);
    if (start > 0) lines.shift();
    if (!tail && size > length) lines.pop();
    return { rows: lines.flatMap(line => { const item = parse(line); return item ? [item] : []; }), truncated: size > length };
  } finally { fs.closeSync(fd); }
}
function time(value: unknown, fallback: number): string {
  const parsed = typeof value === 'string' ? Date.parse(value) : typeof value === 'number' ? value < 1e12 ? value * 1000 : value : fallback;
  return new Date(Number.isFinite(parsed) ? parsed : fallback).toISOString();
}
function boundedText(value: string, limit: number): string {
  return String(redactText(value.slice(0, limit)));
}
function info(provider: SubagentProvider, id: string, env: NodeJS.ProcessEnv, cwd: string, title: string, updatedAt: string, source?: string): ConversationInfo {
  return { conversationId: reference(provider, id, env), nativeId: id, provider, cwd, title: boundedText(title, 200), updatedAt, ...(source ? { source: boundedText(source, 100) } : {}) };
}
type Query = { all: (...args: unknown[]) => unknown[]; get: (...args: unknown[]) => unknown };
type Database = { query: (sql: string) => Query; close: () => void };
function readonlyDb(file: string): Database {
  if (typeof (globalThis as { Bun?: unknown }).Bun !== 'undefined') {
    const { Database } = require('bun:sqlite') as { Database: new (filename: string, options: { readonly: boolean }) => Database };
    return new Database(file, { readonly: true });
  }
  const { DatabaseSync } = require('node:sqlite') as { DatabaseSync: new (filename: string, options: { readOnly: boolean }) => { prepare: (sql: string) => Query; close: () => void } };
  const db = new DatabaseSync(file, { readOnly: true });
  return { query: sql => db.prepare(sql), close: () => db.close() };
}
function withDb<T>(file: string, run: (db: Database) => T): T {
  const db = readonlyDb(file);
  try { return run(db); } finally { db.close(); }
}
function codexIndex(env: NodeJS.ProcessEnv): Map<string, RecordValue> {
  const result = new Map<string, RecordValue>();
  const root = codexHome(env);
  const file = safeFile(root, path.join(root, 'session_index.jsonl'));
  if (file) for (const row of readWindow(file, MAX_HISTORY_BYTES, true).rows) {
    const id = str(row.id);
    if (id && UUID.test(id)) result.set(id, row);
  }
  return result;
}
function codexDatabaseRows(env: NodeJS.ProcessEnv, exact?: string): Map<string, RecordValue> {
  const root = codexHome(env);
  const result = new Map<string, RecordValue>();
  if (!fs.existsSync(root)) return result;
  const file = fs.readdirSync(root).filter(name => /^state_\d+\.sqlite$/.test(name)).sort((a, b) => Number(b.match(/\d+/)?.[0]) - Number(a.match(/\d+/)?.[0]))[0];
  const safe = file && safeFile(root, path.join(root, file));
  if (!safe) return result;
  return withDb(safe, db => {
    const cols = new Set(db.query('PRAGMA table_info(threads)').all().flatMap(row => str(record(row)?.name) || []));
    if (!cols.has('id') || !cols.has('rollout_path')) return result;
    const select = ['id', 'rollout_path', 'cwd', 'title', 'name', 'updated_at', 'archived', 'originator'].filter(col => cols.has(col)).join(',');
    const sql = 'SELECT ' + select + ' FROM threads' + (exact ? ' WHERE id = ?' : '') + (cols.has('updated_at') ? ' ORDER BY updated_at DESC' : '') + ' LIMIT ' + MAX_FILES;
    const rows = exact ? db.query(sql).all(exact) : db.query(sql).all();
    for (const value of rows) {
      const row = record(value);
      const id = str(row?.id);
      if (row && id && UUID.test(id)) result.set(id, row);
    }
    return result;
  });
}
function codexConversations(env: NodeJS.ProcessEnv, exact?: string): ResolvedConversation[] {
  const root = path.join(codexHome(env), 'sessions');
  const indexed = codexIndex(env);
  const database = codexDatabaseRows(env, exact);
  const candidates = new Set<string>();
  for (const row of database.values()) {
    const file = str(row.rollout_path);
    const safe = file && safeFile(root, file);
    if (safe) candidates.add(safe);
  }
  for (const file of filesIn(root, '.jsonl', exact)) candidates.add(file);
  const results: ResolvedConversation[] = [];
  for (const file of candidates) {
    const meta = readWindow(file, MAX_HEAD_BYTES, false).rows.find(row => row.type === 'session_meta');
    const payload = record(meta?.payload);
    const id = str(payload?.id) || str(payload?.session_id);
    const cwd = str(payload?.cwd);
    if (!id || !UUID.test(id) || (exact && exact !== id) || !cwd || !path.isAbsolute(cwd)) continue;
    const db = database.get(id);
    if (db?.archived === 1 || db?.archived === true) continue;
    const index = indexed.get(id);
    const title = str(index?.thread_name) || str(db?.name) || str(db?.title) || 'Codex conversation';
    const mtime = fs.statSync(file).mtimeMs;
    results.push({ ...info('codex', id, env, cwd, title, time(db?.updated_at || index?.updated_at, mtime), str(payload?.originator)), file, storage: 'jsonl' });
  }
  return results;
}
function piConversations(env: NodeJS.ProcessEnv, exact?: string): ResolvedConversation[] {
  const root = piRoot(env);
  const results: ResolvedConversation[] = [];
  // Some Pi versions name session files with timestamps rather than their header id.
  for (const file of filesIn(root, '.jsonl')) {
    const head = readWindow(file, MAX_HEAD_BYTES, false);
    const meta = head.rows.find(row => row.type === 'session');
    const id = str(meta?.id);
    const cwd = str(meta?.cwd);
    if (!id || !UUID.test(id) || (exact && exact !== id) || !cwd || !path.isAbsolute(cwd)) continue;
    const tail = readWindow(file, MAX_HEAD_BYTES, true);
    const name = [...head.rows, ...tail.rows].filter(row => row.type === 'session_info').map(row => str(row.name)).filter(Boolean).pop();
    results.push({ ...info('pi', id, env, cwd, name || 'Pi conversation', time(undefined, fs.statSync(file).mtimeMs)), file, storage: 'jsonl' });
  }
  return results;
}
function opencodeConversations(env: NodeJS.ProcessEnv, exact?: string): ResolvedConversation[] {
  const requested = opencodeDb(env);
  const file = safeFile(path.dirname(requested), requested);
  if (!file) return [];
  return withDb(file, db => {
    const sql = 'SELECT id, title, directory, time_updated, permission FROM session WHERE time_archived IS NULL' + (exact ? ' AND id = ?' : '') + ' ORDER BY time_updated DESC LIMIT ' + MAX_FILES;
    const rows = exact ? db.query(sql).all(exact) : db.query(sql).all();
    return rows.flatMap(value => {
      const row = record(value);
      const id = str(row?.id);
      const cwd = str(row?.directory);
      if (!id || !OPENCODE_ID.test(id) || !cwd || !path.isAbsolute(cwd)) return [];
      const permission = row?.permission;
      return [{ ...info('opencode', id, env, cwd, str(row?.title) || 'OpenCode conversation', time(row?.time_updated, fs.statSync(file).mtimeMs)), file, storage: 'sqlite' as const, storedPermission: permission !== undefined && permission !== null && permission !== '[]' && permission !== '{}' }];
    });
  });
}
function discover(provider: SubagentProvider, env: NodeJS.ProcessEnv, exact?: string): ResolvedConversation[] {
  if (provider === 'codex') return codexConversations(env, exact);
  if (provider === 'pi') return piConversations(env, exact);
  if (provider === 'opencode') return opencodeConversations(env, exact);
  return [];
}
export function conversationMetadata(session: ResolvedConversation): ConversationInfo {
  const { conversationId, nativeId, provider, title, cwd, updatedAt, source } = session;
  return { conversationId, nativeId, provider, title, cwd, updatedAt, ...(source ? { source } : {}) };
}
export function listConversations(provider: SubagentProvider, env: NodeJS.ProcessEnv, options: { query?: string; cwd?: string; limit?: number } = {}): ConversationInfo[] {
  const query = options.query?.trim().toLowerCase();
  const limit = Math.max(1, Math.min(options.limit ?? 20, 50));
  const rows = discover(provider, env);
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(row.nativeId, (counts.get(row.nativeId) || 0) + 1);
  return rows.filter(row => counts.get(row.nativeId) === 1 && (!options.cwd || path.resolve(options.cwd) === path.resolve(row.cwd)) && (!query || [row.nativeId, row.title, row.cwd].some(value => value.toLowerCase().includes(query))))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, limit).map(conversationMetadata);
}
export function resolveConversation(provider: SubagentProvider, env: NodeJS.ProcessEnv, conversationId: string): ResolvedConversation | null {
  const id = nativeId(provider, conversationId, env);
  if (!id) return null;
  const rows = discover(provider, env, id);
  return rows.length === 1 ? rows[0] : null;
}
export function conversationForNativeId(provider: SubagentProvider, env: NodeJS.ProcessEnv, id: string): ResolvedConversation | null {
  return validId(provider, id) ? resolveConversation(provider, env, reference(provider, id, env)) : null;
}
export function nativeIdFromEvents(provider: SubagentProvider, stdout: string): string | undefined {
  const ids = new Set<string>();
  for (const line of stdout.split(/\r?\n/)) {
    const event = parse(line);
    const id = provider === 'codex' && event?.type === 'thread.started' ? str(event.thread_id) : provider === 'opencode' ? str(event?.sessionID) : undefined;
    if (id && validId(provider, id)) ids.add(id);
  }
  return ids.size === 1 ? [...ids][0] : undefined;
}
function textContent(content: unknown): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.flatMap(value => {
    const part = record(value);
    return part && ['text', 'Text', 'input_text', 'output_text'].includes(String(part.type)) && typeof part.text === 'string' ? [part.text] : [];
  }).join('\n');
}
function visibleMessage(role: unknown, content: unknown): ConversationMessage[] {
  if (role !== 'user' && role !== 'assistant') return [];
  const text = textContent(content);
  if (!text.trim() || /^\s*(?:<environment_context>|# AGENTS\.md instructions)/i.test(text)) return [];
  return [{ role, text }];
}
function codexMessages(rows: RecordValue[]): ConversationMessage[] {
  const events = rows.flatMap(row => {
    if (row.type !== 'event_msg') return [];
    const payload = record(row.payload);
    const item = record(payload?.item);
    if (payload?.type === 'item_completed' && item) {
      if (item.type === 'UserMessage' || item.type === 'userMessage') return visibleMessage('user', item.content);
      if (item.type === 'AgentMessage' || item.type === 'agentMessage') return visibleMessage('assistant', item.content ?? item.text);
    }
    if (payload?.type === 'user_message') return visibleMessage('user', payload.message);
    if (payload?.type === 'agent_message') return visibleMessage('assistant', payload.message);
    return [];
  });
  if (events.length) return events;
  return rows.flatMap(row => {
    const payload = record(row.payload);
    return row.type === 'response_item' && payload?.type === 'message' ? visibleMessage(payload.role, payload.content) : [];
  });
}
function piMessages(rows: RecordValue[]): ConversationMessage[] {
  return rows.flatMap(row => {
    const message = record(row.message);
    return row.type === 'message' && message ? visibleMessage(message.role, message.content) : [];
  });
}
function opencodeMessages(session: ResolvedConversation): { messages: ConversationMessage[]; truncated: boolean } {
  return withDb(session.file, db => {
    const rows = db.query("SELECT json_extract(m.data, '$.role') AS role, substr(json_extract(p.data, '$.text'), 1, 4001) AS text FROM message m JOIN part p ON p.message_id = m.id AND p.session_id = m.session_id WHERE m.session_id = ? AND json_extract(m.data, '$.role') IN ('user','assistant') AND json_extract(p.data, '$.type') = 'text' AND coalesce(json_extract(p.data, '$.synthetic'), 0) = 0 ORDER BY m.time_created DESC, p.time_created DESC LIMIT 201").all(session.nativeId);
    return { messages: rows.slice(0, 200).reverse().flatMap(value => { const row = record(value); return visibleMessage(row?.role, row?.text); }), truncated: rows.length > 200 };
  });
}
export function readConversationHistory(session: ResolvedConversation, env: NodeJS.ProcessEnv, requestedLimit = 20): ConversationHistory {
  // Resolve again to prevent following a stale or replaced provider file.
  const resolved = resolveConversation(session.provider, env, session.conversationId);
  if (!resolved) throw new Error('conversation no longer exists on this node');
  let result: { messages: ConversationMessage[]; truncated: boolean };
  if (resolved.storage === 'sqlite') result = opencodeMessages(resolved);
  else {
    const window = readWindow(resolved.file, MAX_HISTORY_BYTES, true);
    result = { messages: resolved.provider === 'codex' ? codexMessages(window.rows) : piMessages(window.rows), truncated: window.truncated };
  }
  const limit = Math.max(1, Math.min(requestedLimit, 50));
  let remaining = MAX_HISTORY_CHARS;
  let truncated = result.truncated || result.messages.length > limit;
  const messages: ConversationMessage[] = [];
  for (const message of result.messages.slice(-limit).reverse()) {
    if (remaining <= 0) { truncated = true; break; }
    const budget = Math.min(MAX_MESSAGE_CHARS, remaining);
    const text = boundedText(message.text, budget);
    if (message.text.length > budget) truncated = true;
    messages.unshift({ role: message.role, text });
    remaining -= text.length;
  }
  return { messages, truncated };
}
export function conversationAppearsActive(session: ResolvedConversation): boolean {
  if (session.provider !== 'codex') return false;
  const window = readWindow(session.file, MAX_HISTORY_BYTES, true);
  let active: boolean | undefined;
  for (const row of window.rows) {
    if (row.type !== 'event_msg') continue;
    const event = record(row.payload)?.type;
    if (event === 'task_started' || event === 'turn_started') active = true;
    if (event === 'task_complete' || event === 'turn_aborted' || event === 'turn_completed' || event === 'task_aborted') active = false;
  }
  // If a large rollout starts mid-turn and has no terminal event, do not risk a concurrent send.
  return active ?? window.truncated;
}
export function conversationPromptDigest(text: string): string {
  return createHash('sha256').update(text.replace(/\r\n/g, '\n').trim()).digest('hex');
}
export function verifyConversationPrompt(session: ResolvedConversation, baselineBytes: number | undefined, startedAt: number, digest: string): boolean {
  let messages: ConversationMessage[];
  if (session.storage === 'sqlite') {
    messages = withDb(session.file, db => db.query("SELECT substr(json_extract(p.data, '$.text'), 1, 65537) AS text FROM message m JOIN part p ON p.message_id = m.id AND p.session_id = m.session_id WHERE m.session_id = ? AND m.time_created >= ? AND json_extract(m.data, '$.role') = 'user' AND json_extract(p.data, '$.type') = 'text' AND coalesce(json_extract(p.data, '$.synthetic'), 0) = 0 ORDER BY m.time_created DESC LIMIT 50").all(session.nativeId, startedAt)
      .flatMap(value => visibleMessage('user', record(value)?.text)));
  } else {
    if (baselineBytes === undefined) return false;
    const fd = fs.openSync(session.file, 'r');
    try {
      const size = fs.fstatSync(fd).size;
      if (size <= baselineBytes) return false;
      const buffer = Buffer.alloc(Math.min(size - baselineBytes, MAX_HISTORY_BYTES));
      const count = fs.readSync(fd, buffer, 0, buffer.length, baselineBytes);
      const rows = buffer.subarray(0, count).toString('utf8').split(/\r?\n/).flatMap(line => { const row = parse(line); return row ? [row] : []; });
      messages = session.provider === 'codex' ? codexMessages(rows) : piMessages(rows);
    } finally { fs.closeSync(fd); }
  }
  return messages.some(message => message.role === 'user' && conversationPromptDigest(message.text) === digest);
}
export function buildResumePlan(session: ResolvedConversation, policy: SubagentPolicy, executable: string, help: string, resumeHelp: string): ConversationResumePlan {
  if (session.provider === 'codex') {
    if (!['--sandbox', '--cd', '--config'].every(flag => help.includes(flag)) || !resumeHelp.includes('SESSION_ID') || !/stdin/i.test(resumeHelp) || !resumeHelp.includes('--json')) return { ok: false, message: 'Codex exact resume or explicit sandbox policy is not advertised' };
    return { ok: true, command: [executable, 'exec', '--sandbox', policy === 'edit' ? 'workspace-write' : 'read-only', '--cd', session.cwd, '-c', 'approval_policy="never"', 'resume', '--json', session.nativeId, '-'] };
  }
  if (session.provider === 'pi') {
    if (policy === 'edit') return { ok: false, message: 'Pi native resume edit policy is not yet validated; read-only continuation disables tools and extensions' };
    if (!['--session ', '--no-tools', '--no-extensions', '--no-skills', '--no-approve', '--mode'].every(flag => (help + ' ').includes(flag))) return { ok: false, message: 'Pi exact session and tool disabling flags are not advertised' };
    return { ok: true, command: [executable, '-p', '--mode', 'json', '--session', session.file, '--no-tools', '--no-extensions', '--no-skills', '--no-approve'] };
  }
  if (session.provider === 'opencode') {
    if (policy === 'edit') return { ok: false, message: 'OpenCode edit policy is disabled in the existing OS adapter' };
    if (session.storedPermission) return { ok: false, message: 'OpenCode session has stored permission rules; resume is not safe to narrow' };
    if (!['--session', '--dir', '--pure', '--format'].every(flag => help.includes(flag))) return { ok: false, message: 'OpenCode exact session and pure-mode flags are not advertised' };
    // Send through stdin; provider session permission rules are rejected above.
    return { ok: true, command: [executable, 'run', '--session', session.nativeId, '--dir', session.cwd, '--pure', '--format', 'json'], env: { OPENCODE_CONFIG_CONTENT: JSON.stringify({ permission: { '*': 'deny' } }) } };
  }
  return { ok: false, message: 'Grok native conversation operations are not yet validated' };
}
