# Host Execution Modernization

branch: `task/os/host-execution-modernization`
stream: `stream/os`
pr: https://github.com/consuelohq/opensaas/pull/2837
started: 2026-12-01

## acceptance criteria

- [x] Preserve authorized shell execution, routing, security and legacy alias without requiring task context.
- [x] Share policy-free process and output primitives; add typed transports, timeouts, bounded output and optional trace attribution.
- [x] Cover real facade/CLI behavior and Code Call regressions; audit adjacent tools without widening scope.

## plan

1. Audit existing Mac Call, Code Call and trace usage; establish test-first contract.
2. Extract shared primitives and implement the independent Mac runtime and generated contracts.
3. Run focused and broad tests, review, verify, push, promote and release to the existing local channel.

## files changed

- `packages/os/scripts/lib/code-call/output.ts`
- `packages/os/scripts/lib/code-call/process.ts`
- `packages/os/scripts/lib/facade/execution-output.ts`
- `packages/os/scripts/lib/facade/executor.ts`
- `packages/os/scripts/lib/facade/host-process.ts`
- `packages/os/scripts/lib/facade/schemas.ts`
- `packages/os/scripts/lib/mac-call/runtime.ts`
- `packages/os/scripts/lib/redaction.ts`
- `packages/os/scripts/mac.js`
- `packages/os/tests/mac-call.test.ts`
- `packages/os/tools/mac/handler.ts`
- `packages/os/tools/mac/schema.ts`

## key decisions

- Keep execution policies separate. Share only transport-neutral process lifecycle and output primitives.
- Default to 20,000 result characters per stream; retain private overflow logs capped at 16 MiB per stream.
- Optional relatedTaskSession is correlation, never authority or node selection.

## notes for ko

- 904 targeted tests passed, direct legacy and structured CLI smoke passed, strict review passed with zero blocking findings. Existing install is canary 0.1.152; release should use the same channel.

## improvements noticed

- Adjacent Mac read/search/list output bounds and process/port/search failure accuracy need a separate contract review; no changes made here.

## errors i ran into

- Initial red tests failed against the legacy implementation as intended; two obsolete fixture/adapter expectations failed in the broad run and were updated. All targeted tests now pass. Strict review against stream includes pre-existing branch divergence; actual task code diff is limited to packages/os.

---

## publish checklist

```bash
bun run task:push -- --message "type(os): description" --changed
bun run task:pr
bun run task:finish
```

## workspace-owned: files read

- `packages/os/definitely-missing.json`
- `packages/os/manifests/schemas/tool-manifest.schema.json`
- `packages/os/scripts/lib/code-call/output.ts`
- `packages/os/scripts/lib/code-call/process.ts`
- `packages/os/scripts/lib/facade/executor.ts`
- `packages/os/scripts/lib/facade/schemas.ts`
- `packages/os/scripts/lib/redaction.ts`
- `packages/os/scripts/mac.js`
- `packages/os/tools/mac/handler.ts`
- `packages/os/tools/mac/schema.ts`

## Acceptance criteria and implementation plan

- Keep existing command-string and mac.exec compatibility, authenticated node routing, dry-run, and existing task-session validation; do not require a task/work session or depend on code.call policy/containment.
- Add mutually exclusive shell command, shell script file, and executable/argv forms, inline/file stdin, optional bounded output, and optional fallbackReason/relatedTaskSession (attribution only, not routing authority).
- Extract policy-free process lifecycle and output primitives from code.call; reuse them in Mac Call; distinguish timeout, signal, missing executable, nonzero exit, and invalid input; terminate process groups on timeout; do not auto-retry side effects.
- Retain bounded output logs privately, with explicit log truncation when necessary; do not log input payload separately or widen permissions. Maintain existing stdout/stderr compatibility.
- Audit neighboring Mac operations and batch/computer execution for reuse opportunities; keep unrelated changes out of scope. Generate canonical OS manifest/types and validate actual facade and CLI, routing and Code Call regressions before promotion.

## Test-first contract

behavior under test: typed Mac Call shell/argv/script/stdin forms; invalid combinations; signals and timeout descendants; bounded output and private log retention; alias and dry-run; attribution without task resolution; existing Code Call behavior unchanged.
existing local pattern: OS Vitest facade tests and code-call-process-regressions.test.ts; fixture temp dirs, explicit timeouts, real harmless subprocesses.
new or changed tests: packages/os/tests/mac-call.test.ts; shared process regression coverage and facade compatibility tests.
focused red command: cd packages/os && bun x vitest run tests/mac-call.test.ts
expected red failure: current schema/implementation rejects executable/scriptFile/stdin/fallback metadata or reports incorrect result for signals/large output.
no-test waiver: not applicable.

