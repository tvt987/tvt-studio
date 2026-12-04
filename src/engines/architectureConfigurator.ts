import { formatMoney, roundUsd, roundVnd, STUDIO_CONTACT } from './catalog';
import { buildMilestones } from './estimator';
import type { Currency, Locale, LocalizedText, MilestoneStage, TemplateProduct } from './types';

export type ArchitectureVerticalId =
  | 'retail-commerce'
  | 'fintech-payments'
  | 'enterprise-ai'
  | 'digital-twin-3d'
  | 'healthcare-saas';

export type BackendCoreId = 'dotnet-10' | 'fastapi-ai' | 'hybrid-polyglot';

export type VisualTierId = 'editorial-2d' | 'interactive-3d' | 'webgl-twin';

export type SecurityModuleId =
  | 'keycloak-oauth2'
  | 'owasp-csp'
  | 'multi-tenant-rbac'
  | 'vietqr-stripe';

export interface ArchitectureVerticalOption {
  id: ArchitectureVerticalId;
  label: LocalizedText;
  summary: LocalizedText;
  baseVnd: number;
  baseUsd: number;
  recommendedCategories: TemplateProduct['category'][];
  baseRps: number;
}

export interface BackendCoreOption {
  id: BackendCoreId;
  label: LocalizedText;
  shortTag: string;
  stackSummary: string;
  priceVnd: number;
  priceUsd: number;
  rpsMultiplier: number;
  baseP99Ms: number;
  accentColor: string;
}

export interface VisualTierOption {
  id: VisualTierId;
  label: LocalizedText;
  summary: LocalizedText;
  priceVnd: number;
  priceUsd: number;
  p99OverheadMs: number;
  badge: string;
}

export interface SecurityModuleOption {
  id: SecurityModuleId;
  label: LocalizedText;
  shortLabel: string;
  description: LocalizedText;
  priceVnd: number;
  priceUsd: number;
  p99DeltaMs: number;
}

export interface ArchitectureConfigInput {
  vertical: ArchitectureVerticalId;
  backendCore: BackendCoreId;
  visualTier: VisualTierId;
  modules: SecurityModuleId[];
  sprintDays: number;
  clientName?: string;
}

export interface BlueprintNodeSpec {
  id: string;
  layer: 'edge' | 'gateway' | 'compute' | 'data';
  title: string;
  subtitle: string;
  tone: 'accent' | 'cyan' | 'emerald' | 'neutral';
  active: boolean;
}

export interface ArchitectureEstimateResult {
  vertical: ArchitectureVerticalOption;
  backendCore: BackendCoreOption;
  visualTier: VisualTierOption;
  modules: SecurityModuleOption[];
  sprintDays: number;
  paceTier: 'rush' | 'standard' | 'comprehensive';
  paceMultiplier: number;
  baseVnd: number;
  baseUsd: number;
  modulesVnd: number;
  modulesUsd: number;
  paceDeltaVnd: number;
  paceDeltaUsd: number;
  totalVnd: number;
  totalUsd: number;
  milestones: MilestoneStage[];
  targetRps: number;
  p99LatencyMs: number;
  availabilitySla: string;
  ciTargetTests: number;
  blueprintNodes: BlueprintNodeSpec[];
}

export const SPRINT_MIN_DAYS = 5;
export const SPRINT_MAX_DAYS = 21;
export const SPRINT_PRESETS = [5, 7, 10, 14, 21] as const;

