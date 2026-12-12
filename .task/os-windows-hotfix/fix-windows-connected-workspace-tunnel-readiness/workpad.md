# Fix Windows connected workspace tunnel readiness

branch: `task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness`
stream: `stream/os-windows-hotfix`
pr: https://github.com/consuelohq/opensaas/pull/2853
started: 2026-12-12

## acceptance criteria

- [ ] Define explicit task acceptance criteria before coding.

## plan

1. Read the relevant code and update this plan before editing.

## files changed

- `packages/os/scripts/bootstrap.ps1`
- `packages/os/scripts/lib/install-state.ts`
- `packages/os/scripts/lib/macos-supervised-sidecars.ts`
- `packages/os/scripts/server/supervisor.ts`
- `packages/os/scripts/testing/windows-installer-fixture.ts`
- `packages/os/tests/macos-supervised-sidecars.test.ts`
- `packages/os/tests/windows-bootstrap-source.test.ts`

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

## Acceptance criteria and plan

- Reproduce the actual customer failure: 0.1.157 local service and workers healthy, public connector readiness rejected. Preserve credentials, trust, signed releases, existing configurations, and fail-closed connector acceptance.
- Inspect exact main runtime, dependency provisioning, service account ACLs, tunnel configuration and supervisor ownership. Implement missing Windows cloudflared provisioning and durable supervision, not a bypass or a second independent privileged service. Test red first; use native Windows signed installer acceptance with a connected fixture that actually requires a tunnel process and signed heartbeat proof. Verify all release gates before publication.
- Production D1 showed no customer install events after 17:07 UTC; Sentry unresolved last hour empty. Customer screenshot 18:41 UTC shows two worker listeners and supervisor healthy on 46321. Installed runtime shows macOS sidecar supervision and Linux service configuration but Windows falls through to launchd plist. Need verify precise root cause and avoid claiming remote production workspace proof from local fixture.

## Test-first contract

Behavior: connected Windows runtime provisions a validated Windows tunnel binary and starts/stops it under existing service supervision; signed heartbeat gate remains mandatory. Preserve local-only behavior and retry. Existing pattern: Windows platform acceptance, managed dependencies, worker pool supervisor, macOS sidecars. New tests and exact red commands will follow inspection before production edits. No waiver.

Root cause confirmed in e2914588: install-state provisions a tunnel token and a useless launchd plist on Windows; supervisor runs only macOS Caddy/cloudflared sidecars. The configured tunnel target is Caddy on 46320, not worker port 46321. Windows service already owns a kill-on-close Job Object. Reuse sidecar process manager with a Windows resolver, fixed protected paths, no shell or vendor service, no executable override; read existing config.json connector identity so retry does not need new credentials. Bootstrap uses exact upstream release assets (2026.6.1 and 2.11.4) and verified SHA256, preserving matching executables. Caddy archive digest confirmed via GitHub release metadata and downloaded bytes; extracted exe digest independently calculated (trc_d18a46d111ab). No dependency cooldown exception.

Focused red: cd packages/os && bun x vitest run tests/macos-supervised-sidecars.test.ts tests/windows-bootstrap-source.test.ts. Expect absent Windows resolver/supervision and absent pinned dependency bootstrap. Native test must exercise the actual Windows service, native Caddy ingress, and connected sidecar with no security bypass; distinguish simulated authority from live Cloudflare acceptance.
- Red confirmed trc_26ac74c93a42: exactly three new tests failed on absent Windows resolver, absent native supervisor entry point, and missing dependency provisioning. Implemented Windows-specific resolver in existing sidecar manager, Windows process environment allowlist, fixed loopback ingress and token-file args, no vendor services or self-update. Bootstrap stages both pinned dependencies before stopping the existing service, verifies archive and executable digests, retains matching installations. Windows no longer emits a launchd plist.
- Focused green trc_a50ef17e0852: 87/87 tests across seven Windows, lifecycle, heartbeat and install-state suites. Native fixture extends signed public launcher acceptance with digest verification of actual vendor binaries and a disposable local TLS transport substitute, real native service/Caddy, signed MCP proof, unsigned rejection, and preservation of fixture credential bytes. The fixture neither creates a public tunnel nor uses real production credentials. Full verify trc_719fbf45234a: all 12 selected suites including full OS package passed, database guard passed, review blocked two test-only logging/error-handling findings; corrected both and rerun the full gate. Real production Cloudflare proof remains the customer's retry.

