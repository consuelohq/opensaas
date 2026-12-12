# Make Windows setup launchable and test the customer install on Windows

branch: `task/os-windows-hotfix/make-windows-setup-launchable-and-test-the-customer-install-on-windows`
stream: `stream/os-windows-hotfix`
pr: https://app.graphite.com/github/pr/consuelohq/opensaas/2851/make-windows-setup-launchable-and-test-the-customer-install-on-windows
github pr: https://github.com/consuelohq/opensaas/pull/2851
started: 2026-12-12

## acceptance criteria

- [ ] Native Windows acceptance passes the signed download/launch, elevation cancellation, first-install onboarding boundary, service health and retry/config preservation.
- [ ] Promote only the CI-verified Windows hotfix to main and Stable; verify the public installer and node versions.

## plan

1. Preserve the original implementation and task session; fix the native Windows fixture's legacy PowerShell launch environment.
2. Run focused source checks and the real native Windows acceptance gate; diagnose any further failures without weakening assertions.
3. Promote through the existing release pipeline and verify public download plus node versions.

## current status

- Resumed after Ko's approval. Original commit 598607e4b6 passed local verify and existing Windows platform acceptance; native Windows CI failed at the new installer fixture before exercising the launcher. GitHub job 150706655825 reports CouldNotAutoloadMatchingModule for ConvertTo-SecureString under Windows PowerShell 5.1 launched by Bun from pwsh.

## Test-first contract

- Behavior: the fixture must launch inbox Windows PowerShell with its own module search path, not inherited PowerShell 7 modules. Keep all real Windows acceptance assertions intact.
- Existing pattern: source contract tests in tests/windows-bootstrap-source.test.ts and the native Windows workflow.
- Focused red: bun x vitest run tests/windows-bootstrap-source.test.ts from packages/os, expecting the new fixture launch contract to fail before the fix; the actual native CI failure is already recorded above.
- Red confirmed: trace trc_e9e65f0599a5, new module-path contract failed at the absent case-insensitive PSModulePath filter. Existing acceptance assertions were unchanged.
- Green: repeat the source contract and full native acceptance on GitHub's Windows runner; do not claim desktop UAC approval or device login were tested.
- Local green confirmed: trace trc_4242d5786763, 34/34 tests across windows-platform, windows-bootstrap-source and hosted-release-worker-contract. Structured diff reviewed. Native installer acceptance remains a release gate.
- Full verify passed (trace trc_42d9e5156c8d): publish-valid stamp, all three selected suites including the complete OS package suite, review, and database guard. Strict review trc_b95f438fd530 reported zero blocking issues. Verification worker started 16:35:35 UTC; bounded 12-second wait trc_222b636c7290 ended 16:36:41 UTC and immediate verify confirmed success. Proceed to push and native CI.

## files changed

- `.github/workflows/consuelo-os-distribution-environments.yaml`
- `packages/consuelo-website/src/components/home/HomeHero.astro`
- `packages/consuelo-website/tests/install-command-source.test.js`
- `packages/consuelo-website/tests/website-structure.test.js`
- `packages/documentation/src/content/docs/start/install-consuelo-os.mdx`
- `packages/os/docs/windows-platform.md`
- `packages/os/scripts/bootstrap.ps1`
- `packages/os/scripts/install.ts`
- `packages/os/tests/audit/fixtures/script-parity-classifications.json`
- `packages/os/tests/hosted-release-worker-contract.test.ts`
- `packages/os/tests/windows-bootstrap-source.test.ts`
- `packages/workspace/scripts/os-release-install.ts`
- `packages/os/scripts/testing/windows-installer-acceptance.ps1`
- `packages/os/scripts/testing/windows-installer-fixture.ts`


## workspace-owned: files changed

- none yet

## workspace-owned: activity log

- none yet

## workspace-owned: validation evidence

- 2026-12-12 16:23:26 `review.run`: passed — OK
- 2026-12-12 16:24:55 `verify`: failed — COMMAND_FAILED
- 2026-12-12 16:27:25 `verify`: passed — OK
- 2026-12-12 16:35:33 `review.run`: passed — OK
- 2026-12-12 16:36:43 `verify`: passed — OK

## key decisions

- Restrict the fix to the native fixture process environment: choose the inbox executable and its module path explicitly. Preserve the original launcher, signing, elevation and acceptance assertions. The failure is consistent with inherited pwsh module resolution; real Windows CI is the proof.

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

- `.github/workflows/consuelo-os-distribution-environments.yaml`
- `packages/os/definitely-missing.json`
- `packages/workspace/scripts/os-release-install.ts`

- 2026-12-12 16:36:48 apply-patch: `.task/os-windows-hotfix/make-windows-setup-launchable-and-test-the-customer-install-on-windows/workpad.md`