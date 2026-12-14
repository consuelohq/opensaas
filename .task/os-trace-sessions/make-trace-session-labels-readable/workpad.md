# Make trace session labels readable

branch: `task/os-trace-sessions/make-trace-session-labels-readable`
stream: `stream/os-trace-sessions`
pr: https://github.com/consuelohq/opensaas/pull/2829
started: 2026-12-01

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
bun run task:push -- --message "type(os-trace-sessions): description" --changed
bun run task:pr
bun run task:finish
```

## Test-first contract
behavior under test: human-readable title casing for task slug and a separate muted stream label, including nested rows and filter labels; work-session names and exact canonical filter identities preserved. No-session display changes only presentation; no steering or routing edits.
existing local pattern: sessionDisplayName and branchName in trace-site-inspector/model.ts; browser table polish tests.
new or changed tests: trace-site-inspector-interactions.test.ts and trace-site-table-polish.browser.test.ts.
focused red command: cd packages/os && bun x vitest run tests/trace-site-inspector-interactions.test.ts
expected red failure: structured session presentation helper does not exist yet.
no-test waiver: not applicable.

- 2026-12-01 02:49:01 append: `.task/os-trace-sessions/make-trace-session-labels-readable/workpad.md`

## workspace-owned: files changed

- none yet

## workspace-owned: activity log

- 2026-12-01 02:49:01 fs.write: `.task/os-trace-sessions/make-trace-session-labels-readable/workpad.md`
- 2026-12-01 02:49:05 apply-patch: `packages/os/tests/trace-site-inspector-interactions.test.ts`
- 2026-12-01 02:49:23 apply-patch: `packages/os/scripts/lib/trace-site-inspector/model.ts`
- 2026-12-01 02:49:23 apply-patch: `packages/os/scripts/lib/trace-site-inspector/virtual-list-browser.ts`
- 2026-12-01 02:49:23 apply-patch: `packages/os/scripts/lib/observability-traces-site.ts`
- 2026-12-01 02:49:23 apply-patch: `packages/os/tests/trace-site-table-polish.browser.test.ts`
- 2026-12-01 02:49:59 fs.write: `.task/os-trace-sessions/make-trace-session-labels-readable/workpad.md`
- 2026-12-01 02:50:57 fs.write: `.task/os-trace-sessions/make-trace-session-labels-readable/workpad.md`

## Implementation and validation
- Task branch slugs render as title-case names, with a muted separate stream prefix; work-session names retain their casing. Empty scope renders No session. The raw identity remains the filter key, hover diagnostic, and stable color key. Root rows, nested batch rows, filter values and active filter chip use the same presentation.
- Red: trc_046d55445937 (new presentation helper missing). Green: focused unit and Chrome-backed light/dark browser tests, 4 suites, 58 passed and 2 skipped (bundled Chromium unavailable); browser bundle regenerated. Frozen dependencies restored after missing virtual-core build dependency. No lockfile edits intended.
- Read-only recent trace aggregate: 1000 stored records, gateway auth events unscoped by design; among facade calls session-required edits/verify were scoped and optional tools such as discovery, releases and some code reads were unscoped. Propose steering guidance separately. No steering, tool authority, session resolution, or routing changes authorized or performed.
- Isolated os-trace-sessions stream based on main avoids unrelated conflicts in existing stream/os from previous release.

- 2026-12-01 02:49:59 append: `.task/os-trace-sessions/make-trace-session-labels-readable/workpad.md`

- Confirmed optional tools.search accepts a valid top-level taskSession (trc_dbfd2732aa5e); the resulting trace stored task_session correctly but branch was empty. Steering alone will not populate canonical branch names for every compatible optional call. Proposed separate trace metadata enrichment only, without changing execution routing, subject to Ko's approval. No implementation in this task.

- 2026-12-01 02:50:57 append: `.task/os-trace-sessions/make-trace-session-labels-readable/workpad.md`

## workspace-owned: files read

- `packages/os/definitely-missing.json`

## workspace-owned: validation evidence

- 2026-12-01 02:51:46 `verify`: passed — OK
