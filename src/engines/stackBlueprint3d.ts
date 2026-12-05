import {
  calculateArchitectureEstimate,
  matchRecommendedSystems,
  type ArchitectureConfigInput,
  type ArchitectureEstimateResult,
  type BackendCoreId,
  type SecurityModuleId,
  type VisualTierId,
} from './architectureConfigurator';
import { roundUsd, roundVnd } from './catalog';
import type { LocalizedText, TemplateProduct } from './types';

export type StackTierIndex = 0 | 1 | 2 | 3 | 4;
export type StackTierLevel = 0 | 1 | 2;
export type StackPresetId =
  | 'luxury-3d-storefront'
  | 'b2b-saas-erp'
  | 'applied-ai-rag'
  | 'high-concurrency-fintech';

export type StackLightingMode = 'obsidian' | 'daylight' | 'thermal';

export interface StackTierSpec {
  index: StackTierIndex;
  id: string;
  code: string;
  title: LocalizedText;
  shortName: string;
  levels: readonly {
    tag: string;
    detail: LocalizedText;
    addVnd: number;
    addUsd: number;
    rpsBoost: number;
    dayDelta: number;
  }[];
}

export interface StackPresetSpec {
  id: StackPresetId;
  label: LocalizedText;
  shortLabel: string;
  levels: readonly [StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel];
  vertical: ArchitectureConfigInput['vertical'];
  backendCore: BackendCoreId;
  visualTier: VisualTierId;
  modules: SecurityModuleId[];
}

export interface StackQuoteSummary {
  presetId: StackPresetId | 'custom';
  levels: readonly [StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel];
  turnkeyVnd: number;
  turnkeyUsd: number;
  deliveryDaysMin: number;
  deliveryDaysMax: number;
  targetRps: number;
  p99Ms: number;
  sla: string;
  activeTierCount: number;
}