export const ARCHITECTURE_VERTICALS: readonly ArchitectureVerticalOption[] = [
  {
    id: 'retail-commerce',
    label: { vi: 'Bán Lẻ & Thương Mại 3D', en: 'Retail & 3D Commerce' },
    summary: {
      vi: 'Flash-sale chịu tải cao, chống bán vượt tồn kho & showroom sản phẩm 3D.',
      en: 'High-concurrency flash-sale storefront, anti-oversell inventory & 3D showroom.',
    },
    baseVnd: 3_200_000,
    baseUsd: 129,
    recommendedCategories: ['commerce-3d', 'pos-fnb'],
    baseRps: 5000,
  },
  {
    id: 'fintech-payments',
    label: { vi: 'FinTech, Ledger & Thanh Toán', en: 'FinTech, Ledger & Clearing' },
    summary: {
      vi: 'Sổ cái giao dịch bất biến, đối soát VietQR/SEPA/Stripe & kiểm toán tuân thủ.',
      en: 'Idempotent transaction ledger, VietQR/SEPA/Stripe settlement & compliance audit.',
    },
    baseVnd: 4_500_000,
    baseUsd: 179,
    recommendedCategories: ['enterprise-b2b'],
    baseRps: 6200,
  },
  {
    id: 'enterprise-ai',
    label: { vi: 'AI RAG, Multi-Agent & Dữ Liệu', en: 'Enterprise AI RAG & Agents' },
    summary: {
      vi: 'Hybrid Search BM25 + Vector Qdrant, Guardrail OWASP LLM01 & phân tích BI.',
      en: 'Hybrid BM25 + Qdrant Vector RAG, OWASP LLM01 firewall & executive BI analytics.',
    },
    baseVnd: 4_200_000,
    baseUsd: 169,
    recommendedCategories: ['saas-ai'],
    baseRps: 3600,
  },
  {
    id: 'digital-twin-3d',
    label: { vi: 'Bản Sao Số 3D & Industrial IoT', en: '3D Digital Twin & IoT Lab' },
    summary: {
      vi: 'Mô phỏng vật lý 60 FPS, điều độ thiết bị/năng lượng/robot & telemetry thời gian thực.',
      en: '60 FPS physics digital twin, industrial telemetry, robotics & energy dispatch.',
    },
    baseVnd: 4_800_000,
    baseUsd: 192,
    recommendedCategories: ['saas-ai', 'enterprise-b2b'],
    baseRps: 4500,
  },
  {
    id: 'healthcare-saas',
    label: { vi: 'Y Tế, PropTech & SaaS B2B', en: 'Clinic, PropTech & B2B SaaS' },
    summary: {
      vi: 'Đặt lịch đa chi nhánh, hồ sơ mã hóa RLS & cổng quản trị doanh nghiệp.',
      en: 'Multi-branch booking, RLS-encrypted records & self-service B2B operations portal.',
    },
    baseVnd: 3_500_000,
    baseUsd: 139,
    recommendedCategories: ['clinic-proptech', 'enterprise-b2b'],
    baseRps: 4000,
  },
];

export const BACKEND_CORES: readonly BackendCoreOption[] = [
  {
    id: 'dotnet-10',
    label: { vi: '.NET 10 High-Concurrency', en: '.NET 10 High-Concurrency' },
    shortTag: '.NET 10 + Dapper',
    stackSummary: 'C# .NET 10 · Dapper · Redis Lua · SQL / PostgreSQL',
    priceVnd: 1_400_000,
    priceUsd: 56,
    rpsMultiplier: 1.2,
    baseP99Ms: 36,
    accentColor: '#38bdf8',
  },
  {
    id: 'fastapi-ai',
    label: { vi: 'Python FastAPI AI Core', en: 'Python FastAPI AI Core' },
    shortTag: 'FastAPI + Qdrant',
    stackSummary: 'Python 3.12 FastAPI · Pydantic v2 · Qdrant · AsyncIO',
    priceVnd: 1_200_000,
    priceUsd: 48,
    rpsMultiplier: 0.9,
    baseP99Ms: 58,
    accentColor: '#22c55e',
  },
  {
    id: 'hybrid-polyglot',
    label: { vi: 'Hybrid Polyglot (.NET 10 + FastAPI)', en: 'Hybrid Polyglot (.NET 10 + FastAPI)' },
    shortTag: '.NET 10 + FastAPI',
    stackSummary: '.NET 10 Core API + Python FastAPI AI Worker + Redis Bus',
    priceVnd: 2_300_000,
    priceUsd: 92,
    rpsMultiplier: 1.35,
    baseP99Ms: 42,
    accentColor: '#f25c2a',
  },
];

