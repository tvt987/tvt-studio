import type { StackTierIndex } from './stackBlueprint3d';
import type { LocalizedText } from './types';

export type HeroChoreographyPhaseId =
  | 'edge-60fps'
  | 'rps-burst'
  | 'cutaway-xray'
  | 'sla-verified';

export type HeroActorId = 'architect' | 'cto';

export interface HeroChoreographyPhaseSpec {
  id: HeroChoreographyPhaseId;
  orderLabel: string;
  label: LocalizedText;
  shortLabel: LocalizedText;
  tagline: LocalizedText;
  accentHex: string;
  secondaryHex: string;
  focusTier: StackTierIndex;
  triggersExplode: boolean;
  cameraAzimuth: number;
  cameraElevation: number;
  cameraDistance: number;
  packetSpeedMultiplier: number;
  architectBadgeTitle: LocalizedText;
  architectBadgeMetric: LocalizedText;
  ctoBadgeTitle: LocalizedText;
  ctoBadgeMetric: LocalizedText;
}

export interface HeroTierInspectSpec {
  tierIndex: StackTierIndex;
  roleBadge: LocalizedText;
  headline: LocalizedText;
  specs: readonly LocalizedText[];
  roiProof: LocalizedText;
  latencyTarget: string;
  throughputCeiling: string;
  accentHex: string;
}

export interface HeroActorInspectSpec {
  id: HeroActorId;
  name: string;
  role: LocalizedText;
  badge: string;
  accentHex: string;
  summary: LocalizedText;
  proofBullets: readonly LocalizedText[];
  roiHighlight: LocalizedText;
}

