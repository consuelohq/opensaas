# Persistent subagent conversation interoperability

branch: `task/os/persistent-subagent-conversation-interoperability`
stream: `stream/os`
pr: https://github.com/consuelohq/opensaas/pull/2834
started: 2026-12-01

## acceptance criteria

- [x] Discover native Codex, OpenCode and Pi sessions by exact identity and owning node.
- [x] Return bounded history/handoff and resume the original session with duplicate/concurrent send safeguards.
- [x] Retain existing provider defaults and fail closed on unsupported policies or Grok.
- [x] Dedicated fixture tests and transcript privacy regression pass; strict review has zero blocking findings.
- [x] Complete canonical verification; ship/update only after the publish-valid gate.

## plan

1. Inspect the current subagent runtime, durable lifecycle, native provider stores and CLI capability flags.
2. Add schema and adapter test-first; implement bounded discovery/history and guarded durable native resume.
3. Regenerate manifest/types/docs, test and review, verify, publish task and stream PR, then use canonical release with signed local update.

## files changed

- `packages/os/scripts/lib/subagent/conversation.ts`
- `packages/os/tests/subagent-conversation.test.ts`

## key decisions

- Node-scoped exact conversation IDs; no fallback to latest or new sessions.
- Read-only continuation defaults, Codex edit requires matching scope, Pi persistent start opt-in, Grok disabled until validated.
- Dedicated synthetic sessions verify persistence without modifying active user conversations.

## notes for ko

- 94 distinct focused tests green; strict review zero blocking findings. Live provider/account permissions and desktop refresh remain unverified.

## improvements noticed

- none yet

## errors i ran into

- Initial expected red test; canonical path fixture mismatch corrected; manifest characterization updated for explicit contract change; raw console fixture output replaced with stream writes; trace privacy red test repaired.

---

## publish checklist

```bash
bun run task:push -- --message "type(os): description" --changed
bun run task:pr
bun run task:finish
```

## Approved implementation scope
- [ ] Exact provider-native conversations: sessions, history, resume, handoff; no implicit new session or latest-session fallback.
- [ ] Codex, OpenCode, Pi capability negotiation; Grok explicitly unsupported unless validated. Preserve run/start/attachment defaults and Pi ephemeral default.
- [ ] Bounded local discovery and history; safe path/ID validation; preserve node/workspace binding and execution policies, prevent duplicate/concurrent OS sends; report unsupported capabilities honestly.
- [ ] Test dedicated provider fixtures, inspect diffs, verify/review, promote to stream/os, ship main and update installed OS only after gates.

## Test-first contract
Behavior under test: session discovery and bounded read/handoff use existing native identities; resume validates exact identity and rejects unsupported permission or concurrency conditions; existing starts unchanged. Existing pattern: subagent runtime/lifecycle and fake provider CLI integration tests. New tests: provider conversation adapters and facade/CLI contracts, fixture-backed no real user conversations. Focused red command: bun --cwd packages/os test tests/subagent-conversation.test.ts. Expected red: adapter/module and action schemas do not exist. No-test waiver: none.

- 2026-12-01 18:29:37 append: `.task/os/persistent-subagent-conversation-interoperability/workpad.md`

## workspace-owned: files changed

- `packages/os/scripts/lib/subagent/conversation.ts`
- `packages/os/tests/subagent-conversation.test.ts`

## workspace-owned: activity log

- 2026-12-01 18:29:37 fs.write: `.task/os/persistent-subagent-conversation-interoperability/workpad.md`
- 2026-12-01 18:32:06 write: `packages/os/tests/subagent-conversation.test.ts`
- 2026-12-01 18:32:06 fs.write: `packages/os/tests/subagent-conversation.test.ts`
- 2026-12-01 18:32:27 append: `.task/os/persistent-subagent-conversation-interoperability/workpad.md`
- 2026-12-01 18:32:27 fs.write: `.task/os/persistent-subagent-conversation-interoperability/workpad.md`
- 2026-12-01 18:33:11 write: `packages/os/scripts/lib/subagent/conversation.ts`
- 2026-12-01 18:33:11 fs.write: `packages/os/scripts/lib/subagent/conversation.ts`
- 2026-12-01 18:34:22 apply-patch: `packages/os/scripts/lib/subagent/runtime.ts`
- 2026-12-01 18:34:35 apply-patch: `packages/os/scripts/lib/subagent/lifecycle.ts`
- 2026-12-01 18:34:35 apply-patch: `packages/os/scripts/lib/facade/schemas.ts`
- 2026-12-01 18:34:35 apply-patch: `packages/os/scripts/subagent.ts`
- 2026-12-01 18:34:35 apply-patch: `packages/os/tests/subagent-conversation.test.ts`
- 2026-12-01 18:35:09 apply-patch: `packages/os/tests/subagent-conversation.test.ts`
- 2026-12-01 18:40:07 fs.write: `.task/os/persistent-subagent-conversation-interoperability/workpad.md`
- 2026-12-01 18:44:06 fs.write: `.task/os/persistent-subagent-conversation-interoperability/workpad.md`
- 2026-12-01 18:44:34 fs.write: `.task/os/persistent-subagent-conversation-interoperability/native-smoke.md`

