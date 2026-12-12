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
- Native CI on a3e58a1, job 150709727045, advanced past module loading and passed the standard-user elevation cancellation assertion. Clean-profile setup then failed because Install-BunRuntime returned the child installer's success-stream status text together with the executable path, making the call operator interpret the combined text as a command. Actual log at 16:39:49 UTC. Preserve the real acceptance gate.
- Follow-up test-first contract: the Bun install function must return exactly one executable path; route child output to the host, not the function success stream, and preserve the exit code check. Add a local source regression and make the existing native ResolveBunOnly preflight assert a scalar path instead of masking the bug with Select-Object -Last 1. Run source test red, then green and native CI.
- Red confirmed: trc_bcb806abd710, expected output-routing assertion failed before bootstrap change. Implemented host-only child output; retained the exit-code and installed-path checks.
- Second local green: 35/35 focused tests (trc_caf1fd149b10), full verification and publish-valid stamp (trc_72c0600e9ae7). Codex review of a3e58a1 flagged a P1 in the original website change: Windows label and URL must be in typed data. Preserve the existing copy and rendered link, move the new fields into home-content/site-links and update the existing website structure test first. Red: website structure test must fail until typed bindings exist. Green: website tests and Astro build, then full verify.
- Website red confirmed trc_7d4b24004b57 (missing typed site link). Applied typed bindings with no copy, design or behavior changes.
- Website green confirmed trc_ecd82c34495a: 23/23 tests, Astro type check and production build completed (24 pages); pre-existing Browserslist age warning, not a build failure. Diff reviewed; no generated tracked files modified by the build.
- Combined full verify passed (trc_ee5130880f65) with five selected suites, publish-valid stamp and zero database risks. Push the second follow-up and retain the native Windows acceptance gate before promotion.

## files changed

- `packages/consuelo-website/src/components/home/HomeHero.astro`
- `packages/consuelo-website/src/data/home-content.ts`
- `packages/consuelo-website/src/data/site-links.ts`
- `packages/consuelo-website/tests/website-structure.test.js`
- `packages/os/scripts/bootstrap.ps1`
- `packages/os/scripts/testing/windows-platform-acceptance.ps1`
- `packages/os/tests/windows-bootstrap-source.test.ts`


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
- 2026-12-12 16:41:00 `verify`: passed — OK
- 2026-12-12 16:42:08 `verify`: passed — OK
- 2026-12-12 16:50:18 `verify`: passed — OK

## key decisions

- Restrict the fix to the native fixture process environment: choose the inbox executable and its module path explicitly. Preserve the original launcher, signing, elevation and acceptance assertions. The failure is consistent with inherited pwsh module resolution; real Windows CI is the proof.

## notes for ko

- none yet

## improvements noticed

- none yet

## issues and recovery

- Native job 150709727045: legacy PowerShell module import and elevation cancellation passed; fresh Bun installation polluted the returned executable path. Redirect child installer output to host, assert exactly one path. Website review finding resolved through typed content/link data. Local 35/35 focused OS and 23/23 website tests, website build and full verify passed; pushed 1064f896.
- Native job 150711560005: clean install reached interactive onboarding, signed runtime download, production dependency installation and local activation. Activation failed closed on Windows filesystem mode mismatch for assets/consuelo-mark.png. Test-first installed-mode contract failed (new function absent), then 22/22 runtime-bundle tests passed. Separate installed-files verification compares only representable owner read/write bits on Windows; archive headers and POSIX file modes remain exact, all digest, inventory and manifest identity checks remain shared. Await native Windows proof.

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
- `packages/os/scripts/install.ts`
- `packages/os/scripts/lib/install-diagnostics.ts`
- `packages/os/scripts/lifecycle.ts`
- `packages/os/tests/distribution/runtime-bundle.test.ts`
- `packages/workspace/scripts/os-release-install.ts`
- `packages/workspace/scripts/task-pr.js`
- `packages/workspace/senior-engineer.md`
- `~/Consuelo/Skills/debugger/SKILL.md`
