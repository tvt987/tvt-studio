import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ARCHITECTURE_VERTICALS,
  BACKEND_CORES,
  buildPrefilledMailtoHref,
  calculateArchitectureEstimate,
  clampSprintDays,
  generateArchitectureSowMarkdown,
  getPaceProfile,
  matchRecommendedSystems,
  SECURITY_MODULES,
  SPRINT_MAX_DAYS,
  SPRINT_MIN_DAYS,
  VISUAL_TIERS,
} from '../architectureConfigurator';
import { CATALOG_PRODUCTS } from '../catalog';
import { PRO_TOOLS } from '../proTools';
import { buildQuickLauncherItems, filterQuickLauncherItems } from '../quickLauncher';
import {
  buildSystemComparisonEntries,
  extractBackendLabel,
  extractCiTestCount,
  extractEngine3dLabel,
  MAX_COMPARE_SYSTEMS,
  toggleCompareSelection,
} from '../systemComparator';

describe('TVT Studio v16.0 — B2B Architecture Configurator, 3-System Comparator & Live Preview', () => {
  const rootDir = process.cwd();

  it('exposes 5 verticals, 3 backend cores, 3 visual tiers, and 4 security/payment modules', () => {
    expect(ARCHITECTURE_VERTICALS).toHaveLength(5);
    expect(BACKEND_CORES).toHaveLength(3);
    expect(VISUAL_TIERS).toHaveLength(3);
    expect(SECURITY_MODULES).toHaveLength(4);
    expect(SPRINT_MIN_DAYS).toBe(5);
    expect(SPRINT_MAX_DAYS).toBe(21);
  });

  it('clamps sprint pace cleanly to 5-21 days and assigns Rush / Standard / Comprehensive multipliers', () => {
    expect(clampSprintDays(2)).toBe(5);
    expect(clampSprintDays(30)).toBe(21);
    expect(clampSprintDays(Number.NaN)).toBe(10);

    expect(getPaceProfile(5)).toEqual({ paceTier: 'rush', paceMultiplier: 1.22 });
    expect(getPaceProfile(7)).toEqual({ paceTier: 'rush', paceMultiplier: 1.22 });
    expect(getPaceProfile(10)).toEqual({ paceTier: 'standard', paceMultiplier: 1.0 });
    expect(getPaceProfile(14)).toEqual({ paceTier: 'standard', paceMultiplier: 1.0 });
    expect(getPaceProfile(18)).toEqual({ paceTier: 'comprehensive', paceMultiplier: 0.94 });
    expect(getPaceProfile(21)).toEqual({ paceTier: 'comprehensive', paceMultiplier: 0.94 });
  });

  it('computes exact 30% / 40% / 30% milestone sums with zero rounding drift across every vertical and backend', () => {
    for (const vertical of ARCHITECTURE_VERTICALS) {
      for (const backend of BACKEND_CORES) {
        for (const days of [5, 10, 21]) {
          const res = calculateArchitectureEstimate({
            vertical: vertical.id,
            backendCore: backend.id,
            visualTier: 'interactive-3d',
            modules: ['keycloak-oauth2', 'owasp-csp', 'vietqr-stripe'],
            sprintDays: days,
          });
          expect(res.milestones).toHaveLength(3);
          const vndSum = res.milestones.reduce((acc, m) => acc + m.amountVnd, 0);
          const usdSum = res.milestones.reduce((acc, m) => acc + m.amountUsd, 0);
          expect(vndSum).toBe(res.totalVnd);
          expect(usdSum).toBe(res.totalUsd);
          expect(res.milestones.map((m) => m.percentLabel)).toEqual(['30%', '40%', '30%']);
        }
      }
    }
  });

  it('applies Rush surcharge (+22%) and Comprehensive value discount (-6%) deterministically', () => {
    const baseInput = {
      vertical: 'fintech-payments' as const,
      backendCore: 'dotnet-10' as const,
      visualTier: 'webgl-twin' as const,
      modules: ['keycloak-oauth2' as const, 'multi-tenant-rbac' as const],
    };

    const rush = calculateArchitectureEstimate({ ...baseInput, sprintDays: 5 });
    const std = calculateArchitectureEstimate({ ...baseInput, sprintDays: 10 });
    const comp = calculateArchitectureEstimate({ ...baseInput, sprintDays: 21 });

    expect(rush.totalVnd).toBeGreaterThan(std.totalVnd);
    expect(std.totalVnd).toBeGreaterThan(comp.totalVnd);
    expect(rush.paceDeltaVnd).toBeGreaterThan(0);
    expect(std.paceDeltaVnd).toBe(0);
    expect(comp.paceDeltaVnd).toBeLessThan(0);
  });

  it('deduplicates repeated security module selections and updates dynamic SVG blueprint nodes live', () => {
    const minimal = calculateArchitectureEstimate({
      vertical: 'retail-commerce',
      backendCore: 'dotnet-10',
      visualTier: 'editorial-2d',
      modules: [],
      sprintDays: 10,
    });
    const hardened = calculateArchitectureEstimate({
      vertical: 'retail-commerce',
      backendCore: 'hybrid-polyglot',
      visualTier: 'webgl-twin',
      modules: ['keycloak-oauth2', 'owasp-csp', 'multi-tenant-rbac', 'vietqr-stripe', 'owasp-csp'],
      sprintDays: 10,
    });

    expect(hardened.modules).toHaveLength(4);
    expect(minimal.blueprintNodes.find((n) => n.id === 'gw-auth')?.active).toBe(false);
    expect(hardened.blueprintNodes.find((n) => n.id === 'gw-auth')?.title).toBe('Keycloak OAuth2');
    expect(hardened.blueprintNodes.find((n) => n.id === 'gw-auth')?.active).toBe(true);
    expect(hardened.blueprintNodes.find((n) => n.id === 'edge-csp')?.title).toBe('Strict OWASP CSP');
    expect(hardened.blueprintNodes.find((n) => n.id === 'gw-rbac')?.title).toBe('Multi-Tenant RBAC');
    expect(hardened.blueprintNodes.find((n) => n.id === 'data-pay')?.title).toBe('VietQR / Stripe');
    expect(hardened.blueprintNodes.find((n) => n.id === 'core-secondary')?.title).toBe('FastAPI AI Sidecar');
    expect(hardened.availabilitySla).toBe('99.99%');
  });

  it('scales Target RPS and p99 Latency SLA realistically across .NET 10, FastAPI, and Hybrid Polyglot', () => {
    const dotnet = calculateArchitectureEstimate({
      vertical: 'retail-commerce',
      backendCore: 'dotnet-10',
      visualTier: 'editorial-2d',
      modules: ['owasp-csp'],
      sprintDays: 10,
    });
    const fastapi = calculateArchitectureEstimate({
      vertical: 'retail-commerce',
      backendCore: 'fastapi-ai',
      visualTier: 'editorial-2d',
      modules: ['owasp-csp'],
      sprintDays: 10,
    });
    const hybrid = calculateArchitectureEstimate({
      vertical: 'retail-commerce',
      backendCore: 'hybrid-polyglot',
      visualTier: 'editorial-2d',
      modules: ['owasp-csp'],
      sprintDays: 10,
    });

    expect(dotnet.targetRps).toBeGreaterThan(fastapi.targetRps);
    expect(hybrid.targetRps).toBeGreaterThan(dotnet.targetRps);
    expect(dotnet.p99LatencyMs).toBeLessThan(fastapi.p99LatencyMs);
    expect(dotnet.targetRps).toBeGreaterThanOrEqual(5000);
  });

  it('matches relevant live systems from the 64-system catalog based on vertical and backend core', () => {
    const aiMatches = matchRecommendedSystems(
      {
        vertical: 'enterprise-ai',
        backendCore: 'dotnet-10',
        visualTier: 'webgl-twin',
        modules: ['owasp-csp'],
        sprintDays: 12,
      },
      CATALOG_PRODUCTS,
      3
    );
    expect(aiMatches).toHaveLength(3);
    expect(aiMatches.some((s) => s.category === 'saas-ai')).toBe(true);

    const iamMatches = matchRecommendedSystems(
      {
        vertical: 'fintech-payments',
        backendCore: 'dotnet-10',
        visualTier: 'interactive-3d',
        modules: ['keycloak-oauth2', 'vietqr-stripe'],
        sprintDays: 14,
      },
      CATALOG_PRODUCTS,
      3
    );
    expect(iamMatches).toHaveLength(3);
    expect(iamMatches.some((s) => s.id === 'aegis-zero-trust-iam' || s.category === 'enterprise-b2b')).toBe(true);
  });

  it('generates complete bilingual VI and EN Markdown SOW proposals with SLA, 30/40/30 milestones, and direct contact', () => {
    const input = {
      vertical: 'digital-twin-3d' as const,
      backendCore: 'hybrid-polyglot' as const,
      visualTier: 'webgl-twin' as const,
      modules: ['keycloak-oauth2' as const, 'owasp-csp' as const, 'vietqr-stripe' as const],
      sprintDays: 14,
      clientName: 'Apex Robotics VN',
    };
    const res = calculateArchitectureEstimate(input);
    const refs = matchRecommendedSystems(input, CATALOG_PRODUCTS, 3);

    const sowVi = generateArchitectureSowMarkdown(input, res, 'vi', refs);
    expect(sowVi).toContain('TVT STUDIO v18.0');
    expect(sowVi).toContain('Apex Robotics VN');
    expect(sowVi).toContain('30%');
    expect(sowVi).toContain('40%');
    expect(sowVi).toContain(`${res.targetRps.toLocaleString('en-US')}+ RPS`);
    expect(sowVi).toContain('0931 467 024');
    expect(sowVi).toContain('tinhkun102@gmail.com');

    const sowEn = generateArchitectureSowMarkdown(input, res, 'en', refs);
    expect(sowEn).toContain('TECHNICAL ARCHITECTURE PROPOSAL');
    expect(sowEn).toContain('Apex Robotics VN');
    expect(sowEn).toContain(`<= ${res.p99LatencyMs} ms`);
    expect(sowEn).toContain('Keycloak OAuth2');
    expect(sowEn).toContain('https://tvt987.github.io/');
  });

  it('builds properly encoded prefilled mailto CTA links in both VND and USD', () => {
    const input = {
      vertical: 'enterprise-ai' as const,
      backendCore: 'fastapi-ai' as const,
      visualTier: 'interactive-3d' as const,
      modules: ['owasp-csp' as const],
      sprintDays: 10,
      clientName: 'Nova AI Corp',
    };
    const res = calculateArchitectureEstimate(input);

    const mailVi = buildPrefilledMailtoHref(input, res, 'vi', 'VND');
    expect(mailVi.startsWith('mailto:tinhkun102@gmail.com?subject=')).toBe(true);
    expect(decodeURIComponent(mailVi)).toContain('Nova AI Corp');
    expect(decodeURIComponent(mailVi)).toContain('10 ngày');

    const mailEn = buildPrefilledMailtoHref(input, res, 'en', 'USD');
    expect(mailEn.startsWith('mailto:tinhkun102@gmail.com?subject=')).toBe(true);
    expect(decodeURIComponent(mailEn)).toContain('Nova AI Corp');
    expect(decodeURIComponent(mailEn)).toContain('$');
  });

  it('enforces the 3-system maximum cap cleanly in toggleCompareSelection', () => {
    expect(MAX_COMPARE_SYSTEMS).toBe(3);

    const step1 = toggleCompareSelection([], 'nexus-gpu-raycluster');
    expect(step1).toEqual({ nextIds: ['nexus-gpu-raycluster'], capped: false });

    const step2 = toggleCompareSelection(step1.nextIds, 'synapse-robotics-ik');
    const step3 = toggleCompareSelection(step2.nextIds, 'aegis-zero-trust-iam');
    expect(step3.nextIds).toHaveLength(3);
    expect(step3.capped).toBe(false);

    const step4 = toggleCompareSelection(step3.nextIds, 'helios-climate-grid');
    expect(step4.nextIds).toHaveLength(3);
    expect(step4.capped).toBe(true);

    const removed = toggleCompareSelection(step3.nextIds, 'synapse-robotics-ik');
    expect(removed).toEqual({
      nextIds: ['nexus-gpu-raycluster', 'aegis-zero-trust-iam'],
      capped: false,
    });
  });

  it('parses exact CI test counts, backend labels, and 3D engines for all 4 Wave 10 Crown Jewels', () => {
    const byId = new Map(CATALOG_PRODUCTS.map((p) => [p.id, p]));
    const gpu = byId.get('nexus-gpu-raycluster')!;
    const robot = byId.get('synapse-robotics-ik')!;
    const iam = byId.get('aegis-zero-trust-iam')!;
    const climate = byId.get('helios-climate-grid')!;

    expect(extractCiTestCount(gpu)).toBe(146);
    expect(extractCiTestCount(robot)).toBe(136);
    expect(extractCiTestCount(iam)).toBe(147);
    expect(extractCiTestCount(climate)).toBe(136);

    expect(extractBackendLabel(gpu)).toBe('.NET 10 (C#)');
    expect(extractBackendLabel(robot)).toBe('Python FastAPI');
    expect(extractBackendLabel(iam)).toBe('.NET 10 (C#)');
    expect(extractBackendLabel(climate)).toBe('Python FastAPI');

    expect(extractEngine3dLabel(gpu)).toBe('Three.js 3D PBR');
    expect(extractEngine3dLabel(robot)).toBe('Three.js 3D PBR');
    expect(extractEngine3dLabel(iam)).toBe('Three.js 3D PBR');
    expect(extractEngine3dLabel(climate)).toBe('Three.js 3D PBR');
  });

  it('builds side-by-side comparison entries with Fastest, Best Value, and Top CI winners', () => {
    const byId = new Map(CATALOG_PRODUCTS.map((p) => [p.id, p]));
    const selected = [
      byId.get('vanguard-fitness')!,
      byId.get('aegis-zero-trust-iam')!,
      byId.get('helios-climate-grid')!,
    ];

    const entries = buildSystemComparisonEntries(selected, 'USD', 'en');
    expect(entries).toHaveLength(3);
    expect(entries[0].isBestValue).toBe(true);
    expect(entries[0].isFastest).toBe(true);
    expect(entries[1].isHighestCi).toBe(true);
    expect(entries[1].ciDisplayLabel).toBe('147 CI tests');
    expect(entries[1].standardPriceFormatted).toBe('$155');
    expect(entries[2].deliveryRangeLabel).toBe('5–9 days');
  });

  it('indexes all Pro Tools v9.0 slugs and all 4 Wave 10 Crown Jewels in Cmd+K Quick Launcher', () => {
    const items = buildQuickLauncherItems(CATALOG_PRODUCTS, 'en', 'USD', PRO_TOOLS);
    expect(items).toHaveLength(103);

    const newToolSlugs = [
      'openapi-mock-studio',
      'k8s-hpa-cost-sim',
      'mermaid-arch-studio',
      'jwt-oauth-pkce-lab',
      'b2b-contract-roi',
      'ai-agent-token-roi',
      'arch-auditor',
      'chaos-slo-lab',
    ];
    for (const slug of newToolSlugs) {
      const hits = filterQuickLauncherItems(items, slug, 'tool');
      expect(hits.some((h) => h.id === `tool:${slug}`), `Missing tool ${slug}`).toBe(true);
    }

    const crownJewels = [
      'nexus-gpu-raycluster',
      'synapse-robotics-ik',
      'aegis-zero-trust-iam',
      'helios-climate-grid',
    ];
    for (const slug of crownJewels) {
      const hits = filterQuickLauncherItems(items, slug, 'system');
      expect(hits.some((h) => h.id === `sys:${slug}`), `Missing system ${slug}`).toBe(true);
    }
  });

  it('enforces Strict OWASP CSP with frame-src https://tvt987.github.io, 0 unsafe-eval, and object-src none', () => {
    const html = readFileSync(resolve(rootDir, 'index.html'), 'utf8');
    expect(html).toContain('frame-src');
    expect(html).toContain('https://tvt987.github.io');
    expect(html).toContain("object-src 'none'");
    expect(html).not.toContain('unsafe-eval');
  });

  it('verifies LiveSandboxModal enforces responsive 1440/768/390 switcher and hardened iframe sandbox attribute', () => {
    const modalSrc = readFileSync(resolve(rootDir, 'src/components/LiveSandboxModal.tsx'), 'utf8');
    expect(modalSrc).toContain('Desktop 1440');
    expect(modalSrc).toContain('Tablet 768');
    expect(modalSrc).toContain('Mobile 390');
    expect(modalSrc).toContain('sandbox="allow-scripts allow-same-origin allow-forms"');
    expect(modalSrc).toContain('Open Fullscreen');
  });

  it('verifies all Wave 10 heavy B2B components are React.lazy code-split in App.tsx', () => {
    const appSrc = readFileSync(resolve(rootDir, 'src/App.tsx'), 'utf8');
    expect(appSrc).toContain("import('./components/ArchitectureConfiguratorSection')");
    expect(appSrc).toContain("import('./components/A4ProposalPrintModal')");
    expect(appSrc).toContain("import('./components/CompareFloatingTray')");
    expect(appSrc).toContain("import('./components/CompareDrawer')");
    expect(appSrc).toContain("import('./components/LiveSandboxModal')");
  });

  it('verifies clean A4 print stylesheet rules exist in src/index.css without hiding printable proposal content', () => {
    const css = readFileSync(resolve(rootDir, 'src/index.css'), 'utf8');
    expect(css).toContain('@media print');
    expect(css).toContain('.printable-proposal-sheet');
    expect(css).toContain('print-color-adjust: exact');
    expect(css).toContain('content-visibility: visible !important;');
  });

  it('guarantees zero emojis and zero monochrome dingbats across all new Wave 10 files', () => {
    const wave10Files = [
      'src/engines/architectureConfigurator.ts',
      'src/engines/systemComparator.ts',
      'src/components/ArchitectureBlueprintSvg.tsx',
      'src/components/ArchitectureConfiguratorSection.tsx',
      'src/components/A4ProposalPrintModal.tsx',
      'src/components/CompareFloatingTray.tsx',
      'src/components/CompareDrawer.tsx',
      'src/components/LiveSandboxModal.tsx',
    ];
    const strictRe = /[\u2600-\u27BF\u{1F000}-\u{1FAFF}]|\p{Emoji_Presentation}/u;
    for (const rel of wave10Files) {
      const content = readFileSync(resolve(rootDir, rel), 'utf8');
      expect(content.match(strictRe), `Forbidden emoji/dingbat in ${rel}`).toBeNull();
    }
  });
});
