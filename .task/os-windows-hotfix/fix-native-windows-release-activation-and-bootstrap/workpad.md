# Fix native Windows release activation and bootstrap

branch: `task/os-windows-hotfix/fix-native-windows-release-activation-and-bootstrap`
stream: `stream/os-windows-hotfix`
pr: https://github.com/consuelohq/opensaas/pull/2846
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
bun run task:push -- --message "type(os-windows-hotfix): description" --changed
bun run task:pr
bun run task:finish
```

## Test-first contract
Behavior: map Node win32 to signed distribution windows platform in both selection and archive verification (including release local selection), preserve exact architecture and signatures; native PowerShell 5.1 x64 check; provision trusted keys from the same baked public anchor as shell under the service-protected home and set Windows read-only attribute rather than weakening the runtime's existing write-permission guard. Existing tests: lifecycle-engine, release-local-platform-bundle, windows-bootstrap-source, hosted-release-worker-contract. Focused red then green via bunx vitest run those files. No-test waiver: live Windows E2E unavailable locally; no assertion that install succeeds until native test. User has authorized stable repair and promotion. Preserve enrolled identity and service ACLs.

- 2026-12-08 03:20:07 append: `.task/os-windows-hotfix/fix-native-windows-release-activation-and-bootstrap/workpad.md`

## workspace-owned: files changed

- none yet

## workspace-owned: activity log

- 2026-12-08 03:20:07 fs.write: `.task/os-windows-hotfix/fix-native-windows-release-activation-and-bootstrap/workpad.md`
- 2026-12-08 03:20:19 apply-patch: `packages/os/tests/distribution/lifecycle-contract.test.ts`
- 2026-12-08 03:20:19 apply-patch: `packages/os/tests/release-local-platform-bundle.test.ts`
- 2026-12-08 03:20:19 apply-patch: `packages/os/tests/windows-bootstrap-source.test.ts`
- 2026-12-08 03:20:38 apply-patch: `packages/os/scripts/lib/release-platform-bundle.ts`
- 2026-12-08 03:20:38 apply-patch: `packages/os/scripts/lib/lifecycle/release.ts`
- 2026-12-08 03:20:38 apply-patch: `packages/os/scripts/bootstrap.ps1`
- 2026-12-08 03:20:38 apply-patch: `packages/workspace/scripts/os-release-install.ts`
- 2026-12-08 03:20:49 apply-patch: `packages/os/tests/windows-bootstrap-source.test.ts`
- 2026-12-08 03:20:50 apply-patch: `packages/os/scripts/bootstrap.ps1`
- 2026-12-08 03:21:41 apply-patch: `packages/os/scripts/testing/windows-platform-acceptance.ps1`
- 2026-12-08 03:21:58 apply-patch: `packages/os/scripts/testing/windows-platform-acceptance.ps1`
- 2026-12-08 03:22:12 fs.write: `.task/os-windows-hotfix/fix-native-windows-release-activation-and-bootstrap/workpad.md`

## Implementation and evidence
- Canonical release platform alias used for manifest, downloaded bundle, and local release selection; signed manifest identity and architecture checks preserved.
- Bootstrap uses Windows-native CIM processor architecture and 64-bit OS check; public Worker materializes same baked public trust key map as shell. Provisions trust file inside service-protected home before lifecycle, preserves existing matching key file and marks read-only; refuses mismatched trust anchors.
- Added Windows PowerShell 5.1 and native trust-reader checks to existing Windows acceptance script. Native checks not run on local Mac; required CI evidence remains important. Focused red: 4 failures reproduced. Green: 36 passed, 7 preexisting TODOs, diff check clean. No live Windows install claimed. Prior stable hotfix 0.1.155 verified deployed all channels.
- Scope: preserve existing device authorization, signed release verification, service ACLs, and unrelated streams.

- 2026-12-08 03:22:12 append: `.task/os-windows-hotfix/fix-native-windows-release-activation-and-bootstrap/workpad.md`