- 2026-12-12 18:43:01 append: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`

## workspace-owned: files changed

- `packages/os/scripts/bootstrap.ps1`
- `packages/os/scripts/lib/install-state.ts`
- `packages/os/scripts/lib/macos-supervised-sidecars.ts`
- `packages/os/scripts/server/supervisor.ts`
- `packages/os/scripts/testing/windows-installer-fixture.ts`
- `packages/os/tests/macos-supervised-sidecars.test.ts`
- `packages/os/tests/windows-bootstrap-source.test.ts`

## workspace-owned: activity log

- 2026-12-12 18:43:01 fs.write: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`
- 2026-12-12 18:44:40 apply-patch: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`
- 2026-12-12 18:44:40 apply-patch: `packages/os/tests/macos-supervised-sidecars.test.ts`
- 2026-12-12 18:44:40 apply-patch: `packages/os/tests/windows-bootstrap-source.test.ts`
- 2026-12-12 18:45:13 apply-patch: `packages/os/scripts/lib/macos-supervised-sidecars.ts`
- 2026-12-12 18:45:13 apply-patch: `packages/os/scripts/server/supervisor.ts`
- 2026-12-12 18:45:13 apply-patch: `packages/os/scripts/lib/install-state.ts`
- 2026-12-12 18:45:37 apply-patch: `packages/os/scripts/bootstrap.ps1`
- 2026-12-12 18:45:37 apply-patch: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`
- 2026-12-12 18:48:32 apply-patch: `packages/os/scripts/testing/windows-installer-fixture.ts`
- 2026-12-12 18:53:27 fs.write: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`
- 2026-12-12 19:05:02 fs.write: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`
- 2026-12-12 19:12:47 fs.write: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`
- 2026-12-12 19:15:10 fs.write: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`
- 2026-12-12 19:17:29 fs.write: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`
- 2026-12-12 19:19:22 fs.write: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`
- 2026-12-12 19:21:26 fs.write: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`

## workspace-owned: files read

- `packages/os/definitely-missing.json`

## workspace-owned: validation evidence

- 2026-12-12 18:51:08 `verify`: failed — COMMAND_FAILED
- 2026-12-12 18:51:22 apply-patch: `packages/os/scripts/testing/windows-installer-fixture.ts`
- 2026-12-12 18:51:22 apply-patch: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`
- 2026-12-12 18:53:19 `verify`: passed — OK
Full publish verification passed (trc_6db4ec57679c), all 12 selected suites, static review, lint/typecheck, DB guard and publish-valid stamp. TLS fixture trust smoke passed with scoped NODE_EXTRA_CA_CERTS (trc_b8ffee8108a5). Push and require the exact-head native Windows connected acceptance and aggregate CI before merge.
- 2026-12-12 18:53:27 append: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`
- 2026-12-12 19:04:21 apply-patch: `packages/os/tests/windows-bootstrap-source.test.ts`
- 2026-12-12 19:04:30 apply-patch: `packages/os/scripts/testing/windows-installer-fixture.ts`
- 2026-12-12 19:14:43 `verify`: failed — COMMAND_FAILED
- 2026-12-12 19:14:53 `verify`: failed — COMMAND_FAILED
- 2026-12-12 19:16:30 `verify`: failed — COMMAND_FAILED
- 2026-12-12 19:16:35 `verify`: failed — COMMAND_FAILED
- 2026-12-12 19:18:49 `verify`: failed — COMMAND_FAILED
- 2026-12-12 19:21:21 `verify`: passed — OK

## Native acceptance follow-up

Exact-head CI 6bace7fa passed all gates except the Windows connected fixture. Both signed local installer attempts passed; actual native Caddy and Cloudflared versions verified. The connected fixture failed at its HTTP proxy boundary with repeated ZstdDecompressionError (job 150755713172). Bun fetch decoded an upstream body while the forwarding fixture retained the compression metadata. Fixed both fixture hops to request identity encoding and strip stale content-encoding/content-length/transfer-encoding from decoded responses; no production runtime or security gate changed. New source regression failed before fix (trc_506c6887d4b6) and passed with all 15 focused tests after fix. A real two-hop Zstd roundtrip with Bun HTTP servers returned the exact original JSON (trc_12e0e7018369). Re-run publish gate and exact-head Windows CI; do not promote until native acceptance passes.

- 2026-12-12 19:05:02 append: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`

