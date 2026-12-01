# Persist production PostHog website analytics across deployments

branch: `task/website/persist-production-posthog-website-analytics-across-deployments`
stream: `stream/website`
pr: https://github.com/consuelohq/opensaas/pull/2833
started: 2026-12-01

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
bun run task:push -- --message "type(website): description" --changed
bun run task:pr
bun run task:finish
```

## workspace-owned: files read

- `.github/workflows/consuelo-production-release.yaml`
- `packages/consuelo-website/src/layouts/MarketingLayout.astro`
- `packages/dialer-website/AGENTS.md`
- `packages/dialer-website/PUBLIC-DEPLOYMENT.md`
- `packages/dialer-website/astro.config.mjs`
- `packages/dialer-website/package.json`
- `packages/dialer-website/public/_headers`
- `packages/dialer-website/scripts/release-public-sites.mjs`
- `packages/dialer-website/src/config/analytics.ts`
- `packages/dialer-website/tests/public-release.test.ts`
- `packages/os/scripts/production-release-plan.ts`
- `packages/workspace/scripts/website-deploy.js`
- `packages/workspace/tests/website-deploy.test.js`

## Test-first contract
Behavior under test: production workflow passes the existing publishable PostHog token from the GitHub production environment; production deploy refuses built homepage without initialized PostHog or a valid project-token assignment, even --skip-build; preview and local build-only remain unaffected. Never log credential values. Existing pattern: packages/workspace/tests/website-deploy.test.js mock bunx, .github/workflows/consuelo-production-release.yaml production website job. New/changed tests: isolated deploy fixture, missing/invalid token HTML refuses upload, valid HTML passes, preview allowed, workflow env wiring. Focused red command: bun x vitest run packages/workspace/tests/website-deploy.test.js -t 'PostHog'. Expected red: missing guard allows fake upload, workflow lacks env reference. No-test waiver: not applicable.
Root cause: Dec 1 live homepage contains no PostHog SDK, while MarketingLayout renders it conditionally from PUBLIC_POSTHOG_KEY. Production job env lacks PUBLIC_POSTHOG_KEY, environment variables currently include CLOUDFLARE_ACCOUNT_ID only. Existing local website .env and Keychain project token present; private API key absent. Do not print or commit key values.
Plan: set environment-scoped public variable via GitHub API (URL-encoded environment name), add workflow wiring and production dist guard, test, build and deploy exact main-based source, verify website live. Keep private read credentials node-local; require authorized PostHog login if no key is available.

- 2026-12-01 17:45:49 append: `.task/website/persist-production-posthog-website-analytics-across-deployments/workpad.md`

## workspace-owned: files changed

- none yet

## workspace-owned: activity log

- 2026-12-01 17:45:49 fs.write: `.task/website/persist-production-posthog-website-analytics-across-deployments/workpad.md`
- 2026-12-01 17:46:02 apply-patch: `packages/workspace/tests/website-deploy.test.js`
- 2026-12-01 17:46:54 apply-patch: `packages/dialer-website/tests/public-release.test.ts`
- 2026-12-01 17:47:22 apply-patch: `.github/workflows/consuelo-production-release.yaml`
- 2026-12-01 17:47:22 apply-patch: `packages/dialer-website/scripts/release-public-sites.mjs`
- 2026-12-01 17:47:22 apply-patch: `packages/dialer-website/PUBLIC-DEPLOYMENT.md`
- 2026-12-01 17:47:41 fs.write: `.task/website/persist-production-posthog-website-analytics-across-deployments/workpad.md`
- 2026-12-01 17:48:32 fs.write: `.task/website/persist-production-posthog-website-analytics-across-deployments/workpad.md`

## Findings and test evidence
- Active GitHub public-site phase is `dialer`, not legacy. Public root returns current Consuelo Dialer marketing homepage without PostHog; canonical `release-public-sites.mjs` builds both mounted OS and root Dialer sites. Current production GitHub environment now has `PUBLIC_POSTHOG_KEY`, verified to match existing publishable token (value never printed).
- Scope refined to canonical production release for all three phases. The old standalone `website:deploy` script is legacy, can overwrite the wrong production surface, and is not invoked by active CI; no production change to that script. Use canonical phase-aware deployment; documented.
- Test-first RED: legacy investigation plus workflow env assertion (missing configuration); canonical public-release test import missing `assertProductionPosthogHtml`, fails before implementation. GREEN: `bun test packages/dialer-website/tests/public-release.test.ts` 6/6; `bun x vitest run packages/workspace/tests/website-deploy.test.js` 3/3. Guard validates expected public token prefix/identity and compiled SDK bootstrap before upload, excludes previews/build-only, and does not log tokens. Workflow maps only public variable in website job. Private personal API key and project ID remain absent.
- Public release planning intentionally does not activate Dialer server/telephony or OS runtime for these website files; shared release script may select existing docs job. No dialer customer data instrumentation changes.

- 2026-12-01 17:47:41 append: `.task/website/persist-production-posthog-website-analytics-across-deployments/workpad.md`

## workspace-owned: validation evidence

- 2026-12-01 17:47:58 `review.run`: passed — OK
- 2026-12-01 17:48:26 apply-patch: `packages/dialer-website/tests/public-release.test.ts`
- 2026-12-01 17:50:36 `verify`: passed — OK

## Build evidence
- Built the current `dialer` phase with the real publishable project token, redacted in all output. Astro checks/builds completed on both packages; `assertProductionPosthogHtml` passed against mounted OS `dist-os/index.html` and Dialer `dist/index.html`.
- Review identified one static logging finding on a negative-test fixture string; changed to an unrelated function name without console usage.

- 2026-12-01 17:48:32 append: `.task/website/persist-production-posthog-website-analytics-across-deployments/workpad.md`