Research: canonical OS mac.js uses synchronous spawn with generic failure; code.call has async process-tree lifecycle and output helpers. Mac mini trace query trc_7c002bf07ac4 showed 1,008 mac.call rows in 30 days. Existing facade validates supplied taskSession before internal execution; preserve that contract and separate optional relatedTaskSession from authority. No subagents requested. Task scoped to packages/os; deprecated packages/workspace is not product source.

- 2026-12-01 19:47:48 append: `.task/os/host-execution-modernization/workpad.md`

## workspace-owned: files changed

- `packages/os/scripts/lib/code-call/output.ts`
- `packages/os/scripts/lib/code-call/process.ts`
- `packages/os/scripts/lib/facade/execution-output.ts`
- `packages/os/scripts/lib/facade/executor.ts`
- `packages/os/scripts/lib/facade/host-process.ts`
- `packages/os/scripts/lib/facade/schemas.ts`
- `packages/os/scripts/lib/mac-call/runtime.ts`
- `packages/os/scripts/lib/redaction.ts`
- `packages/os/scripts/mac.js`
- `packages/os/tests/mac-call.test.ts`
- `packages/os/tools/mac/handler.ts`
- `packages/os/tools/mac/schema.ts`

## workspace-owned: activity log

- 2026-12-01 19:47:48 fs.write: `.task/os/host-execution-modernization/workpad.md`
- 2026-12-01 19:48:01 write: `packages/os/tests/mac-call.test.ts`
- 2026-12-01 19:48:01 fs.write: `packages/os/tests/mac-call.test.ts`
- 2026-12-01 19:48:18 append: `.task/os/host-execution-modernization/workpad.md`
- 2026-12-01 19:48:18 fs.write: `.task/os/host-execution-modernization/workpad.md`
- 2026-12-01 19:49:01 write: `packages/os/scripts/lib/facade/execution-output.ts`
- 2026-12-01 19:49:01 fs.write: `packages/os/scripts/lib/facade/execution-output.ts`
- 2026-12-01 19:49:02 write: `packages/os/scripts/lib/facade/host-process.ts`
- 2026-12-01 19:49:02 fs.write: `packages/os/scripts/lib/facade/host-process.ts`
- 2026-12-01 19:49:02 write: `packages/os/scripts/lib/mac-call/runtime.ts`
- 2026-12-01 19:49:02 fs.write: `packages/os/scripts/lib/mac-call/runtime.ts`
- 2026-12-01 19:50:01 write: `packages/os/scripts/lib/code-call/process.ts`
- 2026-12-01 19:50:01 fs.write: `packages/os/scripts/lib/code-call/process.ts`
- 2026-12-01 19:50:02 write: `packages/os/scripts/lib/code-call/output.ts`
- 2026-12-01 19:50:02 fs.write: `packages/os/scripts/lib/code-call/output.ts`
- 2026-12-01 19:50:03 write: `packages/os/scripts/lib/facade/executor.ts`
- 2026-12-01 19:50:03 fs.write: `packages/os/scripts/lib/facade/executor.ts`
- 2026-12-01 19:50:04 write: `packages/os/scripts/lib/facade/schemas.ts`
- 2026-12-01 19:50:04 fs.write: `packages/os/scripts/lib/facade/schemas.ts`
- 2026-12-01 19:50:05 write: `packages/os/tools/mac/handler.ts`
- 2026-12-01 19:50:05 fs.write: `packages/os/tools/mac/handler.ts`
- 2026-12-01 19:50:06 write: `packages/os/tools/mac/schema.ts`
- 2026-12-01 19:50:06 fs.write: `packages/os/tools/mac/schema.ts`
- 2026-12-01 19:50:07 write: `packages/os/scripts/mac.js`
- 2026-12-01 19:50:07 fs.write: `packages/os/scripts/mac.js`
- 2026-12-01 19:50:09 write: `packages/os/scripts/lib/redaction.ts`
- 2026-12-01 19:50:09 fs.write: `packages/os/scripts/lib/redaction.ts`
- 2026-12-01 19:50:59 apply-patch: `packages/os/tests/facade/facade.test.ts`
- 2026-12-01 19:51:14 apply-patch: `packages/os/tests/mac-call.test.ts`
- 2026-12-01 19:52:34 fs.write: `.task/os/host-execution-modernization/workpad.md`
- 2026-12-01 19:57:14 fs.write: `.task/os/host-execution-modernization/workpad.md`
- 2026-12-01 19:58:34 fs.write: `.task/os/host-execution-modernization/workpad.md`
- 2026-12-01 19:59:42 fs.write: `.task/os/host-execution-modernization/workpad.md`

