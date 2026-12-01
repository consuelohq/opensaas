# Simplify node names across Nodes and Tracing

branch: `task/os/simplify-node-names-across-nodes-and-tracing`
stream: `stream/os`
pr: https://github.com/consuelohq/opensaas/pull/2827
started: 2026-12-01

## acceptance criteria

- [x] Preserve canonical node IDs and trace routing metadata.
- [x] Allocate concise hardware family names and stable numeric suffixes; migrate generic names on signed heartbeat.
- [x] Show friendly labels without route-source sublabels in trace table and without raw IDs on Nodes page.
- [x] Verify naming, registration, historical trace, browser rendering, and revoked-node filtering.
- [ ] Revoke eight legacy test registrations after authenticated operator access is available.

## plan

1. Read the current node registration, heartbeat, and trace rendering contracts.
2. Add focused red tests, then implement shared naming and exact-ID trace lookup.
3. Rebuild browser assets; run focused and workspace release verification.
4. Publish through stream review and signed release workflow; verify live registry and both Macs.

## files changed

- none yet

## key decisions

- Preserve custom labels and current routing IDs. Only repair generic names and the legacy cloud alias on authenticated heartbeat.
- Keep diagnostic IDs and route source available on hover. Hide revoked nodes, not all offline nodes.

## notes for ko

- Eight offline legacy registrations have no OS version and unknown platform; all last seen July/August or never seen. Revocation requires operator login. Do not revoke the three current nodes.

## improvements noticed

- none yet

## errors i ran into

- Browser build dependencies were missing from the task worktree; restored from frozen lockfile and rebuilt. Two browser tests skipped because bundled Chromium is unavailable; three table browser tests passed via installed Chrome.

---

## publish checklist

```bash
bun run task:push -- --message "type(os): description" --changed
bun run task:pr
bun run task:finish
```

## workspace-owned: files read

- `packages/os/definitely-missing.json`
- `packages/os/skills/debugger/SKILL.md`
- `packages/os/skills/sites/SKILL.md`
- `packages/os/skills/task/SKILL.md`

## Acceptance criteria and plan
- Keep canonical IDs, default routing, and recorded trace metadata unchanged. Render concise registered device names; resolve old generic trace labels by exact canonical ID, never infer identity from route source.
- Hide raw IDs and route-source sublabels in everyday UI; retain diagnostic identifiers and route filters. Hide revoked registrations from the Nodes inventory, not legitimate offline devices.
- New registrations use hardware-family names and stable collision suffixes; preserve existing names on reconnect. Existing live device identity verified explicitly: Mac mini (Mac16,10), MacBook Air (MacBookAir9,1), Cloud (cloud-1). Revoke only confirmed obsolete registrations via authenticated control-plane operation; no blanket deletion.
- Publish through managed task, verify and update both local nodes if reachable.

## Test-first contract
behavior under test: current registry name overrides historical generic/opaque trace labels by exact node ID; missing labels never render opaque IDs; default route metadata remains available; deterministic name allocation skips occupied base and suffix; Mac hardware name normalization and stable reconnect naming; inventory excludes revoked registrations.
existing local pattern: trace-site-table-polish.test.ts, nodes-site.ts rendered client, workspace node registration tests.
new or changed tests: focused node naming unit tests and trace label tests; use existing trace browser tests for rendered behavior.
focused red command: cd packages/os && bun x vitest run tests/node-display-names.test.ts tests/trace-site-table-polish.test.ts
expected red failure: helper/trace naming behavior missing before implementation.
no-test waiver: not applicable.

- 2026-12-01 01:23:36 append: `.task/os/simplify-node-names-across-nodes-and-tracing/workpad.md`

## workspace-owned: files changed

- none yet

## workspace-owned: activity log

