# Keep Windows service migration scoped to the install owner

branch: `task/os-windows-hotfix/keep-windows-service-migration-scoped-to-the-install-owner`
stream: `stream/os-windows-hotfix`
pr: https://app.graphite.com/github/pr/consuelohq/opensaas/2862/keep-windows-service-migration-scoped-to-the-install-owner
github pr: https://github.com/consuelohq/opensaas/pull/2862
started: 2026-12-12

## acceptance criteria

- [ ] Remove the old service SID from private state, never require parent ACL writes for custom homes, and verify a standard owner can migrate without changing an unrelated parent.

## plan

1. Reproduce the unconditional ancestor cleanup, constrain it to best-effort removal on the owner’s profile only, and exercise the legacy grant using the disposable Windows profile.

## current status

- Following up on #2861 after the signed MCP installation and file checks passed on Windows. The old service installation did not guarantee permission to modify a custom parent on upgrade.

## files changed

- `packages/os/scripts/bootstrap.ps1`
- `packages/os/scripts/testing/windows-platform-acceptance.ps1`
- `packages/os/tests/windows-bootstrap-source.test.ts`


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

## Migration review evidence
- Reproduced unconditional parent mutation in the regression test. The migration now removes the old private modify grant, skips custom parents and drive roots, and treats a denied traversal cleanup on the actual user profile as a warning.
- All 31 focused Windows checks passed locally. Added real SID and ACL checks to the standard-account native smoke using only its disposable custom profile.

- Windows job 150833519791 proved that icacls could not resolve an unregistered service SID in the legacy grant fixture. Both the fixture and cleanup now use typed Windows ACLs and numeric SIDs, requiring no account lookup. Cleanup matches only explicit allow entries.

- Grouped review follow-ups before final promotion. Preflight the sign-in command and ownership before retirement, check restoration after a cancelled prompt, acknowledge host startup after Job Object attachment, cancel only the timed-out child, preserve native startup diagnostics and retries, and scope removal to the owned Bun. Updated Windows default session path tests. All 52 focused tests passed. Verify public installer Worker deployment before channel promotion.
