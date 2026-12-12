# Run Windows OS in the signed-in user session and migrate existing installs

branch: `task/os-windows-hotfix/run-windows-os-in-the-signed-in-user-session-and-migrate-existing-installs`
stream: `stream/os-windows-hotfix`
pr: https://app.graphite.com/github/pr/consuelohq/opensaas/2860/run-windows-os-in-the-signed-in-user-session-and-migrate-existing-installs
github pr: https://github.com/consuelohq/opensaas/pull/2860
started: 2026-12-12

## acceptance criteria

- [ ] Ordinary Windows user runs the agent at sign-in. Signed get_steering and file editing outside .consuelo work. No recursive profile grants or elevated agent. Retry, recovery, and uninstall preserve user data.

## plan

1. Reproduce the missing Windows identity contract, replace SCM with a per-user native host, limit UAC to matching legacy service removal, and test through the existing Windows lane.

## current status

- Confirmed the old restricted SCM token cannot stat the owner’s Steering folder. The earlier installer and tunnel changes are already merged.

## files changed

- `.github/workflows/consuelo-os-distribution-environments.yaml`
- `packages/documentation/src/content/docs/start/install-consuelo-os.mdx`
- `packages/os/docs/windows-platform.md`
- `packages/os/native/windows-service/Consuelo.Windows.Service.csproj`
- `packages/os/native/windows-service/Program.cs`
- `packages/os/scripts/bootstrap.ps1`
- `packages/os/scripts/lib/code-call/service.ts`
- `packages/os/scripts/lib/lifecycle/service.ts`
- `packages/os/scripts/lib/windows-platform.ts`
- `packages/os/scripts/lib/work-session-protection.ts`
- `packages/os/scripts/os.ts`
- `packages/os/scripts/session-start.ts`
- `packages/os/scripts/testing/windows-installer-acceptance.ps1`
- `packages/os/scripts/testing/windows-installer-fixture.ts`
- `packages/os/scripts/testing/windows-platform-acceptance.ps1`
- `packages/os/tests/audit/fixtures/script-parity-classifications.json`
- `packages/os/tests/hosted-release-worker-contract.test.ts`
- `packages/os/tests/windows-bootstrap-source.test.ts`
- `packages/os/tests/windows-platform.test.ts`
- `packages/os/tests/work-session-fs.test.ts`
- `packages/workspace/scripts/os-release-install.ts`
- `packages/os/scripts/testing/windows-standard-user.ps1`


## workspace-owned: files changed

- none yet

## workspace-owned: activity log

- none yet

## workspace-owned: validation evidence

- none yet

## key decisions

- none yet

## notes for ko

- none yet

## improvements noticed

- none yet

## issues and recovery

- none yet

---

## publish checklist

```bash
bun run task:push -- --message "type(os-windows-hotfix): description" --changed
bun run task:pr
bun run task:finish
```

## workspace-owned: files read

- `packages/os/definitely-missing.json`

## Validation progress
- Reproduced five Windows user-host test failures against SCM and reproduced a Git worktree lookup failure for ordinary file edits inside an installed release.
- Replaced the machine service with owner-bound sign-in startup and a non-elevated native job host. Legacy cleanup verifies registration, stops the previous service, and asks only for the fixed SCM delete operation. Staging and trust checks precede retirement.
- Added signed Windows MCP steering, work session, project read/write, retry, unsigned request rejection, identity and lifecycle checks to the existing Windows lane.
- Local Windows, worker and work-session tests passed (58 passed, 1 skipped). Script inventory audit passed after classifying the test harness. Initial full local gate encountered ENOSPC during unrelated media tests. Removed only completed synthetic temp test fixtures. Added operation-specific diagnostics after review.
- Desktop credential sign-in and secure-desktop UAC remain interactive. User sign-out takes the agent offline. Windows work-session edits route through structured tools, preserving the existing fail-closed sandbox boundary.

- The first candidate passed all 21 local suites and GitHub aggregate verification. The Windows job built the host but stalled in platform acceptance. Cancelled the superseded job, isolated process handles for the persistent Windows host, corrected PowerShell 5.1 quotes in the trust check, and added progress and per-phase deadlines.
