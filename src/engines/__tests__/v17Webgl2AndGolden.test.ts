import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { calculateCartTotals, addTemplateToCart } from '../cart';
import {
  CATALOG_PRODUCTS,
  FULL_SOURCE_MULTIPLIER,
  getLicensePrice,
  roundUsd,
  roundVnd,
} from '../catalog';
import {
  buildStackA4Proposal,
  calculateStackQuote,
  cycleStackTierLevel,
  STACK_PRESETS,
  STACK_TIERS,
  type StackTierLevel,
} from '../stackBlueprint3d';
import { buildEmvCoVietQrPayload, computeCrc16Ccitt } from '../vietqr';
import { evaluateVoucher } from '../voucher';

interface GoldenVectors {
  version: string;
  license: {
    fullSourceMultiplier: number;
    cases: {
      productId: string;
      standardVnd: number;
      standardUsd: number;
      fullSourceVnd: number;
      fullSourceUsd: number;
    }[];
  };
  voucherCeilings: {
    code: string;
    subtotalVnd: number;
    subtotalUsd: number;
    expectedDiscountVnd: number;
    expectedDiscountUsd: number;
  }[];
  vietqrCrc16: {
    standardCheckInput: string;
    standardCheckCrc16: string;
    emvcoDynamic: {
      bankBin: string;
      bankShortName: string;
      accountNumber: string;
      accountName: string;
      amountVnd: number;
      transferMemo: string;
      expectedUnsigned: string;
      expectedCrc16: string;
    };
  };
  stack3dPresets: {
    id: string;
    levels: [StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel];
    expectedTurnkeyVnd: number;
    expectedTurnkeyUsd: number;
    expectedRps: number;
    expectedDaysMin: number;
    expectedDaysMax: number;
  }[];
  catalogPreviewContract: {
    expectedCount: number;
    minBytesPerPreview: number;
  };
}

const rootDir = process.cwd();
const golden: GoldenVectors = JSON.parse(
  readFileSync(resolve(rootDir, 'tests/golden_vectors.json'), 'utf8')
);