export const VISUAL_TIERS: readonly VisualTierOption[] = [
  {
    id: 'editorial-2d',
    label: { vi: 'Editorial 2D Ultra-Fast', en: 'Editorial 2D Ultra-Fast' },
    summary: {
      vi: 'React 19 + Tailwind v4 + Biểu đồ SVG sắc nét, tải tức thì <80 kB.',
      en: 'React 19 + Tailwind v4 + crisp vector SVG telemetry, <80 kB entry JS.',
    },
    priceVnd: 0,
    priceUsd: 0,
    p99OverheadMs: 0,
    badge: '2D SVG · 99 CWV',
  },
  {
    id: 'interactive-3d',
    label: { vi: 'Interactive 3D PBR (Three.js)', en: 'Interactive 3D PBR (Three.js)' },
    summary: {
      vi: 'Sân khấu 3D xoay 360 độ, ánh sáng PMREM HDRI, mượt 60 FPS không rò rỉ VRAM.',
      en: 'Interactive 360-deg Three.js PBR stage, PMREM HDRI & 60 FPS zero-leak lifecycle.',
    },
    priceVnd: 900_000,
    priceUsd: 36,
    p99OverheadMs: 4,
    badge: 'THREE.JS 3D · 60 FPS',
  },
  {
    id: 'webgl-twin',
    label: { vi: '3D Digital Twin + Custom Shaders', en: '3D Digital Twin + Custom Shaders' },
    summary: {
      vi: 'Mô phỏng vật lý đa nút, InstancedMesh, camera lerp mượt & telemetry trực tiếp.',
      en: 'Multi-node physics simulation, InstancedMesh, exp camera lerp & live telemetry.',
    },
    priceVnd: 1_700_000,
    priceUsd: 68,
    p99OverheadMs: 6,
    badge: 'WEBGL TWIN · SHADERS',
  },
];

export const SECURITY_MODULES: readonly SecurityModuleOption[] = [
  {
    id: 'keycloak-oauth2',
    label: { vi: 'Keycloak OAuth2 / OIDC PKCE', en: 'Keycloak OAuth2 / OIDC PKCE' },
    shortLabel: 'Keycloak OAuth2',
    description: {
      vi: 'Đăng nhập SSO doanh nghiệp, PKCE S256, JWKS rotation & thu hồi phiên tức thì.',
      en: 'Enterprise SSO login, OAuth 2.1 PKCE S256, JWKS rotation & instant session revoke.',
    },
    priceVnd: 800_000,
    priceUsd: 32,
    p99DeltaMs: 4,
  },
  {
    id: 'owasp-csp',
    label: { vi: 'Strict OWASP CSP & Zero-Eval SAST', en: 'Strict OWASP CSP & Zero-Eval SAST' },
    shortLabel: 'Strict OWASP CSP',
    description: {
      vi: 'Chính sách CSP khóa chặt 0 unsafe-eval, object-src none, chống XSS & quét CI SAST.',
      en: 'Hardened zero unsafe-eval CSP, object-src none, XSS containment & CI SAST gates.',
    },
    priceVnd: 500_000,
    priceUsd: 20,
    p99DeltaMs: 0,
  },
  {
    id: 'multi-tenant-rbac',
    label: { vi: 'Multi-Tenant RBAC & PostgreSQL RLS', en: 'Multi-Tenant RBAC & PostgreSQL RLS' },
    shortLabel: 'Multi-Tenant RBAC',
    description: {
      vi: 'Cô lập dữ liệu từng tổ chức ở tầng DB (Row-Level Security) + nhật ký kiểm toán.',
      en: 'Database-level tenant isolation (Row-Level Security), granular roles & audit trail.',
    },
    priceVnd: 900_000,
    priceUsd: 36,
    p99DeltaMs: 3,
  },
  {
    id: 'vietqr-stripe',
    label: { vi: 'VietQR MBBank SePay / Stripe', en: 'VietQR / Stripe Webhooks' },
    shortLabel: 'VietQR / Stripe',
    description: {
      vi: 'Tự sinh mã EMVCo VietQR & Stripe checkout kèm đối soát webhook idempotent 1-3 giây.',
      en: 'EMVCo VietQR + Stripe checkout with 1-3s idempotent webhook reconciliation ledger.',
    },
    priceVnd: 700_000,
    priceUsd: 28,
    p99DeltaMs: 2,
  },
];

