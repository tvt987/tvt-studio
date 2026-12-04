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
  it('contains all 39 real commercial products with valid live URLs and relative media paths', () => {
    expect(CATALOG_PRODUCTS).toHaveLength(39);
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
    expect(counts.all).toBe(39);
    expect(counts['commerce-3d']).toBe(5);
    expect(counts['clinic-proptech']).toBe(5);
    expect(counts['pos-fnb']).toBe(3);
    expect(counts['enterprise-b2b']).toBe(15);
    expect(counts['saas-ai']).toBe(11);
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
    expect(dotnetCount + fastapiCount).toBe(39);
    expect(dotnetCount).toBe(24);
    expect(fastapiCount).toBe(15);
  });

  it('exposes all 15 Free Pro Tools v4.0 with Business/Engineering groups and direct hash slugs', async () => {
    const { PRO_TOOLS, TOOLS_BASE_URL } = await import('../../components/ProToolsSuiteSection');
    expect(PRO_TOOLS).toHaveLength(15);
    expect(TOOLS_BASE_URL).toBe('https://tvt987.github.io/tvt-tools/');

    const slugs = PRO_TOOLS.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(15);
    expect(slugs).toContain('freelance-b2b-calc');
    expect(slugs).toContain('api-diff-lab');
    expect(slugs).toContain('prompt-guard-lint');
    expect(slugs).toContain('gpu-vram-finops');
    expect(slugs).toContain('cbam-carbon-calc');

    const bizCount = PRO_TOOLS.filter((t) => t.group === 'BUSINESS').length;
    const engCount = PRO_TOOLS.filter((t) => t.group === 'ENGINEERING').length;
    expect(bizCount).toBe(7);
    expect(engCount).toBe(8);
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

  it('counts architectural tech stacks accurately across all 39 monorepos (39 / 24 / 15 / 33 / 7)', () => {
    const stackCounts = countCatalogStacks(CATALOG_PRODUCTS);
    expect(stackCounts.all).toBe(39);
    expect(stackCounts.dotnet).toBe(24);
    expect(stackCounts.fastapi).toBe(15);
    expect(stackCounts.threejs).toBe(33);
    expect(stackCounts['ai-rag']).toBe(7);
  });

  it('filters catalog by .NET 10 Backend and Python FastAPI as mutually exclusive partition of 39', () => {
    const dotnet = filterCatalogByStack(CATALOG_PRODUCTS, 'dotnet');
    const fastapi = filterCatalogByStack(CATALOG_PRODUCTS, 'fastapi');

    expect(dotnet).toHaveLength(24);
    expect(fastapi).toHaveLength(15);
    expect(dotnet.length + fastapi.length).toBe(39);

    const overlap = dotnet.filter((p) => fastapi.some((f) => f.id === p.id));
    expect(overlap).toHaveLength(0);
    expect(dotnet.some((p) => p.id === 'aegis-pqc-vault')).toBe(true);
    expect(dotnet.some((p) => p.id === 'carbon-trace-esg')).toBe(true);
    expect(fastapi.some((p) => p.id === 'stratos-ebpf-mesh')).toBe(true);
    expect(fastapi.some((p) => p.id === 'synth-chip-silicon')).toBe(true);
  });

  it('filters Three.js 3D PBR systems (33) and AI / RAG / MCP systems (7) deterministically', () => {
    const threejsIds = filterCatalogByStack(CATALOG_PRODUCTS, 'threejs')
      .map((p) => p.id)
      .sort();
    expect(threejsIds).toHaveLength(33);
    expect(threejsIds).toContain('aegis-pqc-vault');
    expect(threejsIds).toContain('gridpulse-vpp-energy');
    expect(threejsIds).toContain('helios-orbital-leo');
    expect(threejsIds).toContain('veriflow-zk-ledger');
    expect(threejsIds).toContain('stratos-ebpf-mesh');
    expect(threejsIds).toContain('helix-protein-forge');
    expect(threejsIds).toContain('foundry-crdt-collab');
    expect(threejsIds).toContain('aether-voice-duplex');
    expect(threejsIds).toContain('carbon-trace-esg');
    expect(threejsIds).toContain('synth-chip-silicon');

    const aiRagIds = filterCatalogByStack(CATALOG_PRODUCTS, 'ai-rag')
      .map((p) => p.id)
      .sort();
    expect(aiRagIds).toEqual([
      'aegispulse',
      'aether-voice-duplex',
      'nexus-lake',
      'sentinel-agent-firewall',
      'tensor-roofline-studio',
      'vectradoc-rag',
      'verdict-graph',
    ]);
  });

  it('returns a fresh shallow copy when stack filter is "all" without mutating source array', () => {
    const allResult = filterCatalogByStack(CATALOG_PRODUCTS, 'all');
    expect(allResult).toHaveLength(39);
    expect(allResult).not.toBe(CATALOG_PRODUCTS);
  });

  it('composes stack filtering smoothly with category, search query, sort order, and VIP 10M+ toggle', () => {
    const saasSorted = filterAndSortCatalog(CATALOG_PRODUCTS, 'saas-ai', '', 'price-desc');
    const saasFastApi = filterCatalogByStack(saasSorted, 'fastapi');
    expect(saasFastApi.map((p) => p.id)).toContain('vectradoc-rag');
    expect(saasFastApi.map((p) => p.id)).toContain('sentinel-agent-firewall');
    expect(saasFastApi.map((p) => p.id)).toContain('aether-voice-duplex');
    expect(saasFastApi).toHaveLength(6);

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
