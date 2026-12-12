# Reconcile official ChatGPT connector allowlist

branch: `task/os-mcp-hotfix/reconcile-official-chatgpt-connector-allowlist`
stream: `stream/os-mcp-hotfix`
pr: https://github.com/consuelohq/opensaas/pull/2856
started: 2026-12-12

## acceptance criteria

- [ ] Define explicit task acceptance criteria before coding.

## plan

1. Read the relevant code and update this plan before editing.

## files changed

- `.github/scripts/reconcile_chatgpt_mcp_allowlist.py`
- `.github/scripts/test_reconcile_chatgpt_mcp_allowlist.py`
- `.github/workflows/consuelo-chatgpt-mcp-allowlist.yaml`

## key decisions

- none yet

## notes for ko

- none yet

## improvements noticed

- none yet

## errors i ran into

- none yet

---

## publish checklist

```bash
bun run task:push -- --message "type(os-mcp-hotfix): description" --changed
bun run task:pr
bun run task:finish
```

## Test-first contract
User approved repairing the Cloudflare MCP provider allowlist without weakening security. Root cause: 403 from managed custom WAF rule eb76d40dc50a40c8905911d365d9d352 on official ChatGPT CIDR 134.138.52.16/28 after successful OAuth token exchange. Local credential lacks WAF list edit; use existing dedicated protected production secret, never export it. Original implementation PR #2855, exact SHA 355daa70e538d8542572f8c84dd0c0fa7bee5343, passed full verify but its target stream/security is stale (2026-09-01) and conflicts with main. Preserve that stream and all unrelated tasks; transfer ONLY the four reviewed implementation/test files into fresh main-based stream/os-mcp-hotfix. Red: Python test file fails missing module; green: four Python tests, workflow policy tests and canonical verify. Protected main-only dispatch adds only missing official ChatGPT connector ranges, verifies actual readback and unchanged WAF policy, no runtime rebuild, no deletes or credential changes, no Codex changes. Live user retry is final acceptance. Original task workpad records exact incident evidence and prior red/green traces.

- 2026-12-12 20:28:45 append: `.task/os-mcp-hotfix/reconcile-official-chatgpt-connector-allowlist/workpad.md`

## workspace-owned: files changed

- `.github/scripts/reconcile_chatgpt_mcp_allowlist.py`
- `.github/scripts/test_reconcile_chatgpt_mcp_allowlist.py`
- `.github/workflows/consuelo-chatgpt-mcp-allowlist.yaml`

## workspace-owned: activity log

- 2026-12-12 20:28:45 fs.write: `.task/os-mcp-hotfix/reconcile-official-chatgpt-connector-allowlist/workpad.md`
- 2026-12-12 20:28:47 write: `.github/scripts/test_reconcile_chatgpt_mcp_allowlist.py`
- 2026-12-12 20:28:47 fs.write: `.github/scripts/test_reconcile_chatgpt_mcp_allowlist.py`
- 2026-12-12 20:28:56 apply-patch: `packages/workspace/tests/github-workflow-policy.test.js`
- 2026-12-12 20:29:02 write: `.github/scripts/reconcile_chatgpt_mcp_allowlist.py`
- 2026-12-12 20:29:02 fs.write: `.github/scripts/reconcile_chatgpt_mcp_allowlist.py`
- 2026-12-12 20:29:04 write: `.github/workflows/consuelo-chatgpt-mcp-allowlist.yaml`
- 2026-12-12 20:29:04 fs.write: `.github/workflows/consuelo-chatgpt-mcp-allowlist.yaml`
- 2026-12-12 20:29:16 append: `.task/os-mcp-hotfix/reconcile-official-chatgpt-connector-allowlist/workpad.md`
- 2026-12-12 20:29:16 fs.write: `.task/os-mcp-hotfix/reconcile-official-chatgpt-connector-allowlist/workpad.md`
- 2026-12-12 20:29:50 fs.write: `.task/os-mcp-hotfix/reconcile-official-chatgpt-connector-allowlist/workpad.md`

## workspace-owned: validation evidence

- 2026-12-12 20:29:45 `verify`: passed — OK

20:29:45 UTC full canonical verify passed trc_b60e698ae794, four selected suites, all static and DB checks, publish-valid stamp. Next exact-head CI and main-only protected dispatch. No production mutation yet.

- 2026-12-12 20:29:50 append: `.task/os-mcp-hotfix/reconcile-official-chatgpt-connector-allowlist/workpad.md`
