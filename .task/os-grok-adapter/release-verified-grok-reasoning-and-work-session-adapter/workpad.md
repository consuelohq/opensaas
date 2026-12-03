# Release verified Grok reasoning and work-session adapter

branch: `task/os-grok-adapter/release-verified-grok-reasoning-and-work-session-adapter`
stream: `stream/os-grok-adapter`
pr: https://github.com/consuelohq/opensaas/pull/2842
started: 2026-12-03

## acceptance criteria

- [x] Forward explicit Grok 4.7 xhigh with verified CLI capability; reject missing/older flags.
- [x] Validate work-session ownership and canonical cwd/instruction containment; preserve idempotency, status, existing provider conversations.
- [x] Keep Grok edit and strict workspaceOnly unavailable until real enforcement is proved.
- [x] Run focused tests, strict review, full publish-valid verification and a real provider smoke.
- [x] Launch a substantive read-only Grok review in the isolated 0.3.1 work session.

## plan

1. Port the verified behavior to a fresh main-based task; record focused red, implement, run green and generated contract tests.
2. Confirm actual provider behavior, review and verify.
3. Publish through task/stream/main and canary; verify installed runtime.

## files changed

- `packages/os/tests/subagent-grok-reasoning.test.ts`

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
bun run task:push -- --message "type(os-grok-adapter): description" --changed
bun run task:pr
bun run task:finish
```

## Test-first contract
Behavior under test: installed Grok CLI 1.0.98 supports reasoning flag; explicit xhigh and work-session-scoped read execution must be forwarded without weakening authorization. Actual disposable probe: --sandbox enabled --permission-mode acceptEdits initialized default and denied both in-scope and sibling Edit; edit remains false pending enforceable approval. Preserve read policy, current native conversation actions, request idempotency, canonical task/work-session ownership and other providers. Supersedes stale PR #2841 implementation (not merged); fresh main-based stream avoids unrelated code and loss of newer conversation support.
Existing pattern: subagent orchestration/executable discovery/work-session authority tests.
New/changed tests: fake modern/old CLI xhigh forwarding, exact model, workSession canonical cwd and instruction scope, symlink escape, edit/strict refusal, status effort retention, no capability downgrade; focused red before implementation.
Focused red command: bun run --cwd packages/os test tests/subagent-grok-reasoning.test.ts (adapt to existing patterns).
Expected red failure: old adapter rejects reasoningEffort and workSession authority.
No-test waiver: none.

- 2026-12-03 15:10:21 append: `.task/os-grok-adapter/release-verified-grok-reasoning-and-work-session-adapter/workpad.md`

## workspace-owned: files changed

- `packages/os/tests/subagent-grok-reasoning.test.ts`

## workspace-owned: activity log

- 2026-12-03 15:10:21 fs.write: `.task/os-grok-adapter/release-verified-grok-reasoning-and-work-session-adapter/workpad.md`
- 2026-12-03 15:11:36 write: `packages/os/tests/subagent-grok-reasoning.test.ts`
- 2026-12-03 15:11:36 fs.write: `packages/os/tests/subagent-grok-reasoning.test.ts`
- 2026-12-03 15:14:48 fs.write: `.task/os-grok-adapter/release-verified-grok-reasoning-and-work-session-adapter/workpad.md`

## Test evidence and decisions
Focused red: 2 failures (xhigh unsupported and symlink path check), 3 passing controls. Green: 61/61 tests in 7 suites (Grok reasoning, CLI, executable discovery, orchestration, native conversations, manifest and layout). Real CLI 1.0.98 disposable probe requested xhigh; provider completed with reasoning tokens; both native inside/outside writes denied by prompt policy despite acceptEdits. Therefore keep Grok edit and strict workspaceOnly unsupported; no weakening or broad allow. The fresh task includes validated read-workSession cwd/instruction canonicalization and retains effort and scope in durable audit, preserves native conversation actions, existing read restrictions, and generated docs/types/manifest. PR #2841 was never merged; new branch isolated from older divergent stream.

- 2026-12-03 15:14:48 append: `.task/os-grok-adapter/release-verified-grok-reasoning-and-work-session-adapter/workpad.md`

## workspace-owned: validation evidence

- 2026-12-03 15:15:02 `review.run`: passed — OK
- 2026-12-03 15:17:46 `verify`: passed — OK

## workspace-owned: files read

- `packages/os/definitely-missing.json`

## Release evidence
Full verify completed with publishValid=true and no failing critical suites. Live candidate adapter Grok 4.7 xhigh returned GROK_ADAPTER_XHIGH_OK (run_9004c9521a40f8e753709981). Actual independent Little Browser 0.3.1 review launched with same adapter, run_40e403364571f15e9cbba422, scoped to wrk_c3182b10a2d3484a. User explicitly approved OS release. No direct provider permission changes.