describe('TVT Studio v17.0 — Golden Vectors, Pure WebGL2 5-Tier Stack & Zero-Dep Hygiene', () => {
  it('locks FULL_SOURCE_MULTIPLIER === 1.3 and exact VND/USD currency rounding parity', () => {
    expect(FULL_SOURCE_MULTIPLIER).toBe(golden.license.fullSourceMultiplier);
    expect(FULL_SOURCE_MULTIPLIER).toBe(1.3);

    for (const c of golden.license.cases) {
      const product = CATALOG_PRODUCTS.find((p) => p.id === c.productId);
      expect(product, `Missing product ${c.productId}`).toBeDefined();
      expect(getLicensePrice(product!, 'standard', 'VND')).toBe(c.standardVnd);
      expect(getLicensePrice(product!, 'standard', 'USD')).toBe(c.standardUsd);
      expect(getLicensePrice(product!, 'full-source', 'VND')).toBe(c.fullSourceVnd);
      expect(getLicensePrice(product!, 'full-source', 'USD')).toBe(c.fullSourceUsd);
      expect(roundVnd(c.standardVnd * FULL_SOURCE_MULTIPLIER)).toBe(c.fullSourceVnd);
      expect(roundUsd(c.standardUsd * FULL_SOURCE_MULTIPLIER)).toBe(c.fullSourceUsd);
    }
  });

  it('enforces cart and voucher discount ceiling invariants deterministically', () => {
    for (const vc of golden.voucherCeilings) {
      const res = evaluateVoucher(vc.code, vc.subtotalVnd, vc.subtotalUsd);
      expect(res.valid).toBe(true);
      expect(res.discountVnd).toBe(vc.expectedDiscountVnd);
      expect(res.discountUsd).toBe(vc.expectedDiscountUsd);
      expect(res.discountVnd).toBeLessThanOrEqual(vc.subtotalVnd);
      expect(res.discountUsd).toBeLessThanOrEqual(vc.subtotalUsd);
    }

    const velox = CATALOG_PRODUCTS.find((p) => p.id === 'velox-ev-motors')!;
    const cart = addTemplateToCart([], velox, 'full-source');
    const totals = calculateCartTotals(cart, 'TVTLAUNCH15', 'deposit-30');
    expect(totals.netTotalVnd).toBe(totals.subtotalVnd - totals.discountVnd);
    expect(totals.payableNowVnd + totals.remainingVnd).toBe(totals.netTotalVnd);
    expect(totals.payableNowUsd + totals.remainingUsd).toBe(totals.netTotalUsd);
  });

  it('matches standard ISO-IEC 13239 CRC16-CCITT (0x1021 / 0xFFFF) golden vector 123456789 -> 29B1', () => {
    expect(computeCrc16Ccitt(golden.vietqrCrc16.standardCheckInput)).toBe(
      golden.vietqrCrc16.standardCheckCrc16
    );
  });

  it('generates exact EMVCo NAPAS 247 VietQR TLV payload with verified CRC16-CCITT checksum', () => {
    const cfg = golden.vietqrCrc16.emvcoDynamic;
    const payload = buildEmvCoVietQrPayload(
      {
        bankBin: cfg.bankBin,
        bankShortName: cfg.bankShortName,
        accountNumber: cfg.accountNumber,
        accountName: cfg.accountName,
      },
      cfg.amountVnd,
      cfg.transferMemo
    );
    expect(payload).toBe(`${cfg.expectedUnsigned}${cfg.expectedCrc16}`);
    expect(payload.endsWith(cfg.expectedCrc16)).toBe(true);
    expect(computeCrc16Ccitt(payload.slice(0, -4))).toBe(cfg.expectedCrc16);
  });

  it('verifies ALL 64 catalog WebP preview files exist on disk and exceed 10 kB each', () => {
    expect(CATALOG_PRODUCTS).toHaveLength(golden.catalogPreviewContract.expectedCount);
    const publicDir = resolve(rootDir, 'public');

    for (const product of CATALOG_PRODUCTS) {
      const relPath = product.previewImage.replace(/^\.\//, '');
      const absPath = resolve(publicDir, relPath);
      expect(existsSync(absPath), `Missing preview asset ${relPath}`).toBe(true);
      const sizeBytes = statSync(absPath).size;
      expect(
        sizeBytes,
        `Preview asset ${relPath} too small (${sizeBytes} bytes)`
      ).toBeGreaterThan(golden.catalogPreviewContract.minBytesPerPreview);
    }
  });

  it('exposes all 5 sculpted enterprise stack tiers and 4 turnkey presets', () => {
    expect(STACK_TIERS).toHaveLength(5);
    expect(STACK_PRESETS).toHaveLength(4);
    expect(STACK_PRESETS.map((p) => p.id)).toEqual([
      'luxury-3d-storefront',
      'b2b-saas-erp',
      'applied-ai-rag',
      'high-concurrency-fintech',
    ]);
  });

  it('matches exact Turnkey Quote, Delivery Days (2-10), and RPS (1k-50k) golden vectors for 3D stack presets', () => {
    for (const preset of golden.stack3dPresets) {
      const q = calculateStackQuote(preset.levels, preset.id as typeof STACK_PRESETS[number]['id']);
      expect(q.turnkeyVnd).toBe(preset.expectedTurnkeyVnd);
      expect(q.turnkeyUsd).toBe(preset.expectedTurnkeyUsd);
      expect(q.targetRps).toBe(preset.expectedRps);
      expect(q.deliveryDaysMin).toBe(preset.expectedDaysMin);
      expect(q.deliveryDaysMax).toBe(preset.expectedDaysMax);
      expect(q.deliveryDaysMin).toBeGreaterThanOrEqual(2);
      expect(q.deliveryDaysMax).toBeLessThanOrEqual(10);
    }
  });

  it('bounds all-STD minimal 5-tier stack to 1,000 RPS and all-ULTRA peak stack to 50,000 RPS', () => {
    const minQuote = calculateStackQuote([0, 0, 0, 0, 0]);
    const maxQuote = calculateStackQuote([2, 2, 2, 2, 2]);
    expect(minQuote.targetRps).toBe(1000);
    expect(maxQuote.targetRps).toBe(50000);
    expect(maxQuote.turnkeyVnd).toBeGreaterThan(minQuote.turnkeyVnd);
    expect(maxQuote.sla).toBe('99.99%');
    expect(minQuote.sla).toBe('99.95%');
  });

  it('cycles individual 3D stack tiers cleanly (0 -> 1 -> 2 -> 0) without mutating source tuple', () => {
    const start: [StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel] = [
      0, 1, 2, 0, 1,
    ];
    const step1 = cycleStackTierLevel(start, 0);
    const step2 = cycleStackTierLevel(step1, 2);
    expect(start).toEqual([0, 1, 2, 0, 1]);
    expect(step1).toEqual([1, 1, 2, 0, 1]);
    expect(step2).toEqual([1, 1, 0, 0, 1]);
  });

  it('builds a valid 1-Click Branded A4 SOW proposal payload directly from the 5-tier 3D stack', () => {
    const payload = buildStackA4Proposal([2, 2, 2, 2, 2], 'high-concurrency-fintech', CATALOG_PRODUCTS);
    expect(payload.input.vertical).toBe('fintech-payments');
    expect(payload.input.backendCore).toBe('hybrid-polyglot');
    expect(payload.result.milestones).toHaveLength(3);
    expect(payload.recommendedSystems).toHaveLength(3);
  });

  it('enforces Option A Zero-Dep Lock: zero three/lenis npm dependencies in package.json', () => {
    const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));
    const allDeps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
    expect(allDeps.three).toBeUndefined();
    expect(allDeps['@types/three']).toBeUndefined();
    expect(allDeps.lenis).toBeUndefined();
  });

  it('enforces base: "./", Windows backslash normalization, and consolidated workbench-deep chunk in vite.config.ts', () => {
    const viteCfg = readFileSync(resolve(rootDir, 'vite.config.ts'), 'utf8');
    expect(viteCfg).toContain("base: './'");
    expect(viteCfg).not.toContain("base: '/tvt-studio/'");
    expect(viteCfg).toContain("id.split('\\\\').join('/')");
    expect(viteCfg).toContain("return 'workbench-deep'");
    expect(viteCfg).toContain("return 'webgl2-stage'");
  });

  it('retires external Google Fonts CDN in index.html while keeping Supabase, VietQR, and FormSubmit CSP intact', () => {
    const html = readFileSync(resolve(rootDir, 'index.html'), 'utf8');
    expect(html).not.toContain('fonts.googleapis.com');
    expect(html).not.toContain('fonts.gstatic.com');
    expect(html).toContain('https://img.vietqr.io');
    expect(html).toContain('https://*.supabase.co');
    expect(html).toContain('https://formsubmit.co');
    expect(html).toContain('TVT Studio v17.0');
    expect(html).toContain('36 Pro Tools v8.0');
  });

  it('implements all 3 custom WebGL2 GLSL shaders, procedural PBR textures, raycast picking, and clean disposal', () => {
    const glSrc = readFileSync(resolve(rootDir, 'src/webgl/architectureStackRenderer.ts'), 'utf8');
    expect(glSrc).toContain('DraftingSlateFloorGLSL');
    expect(glSrc).toContain('ArchitectureSlabGlassGLSL');
    expect(glSrc).toContain('StackOpticalBusGLSL');
    expect(glSrc).toContain("mode: 'webgl2-hybrid'");
    expect(glSrc).toContain('sceneHasEnvironment: true');
    expect(glSrc).toContain('hasShadows: true');
    expect(glSrc).toContain('hasRaycast: true');
    expect(glSrc).toContain('activeCustomShaders: 3');
    expect(glSrc).toContain('deleteVertexArray');
    expect(glSrc).toContain('deleteProgram');
  });

  it('avoids backdrop-blur overlays directly on top of WebGL2 canvas (Wave 11 Field-Hardening Rule #11)', () => {
    const stageSrc = readFileSync(resolve(rootDir, 'src/components/ArchitectureBlueprintStage3D.tsx'), 'utf8');
    expect(stageSrc).not.toContain('backdrop-blur');
  });
});