export const HERO_CHOREOGRAPHY_PHASES: readonly HeroChoreographyPhaseSpec[] = [
  {
    id: 'edge-60fps',
    orderLabel: '01',
    label: {
      vi: 'Tầng Edge 60 FPS',
      en: 'Edge 60 FPS',
    },
    shortLabel: {
      vi: '01 Edge 60 FPS',
      en: '01 Edge 60 FPS',
    },
    tagline: {
      vi: 'Luồng HTTP/3 + WebGL2 PBR đồng bộ 60 FPS từ Edge CDN xuống 5 tầng lõi.',
      en: 'HTTP/3 + WebGL2 PBR telemetry streaming cleanly at 60 FPS across all 5 tiers.',
    },
    accentHex: '#22d3ee',
    secondaryHex: '#38bdf8',
    focusTier: 0,
    triggersExplode: false,
    cameraAzimuth: 0.44,
    cameraElevation: 0.25,
    cameraDistance: 10.75,
    packetSpeedMultiplier: 1.0,
    architectBadgeTitle: { vi: 'TVT · KIẾN TRÚC SƯ', en: 'TVT · ARCHITECT' },
    architectBadgeMetric: { vi: '60 FPS · <48KB · HTTP/3', en: '60 FPS · <48KB · HTTP/3' },
    ctoBadgeTitle: { vi: 'CTO · KIỂM ĐỊNH', en: 'CTO · LIVE AUDIT' },
    ctoBadgeMetric: { vi: 'WEBGL2 PBR · 0 LAG', en: 'WEBGL2 PBR · 0 LAG' },
  },
  {
    id: 'rps-burst',
    orderLabel: '02',
    label: {
      vi: 'Xung Tải 5,000 RPS',
      en: '5K RPS Burst',
    },
    shortLabel: {
      vi: '02 Xung Tải 5K',
      en: '02 5K RPS Burst',
    },
    tagline: {
      vi: 'Khiên chắn xung tải 50K RPS kích hoạt; Redis Lua khóa nguyên tử giữ p99 <= 12ms.',
      en: '50K RPS surge deflection shield engaged; Redis Lua atomic locks hold p99 <= 12ms.',
    },
    accentHex: '#ff6d18',
    secondaryHex: '#fbbf24',
    focusTier: 3,
    triggersExplode: false,
    cameraAzimuth: 0.60,
    cameraElevation: 0.23,
    cameraDistance: 10.95,
    packetSpeedMultiplier: 2.15,
    architectBadgeTitle: { vi: 'TVT · CHỐNG NGHẼN', en: 'TVT · SURGE GUARD' },
    architectBadgeMetric: { vi: '5,000+ RPS · p99 12ms', en: '5,000+ RPS · p99 12ms' },
    ctoBadgeTitle: { vi: 'CTO · CHỊU TẢI', en: 'CTO · STRESS TEST' },
    ctoBadgeMetric: { vi: '50K SHIELD · 0% DUP', en: '50K SHIELD · 0% DUP' },
  },
  {
    id: 'cutaway-xray',
    orderLabel: '03',
    label: {
      vi: 'Mổ Xẻ 5 Tầng Kiến Trúc',
      en: 'Cutaway X-Ray',
    },
    shortLabel: {
      vi: '03 Mổ Xẻ X-Ray',
      en: '03 Cutaway X-Ray',
    },
    tagline: {
      vi: 'Tách lớp 5 tầng WebGL2 kiểm tra trực tiếp Zero-Alloc .NET 10, Redis Bus & ACID Ledger.',
      en: 'Exploded 5-tier WebGL2 X-ray exposing Zero-Alloc .NET 10, Redis Bus & ACID Ledger.',
    },
    accentHex: '#38bdf8',
    secondaryHex: '#ff8a3d',
    focusTier: 2,
    triggersExplode: true,
    cameraAzimuth: 0.68,
    cameraElevation: 0.21,
    cameraDistance: 13.1,
    packetSpeedMultiplier: 1.35,
    architectBadgeTitle: { vi: 'TVT · MỔ XẺ 5 TẦNG', en: 'TVT · X-RAY AUDIT' },
    architectBadgeMetric: { vi: '.NET 10 · ZERO-ALLOC', en: '.NET 10 · ZERO-ALLOC' },
    ctoBadgeTitle: { vi: 'CTO · SOÁT LÕI', en: 'CTO · CORE REVIEW' },
    ctoBadgeMetric: { vi: 'SQL + LUA · ĐẠT CHUẨN', en: 'SQL + LUA · VERIFIED' },
  },
  {
    id: 'sla-verified',
    orderLabel: '04',
    label: {
      vi: 'Khóa Chuẩn 99.99% SLA',
      en: 'SLA 99.99%',
    },
    shortLabel: {
      vi: '04 SLA 99.99%',
      en: '04 SLA 99.99%',
    },
    tagline: {
      vi: 'Vòng hào quang xác thực SLA 99.99% — 0% double-spend, sẵn sàng ký SOW bàn giao.',
      en: 'Emerald SLA 99.99% verification halo locked — 0% double-spend, production sign-off ready.',
    },
    accentHex: '#10e898',
    secondaryHex: '#22d3ee',
    focusTier: 4,
    triggersExplode: false,
    cameraAzimuth: 0.36,
    cameraElevation: 0.27,
    cameraDistance: 10.85,
    packetSpeedMultiplier: 1.15,
    architectBadgeTitle: { vi: 'TVT · XÁC THỰC', en: 'TVT · VERIFIED' },
    architectBadgeMetric: { vi: '0% DOUBLE-SPEND · LOCK', en: '0% DOUBLE-SPEND · LOCK' },
    ctoBadgeTitle: { vi: 'CTO · NGHIỆM THU', en: 'CTO · SIGN-OFF' },
    ctoBadgeMetric: { vi: 'SLA 99.99% · APPROVED', en: 'SLA 99.99% · APPROVED' },
  },
] as const;

