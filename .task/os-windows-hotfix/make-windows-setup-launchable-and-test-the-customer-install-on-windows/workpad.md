# Make Windows setup launchable and test the customer install on Windows

branch: `task/os-windows-hotfix/make-windows-setup-launchable-and-test-the-customer-install-on-windows`
stream: `stream/os-windows-hotfix`
pr: https://app.graphite.com/github/pr/consuelohq/opensaas/2851/make-windows-setup-launchable-and-test-the-customer-install-on-windows
github pr: https://github.com/consuelohq/opensaas/pull/2851
started: 2026-12-12

## acceptance criteria

- [ ] Define explicit task acceptance criteria before coding.

## plan

1. Read the relevant code and update this plan before editing.

## current status

- Task started. Update this before publish.

## files changed

- none yet

## workspace-owned: files changed

- none yet

## workspace-owned: activity log

- none yet

## workspace-owned: validation evidence

- 2026-12-12 16:23:26 `review.run`: passed — OK
- 2026-12-12 16:24:55 `verify`: failed — COMMAND_FAILED
- 2026-12-12 16:27:25 `verify`: passed — OK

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

## Windows install validation
- Public baseline: signed stable 0.1.156 and /os.ps1 respond; /os.cmd returned 404. Prior PR #2848 has zero files and no Windows job.
- Acceptance: download from the public site, inbox PowerShell launch, explicit service consent, interactive onboarding and recoverable retry; exercise the released runtime, config preservation and HTTP health on a hosted Windows VM.
- Frozen regression tests failed on missing launcher/elevation boundary and missing dependency installation; both owning suites now pass (15 tests).
- Hosted Windows Server cannot approve desktop UAC or a real user's device login. Automated validation must report those boundaries separately.

## workspace-owned: files read

- `packages/os/definitely-missing.json`
