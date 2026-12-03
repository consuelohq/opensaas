import { chmodSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseSubagentCliInput } from '../scripts/subagent';
import { executeTool } from '../scripts/lib/facade/executor';
import { createDefaultNodeYamlConfig, resolveConsueloHomeLayout, writeYamlConfig } from '../scripts/lib/consuelo-home';
import { createWorkSession } from '../scripts/lib/work-session';

function fixture(root: string, version = '1.0.98', flags = '--reasoning-effort <EFFORT>') {
  const home = join(root, 'home'), work = join(root, 'project'), binary = join(root, 'grok');
  mkdirSync(work, { recursive: true });
  const layout = resolveConsueloHomeLayout(home);
  writeYamlConfig(layout.nodeConfigPath, createDefaultNodeYamlConfig({
    nodeId: 'node_grok_reasoning', nodeName: 'Grok reasoning fixture', workspaceId: 'workspace_grok_reasoning',
  }), false);
  const session = createWorkSession({ home, path: work });
  const instructionPath = join(work, 'instructions.md');
  writeFileSync(instructionPath, 'Return a short success message.');
  const spawnLog = join(root, 'spawn.log');
  writeFileSync(binary, [
    '#!/bin/sh',
    'if [ "$1" = "--version" ]; then',
    "  printf '%s\\n' 'grok " + version + "'; exit 0",
    'fi',
    'if [ "$1" = "--help" ]; then',
    "  printf '%s\\n' '--model <MODEL> --permission-mode <MODE> --max-turns <N> --deny <RULE> --cwd <DIR> " + flags + "'; exit 0",
    'fi',
    'printf "%s\\n" spawned >> "$GROK_SPAWN_LOG"',
    'printf "%s\\n" \'{"stopReason":"end_turn","finalMessage":"fake grok complete"}\'',
  ].join('\n'));
  chmodSync(binary, 0o700);
  const options = { cwd: process.cwd(), env: {
    ...process.env, CONSUELO_HOME: home, WORKSPACE_SUBAGENT_GROK_BIN: binary, GROK_SPAWN_LOG: spawnLog,
  }, logMode: 'silent' as const };
  const input = { provider: 'grok' as const, policy: 'read' as const, workSession: session.workSession, instructionPath, outputFormat: 'json' as const };
  return { work, spawnLog, input, options };
}

describe('verified Grok reasoning and work-session scope', () => {
  it('accepts explicit workSession and reasoning through the CLI parser', () => {
    expect(parseSubagentCliInput(['--action', 'start', '--provider', 'grok', '--work-session', 'wrk_fixture', '--reasoning-effort', 'xhigh', '--instruction-path', 'prompt.md']))
      .toMatchObject({ action: 'start', provider: 'grok', workSession: 'wrk_fixture', reasoningEffort: 'xhigh' });
  });

  it('forwards exact model and xhigh into a canonical workSession and preserves them on status', async () => {
    const root = mkdtempSync(join(tmpdir(), 'os-grok-reasoning-'));
    try {
      const f = fixture(root);
      const result = await executeTool('subagent', { ...f.input, model: 'grok-4.7', reasoningEffort: 'xhigh', requestId: 'grok-effort-test' }, f.options);
      expect(result.ok, result.message).toBe(true);
      expect(result.data.status).toBe('completed');
      expect(result.data.cwd).toBe(realpathSync(f.work));
      expect(result.data.audit.workSession).toBe(f.input.workSession);
      expect(result.data.command).toEqual(expect.arrayContaining(['--reasoning-effort', 'xhigh', '--model', 'grok-4.7', '--cwd', realpathSync(f.work), '--deny', 'Edit', 'Write', 'Bash']));
      expect(result.data.capabilities.edit).toBe(false);
      const status = await executeTool('subagent', { action: 'status', runId: result.data.runId }, f.options);
      expect(status.data.reasoningEffort).toBe('xhigh');
      expect(status.data.audit.workSession).toBe(f.input.workSession);
      const conflict = await executeTool('subagent', { ...f.input, model: 'grok-4.7', reasoningEffort: 'high', requestId: 'grok-effort-test' }, f.options);
      expect(conflict.code).toBe('IDEMPOTENCY_CONFLICT');
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
  it.each([['1.0.97', '--reasoning-effort <EFFORT>'], ['1.0.98', '']])('refuses unsupported reasoning without a provider launch (%s, %s)', async (version, flags) => {
    const root = mkdtempSync(join(tmpdir(), 'os-grok-reasoning-'));
    try {
      const f = fixture(root, version, flags);
      const result = await executeTool('subagent', { ...f.input, reasoningEffort: 'xhigh' }, f.options);
      expect(result.code).toBe('CAPABILITY_NOT_SUPPORTED');
      expect(result.data.status).toBe('not_supported');
      expect(result.data.capabilities.reasoningEffort).toBe(false);
      expect(existsSync(f.spawnLog)).toBe(false);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
  it('rejects symlink escape for cwd and instructionPath before launch', async () => {
    const root = mkdtempSync(join(tmpdir(), 'os-grok-scope-'));
    try {
      const f = fixture(root);
      const outside = join(root, 'outside'); mkdirSync(outside);
      writeFileSync(join(outside, 'prompt.md'), 'outside scope');
      symlinkSync(outside, join(f.work, 'escape'), 'dir');
      for (const override of [{ cwd: 'escape' }, { instructionPath: join(f.work, 'escape', 'prompt.md') }]) {
        const result = await executeTool('subagent', { ...f.input, ...override, reasoningEffort: 'xhigh' }, f.options);
        expect(result.ok).toBe(false);
        expect(result.message).toContain('workSession');
      }
      expect(existsSync(f.spawnLog)).toBe(false);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
  it('keeps edit and strict workspaceOnly unavailable without validated enforcement', async () => {
    const root = mkdtempSync(join(tmpdir(), 'os-grok-policy-'));
    try {
      const f = fixture(root);
      for (const override of [{ policy: 'edit' as const }, { workspaceOnly: 'strict' as const }]) {
        const result = await executeTool('subagent', { ...f.input, ...override, reasoningEffort: 'xhigh' }, f.options);
        expect(result.code).toBe('CAPABILITY_NOT_SUPPORTED');
        expect(result.data.status).toBe('not_supported');
      }
      expect(existsSync(f.spawnLog)).toBe(false);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
});