export const HERO_TIER_INSPECT_SPECS: readonly HeroTierInspectSpec[] = [
  {
    tierIndex: 0,
    roleBadge: { vi: 'T1 · EDGE CDN & 3D UI', en: 'T1 · EDGE CDN & 3D UI' },
    headline: {
      vi: 'React 19 + Pure WebGL2 PBR Không Phụ Thuộc Thư Viện Nặng',
      en: 'React 19 + Zero-Dep Pure WebGL2 PBR Flagship Stage',
    },
    specs: [
      {
        vi: 'Gói khởi tải <48KB gzip, tự điều tiết DPR & tạm dừng khi khuất màn hình',
        en: 'Entry bundle <48KB gzip, adaptive DPR & IntersectionObserver auto-pause',
      },
      {
        vi: '3 shader GLSL tùy biến (Cook-Torrance GGX, Optical Bus, Infinity Floor)',
        en: '3 custom GLSL shaders (Cook-Torrance GGX, Optical Bus, Infinity Floor)',
      },
    ],
    roiProof: {
      vi: 'ROI: Tăng 2.4x thời gian tương tác & tỷ lệ để lại lead B2B ngay trên Hero.',
      en: 'ROI: +2.4x executive dwell time & qualified B2B demo requests above the fold.',
    },
    latencyTarget: '16.6ms (60 FPS)',
    throughputCeiling: '10k Edge RPS',
    accentHex: '#22d3ee',
  },
  {
    tierIndex: 1,
    roleBadge: { vi: 'T2 · ZERO-TRUST GATEWAY', en: 'T2 · ZERO-TRUST GATEWAY' },
    headline: {
      vi: 'Keycloak OAuth 2.1 PKCE, Rate-Limit & Strict OWASP CSP',
      en: 'Keycloak OAuth 2.1 PKCE, Adaptive Rate-Limit & OWASP CSP',
    },
    specs: [
      {
        vi: 'Chặn toàn bộ unsafe-eval/XSS, xoay vòng khóa JWKS & mTLS đa khách hàng',
        en: 'Zero unsafe-eval/XSS posture, automatic JWKS rotation & multi-tenant mTLS',
      },
      {
        vi: 'Cân bằng tải biên cắt đỉnh DDoS và xác thực token dưới 2.8ms',
        en: 'Edge token verification & surge throttling in under 2.8ms overhead',
      },
    ],
    roiProof: {
      vi: 'ROI: Vượt qua kiểm định bảo mật ngân hàng/enterprise ngay vòng đầu.',
      en: 'ROI: Passes enterprise & fintech security reviews on the first audit cycle.',
    },
    latencyTarget: '<= 2.8ms GW',
    throughputCeiling: '50k Edge RPS',
    accentHex: '#38bdf8',
  },
  {
    tierIndex: 2,
    roleBadge: { vi: 'T3 · COMPUTE CORE', en: 'T3 · COMPUTE CORE' },
    headline: {
      vi: '.NET 10 Dapper Zero-Alloc & FastAPI AsyncIO Đa Ngôn Ngữ',
      en: '.NET 10 Dapper Zero-Alloc & Polyglot FastAPI AsyncIO Core',
    },
    specs: [
      {
        vi: 'Kiến trúc Clean Architecture thực chiến trên 700+ siêu thị Con Cưng',
        en: 'Battle-tested Clean Architecture scaled across 700+ Con Cung retail stores',
      },
      {
        vi: 'OpenTelemetry tracing từng truy vấn, không cấp phát rác GC dưới tải cao',
        en: 'OpenTelemetry per-span tracing with zero GC-pressure hot paths',
      },
    ],
    roiProof: {
      vi: 'ROI: Giảm p99 từ 800ms xuống 12–45ms, tiết kiệm 40% chi phí hạ tầng cloud.',
      en: 'ROI: Cuts p99 from 800ms to 12–45ms while saving 40% monthly cloud compute.',
    },
    latencyTarget: 'p99 12–18ms',
    throughputCeiling: '5,000–50,000 RPS',
    accentHex: '#ff6d18',
  },
  {
    tierIndex: 3,
    roleBadge: { vi: 'T4 · REDIS LUA LOCK', en: 'T4 · REDIS LUA LOCK' },
    headline: {
      vi: 'Khóa Phân Tán Redis Lua + Idempotency Key Chống Trùng Giao Dịch',
      en: 'Redis Lua Atomic Locks + Idempotency Keys (0% Double-Spend)',
    },
    specs: [
      {
        vi: 'Thực thi Lua đơn luồng nguyên tử triệt tiêu 100% race-condition voucher/ví',
        en: 'Single-threaded atomic Lua scripts eliminate 100% voucher/wallet races',
      },
      {
        vi: 'Hàng đợi Redis Streams / Kafka hấp thụ xung tải Flash Sale không rơi gói',
        en: 'Redis Streams / Kafka shock absorber guarantees zero dropped burst events',
      },
    ],
    roiProof: {
      vi: 'ROI: Bảo vệ 0% thất thoát double-spend trong các chiến dịch triệu lượt bấm.',
      en: 'ROI: Proven 0% double-spend leakage across million-click peak flash sales.',
    },
    latencyTarget: '<= 1.4ms Lock',
    throughputCeiling: '120k Ops/sec',
    accentHex: '#10e898',
  },
  {
    tierIndex: 4,
    roleBadge: { vi: 'T5 · ACID LEDGER & VECTOR', en: 'T5 · ACID LEDGER & VECTOR' },
    headline: {
      vi: 'SQL Server / PostgreSQL 17 Optimistic Concurrency + pgvector RAG',
      en: 'SQL Server / PostgreSQL 17 Optimistic Concurrency + pgvector RAG',
    },
    specs: [
      {
        vi: 'RowVersion / Serializable Ledger đối soát chuẩn từng đồng cùng VietQR Webhook',
        en: 'RowVersion / ACID double-entry ledger reconciled live with VietQR webhooks',
      },
      {
        vi: 'Tìm kiếm lai BM25 + HNSW Vector Index cho trợ lý AI doanh nghiệp',
        en: 'Hybrid BM25 + HNSW vector retrieval powering grounded enterprise RAG',
      },
    ],
    roiProof: {
      vi: 'ROI: Đối soát tự động 1–3 giây, cam kết SLA 99.99% & bàn giao đủ mã nguồn.',
      en: 'ROI: 1–3s automated payment reconciliation backed by 99.99% SLA handover.',
    },
    latencyTarget: '<= 6.5ms Query',
    throughputCeiling: '99.99% SLA',
    accentHex: '#fbbf24',
  },
] as const;

