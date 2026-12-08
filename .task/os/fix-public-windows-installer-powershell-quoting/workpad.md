# Fix public Windows installer PowerShell quoting

branch: `task/os/fix-public-windows-installer-powershell-quoting`
stream: `stream/os`
pr: https://github.com/consuelohq/opensaas/pull/2844
started: 2026-12-08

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
bun run task:push -- --message "type(os): description" --changed
bun run task:pr
bun run task:finish
```

## Test-first contract

behavior under test: public Windows installer emits a valid quoted elevated script path and supports paths containing spaces without ambiguous PowerShell string syntax.
existing local pattern: generated Worker response contract test in packages/os/tests/hosted-release-worker-contract.test.ts.
new or changed tests: assert the generated line uses explicit quote characters, no nested escaped JS/PowerShell literals.
focused red command: bun test packages/os/tests/hosted-release-worker-contract.test.ts
expected red failure: generated installer contains broken triple-quote syntax instead of explicit char 34.
no-test waiver: not applicable; Ko explicitly requested no waiting for broader checks. Preserve release gates.
Acceptance: fix emitted script, run narrow regression, submit and release stable through protected workflows.

- 2026-12-08 03:00:34 append: `.task/os/fix-public-windows-installer-powershell-quoting/workpad.md`

## workspace-owned: files changed

- none yet

## workspace-owned: activity log

- 2026-12-08 03:00:34 fs.write: `.task/os/fix-public-windows-installer-powershell-quoting/workpad.md`
- 2026-12-08 03:00:38 apply-patch: `packages/os/tests/hosted-release-worker-contract.test.ts`
- 2026-12-08 03:00:46 apply-patch: `packages/workspace/scripts/os-release-install.ts`
- 2026-12-08 03:00:56 fs.write: `.task/os/fix-public-windows-installer-powershell-quoting/workpad.md`

## Release evidence
- Acceptance: generate correct PowerShell quoted temp path while preserving UAC and signed stable manifest behavior. Done.
- Production change: packages/workspace/scripts/os-release-install.ts (explicit [string][char]34 quoting); regression: packages/os/tests/hosted-release-worker-contract.test.ts.
- Red: bunx vitest run packages/os/tests/hosted-release-worker-contract.test.ts, 1 failure on malformed line, 3 pass. Green: same command, 4 pass; git diff --check passed.
- User explicitly requests promotion to stable without waiting for optional checks; mandatory protected release gates remain intact. No Windows end-to-end test available on this Mac.
- Status: ready to push; scoped 2-line code/test diff.

- 2026-12-08 03:00:56 append: `.task/os/fix-public-windows-installer-powershell-quoting/workpad.md`
