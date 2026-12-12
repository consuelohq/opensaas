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

- none yet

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

## workspace-owned: files read

- `packages/os/definitely-missing.json`

## workspace-owned: validation evidence

- 2026-12-12 18:51:08 `verify`: failed — COMMAND_FAILED
- 2026-12-12 18:51:22 apply-patch: `packages/os/scripts/testing/windows-installer-fixture.ts`
- 2026-12-12 18:51:22 apply-patch: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`
- 2026-12-12 18:53:19 `verify`: passed — OK

Full publish verification passed (trc_6db4ec57679c), all 12 selected suites, static review, lint/typecheck, DB guard and publish-valid stamp. TLS fixture trust smoke passed with scoped NODE_EXTRA_CA_CERTS (trc_b8ffee8108a5). Push and require the exact-head native Windows connected acceptance and aggregate CI before merge.

- 2026-12-12 18:53:27 append: `.task/os-windows-hotfix/fix-windows-connected-workspace-tunnel-readiness/workpad.md`