export const HERO_ACTOR_INSPECT_SPECS: Readonly<Record<HeroActorId, HeroActorInspectSpec>> = {
  architect: {
    id: 'architect',
    name: 'Truong Van Tinh',
    role: {
      vi: 'Principal Solution Architect · Digital Twin',
      en: 'Principal Solution Architect · Digital Twin',
    },
    badge: 'TVT · LEAD ARCHITECT',
    accentHex: '#ff6d18',
    summary: {
      vi: 'Trực tiếp thiết kế & kiểm toán hệ thống lõi 700+ siêu thị (.NET 10, Dapper, Redis Lua, PostgreSQL, FastAPI & 3D WebGL2).',
      en: 'Hands-on architect of 700+ store retail core (.NET 10, Dapper, Redis Lua, PostgreSQL, FastAPI & custom WebGL2).',
    },
    proofBullets: [
      {
        vi: '5,000+ RPS thực chiến · Giảm p99 từ 800ms xuống 12–45ms · 0% Double-Spend',
        en: '5,000+ RPS proven · Cut p99 from 800ms to 12–45ms · 0% Double-Spend',
      },
      {
        vi: '67 Live Apps · 64 Hệ Thống Full-Stack · 38 Pro Tools v9.0 bàn giao 2–10 ngày',
        en: '67 Live Apps · 64 Full-Stack Systems · 38 Pro Tools v9.0 shipped in 2–10 days',
      },
    ],
    roiHighlight: {
      vi: 'Trực tiếp làm việc cùng Architect — không qua trung gian agency, rõ ROI & A4 SOW.',
      en: 'Work directly with the Principal Architect — zero agency markup, clear A4 SOW ROI.',
    },
  },
  cto: {
    id: 'cto',
    name: 'Enterprise CTO Reviewer',
    role: {
      vi: 'Hội Đồng Kiểm Định Kiến Trúc & Bảo Mật SLA',
      en: 'Enterprise Architecture & SLA Audit Board',
    },
    badge: 'CTO · VERIFIED AUDIT',
    accentHex: '#10e898',
    summary: {
      vi: 'Đối chiếu trực tiếp bảng đo chịu tải, độ trễ 60 FPS, khóa nguyên tử Redis Lua và mốc thanh toán 30/40/30 trước khi ký duyệt.',
      en: 'Live-verifying load benchmarks, 60 FPS GPU budgets, Redis Lua atomic locks & 30/40/30 milestone guarantees.',
    },
    proofBullets: [
      {
        vi: 'Kiểm định tự động SQL DDL + OpenAPI 3.1 xuất ngay báo giá & kế hoạch khắc phục',
        en: 'Deterministic SQL DDL + OpenAPI 3.1 auditor outputting instant remediation SOW',
      },
      {
        vi: 'Zero-Dep bảo mật OWASP CSP, 0 lỗi console, bàn giao Full Source + CI Test xanh',
        en: 'Zero-Dep OWASP CSP posture, 0 console errors, full source & green CI handover',
      },
    ],
    roiHighlight: {
      vi: 'Kết luận kiểm định: SLA 99.99% đạt chuẩn production — sẵn sàng triển khai ngay.',
      en: 'Audit Verdict: 99.99% SLA production-certified — cleared for immediate rollout.',
    },
  },
};

