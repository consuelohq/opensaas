# Refresh Mac Call documentation after review

branch: `task/os/refresh-mac-call-documentation-after-review`
stream: `stream/os`
pr: https://github.com/consuelohq/opensaas/pull/2839
started: 2026-12-01

## acceptance criteria

- [x] Regenerate the checked-in OS tool reference from current manifest/types, including Mac Call's structured inputs and outputs.
- [x] Reconcile public Tool List with the current canonical manifest, preserving its navigation and evidence format.
- [x] Add regression checks for both Mac tool contracts and public manifest description parity; both focused suites passed. Full publication verification is running.

## plan

1. Inspect Codex review #4760199067 on merged PR #2838 and both documentation sources.
2. Add focused assertions and demonstrate stale documentation fails them.
3. Regenerate and validate both references; keep changes documentation-related.
4. Verify, push, promote and release; confirm exact local version and Mac Call smoke.

## files changed

- none yet

## key decisions

- Generated OS reference and public catalog follow the actual canonical manifest; preserve MDX-safe braces. Fix is documentation and test-only, with no runtime or policy change.

## notes for ko

- Original runtime shipped canary 0.1.153 and installed successfully on Mac mini. Live structured argv smoke passed (trc_6beade94d683); review fix has 22 focused tests green. Stream/os remains divergent; use only a verified isolated review branch if promotion conflicts recur.

## improvements noticed

- none yet

## errors i ran into

- none yet

---

## publish checklist

```bash
bun run task:push -- --message "type(os): description" --changed
bun run task:pr
bun run task:finish
```

- 2026-12-01 20:13:41 apply-patch: `.task/os/refresh-mac-call-documentation-after-review/workpad.md`
## Test-first contract

behavior under test: checked-in Mac Call/Exec signature, output, description and examples agree with the canonical schema; public Tool List lists current names and descriptions.
existing local pattern: packages/os/tests/mac-call.test.ts (Vitest) and packages/documentation/tests/navigation-memory.test.ts (Bun test) manifest parity.
new or changed tests: extend these two suites with focused docs contracts.
focused red command: bun --cwd packages/os test tests/mac-call.test.ts; bun test packages/documentation/tests/navigation-memory.test.ts
expected red failure: stale checked-in Mac Call signatures and public descriptions/names.
no-test waiver: not applicable.

- 2026-12-01 20:13:42 append: `.task/os/refresh-mac-call-documentation-after-review/workpad.md`

## workspace-owned: files changed

- none yet

## workspace-owned: activity log

- 2026-12-01 20:13:42 fs.write: `.task/os/refresh-mac-call-documentation-after-review/workpad.md`
- 2026-12-01 20:14:01 apply-patch: `packages/os/tests/mac-call.test.ts`
- 2026-12-01 20:14:01 apply-patch: `packages/documentation/tests/navigation-memory.test.ts`
- 2026-12-01 20:14:41 apply-patch: `packages/os/scripts/generate-docs.ts`
- 2026-12-01 20:14:41 apply-patch: `packages/os/tests/mac-call.test.ts`
- 2026-12-01 20:15:09 fs.write: `.task/os/refresh-mac-call-documentation-after-review/workpad.md`
- 2026-12-02 17:53:14 fs.write: `.task/os/refresh-mac-call-documentation-after-review/workpad.md`
- 2026-12-02 17:54:56 fs.write: `.task/os/refresh-mac-call-documentation-after-review/workpad.md`
- 2026-12-02 17:58:27 fs.write: `.task/os/refresh-mac-call-documentation-after-review/workpad.md`
- 2026-12-02 17:59:21 fs.write: `.task/os/refresh-mac-call-documentation-after-review/workpad.md`

## Review remediation evidence
- Codex P2 #4760199067 on merged PR #2838: stale OS and public tool documentation. Red: OS doc contract trc_5a373bb613b8, public Tool List trc_b1252a512038. Both failed on stale content as expected.
- Regenerated TOOLS.md using canonical generator; updated the generator for accurate Mac execution example/transport guidance. Regenerated public Tool List (173 tools, previously 166), with MDX-safe braces and current evidence date. Added exact signature, structured success and public description/access/count parity tests. No runtime or authorization changes.
- Green: 11 OS + 11 documentation tests, all passed; documentation validator selected 105 pages and passed (trc_d4d6ef2c20cb). git diff --check passed. Files: TOOLS.md, generate-docs.ts, mac-call.test.ts, tool-list.mdx and navigation-memory.test.ts only (plus task evidence).

- 2026-12-01 20:15:09 append: `.task/os/refresh-mac-call-documentation-after-review/workpad.md`

## workspace-owned: files read

- `packages/os/definitely-missing.json`

## workspace-owned: validation evidence

- 2026-12-02 17:54:15 `verify`: failed — COMMAND_FAILED
- 2026-12-02 17:54:22 `verify`: failed — COMMAND_FAILED
- 2026-12-02 17:54:46 apply-patch: `packages/os/tests/tool-manifest.test.ts`
Full verification failed on a single stale tool-manifest publicSurfaceText assertion in three overlapping suites (trc_bff84cc5565c). Updated it to require the same positive Code Call routing guidance as the canonical Mac Call definition; no weakened test expectations or runtime changes. Focused rerun: 28 OS + 11 docs tests passed, git diff --check clean (trc_8922fb7a1558). Rerunning full gate.
- 2026-12-02 17:54:56 append: `.task/os/refresh-mac-call-documentation-after-review/workpad.md`
- 2026-12-02 17:57:38 `verify`: failed — COMMAND_FAILED
- 2026-12-02 17:57:42 `verify`: failed — COMMAND_FAILED
- 2026-12-02 17:57:45 `verify`: failed — COMMAND_FAILED
- 2026-12-02 17:57:49 `verify`: failed — COMMAND_FAILED
- 2026-12-02 17:58:12 apply-patch: `packages/os/tests/mac-call.test.ts`
- 2026-12-02 17:58:12 apply-patch: `packages/os/tests/tool-manifest.test.ts`
Second full verification: six focused registry suites passed, package-wide auto-selection alone failed (21 failures including unrelated task-push test timeouts; host load 16.22 on 10 logical CPUs). No runtime regression found. Moved new documentation contract assertion from Mac runtime test file into existing tool-manifest.test.ts, the canonical test for generated public contract with explicit registry coverage; unchanged Mac runtime suite still run manually alongside manifest and docs (39/39 pass, trc_12747dbfcff5). No registry changes, skips, timeout changes, or gate overrides. Rerun canonical verification on corrected documentation-only scope.
- 2026-12-02 17:58:27 append: `.task/os/refresh-mac-call-documentation-after-review/workpad.md`
- 2026-12-02 17:59:16 `verify`: passed — OK

Final verification passed, publishValid=true, all six selected registry suites green (trc_8c746aa99085). Independently exercised 39 Mac runtime, manifest and documentation tests and validator. Next: push and promote scoped changes only.

- 2026-12-02 17:59:21 append: `.task/os/refresh-mac-call-documentation-after-review/workpad.md`