## Active polling resumed at Ko's request
Wait reason: full local publish verification of test-fixture compression correction, then exact-head native Windows and aggregate CI, then gated Stable publication.
Duration: 30-second polling intervals, up to 20 minutes in this active run, stop early on each terminal signal; retain completed evidence. Resume action: verify in task session tsk_67a4fa30710e, then read PR 2853 exact-head checks, then canonical release status and live signed Stable pointer. Expected: publishValid=true, all required CI checks green, release operation success and live manifest matching release commit. Fallback: diagnose failed checks; no promotion until green. At 19:12:38 UTC verify running, earlier PR head remains 6bace7fa and failed Windows job; Stable 0.1.157. User explicitly requests active 30-second polling. No background promise.

- 2026-12-12 19:12:47 append: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`

- 2026-12-12 19:15:06 apply-patch: `packages/os/scripts/testing/windows-installer-fixture.ts`
19:13:26–19:14:53 UTC: 30-second polling verified all 3 selected suites passed but review blocked the fixture's pre-existing async error-handling finding at line 121. Added explicit fail-closed 503 on fixture upstream errors. No production changes. Re-run full publish gate; poll in 30-second intervals without editing task inputs until it returns. Next action after a valid stamp: task.push, exact-head native CI and aggregate gates, then Stable release.

- 2026-12-12 19:15:10 append: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`

19:15:11–19:16:30 UTC: full verify review passed, installer contract suites passed, full OS package failed (trace trc_6e9ffbf6f1f9 was previous review failure; current failure observed after 19:16:30). Vitest package cache identified tests/subagent-conversation.test.ts; focused rerun passed 8/8 trc_0ab7d7cfbc69. Retry full gate unchanged; 30-second polling, next action push only on publishValid. Preserve all checks.

- 2026-12-12 19:17:29 append: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`

19:17:30–19:18:49 UTC: unchanged full gate failed again, but Vitest cache now identified a different suite (tests/tools-search-benchmark.test.ts), which passed all 6/6 on isolated rerun trc_1d952f0b9494. Local load averages 10.52/9.05/7.32 on 10 logical CPUs then 8.64/8.70/7.22. Vitest installed code explicitly supports VITEST_MAX_WORKERS. Run canonical full verify with VITEST_MAX_WORKERS=4 in the task environment only, preserving all suites, checks, and publish stamp. Poll current run every 30 seconds. No test thresholds changed, no skipped gates.

- 2026-12-12 19:19:22 append: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`

19:19:23–19:21:21 UTC: full publish verification succeeded under VITEST_MAX_WORKERS=4 (trc_ea9d5f28915b), all three selected suites including full OS package, static review and DB guard, publish-valid stamp. No skipped tests. Push exact revision; then poll native Windows and aggregate CI in 30-second intervals. Stable remains unchanged until gates pass.

- 2026-12-12 19:21:26 append: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`