export function getChoreographyPhaseSpec(id: HeroChoreographyPhaseId): HeroChoreographyPhaseSpec {
  return HERO_CHOREOGRAPHY_PHASES.find((p) => p.id === id) ?? HERO_CHOREOGRAPHY_PHASES[0];
}

export function getNextChoreographyPhase(currentId: HeroChoreographyPhaseId): HeroChoreographyPhaseId {
  const idx = HERO_CHOREOGRAPHY_PHASES.findIndex((p) => p.id === currentId);
  const nextIdx = idx < 0 ? 0 : (idx + 1) % HERO_CHOREOGRAPHY_PHASES.length;
  return HERO_CHOREOGRAPHY_PHASES[nextIdx].id;
}

export function clampLivingDt(rawDt: number): number {
  if (!Number.isFinite(rawDt) || rawDt <= 0) return 0;
  return rawDt > 0.05 ? 0.05 : rawDt;
}

// ============================================================================
// ZERO-ALLOCATION LIVING WORLD KINEMATIC STATE
// ============================================================================

export const PACKET_POOL_COUNT = 16;
export const SURGE_DART_COUNT = 10;
export const LOCK_PULSE_COUNT = 6;

// Stride 5 per packet: [progress 0..1, speed, laneOffset -1..1, direction (+1 down / -1 up), kind 0..2]
export const PACKET_STRIDE = 5;
// Stride 4 per surge dart: [progress 0..1, angleRad, speed, impactFlash 0..1]
export const SURGE_STRIDE = 4;
// Stride 3 per lock pulse: [phase 0..1, tierIndex 0..4, speed]
export const LOCK_PULSE_STRIDE = 3;

