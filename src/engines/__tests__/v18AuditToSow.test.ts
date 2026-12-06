import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AUDIT_LAB_PRESETS,
  buildAuditA4ProposalPayload,
  buildAuditCustomScopeConfig,
  clampFinite,
  mapAuditToSowEstimate,
  MAX_AUDIT_CHARS,
} from '../auditToSowBridge';
import { addCustomScopeToCart, calculateCartTotals } from '../cart';
import { CATALOG_PRODUCTS } from '../catalog';
import { PRO_TOOLS } from '../proTools';
import {
  parseOpenApi31Json,
  parseSqlDdl,
  runStructuralArchitectureAudit,
} from '../structuralArchAuditor';

describe('TVT Studio v18.0 — SQL/OpenAPI Structural Auditor -> Instant SOW & Anti-Lag Contracts', () => {
  const rootDir = process.cwd();

  it('parses quote-aware CREATE TABLE with commas/parens inside string defaults and avoids UNIQUE FK false positives', () => {
    const ddl = `
      -- Quote-aware comment stripping
      CREATE TABLE merchants (
        id UUID PRIMARY KEY,
        settlement_pair VARCHAR(64) DEFAULT 'USD,EUR (spot) ''escaped'''
      );
      CREATE TABLE merchant_profiles (
        id UUID PRIMARY KEY,
        merchant_id UUID UNIQUE NOT NULL REFERENCES merchants(id)
      );
      CREATE TABLE orders (
        id UUID PRIMARY KEY,
        merchant_id UUID NOT NULL REFERENCES merchants(id),
        amount_vnd BIGINT NOT NULL
      );
    `;
    const parsed = parseSqlDdl(ddl);
    expect(parsed.tables).toHaveLength(3);

    const report = runStructuralArchitectureAudit({ sqlDdl: ddl, targetRps: 4500 });
    // merchant_profiles.merchant_id has inline UNIQUE -> must NOT flag as unindexed FK!
    // orders.merchant_id has no index -> MUST flag as unindexed FK + hot contention without row_version!
    expect(report.metrics.fkCount).toBe(2);
    expect(report.metrics.unindexedFkCount).toBe(1);
    expect(report.findings.some((f) => f.id === 'SQL-FK-orders-merchant_id')).toBe(true);
    expect(report.findings.some((f) => f.id === 'SQL-FK-merchant_profiles-merchant_id')).toBe(false);
    expect(report.findings.some((f) => f.id === 'SQL-LOCK-orders')).toBe(true);
  });

  it('parses OpenAPI 3.1 collection GET pagination and POST Idempotency-Key requirements accurately', () => {
    const spec = JSON.stringify({
      openapi: '3.1.0',
      paths: {
        '/health': { get: {} },
        '/api/v1/payouts': {
          get: { parameters: [] },
          post: { parameters: [] },
        },
        '/api/v1/transfers': {
          get: { parameters: [{ name: 'cursor', in: 'query' }] },
          post: { parameters: [{ name: 'Idempotency-Key', in: 'header' }] },
        },
      },
    });
    const endpoints = parseOpenApi31Json(spec);
    expect(endpoints).toHaveLength(5);

    const report = runStructuralArchitectureAudit({ openApiJson: spec, targetRps: 3000 });
    expect(report.metrics.unpaginatedGetCount).toBe(1);
    expect(report.metrics.nonIdempotentPostCount).toBe(1);
    expect(report.findings.map((f) => f.id)).toEqual([
      'API-PAGE-/api/v1/payouts',
      'API-IDEMP-/api/v1/payouts',
    ]);
    expect(parseOpenApi31Json('{broken json')).toEqual([]);
  });

  it('sanitizes NaN, Infinity, negative, and >64KB inputs BEFORE audit and conserves exact 30/40/30 milestones', () => {
    expect(clampFinite(Number.NaN, 2500, 10, 250000)).toBe(2500);
    expect(clampFinite(Number.POSITIVE_INFINITY, 2500, 10, 250000)).toBe(2500);
    expect(clampFinite(-500, 2500, 10, 250000)).toBe(10);
    expect(clampFinite(999_999, 2500, 10, 250000)).toBe(250000);

    const hugeSql = `${AUDIT_LAB_PRESETS[0].sqlDdl}\n${' '.repeat(MAX_AUDIT_CHARS + 2048)}`;
    for (const badRps of [Number.NaN, undefined, 'not-a-number', -999, 5000, 12000]) {
      const est = mapAuditToSowEstimate(hugeSql, AUDIT_LAB_PRESETS[0].openApiJson, badRps);
      expect(Number.isFinite(est.safeRps)).toBe(true);
      expect(Number.isFinite(est.report.finops.monthlyInfraUsd)).toBe(true);
      expect(est.deliveryDays).toBeGreaterThanOrEqual(3);
      expect(est.totalVnd).toBeGreaterThan(0);
      expect(est.totalUsd).toBeGreaterThan(0);

      const sumVnd = est.milestones.reduce((acc, m) => acc + m.amountVnd, 0);
      const sumUsd = est.milestones.reduce((acc, m) => acc + m.amountUsd, 0);
      expect(sumVnd).toBe(est.totalVnd);
      expect(sumUsd).toBe(est.totalUsd);
      expect(est.milestones.map((m) => m.percentLabel)).toEqual(['30%', '40%', '30%']);
    }
  });

  it('verifies Hardened Zero-Risk preset produces 0 findings and 0 risk score', () => {
    const hardened = AUDIT_LAB_PRESETS.find((p) => p.id === 'hardened-zero-risk')!;
    const est = mapAuditToSowEstimate(hardened.sqlDdl, hardened.openApiJson, hardened.targetRps);
    expect(est.report.findings).toHaveLength(0);
    expect(est.report.metrics.architectureRiskScore).toBe(0);
  });

  it('wires downstream Handoff #1 (A4ProposalPayload) and Handoff #2 (Cart CustomScopeConfig) with zero type drift', () => {
    const fintech = AUDIT_LAB_PRESETS.find((p) => p.id === 'fintech-escrow-ledger')!;
    const est = mapAuditToSowEstimate(fintech.sqlDdl, fintech.openApiJson, fintech.targetRps);

    const a4Payload = buildAuditA4ProposalPayload(est, CATALOG_PRODUCTS, 'Acme SEPA Bank', fintech.sqlDdl);
    expect(a4Payload.input.vertical).toBe('fintech-payments');
    expect(a4Payload.input.backendCore).toBe('hybrid-polyglot');
    expect(a4Payload.result.totalVnd).toBe(est.totalVnd);
    expect(a4Payload.result.totalUsd).toBe(est.totalUsd);
    expect(a4Payload.auditFindings.length).toBeGreaterThan(0);
    expect(a4Payload.auditFinops.targetRps).toBe(12000);
    expect(a4Payload.recommendedSystems).toHaveLength(3);

    const scopeCfg = buildAuditCustomScopeConfig(est, 'Acme SEPA Bank');
    expect(scopeCfg.projectType).toBe('enterprise-system');
    expect(scopeCfg.totalVnd).toBe(est.totalVnd);
    expect(scopeCfg.totalUsd).toBe(est.totalUsd);
    expect(scopeCfg.deliveryDays).toBe(est.deliveryDays);

    const cart = addCustomScopeToCart([], scopeCfg);
    expect(cart).toHaveLength(1);
    expect(cart[0].unitVnd).toBe(est.totalVnd);
    expect(cart[0].unitUsd).toBe(est.totalUsd);

    const totals = calculateCartTotals(cart, null, 'deposit-30');
    expect(totals.netTotalVnd).toBe(est.totalVnd);
    expect(totals.payableNowVnd + totals.remainingVnd).toBe(est.totalVnd);
  });

  it('locks v18.0 manifest, 38 Pro Tools (16 BUSINESS + 22 ENGINEERING), lazy audit-sow chunk rule & modal WebGL pause', () => {
    const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));
    expect(pkg.version).toBe('18.0.0');

    expect(PRO_TOOLS).toHaveLength(38);
    expect(PRO_TOOLS.filter((t) => t.group === 'BUSINESS')).toHaveLength(16);
    expect(PRO_TOOLS.filter((t) => t.group === 'ENGINEERING')).toHaveLength(22);
    expect(PRO_TOOLS.some((t) => t.slug === 'arch-auditor')).toBe(true);
    expect(PRO_TOOLS.some((t) => t.slug === 'chaos-slo-lab')).toBe(true);

    const viteCfg = readFileSync(resolve(rootDir, 'vite.config.ts'), 'utf8');
    const auditIdx = viteCfg.indexOf("return 'audit-sow'");
    const enginesIdx = viteCfg.indexOf("return 'engines'");
    expect(auditIdx).toBeGreaterThan(0);
    expect(auditIdx).toBeLessThan(enginesIdx);

    const appSrc = readFileSync(resolve(rootDir, 'src/App.tsx'), 'utf8');
    expect(appSrc).toContain("import('./components/ArchitectureAuditLab')");
    expect(appSrc).toContain("'tvt:pause-bg-webgl'");
    expect(appSrc).toContain('anyModalOpen');

    const glSrc = readFileSync(resolve(rootDir, 'src/webgl/architectureStackRenderer.ts'), 'utf8');
    expect(glSrc).toContain("'tvt:pause-bg-webgl'");
    expect(glSrc).toContain('ensureRect');
    expect(glSrc).toContain('isPaused');

    const auditModalSrc = readFileSync(resolve(rootDir, 'src/components/ArchitectureAuditLab.tsx'), 'utf8');
    expect(auditModalSrc).not.toContain('dangerouslySetInnerHTML');
    expect(auditModalSrc).not.toContain('backdrop-blur');
  });
});
