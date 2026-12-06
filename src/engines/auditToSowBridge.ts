import {
  calculateArchitectureEstimate,
  clampSprintDays,
  matchRecommendedSystems,
  type ArchitectureConfigInput,
  type ArchitectureEstimateResult,
  type ArchitectureVerticalId,
  type BackendCoreId,
  type SecurityModuleId,
  type VisualTierId,
} from './architectureConfigurator';
import { buildMilestones } from './estimator';
import {
  runStructuralArchitectureAudit,
  type ArchAuditFinding,
  type FinOpsAndEffortEstimate,
  type StructuralAuditReport,
} from './structuralArchAuditor';
import type {
  AddonId,
  CustomScopeConfig,
  MilestoneStage,
  ProjectTypeId,
  TemplateProduct,
} from './types';

export const MAX_AUDIT_CHARS = 65_536; // 64 KB DoS cap

export interface AuditToSowEstimate {
  report: StructuralAuditReport;
  safeRps: number;
  deliveryDays: number;
  totalVnd: number;
  totalUsd: number;
  milestones: MilestoneStage[];
}

export interface AuditA4HandoffPayload {
  input: ArchitectureConfigInput;
  result: ArchitectureEstimateResult;
  recommendedSystems: TemplateProduct[];
  auditFindings: ArchAuditFinding[];
  auditFinops: FinOpsAndEffortEstimate;
}

export interface AuditPresetSpec {
  id: 'flash-sale-retail' | 'fintech-escrow-ledger' | 'hardened-zero-risk';
  label: { vi: string; en: string };
  targetRps: number;
  clientName: string;
  sqlDdl: string;
  openApiJson: string;
}

export function clampFinite(
  value: unknown,
  fallback: number,
  min: number,
  max: number
): number {
  const numeric =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim().length > 0
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(numeric)) return fallback;
  return Math.max(min, Math.min(max, numeric));
}

export function mapAuditToSowEstimate(
  sqlDdl: string,
  openApiJson: string,
  targetRps: unknown
): AuditToSowEstimate {
  // CRITICAL: sanitize targetRps BEFORE runStructuralArchitectureAudit() so NaN NEVER poisons monthlyInfraUsd!
  const safeRps = Math.round(clampFinite(targetRps, 2500, 10, 250000));
  const report = runStructuralArchitectureAudit({
    sqlDdl: String(sqlDdl ?? '').slice(0, MAX_AUDIT_CHARS),
    openApiJson: String(openApiJson ?? '').slice(0, MAX_AUDIT_CHARS),
    targetRps: safeRps,
  });
  const deliveryDays = Math.max(3, Math.ceil(report.finops.estimatedPersonDays));
  const dailyVnd = report.finops.targetRps >= 5000 ? 1_350_000 : 950_000;
  const dailyUsd = report.finops.targetRps >= 5000 ? 55 : 39;
  const riskMultiplier = 1 + (report.metrics.architectureRiskScore / 100) * 0.25;
  const totalVnd = Math.round((deliveryDays * dailyVnd * riskMultiplier) / 100_000) * 100_000;
  const totalUsd = Math.round(deliveryDays * dailyUsd * riskMultiplier);
  const milestones = buildMilestones(totalVnd, totalUsd);
  return { report, safeRps, deliveryDays, totalVnd, totalUsd, milestones };
}

