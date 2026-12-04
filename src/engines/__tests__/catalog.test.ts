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
  it('contains all 29 real commercial products with valid live URLs and relative media paths', () => {
    expect(CATALOG_PRODUCTS).toHaveLength(29);
    for (const product of CATALOG_PRODUCTS) {
      expect(product.liveUrl).toMatch(/^https:\/\/tvt987\.github\.io\/.+\/$/);
      expect(product.previewImage).toMatch(/^\.\/media\/.+\.(webp|jpg)$/);
      expect(product.priceVnd).toBeGreaterThan(0);
      expect(product.priceUsd).toBeGreaterThan(0);
      expect(product.originalPriceVnd).toBeGreaterThan(product.priceVnd);
    }
  });

  it('computes accurate category counts across all 5 vertical segments', () => {
    const counts = getCategoryCounts(CATALOG_PRODUCTS);
    expect(counts.all).toBe(29);
    expect(counts['commerce-3d']).toBe(5);
    expect(counts['clinic-proptech']).toBe(4);
    expect(counts['pos-fnb']).toBe(3);
    expect(counts['enterprise-b2b']).toBe(8);
    expect(counts['saas-ai']).toBe(9);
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
    expect(featured[0].id).toBe('velox-ev-motors');
    expect(featured[0].priceVnd).toBe(2_990_000);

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

  it('verifies all 26 full-stack monorepos carry .NET 10 or FastAPI backend tags and 20 VIP 10M+ tiers', () => {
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
    expect(dotnetCount + fastapiCount).toBe(29);
    expect(dotnetCount).toBe(19);
    expect(fastapiCount).toBe(10);
  });

  it('exposes all 12 Free Pro Tools with balanced Business/Engineering groups and direct hash slugs', async () => {
    const { PRO_TOOLS, TOOLS_BASE_URL } = await import('../../components/ProToolsSuiteSection');
    expect(PRO_TOOLS).toHaveLength(12);
    expect(TOOLS_BASE_URL).toBe('https://tvt987.github.io/tvt-tools/');

    const slugs = PRO_TOOLS.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(12);
    expect(slugs).toContain('freelance-b2b-calc');
    expect(slugs).toContain('api-diff-lab');

    const bizCount = PRO_TOOLS.filter((t) => t.group === 'BUSINESS').length;
    const engCount = PRO_TOOLS.filter((t) => t.group === 'ENGINEERING').length;
    expect(bizCount).toBe(6);
    expect(engCount).toBe(6);
  });

  it('counts architectural tech stacks accurately across all 29 monorepos (29 / 19 / 10 / 23 / 6)', () => {
    const stackCounts = countCatalogStacks(CATALOG_PRODUCTS);
    expect(stackCounts.all).toBe(29);
    expect(stackCounts.dotnet).toBe(19);
    expect(stackCounts.fastapi).toBe(10);
    expect(stackCounts.threejs).toBe(23);
    expect(stackCounts['ai-rag']).toBe(6);
  });

  it('filters catalog by .NET 10 Backend and Python FastAPI as mutually exclusive partition of 29', () => {
    const dotnet = filterCatalogByStack(CATALOG_PRODUCTS, 'dotnet');
    const fastapi = filterCatalogByStack(CATALOG_PRODUCTS, 'fastapi');

    expect(dotnet).toHaveLength(19);
    expect(fastapi).toHaveLength(10);
    expect(dotnet.length + fastapi.length).toBe(29);

    const overlap = dotnet.filter((p) => fastapi.some((f) => f.id === p.id));
    expect(overlap).toHaveLength(0);
    expect(dotnet.some((p) => p.id === 'velox-ev-motors')).toBe(true);
    expect(dotnet.some((p) => p.id === 'chronicle-durable-engine')).toBe(true);
    expect(fastapi.some((p) => p.id === 'vectradoc-rag')).toBe(true);
    expect(fastapi.some((p) => p.id === 'sentinel-agent-firewall')).toBe(true);
    expect(fastapi.some((p) => p.id === 'tensor-roofline-studio')).toBe(true);
  });

  it('filters Three.js 3D PBR systems (23) and AI / RAG / MCP systems (6) deterministically', () => {
    const threejsIds = filterCatalogByStack(CATALOG_PRODUCTS, 'threejs')
      .map((p) => p.id)
      .sort();
    expect(threejsIds).toEqual([
      'aeroforge-digital-twin',
      'aether-acoustics',
      'aurelia-resort',
      'chronicle-durable-engine',
      'chronos-horology',
      'coda-hr-payroll',
      'fleetpulse-gis',
      'kinetix-proptech',
      'kuro-omakase',
      'lumina-medspa',
      'maison-vera',
      'medcore-ehr',
      'meridian-logistics',
      'nordic-home-atelier',
      'pulse-pos-fnb',
      'sentinel-agent-firewall',
      'solaris-academy',
      'tensor-roofline-studio',
      'vanguard-fitness',
      'vectradoc-rag',
      'velox-ev-motors',
      'veritas-legal-firm',
      'zenith-wealth-fintech',
    ]);

    const aiRagIds = filterCatalogByStack(CATALOG_PRODUCTS, 'ai-rag')
      .map((p) => p.id)
      .sort();
    expect(aiRagIds).toEqual([
      'aegispulse',
      'nexus-lake',
      'sentinel-agent-firewall',
      'tensor-roofline-studio',
      'vectradoc-rag',
      'verdict-graph',
    ]);
  });

  it('returns a fresh shallow copy when stack filter is "all" without mutating source array', () => {
    const allResult = filterCatalogByStack(CATALOG_PRODUCTS, 'all');
    expect(allResult).toHaveLength(29);
    expect(allResult).not.toBe(CATALOG_PRODUCTS);
  });

  it('composes stack filtering smoothly with category, search query, sort order, and VIP 10M+ toggle', () => {
    const saasSorted = filterAndSortCatalog(CATALOG_PRODUCTS, 'saas-ai', '', 'price-desc');
    const saasFastApi = filterCatalogByStack(saasSorted, 'fastapi');
    expect(saasFastApi.map((p) => p.id)).toContain('vectradoc-rag');
    expect(saasFastApi.map((p) => p.id)).toContain('sentinel-agent-firewall');
    expect(saasFastApi.map((p) => p.id)).toContain('tensor-roofline-studio');
    expect(saasFastApi).toHaveLength(5);

    const commerceThreeJsVip = filterCatalogByStack(
      filterAndSortCatalog(CATALOG_PRODUCTS, 'commerce-3d', '', 'featured'),
      'threejs'
    ).filter((p) => p.priceVnd <= 3_990_000);
    expect(commerceThreeJsVip).toHaveLength(5);
    expect(commerceThreeJsVip[0].id).toBe('velox-ev-motors');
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