export interface LivingWorldDirectorState {
  phase: HeroChoreographyPhaseId;
  elapsed: number;
  phaseElapsed: number;
  // Smooth 0..1 interpolated phase weights (zero sudden visual jumps!)
  edgeWeight: number;
  burstWeight: number;
  xrayWeight: number;
  slaWeight: number;
  // Actor kinematics (pre-allocated scalars)
  architectBreath: number;
  architectBlink: number; // 0 = open, 1 = closed
  architectPointElevation: number; // 0..1 target tier normalized height
  architectGestureWave: number;
  ctoBreath: number;
  ctoBlink: number;
  ctoNod: number;
  ctoApproveLift: number;
  // Fixed typed-array pools (NEVER reallocated during animation!)
  packets: Float32Array;
  surgeDarts: Float32Array;
  lockPulses: Float32Array;
}

export function createLivingWorldState(
  initialPhase: HeroChoreographyPhaseId = 'edge-60fps'
): LivingWorldDirectorState {
  const packets = new Float32Array(PACKET_POOL_COUNT * PACKET_STRIDE);
  for (let i = 0; i < PACKET_POOL_COUNT; i++) {
    const o = i * PACKET_STRIDE;
    packets[o] = i / PACKET_POOL_COUNT; // progress
    packets[o + 1] = 0.28 + (i % 4) * 0.085; // speed
    packets[o + 2] = ((i % 5) - 2) * 0.42; // laneOffset (-0.84..0.84)
    packets[o + 3] = i % 3 === 0 ? -1 : 1; // direction (2/3 downlink, 1/3 uplink)
    packets[o + 4] = i % 3; // kind: 0 cyan, 1 amber, 2 emerald
  }

  const surgeDarts = new Float32Array(SURGE_DART_COUNT * SURGE_STRIDE);
  for (let i = 0; i < SURGE_DART_COUNT; i++) {
    const o = i * SURGE_STRIDE;
    surgeDarts[o] = i / SURGE_DART_COUNT;
    surgeDarts[o + 1] = -Math.PI * 0.85 + (i / (SURGE_DART_COUNT - 1)) * Math.PI * 0.7;
    surgeDarts[o + 2] = 0.72 + (i % 3) * 0.24;
    surgeDarts[o + 3] = 0;
  }

  const lockPulses = new Float32Array(LOCK_PULSE_COUNT * LOCK_PULSE_STRIDE);
  for (let i = 0; i < LOCK_PULSE_COUNT; i++) {
    const o = i * LOCK_PULSE_STRIDE;
    lockPulses[o] = i / LOCK_PULSE_COUNT;
    lockPulses[o + 1] = i % 2 === 0 ? 3 : 4; // T4 Redis Lua Lock & T5 Ledger
    lockPulses[o + 2] = 0.48 + (i % 3) * 0.14;
  }

  return {
    phase: initialPhase,
    elapsed: 0,
    phaseElapsed: 0,
    edgeWeight: initialPhase === 'edge-60fps' ? 1 : 0,
    burstWeight: initialPhase === 'rps-burst' ? 1 : 0,
    xrayWeight: initialPhase === 'cutaway-xray' ? 1 : 0,
    slaWeight: initialPhase === 'sla-verified' ? 1 : 0,
    architectBreath: 0,
    architectBlink: 0,
    architectPointElevation: 0.85,
    architectGestureWave: 0,
    ctoBreath: 0,
    ctoBlink: 0,
    ctoNod: 0,
    ctoApproveLift: initialPhase === 'sla-verified' ? 1 : 0,
    packets,
    surgeDarts,
    lockPulses,
  };
}

export function setLivingWorldPhase(
  state: LivingWorldDirectorState,
  nextPhase: HeroChoreographyPhaseId
): void {
  if (state.phase === nextPhase) return;
  state.phase = nextPhase;
  state.phaseElapsed = 0;
}

function evalBlinkPulse(elapsed: number, period: number, offset: number): number {
  const cycle = (elapsed + offset) % period;
  // Crisp 0.14s natural eye blink
  if (cycle < 0.07) return cycle / 0.07;
  if (cycle < 0.14) return 1 - (cycle - 0.07) / 0.07;
  return 0;
}

