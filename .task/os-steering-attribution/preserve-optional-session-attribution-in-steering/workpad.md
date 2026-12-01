# Preserve optional session attribution in steering

branch: `task/os-steering-attribution/preserve-optional-session-attribution-in-steering`
stream: `stream/os-steering-attribution`
pr: https://github.com/consuelohq/opensaas/pull/2831
started: 2026-12-01

## acceptance criteria

- [x] Generated steering contains the user's exact approved session attribution paragraph once.
- [x] Existing optional session behavior, routing, and trace metadata stay unchanged.
- [ ] Verify the targeted steering tests and full release gate; publish and verify local installation.

## plan

1. Locate the authoritative generated steering text and existing test coverage.
2. Add a failing regression assertion against getSteering, then insert the exact approved paragraph under Reliable tool transport.
3. Run focused and full verification; publish a separate release and check local installation.

## files changed

- packages/os/scripts/lib/steering-snapshot-cache.ts: add the exact approved paragraph under Reliable tool transport, without changing existing guidance.
- packages/os/tests/os-get-steering-trace.test.ts: verify the exact paragraph appears once in generated steering, and existing transport guidance remains intact.

## key decisions

- Guidance-only change. No facade, routing, session resolution, trace metadata, or UI edits. Use a dedicated stream based on main to avoid mixing in the earlier UI task or conflicting stream/os work.

## Test-first contract

behavior under test: getSteering contains the exact approved paragraph once and retains existing session transport guidance.
existing local pattern: packages/os/tests/os-get-steering-trace.test.ts, runOsSnippet helper.
new or changed tests: one generated steering text regression test.
focused red command: cd packages/os && bun x vitest run tests/os-get-steering-trace.test.ts -t 'approved session attribution'
expected red failure: approved wording missing from generated steering.
no-test waiver: not applicable.

## notes for ko

- Red test reproduced the missing paragraph (trc_d8ec29941324). Both steering suites subsequently passed: 23 tests, zero failures. No backend or UI code changes.

## improvements noticed

- none yet

## errors i ran into

- none yet

---

## publish checklist

```bash
bun run task:push -- --message "type(os-steering-attribution): description" --changed
bun run task:pr
bun run task:finish
```

- 2026-12-01 15:03:52 apply-patch: `.task/os-steering-attribution/preserve-optional-session-attribution-in-steering/workpad.md`
- 2026-12-01 15:03:56 apply-patch: `packages/os/tests/os-get-steering-trace.test.ts`
- 2026-12-01 15:04:03 apply-patch: `packages/os/scripts/lib/steering-snapshot-cache.ts`

- 2026-12-01 15:04:12 apply-patch: `.task/os-steering-attribution/preserve-optional-session-attribution-in-steering/workpad.md`

## workspace-owned: validation evidence

- 2026-12-01 15:04:33 `review.run`: passed — OK
- 2026-12-01 15:04:57 `verify`: passed — OK