export const STACK_TIERS: readonly StackTierSpec[] = [
  {
    index: 0,
    id: 'edge-ui',
    code: 'T1 · EDGE UI',
    shortName: 'WebGL2 Flagship UI',
    title: {
      vi: 'Tầng 1 · Edge CDN & WebGL2 Flagship UI',
      en: 'Tier 1 · Edge CDN & WebGL2 Flagship UI',
    },
    levels: [
      {
        tag: 'STD',
        detail: { vi: 'React 19 + Tailwind v4 · <48kB Entry', en: 'React 19 + Tailwind v4 · <48kB Entry' },
        addVnd: 0,
        addUsd: 0,
        rpsBoost: 1000,
        dayDelta: 0,
      },
      {
        tag: 'PRO',
        detail: { vi: 'Interactive 3D PBR Stage · 60 FPS', en: 'Interactive 3D PBR Stage · 60 FPS' },
        addVnd: 600_000,
        addUsd: 24,
        rpsBoost: 4500,
        dayDelta: 1,
      },
      {
        tag: 'ULTRA',
        detail: { vi: 'Custom GLSL Digital Twin + Edge HTTP/3', en: 'Custom GLSL Digital Twin + Edge HTTP/3' },
        addVnd: 1_200_000,
        addUsd: 48,
        rpsBoost: 10000,
        dayDelta: 2,
      },
    ],
  },
  {
    index: 1,
    id: 'zero-trust-gw',
    code: 'T2 · GATEWAY',
    shortName: 'Zero-Trust API Gateway',
    title: {
      vi: 'Tầng 2 · Zero-Trust API Gateway & Auth',
      en: 'Tier 2 · Zero-Trust API Gateway & Auth',
    },
    levels: [
      {
        tag: 'STD',
        detail: { vi: 'TLS 1.3 + Rate-Limit + Strict OWASP CSP', en: 'TLS 1.3 + Rate-Limit + Strict OWASP CSP' },
        addVnd: 0,
        addUsd: 0,
        rpsBoost: 1000,
        dayDelta: 0,
      },
      {
        tag: 'PRO',
        detail: { vi: 'Keycloak OAuth 2.1 PKCE + JWKS Rotation', en: 'Keycloak OAuth 2.1 PKCE + JWKS Rotation' },
        addVnd: 500_000,
        addUsd: 20,
        rpsBoost: 4500,
        dayDelta: 1,
      },
      {
        tag: 'ULTRA',
        detail: { vi: 'SPIFFE mTLS + Multi-Tenant RBAC Guard', en: 'SPIFFE mTLS + Multi-Tenant RBAC Guard' },
        addVnd: 1_000_000,
        addUsd: 40,
        rpsBoost: 10000,
        dayDelta: 1,
      },
    ],
  },
  {
    index: 2,
    id: 'compute-core',
    code: 'T3 · COMPUTE',
    shortName: '.NET 10 / FastAPI Core',
    title: {
      vi: 'Tầng 3 · Core Compute Cluster (.NET 10 / FastAPI)',
      en: 'Tier 3 · Core Compute Cluster (.NET 10 / FastAPI)',
    },
    levels: [
      {
        tag: 'STD',
        detail: { vi: '.NET 10 Dapper Zero-Alloc Clean API', en: '.NET 10 Dapper Zero-Alloc Clean API' },
        addVnd: 0,
        addUsd: 0,
        rpsBoost: 1000,
        dayDelta: 0,
      },
      {
        tag: 'PRO',
        detail: { vi: 'Python FastAPI AsyncIO + OpenTelemetry', en: 'Python FastAPI AsyncIO + OpenTelemetry' },
        addVnd: 650_000,
        addUsd: 26,
        rpsBoost: 5500,
        dayDelta: 1,
      },
      {
        tag: 'ULTRA',
        detail: { vi: 'Hybrid Polyglot (.NET 10 + FastAPI GPU)', en: 'Hybrid Polyglot (.NET 10 + FastAPI GPU)' },
        addVnd: 1_300_000,
        addUsd: 52,
        rpsBoost: 12000,
        dayDelta: 2,
      },
    ],
  },
  {
    index: 3,
    id: 'cache-event-bus',
    code: 'T4 · CACHE BUS',
    shortName: 'Redis / Event Bus',
    title: {
      vi: 'Tầng 4 · High-Concurrency Cache & Event Bus',
      en: 'Tier 4 · High-Concurrency Cache & Event Bus',
    },
    levels: [
      {
        tag: 'STD',
        detail: { vi: 'Redis Atomic Cache + Idempotency Keys', en: 'Redis Atomic Cache + Idempotency Keys' },
        addVnd: 0,
        addUsd: 0,
        rpsBoost: 1000,
        dayDelta: 0,
      },
      {
        tag: 'PRO',
        detail: { vi: 'Redis Lua Voucher Lock + Streams Queue', en: 'Redis Lua Voucher Lock + Streams Queue' },
        addVnd: 450_000,
        addUsd: 18,
        rpsBoost: 4500,
        dayDelta: 1,
      },
      {
        tag: 'ULTRA',
        detail: { vi: 'Clustered Redis + Kafka Event Mesh', en: 'Clustered Redis + Kafka Event Mesh' },
        addVnd: 950_000,
        addUsd: 38,
        rpsBoost: 10000,
        dayDelta: 1,
      },
    ],
  },
  {
    index: 4,
    id: 'ledger-vector-db',
    code: 'T5 · DATA STORE',
    shortName: 'PostgreSQL + Vector',
    title: {
      vi: 'Tầng 5 · Authoritative Ledger & Vector Store',
      en: 'Tier 5 · Authoritative Ledger & Vector Store',
    },
    levels: [
      {
        tag: 'STD',
        detail: { vi: 'PostgreSQL 17 + Indexed ACID Schema', en: 'PostgreSQL 17 + Indexed ACID Schema' },
        addVnd: 0,
        addUsd: 0,
        rpsBoost: 1000,
        dayDelta: 0,
      },
      {
        tag: 'PRO',
        detail: { vi: 'PostgreSQL RLS + pgvector Hybrid RAG', en: 'PostgreSQL RLS + pgvector Hybrid RAG' },
        addVnd: 500_000,
        addUsd: 20,
        rpsBoost: 3500,
        dayDelta: 1,
      },
      {
        tag: 'ULTRA',
        detail: { vi: 'Sharded Ledger + Qdrant + VietQR Webhook', en: 'Sharded Ledger + Qdrant + VietQR Webhook' },
        addVnd: 1_050_000,
        addUsd: 42,
        rpsBoost: 8000,
        dayDelta: 1,
      },
    ],
  },
] as const;

export const STACK_PRESETS: readonly StackPresetSpec[] = [
  {
    id: 'luxury-3d-storefront',
    label: { vi: 'Luxury 3D Storefront', en: 'Luxury 3D Storefront' },
    shortLabel: '3D Storefront',
    levels: [2, 1, 1, 1, 1],
    vertical: 'retail-commerce',
    backendCore: 'dotnet-10',
    visualTier: 'interactive-3d',
    modules: ['owasp-csp', 'vietqr-stripe'],
  },
  {
    id: 'b2b-saas-erp',
    label: { vi: 'B2B SaaS ERP', en: 'B2B SaaS ERP' },
    shortLabel: 'B2B SaaS ERP',
    levels: [1, 2, 1, 1, 2],
    vertical: 'healthcare-saas',
    backendCore: 'dotnet-10',
    visualTier: 'interactive-3d',
    modules: ['keycloak-oauth2', 'owasp-csp', 'multi-tenant-rbac'],
  },
  {
    id: 'applied-ai-rag',
    label: { vi: 'Applied AI RAG', en: 'Applied AI RAG' },
    shortLabel: 'Applied AI RAG',
    levels: [1, 1, 2, 1, 2],
    vertical: 'enterprise-ai',
    backendCore: 'fastapi-ai',
    visualTier: 'webgl-twin',
    modules: ['owasp-csp', 'multi-tenant-rbac'],
  },
  {
    id: 'high-concurrency-fintech',
    label: { vi: 'High-Concurrency FinTech', en: 'High-Concurrency FinTech' },
    shortLabel: 'FinTech 50k RPS',
    levels: [2, 2, 2, 2, 2],
    vertical: 'fintech-payments',
    backendCore: 'hybrid-polyglot',
    visualTier: 'webgl-twin',
    modules: ['keycloak-oauth2', 'owasp-csp', 'multi-tenant-rbac', 'vietqr-stripe'],
  },
] as const;

