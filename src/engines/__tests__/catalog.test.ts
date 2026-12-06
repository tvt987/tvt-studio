import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CATALOG_PRODUCTS,
  countCatalogStacks,
  filterAndSortCatalog,
  filterCatalogByStack,
  formatDeliveryRange,
  formatMoney,
  getCategoryCounts,
  getLicensePrice,
  getSavingsPercent,
  matchesTechStack,
} from '../catalog';

describe('Catalog Engine', () => {
  it('contains all 65 real commercial products with valid live URLs, repoUrls, and relative media paths', () => {
    expect(CATALOG_PRODUCTS).toHaveLength(65);
    for (const product of CATALOG_PRODUCTS) {
      expect(product.liveUrl).toMatch(/^https:\/\/tvt987\.github\.io\/.+\/$/);
      expect(product.repoUrl).toMatch(/^https:\/\/github\.com\/tvt987\//);
      expect(product.previewImage).toMatch(/^\.\/media\/.+\.(webp|jpg)$/);
      expect(product.priceVnd).toBeGreaterThan(0);
      expect(product.priceUsd).toBeGreaterThan(0);
      expect(product.originalPriceVnd).toBeGreaterThan(product.priceVnd);
    }
  });

  it('computes accurate category counts across all 5 vertical segments', () => {
    const counts = getCategoryCounts(CATALOG_PRODUCTS);
    expect(counts.all).toBe(65);
    expect(counts['commerce-3d']).toBe(9);
    expect(counts['clinic-proptech']).toBe(8);
    expect(counts['pos-fnb']).toBe(3);
    expect(counts['enterprise-b2b']).toBe(27);
    expect(counts['saas-ai']).toBe(18);
  });

  it('filters catalog by category and search query across VI/EN and tech stack', () => {
    const posOnly = filterAndSortCatalog(CATALOG_PRODUCTS, 'pos-fnb', '', 'featured');
    expect(posOnly).toHaveLength(3);
    expect(posOnly.some((p) => p.id === 'pulse-pos-fnb')).toBe(true);

    const byStack = filterAndSortCatalog(CATALOG_PRODUCTS, 'all', 'DuckDB-WASM', 'featured');
    expect(byStack).toHaveLength(1);
    expect(byStack[0].id).toBe('nexus-lake');

    const byVietnamese = filterAndSortCatalog(CATALOG_PRODUCTS, 'all', 'kính mắt', 'featured');
    expect(byVietnamese).toHaveLength(1);
    expect(byVietnamese[0].id).toBe('maison-vera');
  });

  it('sorts products accurately by featured VIP order, price ascending/descending, and fastest delivery', () => {
    const featured = filterAndSortCatalog(CATALOG_PRODUCTS, 'all', '', 'featured');
    expect(featured[0].id).toBe('aurora-fusion-tokamak');
    expect(featured[0].priceVnd).toBe(3_890_000);
    expect(featured.slice(0, 6).map((p) => p.id)).toEqual([
      'aurora-fusion-tokamak',
      'vortex-cfd-aero',
      'chronos-horology',
      'velox-ev-motors',
      'aeroforge-digital-twin',
      'helix-protein-forge',
    ]);

    const asc = filterAndSortCatalog(CATALOG_PRODUCTS, 'all', '', 'price-asc');
    expect(asc[0].id).toBe('vanguard-fitness');
    expect(asc[asc.length - 1].id).toBe('aeroforge-digital-twin');

    const desc = filterAndSortCatalog(CATALOG_PRODUCTS, 'all', '', 'price-desc');
    expect(desc[0].id).toBe('aeroforge-digital-twin');
    expect(desc[desc.length - 1].id).toBe('vanguard-fitness');

    const fastest = filterAndSortCatalog(CATALOG_PRODUCTS, 'all', '', 'fastest');
    expect(fastest[0].deliveryDaysMin).toBe(2);
  });

  it('formats VND and USD currency strings deterministically', () => {
    expect(formatMoney(20_000_000, 'VND')).toBe('20.000.000₫');
    expect(formatMoney(11_900_000, 'VND')).toBe('11.900.000₫');
    expect(formatMoney(799, 'USD')).toBe('$799');
    expect(formatMoney(1_450, 'USD')).toBe('$1,450');
    expect(formatMoney(-500, 'VND')).toBe('0₫');
  });

  it('calculates Standard vs Full Source (+30%) license pricing cleanly', () => {
    const velox = CATALOG_PRODUCTS.find((p) => p.id === 'velox-ev-motors')!;
    expect(getLicensePrice(velox, 'standard', 'VND')).toBe(2_990_000);
    expect(getLicensePrice(velox, 'standard', 'USD')).toBe(119);
    // 2,990,000 * 1.3 = 3,887,000 -> roundVnd (10,000) = 3,890,000
    expect(getLicensePrice(velox, 'full-source', 'VND')).toBe(3_890_000);
    // 119 * 1.3 = 154.7 -> rounded = 155
    expect(getLicensePrice(velox, 'full-source', 'USD')).toBe(155);
  });

  it('computes savings percentage and localized delivery ranges', () => {
    const aegis = CATALOG_PRODUCTS.find((p) => p.id === 'aegispulse')!;
    expect(getSavingsPercent(aegis, 'VND')).toBe(36);
    expect(formatDeliveryRange(aegis, 'vi')).toBe('5–10 ngày');
    expect(formatDeliveryRange(aegis, 'en')).toBe('5–10 days');
  });

  it('verifies all 64 full-stack systems carry .NET 10 or FastAPI backend tags and valid pricing tiers', () => {
    const budgetCount = CATALOG_PRODUCTS.filter((p) => p.priceVnd <= 2_000_000).length;
    expect(budgetCount).toBe(10);
    expect(CATALOG_PRODUCTS.every((p) => p.priceVnd >= 990_000 && p.priceVnd <= 3_990_000)).toBe(true);

    for (const product of CATALOG_PRODUCTS) {
      expect(product.name).toMatch(/v\d+\.\d+$/);
      const hasBackendTag = product.stack.some(
        (tag) => tag.includes('.NET 10') || tag.includes('FastAPI')
      );
      expect(hasBackendTag, `Missing backend tag on ${product.id}`).toBe(true);
    }

    const dotnetCount = CATALOG_PRODUCTS.filter((p) =>
      p.stack.some((t) => t.includes('.NET 10'))
    ).length;
    const fastapiCount = CATALOG_PRODUCTS.filter((p) =>
      p.stack.some((t) => t.includes('FastAPI'))
    ).length;
    expect(dotnetCount + fastapiCount).toBe(65);
    expect(dotnetCount).toBe(38);
    expect(fastapiCount).toBe(27);
  });

  it('exposes all 38 Free Pro Tools v9.0 with Business (16) / Engineering (22) groups and direct hash slugs', async () => {
    const { PRO_TOOLS, TOOLS_BASE_URL } = await import('../../components/ProToolsSuiteSection');
    expect(PRO_TOOLS).toHaveLength(38);
    expect(TOOLS_BASE_URL).toBe('https://tvt987.github.io/tvt-tools/');

    const slugs = PRO_TOOLS.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(38);
    for (const v9Slug of [
      'openapi-mock-studio',
      'k8s-hpa-cost-sim',
      'mermaid-arch-studio',
      'jwt-oauth-pkce-lab',
      'b2b-contract-roi',
      'ai-agent-token-roi',
      'cidr-subnet-viz',
      'meeting-tz-overlap',
      'arch-auditor',
      'chaos-slo-lab',
    ]) {
      expect(slugs).toContain(v9Slug);
    }

    const bizCount = PRO_TOOLS.filter((t) => t.group === 'BUSINESS').length;
    const engCount = PRO_TOOLS.filter((t) => t.group === 'ENGINEERING').length;
    expect(bizCount).toBe(16);
    expect(engCount).toBe(22);
  });

  it('verifies all 3 Wave 6 Runtime monorepos are upgraded to v3.0 with verified CI badges', () => {
    const byId = new Map(CATALOG_PRODUCTS.map((p) => [p.id, p]));
    expect(byId.get('chronicle-durable-engine')?.name).toBe('Chronicle Durable Engine v3.0');
    expect(byId.get('chronicle-durable-engine')?.metricsBadge).toContain('118 CI');
    expect(byId.get('sentinel-agent-firewall')?.name).toBe('Sentinel Agent Firewall v3.0');
    expect(byId.get('sentinel-agent-firewall')?.metricsBadge).toContain('122 CI');
    expect(byId.get('tensor-roofline-studio')?.name).toBe('Tensor Roofline Studio v3.0');
    expect(byId.get('tensor-roofline-studio')?.metricsBadge).toContain('131 CI');
  });

  it('counts architectural tech stacks accurately across all 65 systems (65 / 38 / 27 / 59 / 8)', () => {
    const stackCounts = countCatalogStacks(CATALOG_PRODUCTS);
    expect(stackCounts.all).toBe(65);
    expect(stackCounts.dotnet).toBe(38);
    expect(stackCounts.fastapi).toBe(27);
    expect(stackCounts.threejs).toBe(59);
    expect(stackCounts['ai-rag']).toBe(8);
  });

  it('filters catalog by .NET 10 Backend and Python FastAPI as mutually exclusive partition of 65', () => {
    const dotnet = filterCatalogByStack(CATALOG_PRODUCTS, 'dotnet');
    const fastapi = filterCatalogByStack(CATALOG_PRODUCTS, 'fastapi');

    expect(dotnet).toHaveLength(38);
    expect(fastapi).toHaveLength(27);
    expect(dotnet.length + fastapi.length).toBe(65);

    const overlap = dotnet.filter((p) => fastapi.some((f) => f.id === p.id));
    expect(overlap).toHaveLength(0);
    expect(dotnet.some((p) => p.id === 'nexus-gpu-raycluster')).toBe(true);
    expect(dotnet.some((p) => p.id === 'aegis-zero-trust-iam')).toBe(true);
    expect(fastapi.some((p) => p.id === 'synapse-robotics-ik')).toBe(true);
    expect(fastapi.some((p) => p.id === 'helios-climate-grid')).toBe(true);
  });

  it('filters Three.js 3D PBR systems (59) and AI / RAG / MCP systems (8) deterministically', () => {
    const threejsIds = filterCatalogByStack(CATALOG_PRODUCTS, 'threejs')
      .map((p) => p.id)
      .sort();
    expect(threejsIds).toHaveLength(59);
    expect(threejsIds).toContain('novamart-commerce');
    expect(threejsIds).toContain('nexus-gpu-raycluster');
    expect(threejsIds).toContain('synapse-robotics-ik');
    expect(threejsIds).toContain('aegis-zero-trust-iam');
    expect(threejsIds).toContain('helios-climate-grid');

    const aiRagIds = filterCatalogByStack(CATALOG_PRODUCTS, 'ai-rag')
      .map((p) => p.id)
      .sort();
    expect(aiRagIds).toEqual([
      'aegispulse',
      'aether-voice-duplex',
      'nexus-gpu-raycluster',
      'nexus-lake',
      'sentinel-agent-firewall',
      'tensor-roofline-studio',
      'vectradoc-rag',
      'verdict-graph',
    ]);
  });

  it('returns a fresh shallow copy when stack filter is "all" without mutating source array', () => {
    const allResult = filterCatalogByStack(CATALOG_PRODUCTS, 'all');
    expect(allResult).toHaveLength(65);
    expect(allResult).not.toBe(CATALOG_PRODUCTS);
  });

  it('composes stack filtering smoothly with category, search query, sort order, and VIP toggle', () => {
    const saasSorted = filterAndSortCatalog(CATALOG_PRODUCTS, 'saas-ai', '', 'price-desc');
    const saasFastApi = filterCatalogByStack(saasSorted, 'fastapi');
    expect(saasFastApi.map((p) => p.id)).toContain('vectradoc-rag');
    expect(saasFastApi.map((p) => p.id)).toContain('sentinel-agent-firewall');
    expect(saasFastApi.map((p) => p.id)).toContain('synapse-robotics-ik');
    expect(saasFastApi).toHaveLength(9);

    const commerceThreeJsVip = filterCatalogByStack(
      filterAndSortCatalog(CATALOG_PRODUCTS, 'commerce-3d', '', 'featured'),
      'threejs'
    ).filter((p) => p.priceVnd <= 3_990_000);
    expect(commerceThreeJsVip).toHaveLength(9);
    expect(commerceThreeJsVip[0].id).toBe('vortex-cfd-aero');
  });

  it('verifies all 25 Frontier & Wave 10 systems (10 standalone + 15 monorepo) with accurate repoUrl, liveUrl, and staged media', () => {
    const standaloneWave8 = [
      'kestrel-hft-matching',
      'vortex-cfd-aero',
      'vaultmesh-fhe-compute',
      'hydra-pg-sharding',
      'lumina-raytrace-pbr',
      'quanta-qec-surface',
      'nomad-bgp-anycast',
      'aegis-wasm-sandbox',
      'meridian-subsea-cable',
      'titan-bridge-fea',
    ];
    const monorepoSystems = [
      'pyro-wildfire-twin',
      'cortex-neuro-bci',
      'stratos-drone-swarm',
      'chrono-consensus-bft',
      'echo-sonar-ocean',
      'prism-color-cinema',
      'ledger-sepa-iso',
      'aurora-fusion-tokamak',
      'atlas-rail-etcs',
      'quake-seismic-twin',
      'forge-k8s-scheduler',
      'nexus-gpu-raycluster',
      'synapse-robotics-ik',
      'aegis-zero-trust-iam',
      'helios-climate-grid',
    ];
    const byId = new Map(CATALOG_PRODUCTS.map((p) => [p.id, p]));
    const publicDir = resolve(process.cwd(), 'public');

    for (const slug of standaloneWave8) {
      const item = byId.get(slug);
      expect(item, `Missing standalone Wave 8 item ${slug}`).toBeDefined();
      expect(item?.liveUrl).toBe(`https://tvt987.github.io/${slug}/`);
      expect(item?.repoUrl).toBe(`https://github.com/tvt987/${slug}`);
      expect(existsSync(resolve(publicDir, item!.previewImage.replace(/^\.\//, '')))).toBe(true);
    }

    for (const slug of monorepoSystems) {
      const item = byId.get(slug);
      expect(item, `Missing monorepo item ${slug}`).toBeDefined();
      expect(item?.liveUrl).toBe(`https://tvt987.github.io/${slug}/`);
      expect(item?.repoUrl).toBe(`https://github.com/tvt987/hyperion-atelier/tree/main/systems/${slug}`);
      expect(existsSync(resolve(publicDir, item!.previewImage.replace(/^\.\//, '')))).toBe(true);
    }

    // Also verify all 64 products + tvt-tools preview exist on disk
    for (const product of CATALOG_PRODUCTS) {
      const rel = product.previewImage.replace(/^\.\//, '');
      expect(existsSync(resolve(publicDir, rel)), `Missing preview file ${rel}`).toBe(true);
    }
    expect(existsSync(resolve(publicDir, 'media/tvt-tools.webp'))).toBe(true);
  });

  it('enforces zero UI emojis across all 64 catalog products and 38 Pro Tools v9.0 entries', async () => {
    const emojiRe = /\p{Emoji_Presentation}/u;
    for (const product of CATALOG_PRODUCTS) {
      const combined = [
        product.name,
        product.subtitle.vi,
        product.subtitle.en,
        product.tagline.vi,
        product.tagline.en,
        product.metricsBadge,
        product.architectureNote.vi,
        product.architectureNote.en,
        ...product.stack,
        ...product.deliverables.vi,
        ...product.deliverables.en,
      ].join(' ');
      expect(emojiRe.test(combined), `Emoji detected in product ${product.id}`).toBe(false);
    }

    const { PRO_TOOLS } = await import('../../components/ProToolsSuiteSection');
    for (const tool of PRO_TOOLS) {
      const combined = [tool.title.vi, tool.title.en, tool.desc.vi, tool.desc.en].join(' ');
      expect(emojiRe.test(combined), `Emoji detected in tool ${tool.slug}`).toBe(false);
    }
  });

  it('classifies dynamically created CMS products cleanly by stack metadata without hardcoded IDs', () => {
    const customProduct = {
      ...CATALOG_PRODUCTS[0],
      id: 'quantum-mcp-studio',
      name: 'Quantum MCP Studio v1.0',
      stack: ['React 19', 'FastAPI', 'Three.js WebGL', 'MCP Server'],
      metricsBadge: '3D PBR · HYBRID RAG',
    };
    expect(matchesTechStack(customProduct, 'fastapi')).toBe(true);
    expect(matchesTechStack(customProduct, 'dotnet')).toBe(false);
    expect(matchesTechStack(customProduct, 'threejs')).toBe(true);
    expect(matchesTechStack(customProduct, 'ai-rag')).toBe(true);
  });
});