export function buildAuditA4ProposalPayload(
  auditEstimate: AuditToSowEstimate,
  products: TemplateProduct[],
  clientName = '',
  rawSqlHint = ''
): AuditA4HandoffPayload {
  const { report, safeRps, deliveryDays, totalVnd, totalUsd, milestones } = auditEstimate;
  const isFintech =
    /(ledger|wallet|escrow|sepa|iban|settlement|clearing)/i.test(rawSqlHint) ||
    report.tables.some((t) => /(ledger|wallet|escrow|balance)/i.test(t.name));

  const vertical: ArchitectureVerticalId = isFintech ? 'fintech-payments' : 'retail-commerce';
  const backendCore: BackendCoreId =
    safeRps >= 10000 ? 'hybrid-polyglot' : safeRps >= 3000 ? 'dotnet-10' : 'fastapi-ai';
  const visualTier: VisualTierId = safeRps >= 5000 ? 'interactive-3d' : 'editorial-2d';

  const modules: SecurityModuleId[] = ['owasp-csp'];
  if (report.metrics.nonIdempotentPostCount > 0 || report.metrics.hotContentionWithoutTokenCount > 0) {
    modules.push('vietqr-stripe');
  }
  if (report.metrics.tableCount >= 2) {
    modules.push('multi-tenant-rbac');
  }
  if (safeRps >= 5000) {
    modules.push('keycloak-oauth2');
  }

  const input: ArchitectureConfigInput = {
    vertical,
    backendCore,
    visualTier,
    modules: Array.from(new Set(modules)),
    sprintDays: clampSprintDays(deliveryDays),
    clientName:
      clientName.trim() ||
      `SQL DDL + OpenAPI 3.1 Audit SOW (${safeRps.toLocaleString('en-US')} RPS)`,
  };

  const baseResult = calculateArchitectureEstimate(input);
  const result: ArchitectureEstimateResult = {
    ...baseResult,
    sprintDays: deliveryDays,
    totalVnd,
    totalUsd,
    milestones,
    targetRps: safeRps,
  };
  const recommendedSystems = matchRecommendedSystems(input, products, 3);

  return {
    input,
    result,
    recommendedSystems,
    auditFindings: report.findings,
    auditFinops: report.finops,
  };
}

export function buildAuditCustomScopeConfig(
  auditEstimate: AuditToSowEstimate,
  clientName = ''
): CustomScopeConfig {
  const { report, safeRps, deliveryDays, totalVnd, totalUsd, milestones } = auditEstimate;
  const projectType: ProjectTypeId =
    safeRps >= 3000 || report.metrics.hotContentionWithoutTokenCount > 0
      ? 'enterprise-system'
      : 'growth-webapp';

  const selectedAddons: AddonId[] = ['source-cicd'];
  if (report.metrics.nonIdempotentPostCount > 0 || report.metrics.hotContentionWithoutTokenCount > 0) {
    selectedAddons.push('payment-gateway');
  }
  if (safeRps >= 5000) {
    selectedAddons.push('admin-cms');
  }

  return {
    projectType,
    selectedAddons,
    pace: 'standard',
    projectName:
      clientName.trim() ||
      `SQL/OpenAPI Audit SOW (${safeRps.toLocaleString('en-US')} RPS · ${report.findings.length} fixes)`,
    preferredStack: safeRps >= 3000 ? 'C# / .NET 8–10' : 'Python / FastAPI / Django',
    deliveryDays,
    totalVnd,
    totalUsd,
    milestones,
  };
}

