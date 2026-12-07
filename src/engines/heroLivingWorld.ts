import type { StackTierIndex } from './stackBlueprint3d';
import type { LocalizedText } from './types';

export type HeroChoreographyPhaseId =
  | 'edge-60fps'
  | 'rps-burst'
  | 'cutaway-xray'
  | 'sla-verified';

export type HeroActorId = 'optical-auditor' | 'load-probe';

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
  auditorBadgeTitle: LocalizedText;
  auditorBadgeMetric: LocalizedText;
  probeBadgeTitle: LocalizedText;
  probeBadgeMetric: LocalizedText;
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
      vi: 'Cánh tay quang học khóa tia quét tầng Edge 60 FPS trong khi vệ tinh tải duy trì luồng HTTP/3 ổn định.',
      en: 'Optical scanner rig locks onto the 60 FPS Edge tier while the load probe streams steady HTTP/3 traffic.',
    },
    accentHex: '#22d3ee',
    secondaryHex: '#38bdf8',
    focusTier: 0,
    triggersExplode: false,
    cameraAzimuth: 0.44,
    cameraElevation: 0.25,
    cameraDistance: 10.75,
    packetSpeedMultiplier: 1.0,
    auditorBadgeTitle: { vi: 'OPTICAL AUDITOR · QUÉT T1', en: 'OPTICAL AUDITOR · T1 SCAN' },
    auditorBadgeMetric: { vi: '60 FPS · <48KB · HTTP/3', en: '60 FPS · <48KB · HTTP/3' },
    probeBadgeTitle: { vi: '50K RPS LOAD PROBE', en: '50K RPS LOAD PROBE' },
    probeBadgeMetric: { vi: '99.99% SLA · 0 LAG', en: '99.99% SLA · 0 LAG' },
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
      vi: 'Vệ tinh bơm xung tải 50K RPS & bung khiên lục giác SLA; cánh tay quang học giám sát khóa Redis Lua <= 12ms.',
      en: 'Load probe injects a 50K RPS surge and snaps the hexagonal SLA shield while the auditor locks onto T4 Redis.',
    },
    accentHex: '#ff6d18',
    secondaryHex: '#fbbf24',
    focusTier: 3,
    triggersExplode: false,
    cameraAzimuth: 0.6,
    cameraElevation: 0.23,
    cameraDistance: 10.95,
    packetSpeedMultiplier: 2.15,
    auditorBadgeTitle: { vi: 'OPTICAL AUDITOR · KHÓA T4', en: 'OPTICAL AUDITOR · T4 LOCK' },
    auditorBadgeMetric: { vi: 'p99 <= 12ms · 0% DUP', en: 'p99 <= 12ms · 0% DUP' },
    probeBadgeTitle: { vi: 'LOAD PROBE · BƠM 50K RPS', en: 'LOAD PROBE · 50K SURGE' },
    probeBadgeMetric: { vi: 'HEX SLA SHIELD · ACTIVE', en: 'HEX SLA SHIELD · ACTIVE' },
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
      vi: 'Tách lớp 5 tầng WebGL2 để cánh tay laser quét chéo .NET 10 Zero-Alloc, Redis Bus & ACID Ledger.',
      en: 'Exploded 5-tier WebGL2 X-ray swept by the laser auditor rig across Zero-Alloc .NET 10, Redis & ACID Ledger.',
    },
    accentHex: '#38bdf8',
    secondaryHex: '#ff8a3d',
    focusTier: 2,
    triggersExplode: true,
    cameraAzimuth: 0.68,
    cameraElevation: 0.21,
    cameraDistance: 13.1,
    packetSpeedMultiplier: 1.35,
    auditorBadgeTitle: { vi: 'OPTICAL AUDITOR · X-RAY', en: 'OPTICAL AUDITOR · X-RAY' },
    auditorBadgeMetric: { vi: '.NET 10 · ZERO-ALLOC', en: '.NET 10 · ZERO-ALLOC' },
    probeBadgeTitle: { vi: 'FAILOVER PROBE · QUÉT LÕI', en: 'FAILOVER PROBE · CORE' },
    probeBadgeMetric: { vi: 'REDIS + ACID · VERIFIED', en: 'REDIS + ACID · VERIFIED' },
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
      vi: 'Vệ tinh & cánh tay quang học chốt vòng hào quang SLA 99.99% — 0% double-spend, sẵn sàng bàn giao.',
      en: 'Optical auditor and orbital load probe lock the emerald 99.99% SLA halo — 0% double-spend verified.',
    },
    accentHex: '#10e898',
    secondaryHex: '#22d3ee',
    focusTier: 4,
    triggersExplode: false,
    cameraAzimuth: 0.36,
    cameraElevation: 0.27,
    cameraDistance: 10.85,
    packetSpeedMultiplier: 1.15,
    auditorBadgeTitle: { vi: 'OPTICAL AUDITOR · ĐẠT CHUẨN', en: 'OPTICAL AUDITOR · PASSED' },
    auditorBadgeMetric: { vi: '60 FPS <48KB · CERTIFIED', en: '60 FPS <48KB · CERTIFIED' },
    probeBadgeTitle: { vi: '50K RPS LOAD PROBE', en: '50K RPS LOAD PROBE' },
    probeBadgeMetric: { vi: '99.99% SLA · LOCKED', en: '99.99% SLA · LOCKED' },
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
  'optical-auditor': {
    id: 'optical-auditor',
    name: 'Articulated Laser Architecture Auditor',
    role: {
      vi: 'Cánh Tay Quang Học Kiểm Định 5 Tầng WebGL2',
      en: 'Multi-Axis Laser Architecture & Telemetry Scanner Rig',
    },
    badge: 'OPTICAL AUDITOR · 60 FPS <48KB',
    accentHex: '#ff6d18',
    summary: {
      vi: 'Cánh tay robot quang học đa khớp khóa tia laser thể tích vào từng tầng T1–T5, đo ngân sách GPU 60 FPS, gói khởi tải <48KB gzip và tính toàn vẹn SQL/OpenAPI thời gian thực.',
      en: 'Multi-jointed obsidian-and-amber robotic gantry arm projecting volumetric laser diagnostics across tiers T1–T5, auditing 60 FPS GPU budgets, <48KB gzip entry bundles, and SQL/OpenAPI integrity.',
    },
    proofBullets: [
      {
        vi: '3 shader WebGL2 PBR thuần (Cook-Torrance GGX, Optical Bus, Floor) — Zero-Dep, 0 lag',
        en: '3 zero-dep WebGL2 PBR GLSL shaders (Cook-Torrance GGX, Optical Bus, Floor) at 60 FPS',
      },
      {
        vi: 'Kiểm định trực tiếp .NET 10 Zero-Alloc 700+ siêu thị — giảm p99 từ 800ms xuống 12–45ms',
        en: 'Audits .NET 10 Zero-Alloc core scaled across 700+ stores — cuts p99 from 800ms to 12–45ms',
      },
    ],
    roiHighlight: {
      vi: 'ROI: Khoanh vùng điểm nghẽn kiến trúc tức thì và xuất báo giá A4 SOW minh bạch 30/40/30.',
      en: 'ROI: Isolates architectural bottlenecks immediately and feeds straight into a 30/40/30 A4 SOW.',
    },
  },
  'load-probe': {
    id: 'load-probe',
    name: 'Autonomous 50K RPS Load Probe & Shield Emitter',
    role: {
      vi: 'Vệ Tinh Bơm Tải 50K RPS & Phát Khiên Bảo Vệ SLA',
      en: 'Orbital Benchmark Probe & Hexagonal Failover Shield Emitter',
    },
    badge: '50K RPS LOAD PROBE · 99.99% SLA',
    accentHex: '#10e898',
    summary: {
      vi: 'Vệ tinh con quay hồi chuyển đa vòng tự hành liên tục bơm gói tải chuẩn 5,000–50,000 RPS vào cụm 5 tầng và tự động bung khiên lục giác failover SLA khi chạm đỉnh xung tải.',
      en: 'Multi-ring gyroscopic orbital satellite probe firing live 5,000–50,000 RPS load packets into the 5-tier stack and snapping a protective hexagonal SLA shield around the core under peak surge.',
    },
    proofBullets: [
      {
        vi: 'Bơm xung tải thực tế qua Redis Lua Atomic Lock — đảm bảo 0% double-spend voucher/ví',
        en: 'Injects peak stress payloads through Redis Lua Atomic Locks — 0% double-spend leakage',
      },
      {
        vi: 'Kích hoạt khiên failover đa vùng & đối soát ACID Ledger đạt chuẩn sản xuất 99.99% SLA',
        en: 'Engages autonomous multi-zone failover shielding & ACID Ledger reconciliation at 99.99% SLA',
      },
    ],
    roiHighlight: {
      vi: 'Kết quả kiểm tải: Duy trì 50,000 RPS ổn định, 0 gói rơi — đạt chuẩn nghiệm thu 99.99% SLA.',
      en: 'Benchmark Verdict: Sustains 50,000 RPS burst with zero dropped packets — 99.99% SLA certified.',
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
export const PROBE_PACKET_COUNT = 8;

// Stride 5 per packet: [progress 0..1, speed, laneOffset -1..1, direction (+1 down / -1 up), kind 0..2]
export const PACKET_STRIDE = 5;
// Stride 4 per surge dart: [progress 0..1, angleRad, speed, impactFlash 0..1]
export const SURGE_STRIDE = 4;
// Stride 3 per lock pulse: [phase 0..1, tierIndex 0..4, speed]
export const LOCK_PULSE_STRIDE = 3;
// Stride 4 per probe load packet: [progress 0..1, speed, targetTier 0..4, arcLift -1..1]
export const PROBE_PACKET_STRIDE = 4;

export interface LivingWorldDirectorState {
  phase: HeroChoreographyPhaseId;
  elapsed: number;
  phaseElapsed: number;
  // Smooth 0..1 interpolated phase weights (zero sudden visual jumps!)
  edgeWeight: number;
  burstWeight: number;
  xrayWeight: number;
  slaWeight: number;
  // Left Actor — Articulated Laser Architecture-Auditor Robotic Arm kinematics
  auditorAimElevation: number; // 0 (T5 bottom) .. 1 (T1 top)
  auditorServoPulse: number; // 0..1 actuator micro-vibration & aperture breathing
  auditorScanSweep: number; // 0..1 continuous diagnostic pulse ring travel along scan beam
  auditorTurretYaw: number; // -1..1 subtle gantry turret tracking shift
  // Right Actor — Autonomous 50K RPS Load Probe & Hex Shield Emitter kinematics
  probeHoverOffset: number; // -1..1 smooth orbital anti-gravity float
  probeGyroOuterAngle: number; // continuous outer gimbal ring spin (rad)
  probeGyroInnerAngle: number; // counter-rotating inner energy conduit ring spin (rad)
  probeShieldDeploy: number; // 0..1 hexagonal SLA shield deployment weight
  probeBeamCharge: number; // 0..1 live energy conduit output intensity
  // Fixed typed-array pools (NEVER reallocated during animation!)
  packets: Float32Array;
  surgeDarts: Float32Array;
  lockPulses: Float32Array;
  probePackets: Float32Array;
}

export function createLivingWorldState(
  initialPhase: HeroChoreographyPhaseId = 'edge-60fps'
): LivingWorldDirectorState {
  const packets = new Float32Array(PACKET_POOL_COUNT * PACKET_STRIDE);
  for (let i = 0; i < PACKET_POOL_COUNT; i++) {
    const o = i * PACKET_STRIDE;
    packets[o] = i / PACKET_POOL_COUNT;
    packets[o + 1] = 0.28 + (i % 4) * 0.085;
    packets[o + 2] = ((i % 5) - 2) * 0.42;
    packets[o + 3] = i % 3 === 0 ? -1 : 1;
    packets[o + 4] = i % 3;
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
    lockPulses[o + 1] = i % 2 === 0 ? 3 : 4;
    lockPulses[o + 2] = 0.48 + (i % 3) * 0.14;
  }

  const probePackets = new Float32Array(PROBE_PACKET_COUNT * PROBE_PACKET_STRIDE);
  for (let i = 0; i < PROBE_PACKET_COUNT; i++) {
    const o = i * PROBE_PACKET_STRIDE;
    probePackets[o] = i / PROBE_PACKET_COUNT;
    probePackets[o + 1] = 0.56 + (i % 3) * 0.18;
    probePackets[o + 2] = i % 5; // distribute across T1..T5
    probePackets[o + 3] = i % 2 === 0 ? -1 : 1;
  }

  return {
    phase: initialPhase,
    elapsed: 0,
    phaseElapsed: 0,
    edgeWeight: initialPhase === 'edge-60fps' ? 1 : 0,
    burstWeight: initialPhase === 'rps-burst' ? 1 : 0,
    xrayWeight: initialPhase === 'cutaway-xray' ? 1 : 0,
    slaWeight: initialPhase === 'sla-verified' ? 1 : 0,
    auditorAimElevation: 0.9,
    auditorServoPulse: 0.5,
    auditorScanSweep: 0,
    auditorTurretYaw: 0,
    probeHoverOffset: 0,
    probeGyroOuterAngle: 0,
    probeGyroInnerAngle: 0,
    probeShieldDeploy: initialPhase === 'rps-burst' ? 1 : initialPhase === 'sla-verified' ? 0.55 : 0,
    probeBeamCharge: initialPhase === 'rps-burst' ? 1 : 0.45,
    packets,
    surgeDarts,
    lockPulses,
    probePackets,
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

  const t = state.elapsed;
  const rpsNorm = Math.min(1, Math.max(0, (targetRps - 1000) / 49000));

  // Left Machine — Articulated Optical Auditor Robotic Arm tracking
  const baseTierNorm = 1 - selectedTier / 4; // T1 (0) -> 1.0 top, T5 (4) -> 0.0 bottom
  const xraySweepOffset = state.xrayWeight * Math.sin(t * 1.65) * 0.28;
  const desiredElevation = Math.min(1, Math.max(0, baseTierNorm + xraySweepOffset));
  state.auditorAimElevation += (desiredElevation - state.auditorAimElevation) * blend;
  state.auditorServoPulse = Math.sin(t * (2.6 + state.burstWeight * 2.2)) * 0.5 + 0.5;
  state.auditorScanSweep =
    (state.auditorScanSweep + dt * (0.68 + state.burstWeight * 0.55 + state.xrayWeight * 0.35)) % 1;
  state.auditorTurretYaw = Math.sin(t * 1.15) * (0.32 + state.xrayWeight * 0.35);

  // Right Machine — Autonomous 50K RPS Load Probe & Hexagonal SLA Shield Emitter
  state.probeHoverOffset = Math.sin(t * 2.05);
  const outerSpinRate = 1.15 + state.burstWeight * 2.25 + rpsNorm * 0.65;
  const innerSpinRate = -(1.75 + state.burstWeight * 2.6 + state.slaWeight * 0.55);
  state.probeGyroOuterAngle = (state.probeGyroOuterAngle + dt * outerSpinRate) % (Math.PI * 2);
  state.probeGyroInnerAngle = (state.probeGyroInnerAngle + dt * innerSpinRate) % (Math.PI * 2);
  const shieldTarget =
    state.phase === 'rps-burst' ? 1.0 : state.phase === 'sla-verified' ? 0.58 : 0.14 * rpsNorm;
  state.probeShieldDeploy += (shieldTarget - state.probeShieldDeploy) * blend;
  const chargeTarget =
    state.phase === 'rps-burst'
      ? 1.0
      : state.phase === 'sla-verified'
        ? 0.85
        : state.phase === 'cutaway-xray'
          ? 0.65
          : 0.48 + rpsNorm * 0.25;
  state.probeBeamCharge += (chargeTarget - state.probeBeamCharge) * blend;

  // Advance vertical & horizontal packet shuttles in-place
  const speedGain = spec.packetSpeedMultiplier * (0.85 + rpsNorm * 0.65);
  const packets = state.packets;
  for (let i = 0; i < PACKET_POOL_COUNT; i++) {
    const o = i * PACKET_STRIDE;
    let p = packets[o] + dt * packets[o + 1] * speedGain;
    if (p >= 1) p -= Math.floor(p);
    packets[o] = p;
  }

  // Advance Load Probe -> 5-Tier Stack live benchmark packet conduits in-place
  const probePackets = state.probePackets;
  const probeRate = 0.72 + state.burstWeight * 1.35 + rpsNorm * 0.45;
  for (let i = 0; i < PROBE_PACKET_COUNT; i++) {
    const o = i * PROBE_PACKET_STRIDE;
    let p = probePackets[o] + dt * probePackets[o + 1] * probeRate;
    if (p >= 1) p -= Math.floor(p);
    probePackets[o] = p;
  }

  // Advance 50K RPS surge darts striking the hexagonal protective shield
  const surgeDarts = state.surgeDarts;
  const surgeRate = 0.45 + state.burstWeight * 1.15;
  for (let i = 0; i < SURGE_DART_COUNT; i++) {
    const o = i * SURGE_STRIDE;
    let p = surgeDarts[o] + dt * surgeDarts[o + 2] * surgeRate;
    if (p >= 1) {
      p -= Math.floor(p);
      surgeDarts[o + 3] = 1.0;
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