export function stepLivingWorldKinematics(
  state: LivingWorldDirectorState,
  rawDt: number,
  targetRps: number,
  selectedTier: StackTierIndex,
  exploded: boolean
): void {
  const dt = clampLivingDt(rawDt);
  if (dt <= 0) return;

  state.elapsed += dt;
  state.phaseElapsed += dt;

  const spec = getChoreographyPhaseSpec(state.phase);
  const blend = 1 - Math.exp(-dt * 5.2);

  state.edgeWeight += ((state.phase === 'edge-60fps' ? 1 : 0) - state.edgeWeight) * blend;
  state.burstWeight += ((state.phase === 'rps-burst' ? 1 : 0) - state.burstWeight) * blend;
  const xrayTarget = state.phase === 'cutaway-xray' || exploded ? 1 : 0;
  state.xrayWeight += (xrayTarget - state.xrayWeight) * blend;
  state.slaWeight += ((state.phase === 'sla-verified' ? 1 : 0) - state.slaWeight) * blend;

  // Actor natural breathing, periodic blinking & smooth pointing gestures
  const t = state.elapsed;
  state.architectBreath = Math.sin(t * 2.15) * 0.5 + 0.5;
  state.architectBlink = evalBlinkPulse(t, 3.6, 0.9);
  const targetTierNorm = 1 - selectedTier / 4; // T1 (0) -> 1.0 top, T5 (4) -> 0.0 bottom
  state.architectPointElevation += (targetTierNorm - state.architectPointElevation) * blend;
  state.architectGestureWave = Math.sin(t * 2.9 + state.burstWeight * 1.4);

  state.ctoBreath = Math.sin(t * 1.9 + 1.1) * 0.5 + 0.5;
  state.ctoBlink = evalBlinkPulse(t, 4.1, 2.3);
  state.ctoNod = Math.sin(t * 2.4) * (0.35 + state.slaWeight * 0.65);
  state.ctoApproveLift += ((state.phase === 'sla-verified' ? 1 : 0) - state.ctoApproveLift) * blend;

  // Advance vertical & horizontal packet shuttles in-place
  const rpsNorm = Math.min(1, Math.max(0, (targetRps - 1000) / 49000));
  const speedGain = spec.packetSpeedMultiplier * (0.85 + rpsNorm * 0.65);
  const packets = state.packets;
  for (let i = 0; i < PACKET_POOL_COUNT; i++) {
    const o = i * PACKET_STRIDE;
    let p = packets[o] + dt * packets[o + 1] * speedGain;
    if (p >= 1) p -= Math.floor(p);
    packets[o] = p;
  }

  // Advance 50K RPS surge darts striking the protective shield
  const surgeDarts = state.surgeDarts;
  const surgeRate = 0.45 + state.burstWeight * 1.15;
  for (let i = 0; i < SURGE_DART_COUNT; i++) {
    const o = i * SURGE_STRIDE;
    let p = surgeDarts[o] + dt * surgeDarts[o + 2] * surgeRate;
    if (p >= 1) {
      p -= Math.floor(p);
      surgeDarts[o + 3] = 1.0; // flash on shield deflection!
    } else {
      surgeDarts[o + 3] = Math.max(0, surgeDarts[o + 3] - dt * 3.8);
    }
    surgeDarts[o] = p;
  }

  // Advance Redis Lua Lock & Ledger verification pulses
  const lockPulses = state.lockPulses;
  const lockRate = 0.75 + state.burstWeight * 0.9 + state.slaWeight * 0.45;
  for (let i = 0; i < LOCK_PULSE_COUNT; i++) {
    const o = i * LOCK_PULSE_STRIDE;
    let p = lockPulses[o] + dt * lockPulses[o + 2] * lockRate;
    if (p >= 1) p -= Math.floor(p);
    lockPulses[o] = p;
  }
}