export const AUDIT_LAB_PRESETS: readonly AuditPresetSpec[] = [
  {
    id: 'flash-sale-retail',
    label: {
      vi: 'Flash-Sale Retail & Voucher (5.000 RPS)',
      en: 'Flash-Sale Retail & Voucher (5,000 RPS)',
    },
    targetRps: 5000,
    clientName: 'Retail Flash-Sale & Voucher Ledger',
    sqlDdl: `CREATE TABLE customers (
  id UUID PRIMARY KEY,
  email VARCHAR(160) UNIQUE NOT NULL,
  currency_pair VARCHAR(32) DEFAULT 'VND,USD (spot)'
);

CREATE TABLE vouchers (
  id UUID PRIMARY KEY,
  code VARCHAR(40) UNIQUE NOT NULL,
  remaining_quota INT NOT NULL,
  discount_vnd BIGINT NOT NULL
);

CREATE TABLE orders (
  id UUID PRIMARY KEY,
  customer_id UUID NOT NULL REFERENCES customers(id),
  voucher_id UUID REFERENCES vouchers(id),
  total_vnd BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_orders_customer_id ON orders (customer_id);`,
    openApiJson: JSON.stringify(
      {
        openapi: '3.1.0',
        info: { title: 'Retail Voucher & Order API', version: '1.0.0' },
        paths: {
          '/api/v1/orders': {
            get: {
              summary: 'List customer orders',
              parameters: [],
            },
            post: {
              summary: 'Create order & redeem voucher',
              parameters: [],
            },
          },
          '/api/v1/vouchers/redeem': {
            post: {
              summary: 'Redeem flash-sale voucher',
              parameters: [{ name: 'Idempotency-Key', in: 'header' }],
            },
          },
        },
      },
      null,
      2
    ),
  },
  {
    id: 'fintech-escrow-ledger',
    label: {
      vi: 'FinTech Multi-Currency Escrow (12.000 RPS)',
      en: 'FinTech Multi-Currency Escrow (12,000 RPS)',
    },
    targetRps: 12000,
    clientName: 'FinTech SEPA / VietQR Clearing Core',
    sqlDdl: `CREATE TABLE accounts (
  id UUID PRIMARY KEY,
  iban VARCHAR(34) UNIQUE NOT NULL
);

CREATE TABLE wallet_balances (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES accounts(id),
  available_minor BIGINT NOT NULL,
  currency_note VARCHAR(48) DEFAULT 'EUR,USD (escrow)'
);

CREATE TABLE escrow_ledger (
  id UUID PRIMARY KEY,
  wallet_id UUID NOT NULL REFERENCES wallet_balances(id),
  counterparty_account_id UUID NOT NULL REFERENCES accounts(id),
  amount_minor BIGINT NOT NULL
);`,
    openApiJson: JSON.stringify(
      {
        openapi: '3.1.0',
        info: { title: 'Escrow Clearing API', version: '2.1.0' },
        paths: {
          '/api/v1/ledger-entries': {
            get: { parameters: [] },
            post: { parameters: [] },
          },
          '/api/v1/escrow/release': {
            post: { parameters: [] },
          },
        },
      },
      null,
      2
    ),
  },
  {
    id: 'hardened-zero-risk',
    label: {
      vi: 'Chuẩn Zero-Risk Đã Tối Ưu (3.500 RPS)',
      en: 'Hardened Zero-Risk Baseline (3,500 RPS)',
    },
    targetRps: 3500,
    clientName: 'Hardened Zero-Risk Production Schema',
    sqlDdl: `CREATE TABLE accounts (
  id UUID PRIMARY KEY,
  email VARCHAR(160) UNIQUE NOT NULL
);

CREATE TABLE voucher_inventory (
  id UUID PRIMARY KEY,
  code VARCHAR(40) UNIQUE NOT NULL,
  remaining_quota INT NOT NULL,
  row_version BIGINT NOT NULL DEFAULT 1
);

CREATE TABLE orders (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES accounts(id),
  voucher_id UUID REFERENCES voucher_inventory(id),
  row_version BIGINT NOT NULL DEFAULT 1
);

CREATE INDEX CONCURRENTLY idx_orders_account_id ON orders (account_id);
CREATE INDEX CONCURRENTLY idx_orders_voucher_id ON orders (voucher_id);`,
    openApiJson: JSON.stringify(
      {
        openapi: '3.1.0',
        info: { title: 'Hardened Order API', version: '1.0.0' },
        paths: {
          '/api/v1/orders': {
            get: {
              parameters: [
                { name: 'cursor', in: 'query' },
                { name: 'limit', in: 'query' },
              ],
            },
            post: {
              parameters: [{ name: 'Idempotency-Key', in: 'header' }],
            },
          },
        },
      },
      null,
      2
    ),
  },
] as const;
