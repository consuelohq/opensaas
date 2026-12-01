import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { afterEach, describe, expect, it } from 'vitest';
import { listConversations, resolveConversation, readConversationHistory, buildResumePlan } from '../scripts/lib/subagent/conversation';
import { SubagentInput } from '../scripts/lib/facade/schemas';
import { parseSubagentCliInput } from '../scripts/subagent';
import { executeTool } from '../scripts/lib/facade/executor';
import type { ToolInput } from '../scripts/lib/facade/types';

const roots: string[] = [];
const uuid = '12345678-1234-4234-8234-123456789abc';
function fixture() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'os-conversation-fixture-'));
  roots.push(home);
  const cwd = path.join(home, 'project');
  fs.mkdirSync(cwd);
  return { home, cwd, env: { ...process.env, HOME: home, CODEX_HOME: path.join(home, '.codex'), PI_CODING_AGENT_SESSION_DIR: path.join(home, 'pi-sessions'), XDG_DATA_HOME: path.join(home, 'data'), CONSUELO_HOME: path.join(home, 'os') } };
}
function jsonl(file: string, rows: unknown[]) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, rows.map(row => JSON.stringify(row)).join('\n') + '\n');
}
function codex(f: ReturnType<typeof fixture>) {
  jsonl(path.join(f.home, '.codex', 'session_index.jsonl'), [{ id: uuid, thread_name: 'Dedicated Codex test', updated_at: '2026-11-30T20:00:00Z' }]);
  const file = path.join(f.home, '.codex', 'sessions', '2026', '11', '30', 'rollout-' + uuid + '.jsonl');
  jsonl(file, [
    { type: 'session_meta', payload: { id: uuid, cwd: f.cwd, originator: 'Codex Desktop' } },
    { type: 'event_msg', payload: { type: 'task_started' } },
    { type: 'response_item', payload: { type: 'message', role: 'developer', content: [{ type: 'input_text', text: 'not for handoff' }] } },
    { type: 'event_msg', payload: { type: 'item_completed', item: { type: 'UserMessage', content: [{ type: 'Text', text: 'Continue the fixture' }] } } },
    { type: 'event_msg', payload: { type: 'item_completed', item: { type: 'Reasoning', raw_content: 'private reasoning' } } },
    { type: 'event_msg', payload: { type: 'item_completed', item: { type: 'AgentMessage', content: [{ type: 'Text', text: 'Fixture complete' }] } } },
    { type: 'event_msg', payload: { type: 'task_complete' } },
  ]);
  return file;
}
function options(f: ReturnType<typeof fixture>) {
  return {
    cwd: f.cwd, env: f.env, logMode: 'silent' as const,
    runner: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
    branchResolver: () => ({ ok: true as const, branch: 'task/os/conversation-fixture', source: 'test' as const }),
    currentTask: null, candidates: [],
  };
}
function writeFakeProvider(f: ReturnType<typeof fixture>, provider: 'codex' | 'pi' | 'opencode', file: string, nativeId: string) {
  const executable = path.join(f.home, provider);
  const script = [
    '#!/usr/bin/env bun',
    'import fs from "node:fs";',
    'import { Database } from "bun:sqlite";',
    'const provider = ' + JSON.stringify(provider) + ';',
    'const file = ' + JSON.stringify(file) + ';',
    'const nativeId = ' + JSON.stringify(nativeId) + ';',
    'const args = process.argv.slice(2);',
    'const emit = value => process.stdout.write(String(value) + "\\n");',
    'const emitError = value => process.stderr.write(String(value) + "\\n");',
    'if (args.includes("--help")) {',
    '  if (provider === "codex") emit(args.includes("resume") ? "SESSION_ID --json read from stdin" : "--sandbox --cd --config --json");',
    '  else if (provider === "pi") emit("--session <path> --session-id <id> --no-tools --no-extensions --no-skills --no-approve --mode");',
    '  else emitError("--session --dir --pure --format");',
    '  process.exit(0);',
    '}',
    'fs.appendFileSync(file + ".spawns", JSON.stringify(args) + "\\n");',
    'const prompt = await Bun.stdin.text();',
    'await Bun.sleep(400);',
    'const rows = [];',
    'if (provider === "codex") {',
    '  if (!args.includes("resume") || !args.includes(nativeId) || !args.includes("read-only")) process.exit(7);',
    '  rows.push({type:"event_msg",payload:{type:"task_started"}},{type:"event_msg",payload:{type:"item_completed",item:{type:"UserMessage",content:[{type:"Text",text:prompt}]}}},{type:"event_msg",payload:{type:"item_completed",item:{type:"AgentMessage",content:[{type:"Text",text:"continued"}]}}},{type:"event_msg",payload:{type:"task_complete"}});',
    '  emit(JSON.stringify({type:"thread.started",thread_id:nativeId}));',
    '  emit(JSON.stringify({type:"item.completed",item:{type:"agent_message",text:"continued"}}));',
    '  emit(JSON.stringify({type:"turn.completed",usage:{input_tokens:1,output_tokens:1}}));',
    '} else if (provider === "pi") {',
    '  if (!args.includes("--session") || !args.includes("--no-tools") || args.includes("--no-session") || args.includes("--session-id")) process.exit(7);',
    '  rows.push({type:"message",message:{role:"user",content:prompt}},{type:"message",message:{role:"assistant",content:[{type:"text",text:"continued"}]}});',
    '  emit(JSON.stringify({type:"message_end",message:{role:"assistant",content:[{type:"text",text:"continued"}]}}));',
    '} else {',
    '  if (!args.includes("--session") || !args.includes(nativeId) || !args.includes("--pure") || JSON.parse(process.env.OPENCODE_CONFIG_CONTENT).permission["*"] !== "deny") process.exit(7);',
    '  const db = new Database(file); const now = Date.now();',
    '  db.query("INSERT INTO message VALUES(?,?,?,?)").run("m2",nativeId,now,JSON.stringify({role:"user"}));',
    '  db.query("INSERT INTO part VALUES(?,?,?,?,?)").run("p2","m2",nativeId,now,JSON.stringify({type:"text",text:prompt}));',
    '  db.query("UPDATE session SET time_updated=? WHERE id=?").run(now,nativeId); db.close();',
    '  emit(JSON.stringify({type:"text",sessionID:nativeId,text:"continued"}));',
    '}',
    'if (rows.length) fs.appendFileSync(file, rows.map(row => JSON.stringify(row)).join("\\n") + "\\n");',
  ].join('\n') + '\n';
  fs.writeFileSync(executable, script, { mode: 0o700 });
  Object.assign(f.env, { ['WORKSPACE_SUBAGENT_' + provider.toUpperCase() + '_BIN']: executable });
}
async function call(f: ReturnType<typeof fixture>, input: ToolInput) {
  return executeTool('subagent', input, options(f));
}
function assertOk(result: Awaited<ReturnType<typeof call>>) {
  expect(result.ok, result.message + ' ' + JSON.stringify(result.data)).toBe(true);
}
afterEach(() => { for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true }); });
describe('native conversation identity', () => {
  it('discovers an exact Codex thread and reads only bounded user/assistant messages', () => {
    const f = fixture();
    codex(f);
    const rows = listConversations('codex', f.env, { query: 'dedicated', limit: 5 });
    expect(rows).toHaveLength(1);
    expect(rows[0].nativeId).toBe(uuid);
    expect(rows[0].title).toBe('Dedicated Codex test');
    const session = resolveConversation('codex', f.env, rows[0].conversationId);
    expect(session?.cwd).toBe(f.cwd);
    const history = readConversationHistory(session!, f.env, 10);
    expect(history.messages.map(m => [m.role, m.text])).toEqual([['user','Continue the fixture'],['assistant','Fixture complete']]);
    expect(JSON.stringify(history)).not.toMatch(/private reasoning|not for handoff/);
    expect(readConversationHistory(session!, f.env, 1).messages).toHaveLength(1);
    const other = fixture();
    codex(other);
    expect(resolveConversation('codex', other.env, rows[0].conversationId)).toBeNull();
    expect(resolveConversation('codex', f.env, '../secret')).toBeNull();
  });
  it('uses the Pi exact existing session file and never creates a session during resume', () => {
    const f = fixture();
    const file = path.join(f.home, 'pi-sessions', 'project', 'fixture.jsonl');
    jsonl(file, [
      { type: 'session', id: uuid, cwd: f.cwd, timestamp: '2026-12-01T10:00:00Z' },
      { type: 'session_info', name: 'Pi fixture' },
      { type: 'message', message: { role: 'user', content: 'hello' } },
      { type: 'message', message: { role: 'assistant', content: [{ type: 'thinking', thinking: 'private' }, { type: 'text', text: 'done' }] } },
    ]);
    const [row] = listConversations('pi', f.env);
    expect(row.title).toBe('Pi fixture');
    const session = resolveConversation('pi', f.env, row.conversationId)!;
    expect(readConversationHistory(session, f.env, 10).messages.map(m => m.text)).toEqual(['hello','done']);
    const plan = buildResumePlan(session, 'read', 'pi', '--session --no-tools --no-extensions --no-skills --no-approve --mode', '');
    expect(plan.ok).toBe(true);
    if (plan.ok) {
      expect(plan.command).toEqual(expect.arrayContaining(['--session', fs.realpathSync(file), '--no-tools', '--no-extensions']));
      expect(plan.command).not.toContain('--session-id');
      expect(plan.command).not.toContain('--no-session');
    }
    expect(buildResumePlan(session, 'edit', 'pi', '--session', '').ok).toBe(false);
  });
  it('uses parameterized read-only OpenCode storage and filters tool parts', () => {
    const f = fixture();
    const file = path.join(f.env.XDG_DATA_HOME!, 'opencode', 'opencode.db');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const req = createRequire(import.meta.url);
    const db = new (req('node:sqlite').DatabaseSync)(file);
    db.exec("CREATE TABLE session(id TEXT, title TEXT, directory TEXT, time_updated INTEGER, time_archived INTEGER, permission TEXT); CREATE TABLE message(id TEXT, session_id TEXT, time_created INTEGER, data TEXT); CREATE TABLE part(id TEXT, message_id TEXT, session_id TEXT, time_created INTEGER, data TEXT);");
    const id = 'ses_fixture123';
    db.prepare('INSERT INTO session VALUES(?,?,?,?,?,?)').run(id,'OpenCode fixture',f.cwd,1796000000000,null,null);
    db.prepare('INSERT INTO message VALUES(?,?,?,?)').run('m1',id,1,JSON.stringify({role:'user'}));
    db.prepare('INSERT INTO part VALUES(?,?,?,?,?)').run('p1','m1',id,1,JSON.stringify({type:'text',text:'hello OpenCode'}));
    db.prepare('INSERT INTO part VALUES(?,?,?,?,?)').run('p2','m1',id,2,JSON.stringify({type:'tool',text:'secret tool payload'}));
    db.close();
    const [row] = listConversations('opencode', f.env);
    const session = resolveConversation('opencode', f.env, row.conversationId)!;
    expect(readConversationHistory(session, f.env, 5).messages.map(m => m.text)).toEqual(['hello OpenCode']);
    expect(buildResumePlan(session, 'edit', 'opencode', '--session --dir --pure --format --file', '').ok).toBe(false);
  });
  it('requires explicit provider, conversation identity and request key for resume', () => {
    expect(SubagentInput.safeParse({ action:'sessions', provider:'codex' }).success).toBe(true);
    expect(SubagentInput.safeParse({ action:'resume', provider:'codex', instructionPath:'/tmp/prompt.md' }).success).toBe(false);
    expect(SubagentInput.safeParse({ action:'resume', provider:'codex', conversationId:'cv_example', instructionPath:'/tmp/prompt.md', requestId:'req_resume' }).success).toBe(true);
    expect(parseSubagentCliInput(['--action','history','--provider','pi','--conversation-id','cv_example']).conversationId).toBe('cv_example');
  });
  it.each(['codex','pi','opencode'] as const)('resumes exactly one existing %s conversation through the durable facade and verifies persistence', async provider => {
    const f = fixture();
    const id = provider === 'opencode' ? 'ses_dedicatedtest' : uuid;
    let file: string;
    if (provider === 'codex') file = codex(f);
    else if (provider === 'pi') {
      file = path.join(f.home, 'pi-sessions', 'project', 'fixture.jsonl');
      jsonl(file, [{ type:'session', id, cwd:f.cwd }, { type:'message',message:{role:'user',content:'initial fixture'} }]);
    } else {
      file = path.join(f.env.XDG_DATA_HOME!, 'opencode', 'opencode.db');
      fs.mkdirSync(path.dirname(file), { recursive:true });
      const req = createRequire(import.meta.url);
      const db = new (req('node:sqlite').DatabaseSync)(file);
      db.exec("CREATE TABLE session(id TEXT, title TEXT, directory TEXT, time_updated INTEGER, time_archived INTEGER, permission TEXT); CREATE TABLE message(id TEXT, session_id TEXT, time_created INTEGER, data TEXT); CREATE TABLE part(id TEXT, message_id TEXT, session_id TEXT, time_created INTEGER, data TEXT);");
      db.prepare('INSERT INTO session VALUES(?,?,?,?,?,?)').run(id,'Dedicated test',f.cwd,1796000000000,null,null);
      db.close();
    }
    writeFakeProvider(f, provider, file, id);
    const discovered = await call(f,{action:'sessions',provider});
    assertOk(discovered);
    const conversationId = discovered.data.conversations[0].conversationId;
    const instructionPath = path.join(f.cwd,'instructions.md');
    fs.writeFileSync(instructionPath,'Continue dedicated fixture only.');
    const request = { action:'resume',provider,conversationId,instructionPath,requestId:'req_dedicated_resume',timeoutMs:10000 };
    const started = await call(f,request);
    assertOk(started);
    expect(started.data.conversationId).toBe(conversationId);
    expect(started.data.nativeSessionId).toBe(id);
    expect(started.data.runId).toMatch(/^run_/);
    const retry = await call(f,request);
    assertOk(retry);
    expect(retry.data.runId).toBe(started.data.runId);
    const concurrent = await call(f,{...request,requestId:'req_dedicated_concurrent'});
    expect(concurrent.ok).toBe(false);
    const completed = await call(f,{action:'wait',runId:started.data.runId,waitMs:8000,timeoutMs:10000});
    assertOk(completed);
    expect(completed.data.status).toBe('completed');
    const handoff = await call(f,{action:'handoff',provider,conversationId});
    assertOk(handoff);
    expect(handoff.data.handoff.history.messages.filter((m: {role:string;text:string}) => m.role === 'user' && m.text === 'Continue dedicated fixture only.')).toHaveLength(1);
    expect(fs.readFileSync(file+'.spawns','utf8').trim().split('\n')).toHaveLength(1);
    expect((await call(f,{action:'sessions',provider})).data.conversations).toHaveLength(1);
    fs.writeFileSync(instructionPath,'Different instruction.');
    const changed = await call(f,request);
    expect(changed.code).toBe('IDEMPOTENCY_CONFLICT');
  }, 15000);
  it('reports Grok conversation operations as explicitly unsupported without spawning', async () => {
    const f = fixture();
    const result = await call(f,{action:'sessions',provider:'grok'});
    expect(result.code).toBe('CAPABILITY_NOT_SUPPORTED');
    expect(result.data.status).toBe('not_supported');
  });
});