export function clampSprintDays(days: number): number {
  if (!Number.isFinite(days)) return 10;
  return Math.max(SPRINT_MIN_DAYS, Math.min(SPRINT_MAX_DAYS, Math.round(days)));
}

export function getPaceProfile(days: number): {
  paceTier: 'rush' | 'standard' | 'comprehensive';
  paceMultiplier: number;
} {
  const clamped = clampSprintDays(days);
  if (clamped <= 7) {
    return { paceTier: 'rush', paceMultiplier: 1.22 };
  }
  if (clamped >= 16) {
    return { paceTier: 'comprehensive', paceMultiplier: 0.94 };
  }
  return { paceTier: 'standard', paceMultiplier: 1.0 };
}

export function calculateArchitectureEstimate(
  input: ArchitectureConfigInput
): ArchitectureEstimateResult {
  const vertical =
    ARCHITECTURE_VERTICALS.find((v) => v.id === input.vertical) ?? ARCHITECTURE_VERTICALS[0];
  const backendCore =
    BACKEND_CORES.find((b) => b.id === input.backendCore) ?? BACKEND_CORES[0];
  const visualTier =
    VISUAL_TIERS.find((t) => t.id === input.visualTier) ?? VISUAL_TIERS[1];

  const uniqueModIds = Array.from(new Set(input.modules));
  const modules = SECURITY_MODULES.filter((m) => uniqueModIds.includes(m.id));

  const sprintDays = clampSprintDays(input.sprintDays);
  const { paceTier, paceMultiplier } = getPaceProfile(sprintDays);

  const baseVnd = vertical.baseVnd + backendCore.priceVnd + visualTier.priceVnd;
  const baseUsd = vertical.baseUsd + backendCore.priceUsd + visualTier.priceUsd;

  const modulesVnd = modules.reduce((acc, m) => acc + m.priceVnd, 0);
  const modulesUsd = modules.reduce((acc, m) => acc + m.priceUsd, 0);

  const subtotalVnd = baseVnd + modulesVnd;
  const subtotalUsd = baseUsd + modulesUsd;

  const adjustedVnd = roundVnd(subtotalVnd * paceMultiplier);
  const adjustedUsd = roundUsd(subtotalUsd * paceMultiplier);

  const paceDeltaVnd = adjustedVnd - subtotalVnd;
  const paceDeltaUsd = adjustedUsd - subtotalUsd;

  const milestones = buildMilestones(adjustedVnd, adjustedUsd);

  const targetRps = Math.round((vertical.baseRps * backendCore.rpsMultiplier) / 100) * 100;
  const modulesP99 = modules.reduce((acc, m) => acc + m.p99DeltaMs, 0);
  const p99LatencyMs = backendCore.baseP99Ms + visualTier.p99OverheadMs + modulesP99;

  const hasRbac = uniqueModIds.includes('multi-tenant-rbac');
  const hasCsp = uniqueModIds.includes('owasp-csp');
  const hasOauth = uniqueModIds.includes('keycloak-oauth2');
  const hasPay = uniqueModIds.includes('vietqr-stripe');

  const availabilitySla =
    backendCore.id === 'hybrid-polyglot' || (hasRbac && hasCsp) ? '99.99%' : '99.95%';
  const ciTargetTests =
    90 +
    (backendCore.id === 'hybrid-polyglot' ? 60 : 35) +
    modules.length * 14 +
    (visualTier.id === 'webgl-twin' ? 24 : visualTier.id === 'interactive-3d' ? 12 : 0);

  const blueprintNodes: BlueprintNodeSpec[] = [
    {
      id: 'edge-ui',
      layer: 'edge',
      title: 'React 19 Client',
      subtitle: visualTier.badge,
      tone: 'accent',
      active: true,
    },
    {
      id: 'edge-csp',
      layer: 'edge',
      title: hasCsp ? 'Strict OWASP CSP' : 'Edge CDN + TLS 1.3',
      subtitle: hasCsp ? '0 unsafe-eval · SAST' : 'HTTP/3 Static Assets',
      tone: hasCsp ? 'emerald' : 'neutral',
      active: hasCsp,
    },
    {
      id: 'gw-auth',
      layer: 'gateway',
      title: hasOauth ? 'Keycloak OAuth2' : 'API Edge Gateway',
      subtitle: hasOauth ? 'OIDC PKCE S256 · JWKS' : 'Rate-Limit + CORS',
      tone: hasOauth ? 'cyan' : 'neutral',
      active: hasOauth,
    },
    {
      id: 'gw-rbac',
      layer: 'gateway',
      title: hasRbac ? 'Multi-Tenant RBAC' : 'Role Policy Guard',
      subtitle: hasRbac ? 'Tenant Claims + Audit' : 'Scoped JWT Claims',
      tone: hasRbac ? 'emerald' : 'neutral',
      active: hasRbac,
    },
    {
      id: 'core-primary',
      layer: 'compute',
      title:
        backendCore.id === 'fastapi-ai'
          ? 'Python FastAPI Core'
          : '.NET 10 Core API',
      subtitle:
        backendCore.id === 'fastapi-ai'
          ? 'Pydantic v2 · Async Workers'
          : 'Dapper · Zero-Alloc CAS',
      tone: backendCore.id === 'fastapi-ai' ? 'emerald' : 'cyan',
      active: true,
    },
    {
      id: 'core-secondary',
      layer: 'compute',
      title:
        backendCore.id === 'hybrid-polyglot'
          ? 'FastAPI AI Sidecar'
          : 'OpenTelemetry + CI',
      subtitle:
        backendCore.id === 'hybrid-polyglot'
          ? 'Hybrid RAG · gRPC Bus'
          : `${ciTargetTests}+ Automated Tests`,
      tone: backendCore.id === 'hybrid-polyglot' ? 'accent' : 'neutral',
      active: backendCore.id === 'hybrid-polyglot',
    },
    {
      id: 'data-db',
      layer: 'data',
      title: hasRbac ? 'PostgreSQL + RLS' : 'SQL / PostgreSQL',
      subtitle: 'Redis Lua Atomic Cache',
      tone: 'cyan',
      active: true,
    },
    {
      id: 'data-pay',
      layer: 'data',
      title: hasPay ? 'VietQR / Stripe' : 'OpenAPI 3.1 + Docker',
      subtitle: hasPay ? '1-3s Idempotent Webhook' : 'Zero-Downtime CI/CD',
      tone: hasPay ? 'emerald' : 'neutral',
      active: hasPay,
    },
  ];

  return {
    vertical,
    backendCore,
    visualTier,
    modules,
    sprintDays,
    paceTier,
    paceMultiplier,
    baseVnd,
    baseUsd,
    modulesVnd,
    modulesUsd,
    paceDeltaVnd,
    paceDeltaUsd,
    totalVnd: adjustedVnd,
    totalUsd: adjustedUsd,
    milestones,
    targetRps,
    p99LatencyMs,
    availabilitySla,
    ciTargetTests,
    blueprintNodes,
  };
}

