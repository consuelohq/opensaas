# Reconcile official ChatGPT MCP provider ranges without changing firewall rules

branch: `task/security/reconcile-official-chatgpt-mcp-provider-ranges-without-changing-firewall-rules`
stream: `stream/security`
pr: https://github.com/consuelohq/opensaas/pull/2855
started: 2026-12-12

## acceptance criteria

- [ ] Define explicit task acceptance criteria before coding.

## plan

1. Read the relevant code and update this plan before editing.

## files changed

- none yet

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
bun run task:push -- --message "type(security): description" --changed
bun run task:pr
bun run task:finish
```

## Test-first contract
User explicitly approved official OpenAI MCP allowlist reconciliation and live ChatGPT verification, preserving explicit restrictions and OAuth. Production firewall analytics 20:08–20:11 UTC show 403 firewallCustom rule eb76d40dc50a40c8905911d365d9d352 for official ChatGPT connector range 134.138.52.16/28 (rays a68f5d460955fbab, a68f6040ac89cba1, a68f60b889f512f3); token endpoint 200 before block. Local CLI cannot read WAF rules/lists, browser human challenge, production environment has dedicated CLOUDFLARE_WAF_API_TOKEN. Existing production reconcile supplies no source config and can skip sync; it also rewrites rules, unsafe for this narrow repair. Add protected main-only manual operation to reconcile the official ChatGPT connector list additively, verify list before/after, wait for operation and re-read coverage. Preserve all pre-existing entries and all rules including explicit denies; no removal, no broad source expansion, no token export, no runtime deploy. Existing pattern: Cloudflare provisioning script and production release security contracts, protected environment. Focused regression tests prove list-only operation, no modification of rules, missing ranges only, validation and readback, no-op on converged list, rejection on errors. Use official provider document at execution, only public CIDRs. New workflow is explicit dispatch and uses production secret only in mutation step. Red before meaningful production edit. User's connection test remains final acceptance.

- 2026-12-12 20:24:42 append: `.task/security/reconcile-official-chatgpt-mcp-provider-ranges-without-changing-firewall-rules/workpad.md`

## workspace-owned: files changed

- none yet

## workspace-owned: activity log

- 2026-12-12 20:24:42 fs.write: `.task/security/reconcile-official-chatgpt-mcp-provider-ranges-without-changing-firewall-rules/workpad.md`
- 2026-12-12 20:25:34 apply-patch: `.github/scripts/test_reconcile_chatgpt_mcp_allowlist.py`
- 2026-12-12 20:25:34 apply-patch: `packages/workspace/tests/github-workflow-policy.test.js`
- 2026-12-12 20:26:13 apply-patch: `.github/scripts/reconcile_chatgpt_mcp_allowlist.py`
- 2026-12-12 20:26:14 apply-patch: `.github/workflows/consuelo-chatgpt-mcp-allowlist.yaml`
- 2026-12-12 20:26:28 apply-patch: `.github/scripts/test_reconcile_chatgpt_mcp_allowlist.py`
- 2026-12-12 20:26:51 append: `.task/security/reconcile-official-chatgpt-mcp-provider-ranges-without-changing-firewall-rules/workpad.md`
- 2026-12-12 20:26:51 fs.write: `.task/security/reconcile-official-chatgpt-mcp-provider-ranges-without-changing-firewall-rules/workpad.md`
- 2026-12-12 20:27:19 fs.write: `.task/security/reconcile-official-chatgpt-mcp-provider-ranges-without-changing-firewall-rules/workpad.md`

## workspace-owned: validation evidence

- 2026-12-12 20:27:13 `verify`: passed — OK

20:27:13 UTC full canonical verification passed (trc_1b5d1a519e66), static review, four registry suites, DB guard, publish-valid stamp. No production mutation yet. The protected environment holds the dedicated WAF secret; main-only workflow and contents:read. Push and wait for exact PR CI; merge via canonical task path, dispatch apply=true on reviewed main only.

- 2026-12-12 20:27:19 append: `.task/security/reconcile-official-chatgpt-mcp-provider-ranges-without-changing-firewall-rules/workpad.md`
