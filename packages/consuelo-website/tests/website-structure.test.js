import { describe, expect, test } from 'bun:test';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { existsSync, readFileSync } from 'node:fs';

const packageRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const repoRoot = resolve(packageRoot, '../..');
const sourceRoot = join(packageRoot, 'src');

const readSource = (relativePath) =>
  readFileSync(join(packageRoot, relativePath), 'utf8');

const readRepo = (relativePath) =>
  readFileSync(join(repoRoot, relativePath), 'utf8');

const expectFile = (relativePath) => {
  expect(existsSync(join(packageRoot, relativePath)), relativePath).toBe(true);
};

const expectNoFile = (relativePath) => {
  expect(existsSync(join(packageRoot, relativePath)), relativePath).toBe(false);
};

describe('Consuelo website structure', () => {
  test('should use site home and marketing names when defining the public marketing shell', () => {
    [
      'src/layouts/MarketingLayout.astro',
      'src/components/site/SiteHeader.astro',
      'src/components/site/SiteFooter.astro',
      'src/components/site/LanguageSelector.astro',
      'src/components/home/HomeHero.astro',
      'src/components/home/HomeOverview.astro',
      'src/components/home/HomeStats.astro',
      'src/components/home/HomePrivacy.astro',
      'src/components/home/HomeFaq.astro',
      'src/components/home/HomeMercuryPromo.astro',
      'public/images/consuelo-integrations-hero.svg',
      'src/data/site-links.ts',
      'src/data/site-navigation.ts',
      'src/data/home-content.ts',
      'src/data/mercury-content.ts',
      'src/data/docs-navigation.ts',
      'src/data/docs-navigation-source.json',
      'COMPONENTS.md',
    ].forEach(expectFile);

    [
      'src/layouts/LaunchLayout.astro',
      'src/data/launch-content.ts',
      'src/data/launch-docs.ts',
      'src/data/launch-docs-source.json',
      'src/components/launch/LaunchHeader.astro',
      'src/components/launch/LaunchFooter.astro',
      'src/components/launch/LaunchHero.astro',
    ].forEach(expectNoFile);
  });

  test('should keep public shell routes on the SEO capable marketing layout when routes use shared site chrome', () => {
    const routeImports = {
      'src/pages/index.astro': [
        '../layouts/MarketingLayout.astro',
        '../components/site/SiteHeader.astro',
        '../components/home/HomeHero.astro',
      ],
      'src/pages/404.astro': [
        '../layouts/MarketingLayout.astro',
        '../components/site/SiteHeader.astro',
        '../components/site/SiteFooter.astro',
      ],
      'src/pages/terms.astro': [
        '../layouts/MarketingLayout.astro',
        '../components/site/SiteHeader.astro',
        '../components/site/SiteFooter.astro',
      ],
      'src/pages/privacy.astro': [
        '../layouts/MarketingLayout.astro',
        '../components/site/SiteHeader.astro',
        '../components/site/SiteFooter.astro',
      ],
      'src/pages/changelog.astro': [
        '../layouts/MarketingLayout.astro',
        '../components/site/SiteHeader.astro',
        '../components/site/SiteFooter.astro',
      ],
      'src/pages/contact.astro': [
        '../layouts/MarketingLayout.astro',
        '../components/site/SiteHeader.astro',
        '../components/site/SiteFooter.astro',
        '../data/contact-content',
      ],
      'src/pages/support.astro': [
        '../layouts/MarketingLayout.astro',
        '../components/site/SiteHeader.astro',
        '../components/site/SiteFooter.astro',
      ],
      'src/pages/mercury.astro': [
        '../layouts/MarketingLayout.astro',
        '../components/site/SiteHeader.astro',
        '../components/site/SiteFooter.astro',
        '../data/mercury-content',
        '../data/site-links',
      ],
    };

    for (const [route, imports] of Object.entries(routeImports)) {
      const source = readSource(route);
      for (const importPath of imports) {
        expect(source, route).toContain(importPath);
      }
      expect(source, route).not.toContain('components/launch');
      expect(source, route).not.toContain('LaunchLayout');
      expect(source, route).not.toContain('LaunchHeader');
      expect(source, route).not.toContain('LaunchFooter');
    }
  });

  test('should publish a stable support route for Marketplace and download flows', () => {
    expectFile('src/pages/support.astro');
    const support = readSource('src/pages/support.astro');
    expect(support).toContain('title="Support"');
    expect(support).toContain('support@consuelohq.com');
    expect(support).toContain('siteLinks.docs');
    expect(support).toContain('href={withSiteBase("/contact")}');
    expect(support).not.toContain('404');

    const redirects = readSource('public/_redirects');
    expect(redirects).toContain('/support /support/index.html 200');
    expect(redirects).toContain('/support/ /support/index.html 200');
  });

  test('should expose the Hermes-style pricing route without wiring it into shared navigation', async () => {
    expectFile('src/pages/pricing.astro');
    expectFile('src/data/pricing-content.ts');

    const pricingRoute = readSource('src/pages/pricing.astro');
    const redirects = readSource('public/_redirects');
    const pricingContent = await import(pathToFileURL(join(sourceRoot, 'data/pricing-content.ts')).href);
    const { siteLinks } = await import(pathToFileURL(join(sourceRoot, 'data/site-links.ts')).href);
    const navigation = await import(pathToFileURL(join(sourceRoot, 'data/site-navigation.ts')).href);

    expect(pricingRoute).toContain('../layouts/MarketingLayout.astro');
    expect(pricingRoute).toContain('../components/site/SiteHeader.astro');
    expect(pricingRoute).toContain('../data/pricing-content');
    expect(pricingRoute).toContain('title="Pricing"');
    expect(pricingRoute).toContain('{pricingHero.title}');
    expect(pricingRoute).toContain('Already have an account?');
    expect(pricingRoute).toContain('pricing-page__panel');
    expect(pricingRoute).toContain('grid-template-columns: repeat(4, minmax(0, 1fr));');
    expect(pricingRoute).not.toContain('SiteFooter');
    expect(pricingRoute).not.toContain('FAQ');
    expect(pricingRoute).not.toContain('checkout');
    expect(redirects).not.toContain('/pricing /mercury');
    expect(redirects).toContain('/pricing /pricing/index.html 200');
    expect(redirects).toContain('/pricing/ /pricing/index.html 200');

    expect(pricingContent.pricingHero.title).toBe('CHOOSE A PLAN');
    expect(pricingContent.pricingHero.subtitle).toBe(
      'All paid plans include monthly credits for hosted Consuelo usage.',
    );
    expect(pricingContent.pricingPlans.map((plan) => plan.name)).toEqual([
      'Free',
      'Plus',
      'Super',
      'Ultra',
    ]);
    expect(pricingContent.pricingPlans.map((plan) => plan.imageLabel)).toEqual([
      'NO LOCK-IN',
      'STAYS LOCKED',
      'READ RECEIPTS',
      'READ RECEIPTS',
    ]);
    expect(pricingContent.pricingPlans.map((plan) => plan.imageSrc)).toEqual([
      '/images/home/trace.svg',
      '/images/home/remember.svg',
      '/images/home/switch.svg',
      '/images/home/workflow.svg',
    ]);
    expect(pricingRoute).toContain('class="pricing-plan__art"');
    expect(pricingRoute).toContain('padding: clamp(8.75rem');
    expect(pricingContent.pricingPlans.map((plan) => plan.price)).toEqual(['$0', '$20', '$100', '$200']);
    expect(pricingContent.pricingPlans.filter((plan) => plan.highlight).map((plan) => plan.name)).toEqual([]);
    expect(pricingContent.pricingPlans.every((plan) => plan.bullets.length === 4)).toBe(true);
    expect(siteLinks.pricing).toBe('/pricing');
    expect(siteLinks.pricing).not.toBe(siteLinks.mercury);
    expect(siteLinks.login).toBe('https://os.consuelohq.com/');
    expect(pricingContent.pricingAccountLink.href).toBe(siteLinks.login);

    expect(navigation.siteHeaderLinks.map((link) => link.href)).not.toContain('/pricing');
    expect(navigation.siteMobileMenuLinks.map((link) => link.href)).not.toContain('/pricing');
    expect(navigation.footerLinks.map((link) => link.href)).not.toContain('/pricing');
  });

  test('should support weekly changelog entries while preserving legacy entries', () => {
    const changelog = readSource('src/pages/changelog.astro');

    expect(changelog).toContain('type ChangelogWeek');
    expect(changelog).toContain('item.weeks');
    expect(changelog).toContain("set:html={item.text ?? ''}");
    expect(changelog).toContain('cl-week__header');
    expect(changelog).toContain('overflow-wrap: anywhere');
    expect(changelog).toContain('grid-template-columns: 160px minmax(0, 1fr)');
  });

  test('should compose the approved Consuelo OS homepage when rendering the public root', () => {
    const homepage = readSource('src/pages/index.astro');

    expect(homepage).toContain("../layouts/MarketingLayout.astro");
    expect(homepage).toContain("../components/site/SiteHeader.astro");
    expect(homepage).not.toContain("../components/site/SiteFooter.astro");
    expect(homepage).toContain("../components/home/HomeHero.astro");
    expect(homepage).toContain("../components/home/HomeFeaturePreview.astro");
    expect(homepage).toContain("../components/home/HomeCloudCta.astro");
    expect(homepage).toContain('getFaqSchema(homeFaqItems)');
    expect(homepage).toContain("import { homepageSeo } from '../lib/homepage-seo'");
    expect(homepage).toContain('title={homepageSeo.title}');
    expect(homepage).toContain('image={homepageSeo.image}');
    expect(homepage).not.toContain('HomePlatformCards');
  });

  test('should expose auth and the platform installer when rendering the hero', async () => {
    const hero = readSource('src/components/home/HomeHero.astro');
    const { homeHeroRotatingAssistant, INSTALL_COMMAND } = await import(pathToFileURL(join(sourceRoot, 'data/home-content.ts')).href);
    const { siteLinks } = await import(pathToFileURL(join(sourceRoot, 'data/site-links.ts')).href);
    const { installCommandForPlatform } = await import(pathToFileURL(join(sourceRoot, 'lib/install-command.ts')).href);
    expect(homeHeroRotatingAssistant.assistants).toEqual(['ChatGPT', 'Claude']);
    expect(homeHeroRotatingAssistant.signInLabel).toBe('SIGN IN');
    expect(hero).toContain('href="https://os.consuelohq.com"');
    expect(INSTALL_COMMAND).toContain('https://install.consuelohq.com/os');
    expect(installCommandForPlatform('MacIntel')).toBe(INSTALL_COMMAND);
    expect(installCommandForPlatform('Win32')).toBe('irm https://install.consuelohq.com/os.ps1 | iex');
    expect(siteLinks.windowsSetup).toBe('https://install.consuelohq.com/os.cmd');
    expect(homeHeroRotatingAssistant.windowsSetupHref).toBe(siteLinks.windowsSetup);
    expect(homeHeroRotatingAssistant.windowsSetupLabel).toBe('Download Windows setup');
    expect(hero).toContain('href={heroCopy.windowsSetupHref}');
    expect(hero).toContain('{heroCopy.windowsSetupLabel}');
    expect(hero).toContain('data-copy-install');
    expect(hero).toContain('if (!navigator.clipboard)');
    expect(hero).toContain('await navigator.clipboard.writeText(command)');
    expect(hero).toContain('catch');
    expect(hero).toContain("label.textContent = 'COPIED'");
    expect(hero).toContain('prefers-reduced-motion: reduce');
  });

  test('should use the approved Hermes blue and local brand font stack when loading marketing tokens', () => {
    const tokens = readSource('src/styles/tokens.css');

    expect(tokens).not.toContain('@fontsource');
    expect(tokens).not.toContain('@font-face');
    expect(tokens).toContain("--site-color-brand: #0000F2");
    expect(tokens).toContain("--site-color-paper: #0000F2");
    expect(tokens).toContain("--site-font-display: 'Bodoni Moda Variable'");
    expect(tokens).toContain("--site-font-body: 'Inter Variable'");
    expect(tokens).toContain('--site-font-mono: ui-monospace');
    expect(tokens).not.toContain('#5379AE');
  });

  test('should present three access pillars with the recorded demo and reusable proof components', () => {
    const panel = readSource('src/components/home/HomeFeaturePreview.astro');
    const evidence = readSource('src/components/home/FeatureEvidenceFigure.astro');
    const memory = readSource('src/components/home/FeatureStoryMemory.astro');
    const control = readSource('src/components/home/FeatureStoryControl.astro');
    const observe = readSource('src/components/home/FeatureStoryObserve.astro');
    const secure = readSource('src/components/home/FeatureStorySecure.astro');
    const switchStory = readSource('src/components/home/FeatureStorySwitch.astro');
    const heatmap = readSource('src/lib/trace-heatmap.ts');
    const faq = readSource('src/components/home/HomeFaq.astro');
    const content = readSource('src/data/home-content.ts');

    expect(panel).toContain('class="product-story"');
    expect(panel).toContain('data-feature-story');
    expect(panel).toContain('data-feature-chapter');
    expect(panel).toContain('position: static');
    expect(panel).toContain('align-items: center;');
    expect(panel).toContain('item.ctaHref');
    expect(panel).toContain('@media (max-width: 760px)');
    expect(panel).not.toContain('product-panel__grid');
    expect(panel).not.toContain('grid-template-columns: repeat(3, minmax(0, 1fr))');
    expect(panel).toContain('<FeatureEvidenceFigure');
    expect(panel).not.toContain('<FeatureStoryMemory');
    expect(panel).not.toContain('<FeatureStoryControl');
    expect(panel).not.toContain('<FeatureStoryObserve');
    expect(panel).not.toContain('<FeatureStorySecure');
    expect(panel).not.toContain('<FeatureStorySwitch');
    expect(panel).toContain('evidence={item.evidence}');
    expect(panel).not.toContain('<FeatureMedia');
    expect(panel).not.toContain("item.assetSrc ?? ''");
    expect(panel).toContain('<HomeFaq');

    expect(evidence).toContain('<figure class="feature-evidence"');
    expect(evidence).toContain('aspect-ratio: 2032 / 1192');
    expect(evidence).toContain('object-fit: contain');
    expect(evidence).toContain('data-agent={agent.label}');
    expect(evidence).toContain('FIG. {evidence.figureNumber}');
    expect(evidence).toContain('evidence.sequence.map');
    expect(evidence).not.toContain('position: absolute;\n    inset: 0;\n    color: white');

    expect(memory).toContain('data-memory-story');
    expect(memory).toContain('homeMemoryMoments');
    expect(memory).toContain('data-memory-record');
    expect(memory).toContain('data-memory-search');
    expect(memory).toContain('SEARCH WORKSPACE MEMORY');
    expect(memory).toContain('prefers-reduced-motion: reduce');

    expect(observe).toContain('data-observe-story');
    expect(observe).toContain('aggregateTraceHeatmap');
    expect(observe).toContain('homeObserveTraceRows');
    expect(observe).toContain('homeObserveTrace');
    expect(observe).toContain('data-overview-heat-cell');
    expect(observe).toContain('data-trace-heatmap-tooltip');
    expect(observe).toContain('data-observe-trace');
    expect(observe).toContain("addEventListener('pointerenter'");
    expect(observe).toContain("addEventListener('focus'");
    expect(observe).toContain('prefers-reduced-motion: reduce');

    expect(heatmap).toContain('TRACE_HEATMAP_DAYS = 7');
    expect(heatmap).toContain('TRACE_HEATMAP_HOURS = 24');
    expect(heatmap).toContain('export function aggregateTraceHeatmap');
    expect(heatmap).toContain('if (ratio >= 0.8) return 5');
    expect(heatmap).toContain('if (ratio >= 0.55) return 4');
    expect(heatmap).toContain('if (ratio >= 0.32) return 3');
    expect(heatmap).toContain('if (ratio >= 0.14) return 2');

    expect(control).toContain('data-control-story');
    expect(control).toContain('homeWorkflowRules');
    expect(control).toContain('data-workflow-stage');
    expect(control).toContain('prefers-reduced-motion: reduce');

    expect(secure).toContain('data-secure-story');
    expect(secure).toContain('homeSecurityResources');
    expect(secure).toContain('••••••••');
    expect(secure).toContain('X25519');
    expect(secure).toContain('AES-GCM');
    expect(secure).toContain('prefers-reduced-motion: reduce');

    expect(switchStory).toContain('data-switch-story');
    expect(switchStory).toContain('homeSwitchAgents');
    expect(switchStory).toContain('data-switch-agent');
    expect(switchStory).toContain('data-switch-work-object');
    expect(switchStory).toContain('prefers-reduced-motion: reduce');

    expect(faq).toContain('<details data-home-faq-item>');
    expect(faq).toContain('<summary>');
    expect(faq).toContain('color: var(--site-color-muted);');
    expect(panel).toContain('color: var(--site-color-art-muted);');
    expect(panel).not.toContain('#15156f');
    expect(faq).not.toContain('#25256f');

    expect(content).toContain('evidence?: HomeFeatureEvidence;');
    expect(content).toContain("figureNumber: '01'");
    expect(content).toContain("videoSrc: '/media/home/connect-live-session.mp4'");
    expect(content).toContain("posterSrc: '/media/home/connect-live-session-poster.webp'");
    expect(content).toContain("label: 'ChatGPT'");
    expect(content).toContain("label: 'Grok'");
    expect(content).toContain("label: 'Codex'");
    expect(content).toContain("label: 'OpenCode'");
    expect(content).not.toContain("{ label: 'Claude' },");
    expect(content).not.toContain("{ label: 'Cursor' },");
    expect(content).toContain('export const homeMemoryMoments');
    expect(content).toContain('export const homeObserveTraceRows');
    expect(content).toContain('export const homeObserveTrace');
    expect(content).toContain('export const homeWorkflowRules');
    expect(content).toContain('export const homeWorkflowStages');
    expect(content).toContain("tool: 'review.run'");
    expect(content).toContain("tool: 'verify'");
    expect(content).toContain('export const homeSecurityResources');
    expect(content).toContain('export const homeSwitchAgents');
    expect(content).not.toContain('/Users/');
    expect(content).not.toContain('node_F3Wsfd-vJrKkYlfi');
    expect(content).not.toContain('sk-');
    expect(content).toContain("label: 'FILES'");
    expect(content).toContain("label: 'YOUR COMPUTER'");
    expect(content).toContain("label: 'TOOLS'");
    expectFile('public/media/home/connect-live-session.mp4');
    expectFile('public/media/home/connect-live-session-poster.webp');
    expectFile('motion/connect/index.html');
    expectFile('motion/connect/hyperframes.json');
  });

  test('should keep the public OBSERVE heatmap on the same seven-day hourly semantics as the product Home surface', async () => {
    const productHome = readRepo('packages/os/scripts/lib/settings-site.ts');
    expect(productHome).toContain('for (let hour = 0; hour < 24; hour += 1)');
    expect(productHome).toContain('if (ratio >= 0.8) return 5;');
    expect(productHome).toContain('if (ratio >= 0.55) return 4;');
    expect(productHome).toContain('if (ratio >= 0.32) return 3;');
    expect(productHome).toContain('if (ratio >= 0.14) return 2;');
    expect(productHome).toContain("cell.addEventListener('pointerenter'");
    expect(productHome).toContain("cell.addEventListener('focus'");

    const heatmap = await import(pathToFileURL(join(sourceRoot, 'lib/trace-heatmap.ts')).href);
    expect(heatmap.TRACE_HEATMAP_DAYS).toBe(7);
    expect(heatmap.TRACE_HEATMAP_HOURS).toBe(24);
    expect([0, 1, 2, 3, 4, 5].map((calls) => heatmap.traceHeatLevel(calls, 5))).toEqual([
      0,
      2,
      3,
      4,
      5,
      5,
    ]);

    const aggregate = heatmap.aggregateTraceHeatmap(
      [
        { startedAt: '2026-08-31T14:00:00.000Z', tokens: 400, cost: 0.01 },
        { startedAt: '2026-08-31T14:02:00.000Z', tokens: 600, cost: 0.02 },
        { startedAt: '2026-08-31T15:00:00.000Z', tokens: 250, cost: 0.005 },
      ],
      new Date('2026-08-31T18:00:00.000Z'),
    );
    expect(aggregate.days).toHaveLength(7);
    expect(aggregate.days.every((day) => day.buckets.length === 24)).toBe(true);
    expect(aggregate.totals.calls).toBe(3);
    expect(aggregate.totals.tokens).toBe(1250);
    expect(aggregate.totals.cost).toBeCloseTo(0.035, 8);
    expect(aggregate.maxCalls).toBe(2);
    expect(aggregate.days.at(-1).buckets[14].level).toBe(5);
  });

  test('should expose the approved navigation when rendering the OS header', async () => {
    const header = readSource('src/components/site/SiteHeader.astro');
    const { osSiteHeaderLinks } = await import(pathToFileURL(join(sourceRoot, 'data/site-navigation.ts')).href);
    expect(osSiteHeaderLinks.desktop.map(link => link.label)).toEqual(['CONSUELO', 'DOCS', 'PRICING', 'CLOUD']);
    expect(osSiteHeaderLinks.mobile.map(link => link.label)).toEqual(['DOCS', 'CLOUD']);
    expect(osSiteHeaderLinks.cloudHref).toBe('https://os.consuelohq.com');
    expect(header).toContain('osSiteHeaderLinks');
    expect(header).toContain('withSiteBase');
    expect(header).toContain('aria-label="Discord"');
    expect(header).toContain('aria-label="GitHub"');
    expect(header).not.toContain('position: sticky;');
    expect(header).not.toContain('position: fixed;');
  });

  test('should preserve SEO layout wiring and critical site links when data modules are split', async () => {
    const layout = readSource('src/layouts/MarketingLayout.astro');
    expect(layout).toContain("../components/SeoHead.astro");
    expect(layout).toContain("../lib/site-seo");
    expect(layout).toContain("../config/analytics");

    const seoHead = readSource('src/components/SeoHead.astro');
    expect(seoHead).toContain('../lib/site-seo');
    expect(seoHead).toContain('application/ld+json');

    const siteSeo = readSource('src/lib/site-seo.ts');
    expect(siteSeo).toContain("themeColorDark: '#0000F2'");

    const { siteLinks, ghlMarketplaceUrl } = await import(pathToFileURL(join(sourceRoot, 'data/site-links.ts')).href);
    expect(siteLinks.app).toBe('https://app.consuelohq.com');
    expect(siteLinks.login).toBe('https://os.consuelohq.com/');
    expect(siteLinks.free).toBe(siteLinks.app);
    expect(siteLinks.docs).toBe('https://docs.consuelohq.com');
    expect(siteLinks.changelog).toBe('/changelog');
    expect(siteLinks.mercury).toBe('/mercury');
    expect(siteLinks.privacy).toBe('/privacy');
    expect(siteLinks.terms).toBe('/terms');
    expect(ghlMarketplaceUrl).toContain('marketplace.gohighlevel.com');

    const navigation = await import(pathToFileURL(join(sourceRoot, 'data/site-navigation.ts')).href);
    expect(navigation.siteHeaderLinks.map((link) => link.label)).toEqual([
      'Docs',
      'Mercury',
      'Enterprise',
    ]);
    expect(navigation.siteMobileMenuLinks.map((link) => link.label)).toContain('Login');
    expect(navigation.homePageSections.every((section) => typeof section.id === 'string')).toBe(true);
  });

  test('should preserve review-comment contracts when validating marketing data and route behavior', async () => {
    expectFile('src/data/contact-content.ts');

    const homeFaq = readSource('src/components/home/HomeFaq.astro');
    expect(homeFaq).toContain('<p>{item.answer}</p>');
    expect(homeFaq).not.toContain('set:html={item.answer}');

    const homeContent = readSource('src/data/home-content.ts');
    expect(homeContent).toContain('linkHref: siteLinks.privacy');

    const { ghlMarketplaceUrl } = await import(pathToFileURL(join(sourceRoot, 'data/site-links.ts')).href);
    expect(ghlMarketplaceUrl).toContain('marketplace.gohighlevel.com');
    expect(ghlMarketplaceUrl).toContain('redirect_uri=https%3A%2F%2Fapp.consuelohq.com%2Fapi%2Foauth%2Fcallback');
    expect(ghlMarketplaceUrl).not.toContain('github.dev');

    const navigation = await import(pathToFileURL(join(sourceRoot, 'data/site-navigation.ts')).href);
    expect(navigation.siteMobileMenuLinks.map((link) => link.label)).toEqual([
      'Mercury',
      'Enterprise',
      'Login',
      'Free',
    ]);

    const contactRoute = readSource('src/pages/contact.astro');
    expect(contactRoute).toContain("../data/contact-content");
    expect(contactRoute).toContain('contactFaqItems.map');
    expect(contactRoute).not.toContain('mercuryFaqItems');
  });

  test('should initialize analytics by default when consent banner is removed', () => {
    const layout = readSource('src/layouts/MarketingLayout.astro');
    expect(layout).toContain('{posthogKey && (');
    expect(layout).toContain('posthog.init(posthogKey');
    expect(layout).not.toContain('analyticsEnabled');
    expect(layout).not.toContain('consuelo-cookie-consent');
    expect(layout).not.toContain('cookie-banner');
    expect(layout).not.toContain('cookie-accept');
    expect(layout).not.toContain('cookie-decline');
    expect(layout).not.toContain('We use cookies to understand how you use our site and improve your experience.');
    expect(layout.indexOf('posthog.init(posthogKey')).toBeGreaterThan(layout.indexOf('!function(t,e)'));

    const privacyRoute = readSource('src/pages/privacy.astro');
    expect(privacyRoute).not.toContain('analyticsEnabled={false}');
    expect(privacyRoute).not.toContain('cookie banner');
    expect(privacyRoute).not.toContain('Decline');
    expect(privacyRoute).not.toContain('Cookies for tracking consent status');
    expect(privacyRoute).not.toContain('rely on <strong>consent</strong>');
    expect(privacyRoute).toContain('analytics data to improve our website and product experience');

    expectNoFile('src/pages/login/device.astro');
    const redirects = readSource('public/_redirects');
    expect(redirects).toContain('/login/device https://os.consuelohq.com/login/device 302');
    expect(redirects).toContain('/login/device/ https://os.consuelohq.com/login/device 302');

    expectNoFile('src/components/CookieConsent.tsx');
    expectNoFile('src/components/ui/Toast.astro');
  });

  test('should keep the GHL redirect on shared site links when the route is a noindex redirect', () => {
    const ghlRoute = readSource('src/pages/ghl.astro');
    expect(ghlRoute).toContain("../data/site-links");
    expect(ghlRoute).toContain('http-equiv="refresh"');
    expect(ghlRoute).toContain('noindex,nofollow');
    expect(ghlRoute).not.toContain('launch-content');
    expect(ghlRoute).not.toContain('MarketingLayout');
  });

  test('should keep blog route surfaces outside the marketing shell rename when preserving blog behavior', () => {
    expectFile('src/pages/blog/index.astro');
    expectFile('src/layouts/Layout.astro');
    expectFile('src/layouts/PostLayout.astro');

    const blogIndex = readSource('src/pages/blog/index.astro');
    expect(blogIndex).toContain('@/layouts/Layout.astro');

    const backButton = readSource('src/components/BackButton.astro');
    expect(backButton).toContain('./site/LanguageSelector.astro');
    expect(backButton).toContain('href={withSiteBase("/blog")}');
  });

  test('should expose package-level design context when agents work on the website', () => {
    const requiredFiles = [
      'packages/consuelo-website/AGENTS.md',
      'packages/consuelo-website/DESIGN.md',
      'packages/consuelo-website/animations.md',
      'packages/consuelo-website/src/styles/tokens.css',
      'packages/consuelo-website/src/styles/primitives.css',
    ];

    for (const file of requiredFiles) {
      expect(existsSync(join(repoRoot, file)), file).toBe(true);
    }

    expect(existsSync(join(repoRoot, 'packages/consuelo-website/AGENT-SPECS.md'))).toBe(false);

    const agentRules = readRepo('packages/consuelo-website/AGENTS.md');
    expect(readRepo('areas/website/AGENTS.md')).toBe(agentRules);
    expect(agentRules).toContain('DESIGN.md');
    expect(agentRules).toContain('animations.md');
    expect(agentRules).toContain('tokens.css');
    expect(agentRules).toContain('primitives.css');
    expect(agentRules).toContain('MarketingLayout.astro');
    expect(agentRules).not.toContain('Foxi');
    expect(agentRules).not.toContain('cookie consent');
    expect(agentRules).not.toContain('Tailwind v4');
    expect(agentRules).not.toContain('SiteLayout.astro');

    const design = readRepo('packages/consuelo-website/DESIGN.md');
    expect(design).toContain('blue editorial system');
    expect(design).toContain('#0000F2');
    expect(design).toContain('Bodoni Moda');
    expect(design).toContain('Inter');
    expect(design).toContain('tokens.css');
    expect(design).toContain('primitives.css');
    expect(design).toContain('Do not invent');

    const tokens = readRepo('packages/consuelo-website/src/styles/tokens.css');
    expect(tokens).toContain('--site-color-paper');
    expect(tokens).toContain('--site-color-ink');
    expect(tokens).toContain('--site-color-accent');
    expect(tokens).toContain('--site-color-on-brand');
    expect(tokens).toContain('--site-space-section');
    expect(tokens).toContain('--site-radius-card');
    expect(tokens).not.toContain('@media (prefers-color-scheme: dark)');
    expect(tokens).toContain("--site-font-display: 'Bodoni Moda Variable'");
    expect(tokens).toContain("--site-font-body: 'Inter Variable'");
    expect(tokens).toContain('--site-font-mono: ui-monospace');
    expect(tokens).not.toContain("'displayFont'");
    expect(tokens).not.toContain("'monoFont'");

    const primitives = readRepo('packages/consuelo-website/src/styles/primitives.css');
    expect(primitives).toContain('.site-container');
    expect(primitives).toContain('.site-section');
    expect(primitives).toContain('.site-button');
    expect(primitives).toContain('.site-card');
    expect(primitives).toContain('.site-stack');
    expect(primitives).toContain('.site-cluster');
    expect(primitives).toContain('.site-field:focus-visible');
    expect(primitives).toContain('outline: 2px solid var(--site-color-accent);');
    expect(primitives).not.toContain('outline: none;');
  });

  test('should resolve every Consuelo design manifest source path used by website agents', () => {
    const manifestPath = 'packages/consuelo-design/design-system/manifest.json';
    const manifest = JSON.parse(readRepo(manifestPath));
    const designPackageRoot = join(repoRoot, 'packages/consuelo-design');
    const roles = manifest.sourceOfTruth.map((entry) => entry.role);

    expect(roles).toEqual([
      'visual-design',
      'motion-design',
      'website-agent-rules',
      'website-design-tokens',
      'website-css-primitives',
      'design-tooling-agent-rules',
    ]);

    for (const entry of manifest.sourceOfTruth) {
      const resolvedPath = resolve(designPackageRoot, entry.path);
      expect(existsSync(resolvedPath), `missing manifest source path for ${entry.role}: ${entry.path}`).toBe(true);
    }

    expect(manifest.upstreamDesignSystemsPolicy).toContain('Do not import upstream/open-design/design-systems');
    expect(JSON.stringify(manifest.sourceOfTruth)).not.toContain('upstream/open-design/design-systems/warm-editorial');
  });

  test('should load and consume website design tokens and primitives through the marketing layout', () => {
    const layout = readSource('src/layouts/MarketingLayout.astro');
    expect(layout).toContain("../styles/tokens.css");
    expect(layout).toContain("../styles/primitives.css");
    expect(layout).not.toContain('upstream/open-design/design-systems');
    expect(layout).not.toContain('--launch-');
    expect(layout).not.toContain('var(--launch-');
    expect(layout).toContain('var(--site-color-paper)');
    expect(layout).toContain('var(--site-color-ink)');
    expect(layout).toContain('var(--site-font-mono)');
    expect(layout).toContain('var(--site-color-line)');
  });

  test('should keep the observability traces route owned by the website design system', () => {
    const route = readSource('src/pages/os/observability/traces.astro');
    const builderPath = 'packages/os/scripts/lib/observability-traces-site.ts';

    expect(existsSync(join(repoRoot, builderPath)), builderPath).toBe(true);
    expect(route).toContain("../../../layouts/MarketingLayout.astro");
    expect(route).toContain(
      'buildObservabilityTracesClientScript',
    );
    expect(route).toContain('<MarketingLayout');
    expect(route).toContain('class="site-container');
    expect(route).toContain('class="site-card');
    expect(route).toContain('var(--site-');
    expect(route).toContain('@media (prefers-reduced-motion: reduce)');
    expect(route).not.toContain('buildObservabilityTracesSite()');
    expect(route).not.toContain('<Fragment set:html={tracesPage} />');
    expect(route).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });

  test('should keep the design operator contract on artifacts headless defaults', () => {
    const agentRules = readRepo('areas/consuelo-design/AGENTS.md');
    expect(agentRules).toContain('Default `artifacts.generate*` behavior');
    expect(agentRules).toContain('For `artifacts.generateDigitalEguide`, use:');
    expect(agentRules).toContain('Default to headless artifact execution.');
    expect(agentRules).toContain('Only `live: true` should return an Open Design UI project with `pendingPrompt`');
    expect(agentRules).not.toContain('consueloDesign.generateDigitalEguide');
    expect(agentRules).not.toContain('means start/create/open a live Open Design working session');
    expect(agentRules).not.toContain('If a command says `generate website`, it should start or reuse Open Design');
  });
  test('should keep mounted OS support and launcher guides on configured documentation', () => {
    const support = readSource('src/pages/support.astro');
    const launcher = readSource('src/pages/os/launcher.astro');
    expect(support).toContain('href={siteLinks.docs}');
    expect(launcher).toContain('href: publicSiteLinks.docs');
    expect(launcher).toContain("href: '/blog/software-is-becoming-decision-infrastructure/");
    expect(launcher).not.toContain('https://docs.consuelohq.com/');
  });

});