export function matchRecommendedSystems(
  input: ArchitectureConfigInput,
  products: TemplateProduct[],
  limit = 3
): TemplateProduct[] {
  const vertical =
    ARCHITECTURE_VERTICALS.find((v) => v.id === input.vertical) ?? ARCHITECTURE_VERTICALS[0];

  const scored = products.map((product) => {
    let score = 0;
    if (vertical.recommendedCategories.includes(product.category)) score += 6;

    const stackText = product.stack.join(' ').toLowerCase();
    if (input.backendCore === 'dotnet-10' && stackText.includes('.net 10')) score += 4;
    if (input.backendCore === 'fastapi-ai' && stackText.includes('fastapi')) score += 4;
    if (input.backendCore === 'hybrid-polyglot') score += 2;

    const is3d = /three\.js|webgl|3d/i.test(stackText);
    if (input.visualTier !== 'editorial-2d' && is3d) score += 3;

    if (input.modules.includes('keycloak-oauth2') && /zero-trust|iam|spiffe|auth/i.test(product.id + stackText)) {
      score += 4;
    }
    if (input.modules.includes('vietqr-stripe') && /sepa|ledger|pos|wealth|voucher/i.test(product.id + stackText)) {
      score += 3;
    }
    if (input.vertical === 'enterprise-ai' && /rag|agent|gpu|llm|lake/i.test(product.id + stackText)) {
      score += 4;
    }

    return { product, score };
  });

  scored.sort((a, b) => b.score - a.score || a.product.featuredRank - b.product.featuredRank);
  return scored.slice(0, limit).map((entry) => entry.product);
}

