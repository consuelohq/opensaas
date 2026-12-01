import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { assertProductionPosthogHtml, publicReleasePlan } from '../scripts/release-public-sites.mjs';

describe('production PostHog artifact validation', () => {
  const token = 'phc_fixture_project_token';
  const html = `<script>const posthogKey = "${token}"; const posthogHost = "https://us.i.posthog.com"; posthog.init(posthogKey, { api_host: posthogHost });</script>`;
  it('accepts the initialized expected project on both website builds', () => {
    for (const name of ['os-website', 'dialer-website', 'legacy-website']) {
      expect(() => assertProductionPosthogHtml(html, token, name)).not.toThrow();
    }
  });
  it('rejects missing, invalid or mismatched configuration without printing secrets', () => {
    expect(() => assertProductionPosthogHtml('<html>no analytics</html>', token, 'dialer-website')).toThrow(/PostHog/);
    expect(() => assertProductionPosthogHtml(html, '', 'os-website')).toThrow(/PostHog/);
    expect(() => assertProductionPosthogHtml(html, 'phx_private_key_fixture', 'os-website')).toThrow(/PostHog/);
    expect(() => assertProductionPosthogHtml(html, 'phc_other_project_token', 'dialer-website')).toThrow(/PostHog/);
    expect(() => assertProductionPosthogHtml(html.replace('posthog.init(posthogKey', 'unrelatedFunction(posthogKey'), token, 'dialer-website')).toThrow(/PostHog/);
  });
});

describe('public release phase boundaries', () => {
  it('preserves the legacy surfaces by default and mounts OS before the switch', () => {
    expect(publicReleasePlan('website', 'legacy').map((s) => s.name)).toEqual(['legacy-website']);
    expect(publicReleasePlan('docs', 'legacy').map((s) => s.name)).toEqual(['legacy-docs']);
    expect(publicReleasePlan('website', 'os-mounted').map((s) => s.name)).toEqual(['os-website']);
    expect(publicReleasePlan('docs', 'os-mounted').map((s) => s.name)).toEqual(['legacy-docs', 'os-docs']);
  });
  it('keeps OS mounts updated when Dialer owns the primary public domains', () => {
    expect(publicReleasePlan('website', 'dialer').map((s) => s.name)).toEqual(['os-website', 'dialer-website']);
    expect(publicReleasePlan('docs', 'dialer').map((s) => s.name)).toEqual(['legacy-docs', 'os-docs', 'dialer-docs']);
    for (const surface of ['website', 'docs']) for (const phase of ['legacy', 'os-mounted', 'dialer']) {
      for (const step of publicReleasePlan(surface, phase)) {
        expect(step.cwd).not.toContain('packages/os');
        expect(JSON.stringify(step)).not.toMatch(/device-authority|workspace-edge|migrate|railway|secret put/);
      }
    }
  });
  it('limits OS routing to the public namespaces and keeps previews route-free', () => {
    const root = resolve(import.meta.dir, '../../..');
    for (const [pkg, namespace] of [['consuelo-website', 'about'], ['documentation', 'docs']]) {
      const prod = JSON.parse(readFileSync(resolve(root, 'packages', pkg, 'wrangler.os.jsonc'), 'utf8'));
      const preview = JSON.parse(readFileSync(resolve(root, 'packages', pkg, 'wrangler.os-preview.jsonc'), 'utf8'));
      expect(prod.routes.map((r: { pattern: string }) => r.pattern)).toEqual([`os.consuelohq.com/${namespace}*`]);
      expect(prod).not.toHaveProperty('durable_objects');
      expect(prod).not.toHaveProperty('d1_databases');
      expect(prod).not.toHaveProperty('kv_namespaces');
      expect(preview.routes).toEqual([]);
      expect(preview.name).not.toBe(prod.name);
    }
  });
  it('fails closed for unknown phase or surface', () => {
    expect(() => publicReleasePlan('website', 'typo')).toThrow();
    expect(() => publicReleasePlan('os', 'dialer')).toThrow();
  });
});