## Implementation and verification
- Added policy-free `facade/host-process.ts` and `facade/execution-output.ts`; Code Call now shares the process runner and truncation helper while keeping its existing scope/containment/log policy. Mac Call has its own runtime, shell/argv/script transport, optional stdin or stdinFile, 20k default character cap (max 200k), private capped retained logs (16 MiB per stream), process-group timeout cleanup, precise result status, and optional non-authoritative fallback attribution. Existing command and mac.exec alias remain valid. No auth or node-routing changes. CLI supports legacy invocation plus JSON file/stdin.
- Green: targeted 10 files / 904 tests passed, including 760 facade tests, 73 routing tests, Code Call parity/regressions, 10 Mac Call cases, manifest, trace redaction and process-tree coverage. Earlier 891/893 run identified two obsolete adapter expectations; migrated fixture and mock snapshot to real internal execution, then green. Manifest drift check and OS syntax checks passed (`trc_ad77d9787d66`). Direct CLI legacy shell and literal argv/JSON stdin smoke passed (`trc_15e074385b44`, `trc_25f3c9f6a3eb`).
- Adjacent audit: mac.read/list/search remain unbounded; search/port/ps use synchronous subprocesses and can conflate missing/failing utility with empty result; process kill reports failed entries in payload but overall status is not aggregated. Recommend follow-up typed result/error and output-limit review; do not change these unrelated contracts here. Shared process primitive can later support other command-backed tools after separate policy review. Timeout cleanup targets the process group, not intentionally detached external services. Raw inline stdin is redacted in trace history; retained output remains private local data, capped per stream.
- Scope: OS runtime, facade, Mac CLI/manifest, generated schema, targeted tests/fixtures only. No changes to access, node selection, session authority, or general batch/computer tooling.

- 2026-12-01 19:52:34 append: `.task/os/host-execution-modernization/workpad.md`

## workspace-owned: validation evidence

- 2026-12-01 19:53:34 `review.run`: passed — OK
- 2026-12-01 19:54:44 apply-patch: `.task/os/host-execution-modernization/workpad.md`
- 2026-12-01 19:56:04 `verify`: failed — COMMAND_FAILED
- 2026-12-01 19:56:49 apply-patch: `packages/os/tools/mac/schema.ts`
- 2026-12-01 19:56:49 apply-patch: `packages/os/tests/audit/fixtures/script-parity-classifications.json`
- 2026-12-01 19:57:03 apply-patch: `packages/os/tests/tool-manifest.test.ts`
Full verify initially failed only on the package-wide OS tool-search benchmark (generic 'do' was misdetected as a Mac domain anchor) and script inventory. Rephrased both Mac tool descriptions to positive Code Call guidance, preserved routing semantics, updated generated fixture and explicit parity classification for new OS-owned modules and changed Mac CLI. No search ranking logic or benchmark expectations weakened. Updated the wording assertion to require the positive routing instruction. All 34 targeted follow-up tests including benchmark and inventory pass (`trc_2d91d2615f06`). Full gate rerun required before publication.
- 2026-12-01 19:57:14 append: `.task/os/host-execution-modernization/workpad.md`
Wait reason: second full verification gate running. Duration: 15s bounded poll interval, up to 6 polls. Resume action: verify(base=origin/main, same taskSession). Expected signal: passed and publishValid=true. Fallback: inspect exact failed suites or stop on pending timeout, never bypass gate. Stream review warning: existing stream/os is 55 commits ahead/117 behind main; bootstrap PR is already DIRTY and read-only merge-tree shows unrelated conflicts. Avoid rewriting or resolving unrelated stream files.
- 2026-12-01 19:58:34 append: `.task/os/host-execution-modernization/workpad.md`
- 2026-12-01 19:59:37 `verify`: passed — OK

Second verification wait completed: 2026-12-01T19:59Z, 15s poll interval, verify(base=origin/main) returned passed=true and publishValid=true, stamp written; all 18 selected suites passed. Evidence trc_6a53b30e3fe1. Next: publish verified task files. No gate bypass.

- 2026-12-01 19:59:42 append: `.task/os/host-execution-modernization/workpad.md`