export function generateArchitectureSowMarkdown(
  input: ArchitectureConfigInput,
  result: ArchitectureEstimateResult,
  locale: Locale,
  recommendedSystems: TemplateProduct[] = []
): string {
  const dateStr = new Date().toISOString().slice(0, 10);
  const refId = `TVT-ARCH-${dateStr.replace(/-/g, '')}`;
  const clientTitle =
    input.clientName?.trim() ||
    (locale === 'vi' ? 'Dự Án Kiến Trúc B2B Theo Yêu Cầu' : 'Bespoke Enterprise Architecture Build');

  const moduleLines =
    result.modules.length > 0
      ? result.modules
          .map((m) =>
            locale === 'vi'
              ? `- **${m.label.vi}** (+${formatMoney(m.priceVnd, 'VND')} / ${formatMoney(m.priceUsd, 'USD')}): ${m.description.vi}`
              : `- **${m.label.en}** (+${formatMoney(m.priceUsd, 'USD')} / ${formatMoney(m.priceVnd, 'VND')}): ${m.description.en}`
          )
          .join('\n')
      : locale === 'vi'
        ? '- Cấu hình bảo mật tiêu chuẩn (HTTPS/TLS 1.3 + OWASP baseline)'
        : '- Baseline security posture (HTTPS/TLS 1.3 + OWASP baseline)';

  const milestoneTable = result.milestones
    .map((m) =>
      locale === 'vi'
        ? `| ${m.label.vi} | ${m.percentLabel} | ${formatMoney(m.amountVnd, 'VND')} | ${formatMoney(m.amountUsd, 'USD')} | ${m.deliverable.vi} |`
        : `| ${m.label.en} | ${m.percentLabel} | ${formatMoney(m.amountUsd, 'USD')} | ${formatMoney(m.amountVnd, 'VND')} | ${m.deliverable.en} |`
    )
    .join('\n');

  const refSystemLines =
    recommendedSystems.length > 0
      ? recommendedSystems
          .map((s) => `- **${s.name}** (${s.metricsBadge}) — Live: ${s.liveUrl}`)
          .join('\n')
      : `- Live Storefront Catalog (64 Systems): https://tvt987.github.io/tvt-studio/`;

  if (locale === 'vi') {
    return [
      `# TVT STUDIO v16.0 — BẢN ĐỀ XUẤT KIẾN TRÚC & SOW KỸ THUẬT`,
      ``,
      `- **Mã hồ sơ**: ${refId} | **Ngày lập**: ${dateStr}`,
      `- **Dự án / Khách hàng**: ${clientTitle}`,
      `- **Lĩnh vực**: ${result.vertical.label.vi}`,
      `- **Lõi Backend**: ${result.backendCore.label.vi} (${result.backendCore.stackSummary})`,
      `- **Tầng Giao Diện & 3D**: ${result.visualTier.label.vi} (${result.visualTier.badge})`,
      `- **Tiến độ Sprint**: **${result.sprintDays} ngày làm việc** (${result.paceTier === 'rush' ? 'Tăng tốc Rush +22%' : result.paceTier === 'comprehensive' ? 'Mở rộng ưu đãi -6%' : 'Tiêu chuẩn'})`,
      `- **Kiến trúc sư phụ trách**: ${STUDIO_CONTACT.architectName} · Zalo/SĐT ${STUDIO_CONTACT.phoneDisplay} · ${STUDIO_CONTACT.email}`,
      ``,
      `## 1. Cam Kết Hiệu Năng & SLA Mục Tiêu`,
      ``,
      `| Thông số kiến trúc | Cam kết mục tiêu |`,
      `| --- | --- |`,
      `| Lưu lượng chịu tải mục tiêu | **${result.targetRps.toLocaleString('en-US')}+ RPS** |`,
      `| Độ trễ phản hồi p99 API | **<= ${result.p99LatencyMs} ms** |`,
      `| Độ sẵn sàng hệ thống (SLA) | **${result.availabilitySla} Uptime** |`,
      `| Độ phủ kiểm thử tự động CI | **>= ${result.ciTargetTests} tests xanh** (0 SAST, 0 unsafe-eval) |`,
      ``,
      `## 2. Module Bảo Mật & Thanh Toán Đã Chọn`,
      ``,
      moduleLines,
      ``,
      `## 3. Dự Toán Minh Bạch & Lộ Trình 3 Đợt (30% / 40% / 30%)`,
      ``,
      `- **Tổng ngân sách trọn gói**: **${formatMoney(result.totalVnd, 'VND')}** (tương đương **${formatMoney(result.totalUsd, 'USD')}**)`,
      ``,
      `| Giai đoạn | Tỷ lệ | VNĐ | USD | Bàn giao nghiệm thu |`,
      `| --- | --- | --- | --- | --- |`,
      milestoneTable,
      ``,
      `## 4. Hệ Thống Thực Chứng Tương Đồng (Live Proof-of-Work)`,
      ``,
      refSystemLines,
      ``,
      `## 5. Kênh Chốt Phạm Vi & Khởi Tạo Sprint`,
      ``,
      `- Zalo / Hotline trực tiếp: **${STUDIO_CONTACT.phoneDisplay}** (${STUDIO_CONTACT.zaloUrl})`,
      `- Email kỹ thuật: **${STUDIO_CONTACT.email}**`,
      `- Portfolio 64 Hệ Thống Live: ${STUDIO_CONTACT.portfolioUrl}`,
      ``,
    ].join('\n');
  }

  return [
    `# TVT STUDIO v16.0 — TECHNICAL ARCHITECTURE PROPOSAL & STATEMENT OF WORK`,
    ``,
    `- **Reference ID**: ${refId} | **Prepared Date**: ${dateStr}`,
    `- **Client / Project**: ${clientTitle}`,
    `- **Industry Vertical**: ${result.vertical.label.en}`,
    `- **Backend Core**: ${result.backendCore.label.en} (${result.backendCore.stackSummary})`,
    `- **3D / Visual Tier**: ${result.visualTier.label.en} (${result.visualTier.badge})`,
    `- **Sprint Pace**: **${result.sprintDays} business days** (${result.paceTier === 'rush' ? 'Accelerated Rush +22%' : result.paceTier === 'comprehensive' ? 'Comprehensive -6% value' : 'Standard'})`,
    `- **Principal Architect**: ${STUDIO_CONTACT.architectName} · ${STUDIO_CONTACT.email} · Zalo/WhatsApp ${STUDIO_CONTACT.phoneDisplay}`,
    ``,
    `## 1. Target Performance & Engineering SLA`,
    ``,
    `| Engineering Metric | Target Guarantee |`,
    `| --- | --- |`,
    `| Sustained Throughput Target | **${result.targetRps.toLocaleString('en-US')}+ RPS** |`,
    `| API p99 Latency Envelope | **<= ${result.p99LatencyMs} ms** |`,
    `| Production Availability SLA | **${result.availabilitySla} Uptime** |`,
    `| Automated CI Verification | **>= ${result.ciTargetTests} green tests** (0 SAST, 0 unsafe-eval) |`,
    ``,
    `## 2. Selected Security & Payment Modules`,
    ``,
    moduleLines,
    ``,
    `## 3. Investment & 30% / 40% / 30% Milestone Breakdown`,
    ``,
    `- **Total Turnkey Investment**: **${formatMoney(result.totalUsd, 'USD')}** (**${formatMoney(result.totalVnd, 'VND')}**)`,
    ``,
    `| Stage | Share | USD | VND | Acceptance Deliverable |`,
    `| --- | --- | --- | --- | --- |`,
    milestoneTable,
    ``,
    `## 4. Proven Reference Systems (Live Production Demos)`,
    ``,
    refSystemLines,
    ``,
    `## 5. Direct Kickoff & B2B Contracting`,
    ``,
    `- Direct Email: **${STUDIO_CONTACT.email}** (B2B Invoice / Deel / Wise / Wire Transfer)`,
    `- Direct Zalo / Phone: **${STUDIO_CONTACT.phoneDisplay}** (${STUDIO_CONTACT.zaloUrl})`,
    `- Full 64-System Live Catalog: https://tvt987.github.io/tvt-studio/`,
    ``,
  ].join('\n');
}

