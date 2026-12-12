# Normalize WAF credential at allowlist request boundary

branch: `task/os-mcp-hotfix/normalize-waf-credential-at-allowlist-request-boundary`
stream: `stream/os-mcp-hotfix`
pr: https://github.com/consuelohq/opensaas/pull/2858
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
bun run task:push -- --message "type(os-mcp-hotfix): description" --changed
bun run task:pr
bun run task:finish
```

## Test-first contract
User approved production allowlist repair. PR #2857 merged and dispatch 49023462596 failed before first API request with Python Invalid header value on masked WAF credential. Existing TS production credential path trims env values; Python script omitted normalization. Add narrow unit test for surrounding newline/whitespace trimming and rejection of embedded whitespace/control characters without secret disclosure, then fix only credential validation. Preserve secret, rule policy, list behavior and main-only gate; no credential rotation, no runtime promotion. Verify, publish, dispatch exact reviewed main once. If credential still lacks required API permission or has malformed internal bytes, stop safely and report.

- 2026-12-12 20:41:17 append: `.task/os-mcp-hotfix/normalize-waf-credential-at-allowlist-request-boundary/workpad.md`

## workspace-owned: files changed

- none yet

## workspace-owned: activity log

- 2026-12-12 20:41:17 fs.write: `.task/os-mcp-hotfix/normalize-waf-credential-at-allowlist-request-boundary/workpad.md`
- 2026-12-12 20:41:18 apply-patch: `.github/scripts/test_reconcile_chatgpt_mcp_allowlist.py`
- 2026-12-12 20:41:23 apply-patch: `.github/scripts/reconcile_chatgpt_mcp_allowlist.py`
- 2026-12-12 20:41:37 apply-patch: `packages/workspace/tests/github-workflow-policy.test.js`
- 2026-12-12 20:41:37 append: `.task/os-mcp-hotfix/normalize-waf-credential-at-allowlist-request-boundary/workpad.md`
- 2026-12-12 20:41:37 fs.write: `.task/os-mcp-hotfix/normalize-waf-credential-at-allowlist-request-boundary/workpad.md`
- 2026-12-12 20:42:06 fs.write: `.task/os-mcp-hotfix/normalize-waf-credential-at-allowlist-request-boundary/workpad.md`

## workspace-owned: validation evidence

- 2026-12-12 20:42:01 `verify`: passed — OK

20:42:01 UTC canonical verify passed, all four registry suites and static/DB checks, stamp publish-valid trc_159c3302a4e4. Push and promote to current stream; no rule or credential value changes.

- 2026-12-12 20:42:06 append: `.task/os-mcp-hotfix/normalize-waf-credential-at-allowlist-request-boundary/workpad.md`