const BASE_STACK_VND = 1_490_000;
const BASE_STACK_USD = 59;

export function calculateStackQuote(
  levels: readonly [StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel],
  explicitPreset?: StackPresetId | 'custom'
): StackQuoteSummary {
  let addVnd = 0;
  let addUsd = 0;
  let rpsSum = 0;
  let dayDeltaSum = 0;

  for (let i = 0; i < 5; i++) {
    const tier = STACK_TIERS[i];
    const lvl = tier.levels[levels[i]] ?? tier.levels[0];
    addVnd += lvl.addVnd;
    addUsd += lvl.addUsd;
    rpsSum += lvl.rpsBoost;
    dayDeltaSum += lvl.dayDelta;
  }

  // Clamp RPS cleanly to 1,000 -> 50,000 RPS (all-STD = 5k or 1k min; all-ULTRA = 50,000 exact!)
  const allStd = levels.every((l) => l === 0);
  const targetRps = allStd ? 1000 : Math.min(50000, Math.max(1000, rpsSum));

  const turnkeyVnd = roundVnd(BASE_STACK_VND + addVnd);
  const turnkeyUsd = roundUsd(BASE_STACK_USD + addUsd);

  // Delivery Days bounded cleanly inside 2–10 Days
  const deliveryDaysMin = Math.min(8, Math.max(2, 2 + Math.floor(dayDeltaSum * 0.75)));
  const deliveryDaysMax = Math.min(10, Math.max(deliveryDaysMin + 1, 3 + dayDeltaSum));

  const ultraCount = levels.filter((l) => l === 2).length;
  const p99Ms = Math.max(18, 48 - levels[3] * 8 - levels[2] * 5);
  const sla = ultraCount >= 3 ? '99.99%' : '99.95%';

  const matchedPreset =
    explicitPreset ??
    STACK_PRESETS.find((p) => p.levels.every((lv, idx) => lv === levels[idx]))?.id ??
    'custom';

  return {
    presetId: matchedPreset,
    levels,
    turnkeyVnd,
    turnkeyUsd,
    deliveryDaysMin,
    deliveryDaysMax,
    targetRps,
    p99Ms,
    sla,
    activeTierCount: levels.filter((l) => l > 0).length,
  };
}

export function cycleStackTierLevel(
  levels: readonly [StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel],
  tierIndex: StackTierIndex
): [StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel] {
  const next: [StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel] = [
    levels[0],
    levels[1],
    levels[2],
    levels[3],
    levels[4],
  ];
  next[tierIndex] = ((next[tierIndex] + 1) % 3) as StackTierLevel;
  return next;
}

export function buildStackA4Proposal(
  levels: readonly [StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel],
  presetId: StackPresetId | 'custom',
  products: TemplateProduct[]
): {
  input: ArchitectureConfigInput;
  result: ArchitectureEstimateResult;
  recommendedSystems: TemplateProduct[];
} {
  const preset = STACK_PRESETS.find((p) => p.id === presetId);
  const quote = calculateStackQuote(levels, presetId);

  const vertical: ArchitectureConfigInput['vertical'] =
    preset?.vertical ??
    (levels[4] === 2 && levels[2] === 2
      ? 'fintech-payments'
      : levels[4] === 2
        ? 'enterprise-ai'
        : levels[0] === 2
          ? 'retail-commerce'
          : 'healthcare-saas');

  const backendCore: BackendCoreId =
    preset?.backendCore ??
    (levels[2] === 2 ? 'hybrid-polyglot' : levels[2] === 1 ? 'fastapi-ai' : 'dotnet-10');

  const visualTier: VisualTierId =
    preset?.visualTier ??
    (levels[0] === 2 ? 'webgl-twin' : levels[0] === 1 ? 'interactive-3d' : 'editorial-2d');

  const modules: SecurityModuleId[] = preset?.modules ? [...preset.modules] : ['owasp-csp'];
  if (!preset) {
    if (levels[1] >= 1) modules.push('keycloak-oauth2');
    if (levels[1] === 2) modules.push('multi-tenant-rbac');
    if (levels[4] >= 1) modules.push('vietqr-stripe');
  }

  const input: ArchitectureConfigInput = {
    vertical,
    backendCore,
    visualTier,
    modules: Array.from(new Set(modules)),
    sprintDays: Math.max(5, Math.min(21, quote.deliveryDaysMax)),
    clientName: preset ? `TVT Stack · ${preset.label.en}` : 'Custom 5-Tier WebGL2 Architecture',
  };

  const result = calculateArchitectureEstimate(input);
  const recommendedSystems = matchRecommendedSystems(input, products, 3);
  return { input, result, recommendedSystems };
}