## workspace-owned: files read

- `packages/os/definitely-missing.json`
- `packages/os/scripts/lib/facade/schemas.ts`

## Implementation and review evidence
- [x] Discovery, bounded history/handoff, native resume, durable run identity and exact original session validation for Codex, Pi and OpenCode.
- [x] Dedicated synthetic provider stores and executable fixtures, no live user conversation modified; same request returns same durable run; competing request blocked while active; verified prompt persisted on original identity.
- [x] Existing start/run defaults preserved; Pi persistence is opt-in; Grok native operations explicitly unsupported pending format/permission validation.
- [x] Read-only is default; native edit scoped to matching authorized task/work root for Codex only. Pi tools/extensions disabled; OpenCode deny-all policy and no stored permission overrides. Native CLI/account live permission and desktop UI refresh are not yet validated; no claim of live production E2E.
- [x] Redaction test first failed on transcript leakage, then passed after masking history/handoff in execution and trace persistence. Historical messages remain untrusted context, not authority.
- [x] Manifest, docs, generated types and isolated subagent baseline updated; test-selection includes new tests; generated registry refresh incorporates pre-existing main inventory drift.
- Tests: 87/87 across eight focused files (trc_51c8ebe433f8); 15/15 conversation/redaction (trc_9e566b486fff). All via repository Vitest runner; an exploratory direct Bun runner invocation had incompatible node:sqlite fixture use, corrected to canonical runner. Manifest and registry check green; diff whitespace clean.
- Release gates and deployment pending. Avoid deploying if safety review/verify fails.

- 2026-12-01 18:40:07 append: `.task/os/persistent-subagent-conversation-interoperability/workpad.md`

## workspace-owned: validation evidence

- 2026-12-01 18:40:18 `review.run`: passed — OK
- 2026-12-01 18:40:37 apply-patch: `packages/os/tests/subagent-conversation.test.ts`
- 2026-12-01 18:40:52 `review.run`: passed — OK
- 2026-12-01 18:43:07 `verify`: failed — COMMAND_FAILED
- 2026-12-01 18:43:39 apply-patch: `packages/os/tests/audit/fixtures/script-parity-classifications.json`
- 2026-12-01 18:43:39 apply-patch: `packages/os/scripts/lib/subagent/lifecycle.ts`
- 2026-12-01 18:43:50 apply-patch: `packages/os/tests/subagent-lifecycle-regressions.test.ts`
- 2026-12-01 18:46:11 `verify`: passed — OK

## Full verification correction
First canonical verify: strict review, DB safety, selected subagent/trace/lifecycle suites passed; only full OS package test failed on unclassified new script. Added intentional OS-owned conversation adapter classification, and persisted discovered conversation identity on the authoritative completion marker path with a regression test. Re-test: 36/36 across parity, lifecycle, conversation (trc_d4a9021b74a6); registry check and diff whitespace pass. Re-run full verify without skipping gates.

- 2026-12-01 18:44:06 append: `.task/os/persistent-subagent-conversation-interoperability/workpad.md`

- 2026-12-01 18:44:34 write: `.task/os/persistent-subagent-conversation-interoperability/native-smoke.md`

## Publish gate
- Full canonical verify passed, publish-valid stamp written (trc_db79e4cdfec0).
- Live Codex discovery/read validated on two dedicated threads; no user thread touched. First native smoke rejected stale default model, second explicit catalog model timed out in provider bootstrap. Live delivery remains unverified; fixture-backed resume contracts passed for all three providers.