export function buildPrefilledMailtoHref(
  input: ArchitectureConfigInput,
  result: ArchitectureEstimateResult,
  locale: Locale,
  currency: Currency
): string {
  const projectLabel = input.clientName?.trim() || result.vertical.label[locale];
  const budgetText =
    currency === 'VND'
      ? `${formatMoney(result.totalVnd, 'VND')} (~${formatMoney(result.totalUsd, 'USD')})`
      : `${formatMoney(result.totalUsd, 'USD')} (~${formatMoney(result.totalVnd, 'VND')})`;

  const subject =
    locale === 'vi'
      ? `[TVT Studio v16.0] Yêu cầu kiến trúc: ${projectLabel} (${result.sprintDays} ngày)`
      : `[TVT Studio v16.0] Architecture Proposal: ${projectLabel} (${result.sprintDays} days)`;

  const bodyLines =
    locale === 'vi'
      ? [
          `Chào Trương Văn Tình,`,
          ``,
          `Tôi muốn trao đổi triển khai kiến trúc sau từ TVT Studio v16.0:`,
          `- Dự án / Lĩnh vực: ${projectLabel} (${result.vertical.label.vi})`,
          `- Backend Core: ${result.backendCore.label.vi}`,
          `- Tầng 3D / UI: ${result.visualTier.label.vi}`,
          `- Module bảo mật & thanh toán: ${result.modules.map((m) => m.shortLabel).join(', ') || 'Tiêu chuẩn'}`,
          `- Tiến độ mong muốn: ${result.sprintDays} ngày | Target SLA: ${result.targetRps.toLocaleString('en-US')}+ RPS, p99 <= ${result.p99LatencyMs}ms`,
          `- Dự toán tham khảo: ${budgetText} (30% / 40% / 30%)`,
          ``,
          `Vui lòng phản hồi lịch trao đổi kỹ thuật 15 phút.`,
        ]
      : [
          `Hi Truong Van Tinh,`,
          ``,
          `I would like to discuss building the following architecture configured in TVT Studio v16.0:`,
          `- Project / Vertical: ${projectLabel} (${result.vertical.label.en})`,
          `- Backend Core: ${result.backendCore.label.en}`,
          `- 3D / Visual Tier: ${result.visualTier.label.en}`,
          `- Security & Payment Modules: ${result.modules.map((m) => m.shortLabel).join(', ') || 'Baseline'}`,
          `- Target Sprint: ${result.sprintDays} business days | Target SLA: ${result.targetRps.toLocaleString('en-US')}+ RPS, p99 <= ${result.p99LatencyMs}ms`,
          `- Estimated Investment: ${budgetText} (30% / 40% / 30% milestones)`,
          ``,
          `Please share available slots for a 15-minute architecture kickoff.`,
        ];

  return `mailto:${STUDIO_CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
}