- 2026-12-01 01:23:36 fs.write: `.task/os/simplify-node-names-across-nodes-and-tracing/workpad.md`
- 2026-12-01 01:23:48 apply-patch: `packages/os/tests/node-display-names.test.ts`
- 2026-12-01 01:23:53 append: `.task/os/simplify-node-names-across-nodes-and-tracing/workpad.md`
- 2026-12-01 01:23:53 fs.write: `.task/os/simplify-node-names-across-nodes-and-tracing/workpad.md`
- 2026-12-01 01:24:25 apply-patch: `packages/os/scripts/lib/node-display-names.ts`
- 2026-12-01 01:24:25 apply-patch: `packages/os/scripts/lib/local-node-display-name.ts`
- 2026-12-01 01:24:25 apply-patch: `packages/os/scripts/install.ts`
- 2026-12-01 01:24:25 apply-patch: `packages/os/cloudflare/os-device-authority/src/services/grants.ts`
- 2026-12-01 01:24:25 apply-patch: `packages/os/scripts/lib/trace-site-inspector/model.ts`
- 2026-12-01 01:24:25 apply-patch: `packages/os/scripts/lib/trace-site-inspector/virtual-list-browser.ts`
- 2026-12-01 01:24:25 apply-patch: `packages/os/scripts/lib/nodes-site.ts`
- 2026-12-01 01:24:32 apply-patch: `packages/os/scripts/lib/trace-site-inspector/virtual-list-browser.ts`
- 2026-12-01 01:25:07 apply-patch: `packages/os/tests/trace-site-table-polish.browser.test.ts`
- 2026-12-01 01:25:38 apply-patch: `packages/os/scripts/lib/node-display-names.ts`
- 2026-12-01 01:25:51 apply-patch: `packages/os/tests/trace-site-table-polish.browser.test.ts`
- 2026-12-01 01:27:10 apply-patch: `packages/os/tests/node-display-names.test.ts`
- 2026-12-01 01:27:13 apply-patch: `packages/os/tests/workspace-node-registry-routing.test.ts`
- 2026-12-01 01:27:24 apply-patch: `packages/os/scripts/lib/node-display-names.ts`
- 2026-12-01 01:27:24 apply-patch: `packages/os/scripts/lib/workspace-node-heartbeat-client.ts`
- 2026-12-01 01:27:24 apply-patch: `packages/os/scripts/workspace-node-heartbeat.ts`
- 2026-12-01 01:27:24 apply-patch: `packages/os/cloudflare/os-device-authority/src/routes/workspace-nodes.ts`
- 2026-12-01 01:27:26 apply-patch: `packages/os/tests/workspace-node-heartbeat-client.test.ts`
- 2026-12-01 01:27:52 fs.write: `.task/os/simplify-node-names-across-nodes-and-tracing/workpad.md`

## Implementation and evidence
- Added hardware family naming and deterministic suffix allocation at enrollment; signed heartbeat repairs existing generic Mac names and the legacy Cloud node alias without altering canonical identity or operator-assigned names. Heartbeat field is bounded and signature checked before mutation.
- Historical trace display resolves current registered names by canonical node ID, route-source sublabels removed, raw ID and source retained in tooltip/diagnostic fields. Revoked nodes hidden; genuine offline nodes retained.
- Additional red: trc_e317f01aa4a8 (missing migration helper and signed heartbeat leaves local unchanged); green: 9 suites, 146 passed, 2 browser tests skipped, including 3 Chrome-backed table tests, registry, heartbeat client/script, onboarding and trace bundle.
- Rebuilt trace browser bundle using frozen dependencies. Existing node cleanup remains separate operator-authorized registry revocation; operator credential unavailable on both Macs and separate browser redirected to Google auth. Do not blindly revoke an offline device.
- Confirmed hardware by explicit node-targeted system queries: Mac mini (Mac16,10), MacBook Air (MacBookAir9,1). Cloud node is cloud-1.

- 2026-12-01 01:27:52 append: `.task/os/simplify-node-names-across-nodes-and-tracing/workpad.md`

## workspace-owned: validation evidence

- 2026-12-01 01:28:41 `review.run`: passed — OK
- 2026-12-01 01:30:32 apply-patch: `.task/os/simplify-node-names-across-nodes-and-tracing/workpad.md`
- 2026-12-01 01:30:34 `verify`: failed — COMMAND_FAILED
- 2026-12-01 01:30:44 apply-patch: `packages/os/tests/os-device-authority-worker.test.ts`
- 2026-12-01 01:31:07 apply-patch: `packages/os/tests/audit/fixtures/script-parity-classifications.json`
- 2026-12-01 01:32:59 `verify`: passed — OK
