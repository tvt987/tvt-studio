import {
  getChoreographyPhaseSpec,
  HERO_CHOREOGRAPHY_PHASES,
  LOCK_PULSE_COUNT,
  LOCK_PULSE_STRIDE,
  PACKET_POOL_COUNT,
  PACKET_STRIDE,
  PROBE_PACKET_COUNT,
  PROBE_PACKET_STRIDE,
  SURGE_DART_COUNT,
  SURGE_STRIDE,
  type HeroActorId,
  type HeroChoreographyPhaseId,
  type LivingWorldDirectorState,
} from '../engines/heroLivingWorld';
import type { StackLightingMode, StackTierIndex } from '../engines/stackBlueprint3d';
import type { Locale } from '../engines/types';

/**
 * Projected 3D anchor layout (stride = 3: [cssX, cssY, visible01]):
 * 0..4 => Tier 1..Tier 5 centers
 * 5    => Pedestal base center
 * 6    => Crown gyroscope top center
 * 7    => Tier 3 left flank edge
 * 8    => Tier 3 right flank edge
 */
export const PROJECTED_ANCHOR_COUNT = 9;
export const PROJECTED_ANCHOR_STRIDE = 3;

export interface StageFrameSync {
  dt: number;
  elapsed: number;
  explodeFactor: number;
  cssW: number;
  cssH: number;
  projectedAnchors: Float32Array;
  lightingMode: StackLightingMode;
  selectedTier: StackTierIndex;
  targetRps: number;
  isReduced: boolean;
  isSwiftShader: boolean;
}

export interface OverlayRenderOptions {
  locale: Locale;
  hoveredActor: HeroActorId | null;
  inspectedActor: HeroActorId | null;
  inspectedTier: StackTierIndex | null;
}

interface ActorHitBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function drawHexagonPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    const vx = cx + Math.cos(a) * r;
    const vy = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function quadBezier(p0: number, p1: number, p2: number, t: number): number {
  const mt = 1 - t;
  return mt * mt * p0 + 2 * mt * t * p1 + t * t * p2;
}

const XRAY_TIER_LABELS: readonly string[] = [
  'T1 EDGE',
  'T2 GATEWAY',
  'T3 .NET/AI',
  'T4 REDIS',
  'T5 LEDGER',
];

export class LivingWorldOverlayRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private lastW = 0;
  private lastH = 0;
  private lastDpr = 1;
  private disposed = false;

  // Pre-allocated hitboxes & emitter anchor scratchpads (ZERO per-frame allocations!)
  private readonly auditorBox: ActorHitBox = { x: 0, y: 0, w: 0, h: 0 };
  private readonly probeBox: ActorHitBox = { x: 0, y: 0, w: 0, h: 0 };
  private readonly tierX = new Float32Array(5);
  private readonly tierY = new Float32Array(5);
  private readonly auditorEmitterOut = new Float32Array(2);
  private readonly probeEmitterOut = new Float32Array(2);

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      throw new Error('2D overlay context unavailable');
    }
    this.ctx = ctx;
  }

  public pickActorAtLocalPoint(localX: number, localY: number): HeroActorId | null {
    if (this.disposed) return null;
    const a = this.auditorBox;
    if (a.w > 0 && localX >= a.x && localX <= a.x + a.w && localY >= a.y && localY <= a.y + a.h) {
      return 'optical-auditor';
    }
    const p = this.probeBox;
    if (p.w > 0 && localX >= p.x && localX <= p.x + p.w && localY >= p.y && localY <= p.y + p.h) {
      return 'load-probe';
    }
    return null;
  }

  private ensureSize(cssW: number, cssH: number, isSwiftShader: boolean): void {
    const targetDpr = isSwiftShader ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.max(300, Math.round(cssW));
    const h = Math.max(240, Math.round(cssH));
    if (w === this.lastW && h === this.lastH && targetDpr === this.lastDpr) return;
    this.lastW = w;
    this.lastH = h;
    this.lastDpr = targetDpr;
    this.canvas.width = Math.round(w * targetDpr);
    this.canvas.height = Math.round(h * targetDpr);
  }

  public render(
    sync: StageFrameSync,
    director: LivingWorldDirectorState,
    opts: OverlayRenderOptions
  ): void {
    if (this.disposed) return;
    const { cssW, cssH, projectedAnchors, lightingMode, selectedTier, explodeFactor, isSwiftShader } =
      sync;
    this.ensureSize(cssW, cssH, isSwiftShader);

    const ctx = this.ctx;
    const dpr = this.lastDpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // Unpack projected 3D tier coordinates with safe fallback defaults
    const centerFallbackX = cssW * 0.5;
    for (let i = 0; i < 5; i++) {
      const o = i * PROJECTED_ANCHOR_STRIDE;
      const valid = projectedAnchors[o + 2] > 0.5;
      this.tierX[i] = valid ? projectedAnchors[o] : centerFallbackX;
      this.tierY[i] = valid ? projectedAnchors[o + 1] : cssH * (0.24 + i * 0.12);
    }
    const crownValid = projectedAnchors[6 * PROJECTED_ANCHOR_STRIDE + 2] > 0.5;
    const crownX = crownValid ? projectedAnchors[6 * PROJECTED_ANCHOR_STRIDE] : this.tierX[0];
    const crownY = crownValid ? projectedAnchors[6 * PROJECTED_ANCHOR_STRIDE + 1] : this.tierY[0] - 42;

    const leftEdgeValid = projectedAnchors[7 * PROJECTED_ANCHOR_STRIDE + 2] > 0.5;
    const rightEdgeValid = projectedAnchors[8 * PROJECTED_ANCHOR_STRIDE + 2] > 0.5;
    const rawHalfW =
      leftEdgeValid && rightEdgeValid
        ? Math.abs(projectedAnchors[8 * PROJECTED_ANCHOR_STRIDE] - projectedAnchors[7 * PROJECTED_ANCHOR_STRIDE]) *
          0.5
        : Math.min(cssW * 0.21, 165);
    const stackHalfW = Math.max(78, Math.min(cssW * 0.28, rawHalfW));

    const isDaylight = lightingMode === 'daylight';
    const isCompact = cssW < 560;
    const phaseSpec = getChoreographyPhaseSpec(director.phase);

    // Compute balanced flanking coordinates for both interactive architectural machines
    const scale = isCompact
      ? Math.max(0.56, Math.min(0.68, cssW / 600))
      : Math.max(0.84, Math.min(1.12, cssH / 480));

    const deckY = isCompact ? cssH * 0.85 : cssH * 0.868;
    const auditorX = isCompact ? cssW * 0.145 : Math.max(92, Math.min(cssW * 0.134, 140));
    const probeX = isCompact ? cssW * 0.855 : Math.min(cssW - 92, Math.max(cssW * 0.866, cssW - 140));

    // Smoothly track active tier (or X-Ray sweeping tier height during cutaway!)
    const activeTierY = lerp(this.tierY[4], this.tierY[0], director.auditorAimElevation);
    const beamTargetX = this.tierX[selectedTier] - stackHalfW * 0.54;
    const beamTargetY = lerp(this.tierY[selectedTier], activeTierY, 0.72);

    // 1. Luminous Request-Packet Shuttles & Distributed Lock Pulses around 5-tier stack
    this.drawDistributedLockPulses(ctx, director, stackHalfW, isDaylight);
    this.drawRequestPacketShuttles(ctx, director, stackHalfW, selectedTier, isDaylight);

    // 2. Phase-Specific Spectacles synchronized 1:1 with the 3D monolith
    if (director.xrayWeight > 0.03 || explodeFactor > 0.08) {
      this.drawCutawayXrayCalipers(
        ctx,
        director,
        Math.max(director.xrayWeight, explodeFactor),
        stackHalfW,
        probeX - 72 * scale,
        isCompact,
        isDaylight
      );
    }
    if (director.slaWeight > 0.03) {
      this.drawSlaVerifiedHalo(ctx, director, crownX, crownY, stackHalfW, isDaylight, opts.locale);
    }

    // 3. Left Interactive Machine: Articulated Laser Architecture-Auditor Robotic Arm
    const auditorHighlighted =
      opts.hoveredActor === 'optical-auditor' || opts.inspectedActor === 'optical-auditor';
    this.drawOpticalAuditorRig(
      ctx,
      auditorX,
      deckY,
      scale,
      director,
      isDaylight,
      auditorHighlighted,
      beamTargetX,
      beamTargetY,
      this.auditorEmitterOut
    );

    // Project volumetric laser scan cone + traveling diagnostic pulse rings from optical lens to tier
    this.drawVolumetricAuditBeam(
      ctx,
      this.auditorEmitterOut[0],
      this.auditorEmitterOut[1],
      beamTargetX,
      beamTargetY,
      phaseSpec.accentHex,
      director,
      scale,
      isDaylight
    );

    // 4. Right Interactive Machine: Autonomous 50K RPS Load Probe & Hexagonal SLA Shield Emitter
    const probeHighlighted =
      opts.hoveredActor === 'load-probe' || opts.inspectedActor === 'load-probe';
    this.drawLoadProbeDrone(
      ctx,
      probeX,
      deckY,
      scale,
      director,
      isDaylight,
      probeHighlighted,
      this.probeEmitterOut
    );

    // Live cyan/amber/emerald energy conduits + fired 50K RPS load packets from probe into 5-tier stack
    this.drawProbeLoadConduits(
      ctx,
      this.probeEmitterOut[0],
      this.probeEmitterOut[1],
      stackHalfW,
      selectedTier,
      director,
      isDaylight
    );

    // Hexagonal Protective SLA Shield snapped around the core by the Load Probe during surge / SLA lock
    if (director.burstWeight > 0.03 || director.probeShieldDeploy > 0.22) {
      this.drawHexagonalSlaShield(
        ctx,
        director,
        stackHalfW,
        this.probeEmitterOut[0],
        this.probeEmitterOut[1],
        isDaylight
      );
    }

    // 5. Crisp Floating Technical Telemetry Callouts (clamped strictly inside safe frame!)
    if (!isCompact || cssW >= 370) {
      const badgeW = isCompact ? 124 : 172;
      const badgeH = isCompact ? 34 : 40;
      const auditorBadgeX = Math.max(10, Math.min(auditorX - badgeW * 0.42, cssW * 0.34 - badgeW));
      const auditorBadgeY = Math.max(56, deckY - 172 * scale - badgeH);
      this.drawMachineCalloutBadge(
        ctx,
        auditorBadgeX,
        auditorBadgeY,
        badgeW,
        badgeH,
        phaseSpec.auditorBadgeTitle[opts.locale],
        phaseSpec.auditorBadgeMetric[opts.locale],
        phaseSpec.accentHex,
        isCompact,
        auditorHighlighted
      );

      const probeBadgeX = Math.min(cssW - badgeW - 10, Math.max(cssW * 0.66, probeX - badgeW * 0.56));
      const probeBadgeY = Math.max(56, deckY - 172 * scale - badgeH);
      this.drawMachineCalloutBadge(
        ctx,
        probeBadgeX,
        probeBadgeY,
        badgeW,
        badgeH,
        phaseSpec.probeBadgeTitle[opts.locale],
        phaseSpec.probeBadgeMetric[opts.locale],
        director.slaWeight > 0.35
          ? '#10e898'
          : director.burstWeight > 0.35
            ? '#ff6d18'
            : phaseSpec.secondaryHex,
        isCompact,
        probeHighlighted
      );
    }

    // Update generous interactive click-to-inspect hitboxes covering each machine & its pedestal/badge
    const leftHitW = 132 * scale;
    const leftHitH = 204 * scale;
    this.auditorBox.x = Math.max(4, auditorX - 58 * scale);
    this.auditorBox.y = Math.max(52, deckY - leftHitH + 16 * scale);
    this.auditorBox.w = leftHitW;
    this.auditorBox.h = leftHitH;

    const rightHitW = 132 * scale;
    const rightHitH = 204 * scale;
    this.probeBox.x = Math.min(cssW - rightHitW - 4, probeX - rightHitW * 0.5);
    this.probeBox.y = Math.max(52, deckY - rightHitH + 16 * scale);
    this.probeBox.w = rightHitW;
    this.probeBox.h = rightHitH;
  }

  private drawRequestPacketShuttles(
    ctx: CanvasRenderingContext2D,
    director: LivingWorldDirectorState,
    stackHalfW: number,
    selectedTier: StackTierIndex,
    isDaylight: boolean
  ): void {
    const packets = director.packets;
    const topX = this.tierX[0];
    const topY = this.tierY[0];
    const botX = this.tierX[4];
    const botY = this.tierY[4];

    ctx.save();
    for (let i = 0; i < PACKET_POOL_COUNT; i++) {
      const o = i * PACKET_STRIDE;
      const progress = packets[o];
      const laneOffset = packets[o + 2];
      const dir = packets[o + 3];
      const kind = packets[o + 4];

      const t = dir > 0 ? progress : 1 - progress;
      const trailSpan = 0.108 + director.burstWeight * 0.045;
      const tPrev =
        dir > 0 ? Math.max(0, progress - trailSpan) : Math.min(1, 1 - progress + trailSpan);

      const bow = Math.sin(t * Math.PI);
      const bowPrev = Math.sin(tPrev * Math.PI);
      const lateralScale = stackHalfW * (0.8 + director.xrayWeight * 0.16);

      const x = lerp(topX, botX, t) + laneOffset * lateralScale * (0.62 + bow * 0.42);
      const y = lerp(topY, botY, t);
      const xPrev = lerp(topX, botX, tPrev) + laneOffset * lateralScale * (0.62 + bowPrev * 0.42);
      const yPrev = lerp(topY, botY, tPrev);

      const edgeFade = Math.sin(progress * Math.PI);
      if (edgeFade < 0.05) continue;

      let strokeCol = '#22d3ee';
      let haloRgb = '34, 211, 238';
      let coreCol = '#e0faff';
      if (director.burstWeight > 0.45 && kind !== 2) {
        strokeCol = '#ff6d18';
        haloRgb = '255, 109, 24';
        coreCol = '#fff3d6';
      } else if (director.slaWeight > 0.45 || kind === 2) {
        strokeCol = '#10e898';
        haloRgb = '16, 232, 152';
        coreCol = '#e6fff5';
      } else if (kind === 1) {
        strokeCol = '#ff8a3d';
        haloRgb = '255, 138, 61';
        coreCol = '#fff1df';
      }

      const alphaBase = (isDaylight ? 0.72 : 0.94) * edgeFade;

      const grad = ctx.createLinearGradient(xPrev, yPrev, x, y);
      grad.addColorStop(0, `rgba(${haloRgb}, 0)`);
      grad.addColorStop(0.55, `rgba(${haloRgb}, 0.48)`);
      grad.addColorStop(1, strokeCol);
      ctx.globalAlpha = alphaBase * 0.92;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.5 + director.burstWeight * 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xPrev, yPrev);
      ctx.lineTo(x, y);
      ctx.stroke();

      ctx.globalAlpha = alphaBase * 0.34;
      ctx.fillStyle = strokeCol;
      ctx.beginPath();
      ctx.arc(x, y, 7.6 + director.burstWeight * 2.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alphaBase;
      ctx.fillStyle = strokeCol;
      ctx.beginPath();
      ctx.arc(x, y, 3.6 + director.burstWeight * 0.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = coreCol;
      ctx.beginPath();
      ctx.arc(x, y, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    const selX = this.tierX[selectedTier];
    const selY = this.tierY[selectedTier];
    const busSpan = stackHalfW * 0.86;
    const hProg = (director.elapsed * (0.78 + director.burstWeight * 0.85)) % 1;
    const hx = selX - busSpan + hProg * busSpan * 2;
    const hTail = Math.max(selX - busSpan, hx - 46);
    const hFade = Math.sin(hProg * Math.PI);
    if (hFade > 0.08) {
      const hCol =
        director.burstWeight > 0.45
          ? '#fbbf24'
          : director.slaWeight > 0.45
            ? '#10e898'
            : '#22d3ee';
      ctx.globalAlpha = hFade * (isDaylight ? 0.65 : 0.88);
      ctx.strokeStyle = hCol;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(hTail, selY);
      ctx.lineTo(hx, selY);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(hx, selY, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawDistributedLockPulses(
    ctx: CanvasRenderingContext2D,
    director: LivingWorldDirectorState,
    stackHalfW: number,
    isDaylight: boolean
  ): void {
    const pulses = director.lockPulses;
    ctx.save();
    for (let i = 0; i < LOCK_PULSE_COUNT; i++) {
      const o = i * LOCK_PULSE_STRIDE;
      const p = pulses[o];
      const tierIdx = pulses[o + 1] | 0;
      const cx = this.tierX[tierIdx];
      const cy = this.tierY[tierIdx];
      const rx = stackHalfW * (0.58 + p * 0.72);
      const ry = rx * 0.28;
      const fade = (1 - p) * Math.min(1, p * 5);
      const boost = 0.42 + director.burstWeight * 0.45 + director.slaWeight * 0.48;
      ctx.globalAlpha = fade * boost * (isDaylight ? 0.55 : 0.78);
      ctx.strokeStyle = tierIdx === 3 ? '#10e898' : '#22d3ee';
      ctx.lineWidth = 1.6 + (1 - p) * 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Protective Hexagonal SLA Shield snapped around the 5-tier Quantum Core by the Right Load Probe.
   * Full golden-amber hexagonal geodesic dome + deflected 50K RPS surge darts in `rps-burst`,
   * plus a calm emerald harmonic perimeter lattice during `sla-verified`.
   */
  private drawHexagonalSlaShield(
    ctx: CanvasRenderingContext2D,
    director: LivingWorldDirectorState,
    stackHalfW: number,
    probeEmitterX: number,
    probeEmitterY: number,
    isDaylight: boolean
  ): void {
    const burstW = director.burstWeight;
    const slaW = director.slaWeight;
    const deployW = Math.max(burstW, slaW * 0.78, director.probeShieldDeploy * 0.85);
    if (deployW < 0.04) return;

    const cx = this.tierX[2];
    const cy = this.tierY[2] - 10;
    const rx = stackHalfW * (1.28 + burstW * 0.08);
    const ry = Math.max(132, Math.abs(this.tierY[4] - this.tierY[0]) * 0.8);

    const isBurstPrimary = burstW >= slaW * 0.65;
    const primaryStroke = isBurstPrimary ? '#ff8a3d' : '#10e898';
    const secondaryStroke = isBurstPrimary ? '#fbbf24' : '#22d3ee';
    const rgbFill = isBurstPrimary ? '255, 109, 24' : '16, 232, 152';

    ctx.save();

    // 1. Shield Emitter Tether Beam linking Right Load Probe directly to the outer shield rim
    const tetherAngle = -0.18;
    const anchorX = cx + Math.cos(tetherAngle) * rx;
    const anchorY = cy + Math.sin(tetherAngle) * ry;
    const tetherGrad = ctx.createLinearGradient(probeEmitterX, probeEmitterY, anchorX, anchorY);
    tetherGrad.addColorStop(0, secondaryStroke);
    tetherGrad.addColorStop(0.5, primaryStroke);
    tetherGrad.addColorStop(1, `rgba(${rgbFill}, 0.9)`);
    ctx.globalAlpha = deployW * (isDaylight ? 0.65 : 0.86);
    ctx.strokeStyle = tetherGrad;
    ctx.lineWidth = 2.0 + burstW * 1.4;
    ctx.beginPath();
    ctx.moveTo(probeEmitterX, probeEmitterY);
    ctx.lineTo(anchorX, anchorY);
    ctx.stroke();

    // Rim anchor flare node where probe snaps the shield open
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(anchorX, anchorY, 3.0 + burstW * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = secondaryStroke;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(anchorX, anchorY, 8.0 + Math.sin(director.elapsed * 6.5) * 2.0, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Clipped Honeycomb Hexagonal Geodesic Lattice inside the protective dome
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.02, Math.PI * 1.98);
    ctx.lineTo(cx + rx * 0.92, cy + ry * 0.14);
    ctx.ellipse(cx, cy, rx * 0.86, ry * 0.86, 0, Math.PI * 1.98, Math.PI * 1.02, true);
    ctx.closePath();
    ctx.clip();

    const hexR = Math.max(12, Math.min(18, stackHalfW * 0.11));
    const dx = hexR * Math.sqrt(3);
    const dy = hexR * 1.5;
    const minRow = Math.floor((cy - ry - hexR) / dy);
    const maxRow = Math.ceil((cy + ry * 0.25) / dy);
    const minCol = Math.floor((cx - rx - dx) / dx);
    const maxCol = Math.ceil((cx + rx + dx) / dx);

    ctx.strokeStyle = isBurstPrimary
      ? `rgba(251, 191, 36, ${(isDaylight ? 0.36 : 0.48) * deployW})`
      : `rgba(16, 232, 152, ${(isDaylight ? 0.28 : 0.38) * deployW})`;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    for (let row = minRow; row <= maxRow; row++) {
      const hy = row * dy;
      const xShift = (row & 1) !== 0 ? dx * 0.5 : 0;
      for (let col = minCol; col <= maxCol; col++) {
        const hx = col * dx + xShift;
        const norm = ((hx - cx) * (hx - cx)) / (rx * rx) + ((hy - cy) * (hy - cy)) / (ry * ry);
        if (norm >= 0.55 && norm <= 1.08) {
          drawHexagonPath(ctx, hx, hy, hexR * 0.94);
        }
      }
    }
    ctx.stroke();

    // Subtle glowing hexagonal highlight shimmer wave sweeping across the dome
    const shimmerAng = Math.PI * (1.1 + ((director.elapsed * 0.45) % 0.82));
    const sx = cx + Math.cos(shimmerAng) * rx * 0.93;
    const sy = cy + Math.sin(shimmerAng) * ry * 0.93;
    ctx.fillStyle = `rgba(${rgbFill}, ${0.26 * deployW})`;
    ctx.beginPath();
    drawHexagonPath(ctx, sx, sy, hexR * 1.02);
    ctx.fill();
    ctx.restore();

    // 3. Translucent Curved Protective Shield Dome Shell + Outer Energy Rim
    const domeGrad = ctx.createRadialGradient(cx, cy - ry * 0.25, rx * 0.55, cx, cy, rx * 1.08);
    domeGrad.addColorStop(0, `rgba(${rgbFill}, 0.0)`);
    domeGrad.addColorStop(0.76, `rgba(${rgbFill}, ${(isDaylight ? 0.07 : 0.13) * deployW})`);
    domeGrad.addColorStop(1, `rgba(${rgbFill}, ${(isDaylight ? 0.22 : 0.34) * deployW})`);

    ctx.globalAlpha = 1;
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.04, Math.PI * 1.96);
    ctx.strokeStyle = isBurstPrimary
      ? `rgba(255, 138, 61, ${(isDaylight ? 0.68 : 0.88) * deployW})`
      : `rgba(16, 232, 152, ${(isDaylight ? 0.55 : 0.74) * deployW})`;
    ctx.lineWidth = isBurstPrimary ? 2.2 : 1.7;
    ctx.fill();
    ctx.stroke();

    // Inner dashed harmonic arc
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -director.elapsed * 44;
    ctx.strokeStyle = isBurstPrimary
      ? `rgba(251, 191, 36, ${(isDaylight ? 0.45 : 0.68) * deployW})`
      : `rgba(34, 211, 238, ${(isDaylight ? 0.42 : 0.62) * deployW})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.92, ry * 0.92, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4. Incoming 50K RPS Surge Darts Deflecting Cleanly on the Hexagonal Rim (Burst Phase!)
    if (burstW > 0.04) {
      const darts = director.surgeDarts;
      for (let i = 0; i < SURGE_DART_COUNT; i++) {
        const o = i * SURGE_STRIDE;
        const prog = darts[o];
        const ang = darts[o + 1];
        const flash = darts[o + 3];

        const impactX = cx + Math.cos(ang) * rx;
        const impactY = cy + Math.sin(ang) * ry;
        const startX = cx + Math.cos(ang) * (rx + 62);
        const startY = cy + Math.sin(ang) * (ry + 48);

        const curX = lerp(startX, impactX, prog);
        const curY = lerp(startY, impactY, prog);
        const tailX = lerp(startX, impactX, Math.max(0, prog - 0.22));
        const tailY = lerp(startY, impactY, Math.max(0, prog - 0.22));

        ctx.globalAlpha = burstW * (0.35 + prog * 0.65);
        ctx.strokeStyle = '#ff5722';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(curX, curY);
        ctx.stroke();

        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(curX, curY, 2.2, 0, Math.PI * 2);
        ctx.fill();

        if (flash > 0.04) {
          ctx.globalAlpha = flash * burstW * 0.92;
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          drawHexagonPath(ctx, impactX, impactY, 5 + (1 - flash) * 14);
          ctx.stroke();
        }
      }

      // Shield Status Pill cleanly above dome apex
      const pillW = 186;
      const pillH = 22;
      const pillX = cx - pillW * 0.5;
      const pillY = Math.max(48, cy - ry - 26);
      ctx.globalAlpha = burstW * 0.96;
      drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 11);
      ctx.fillStyle = 'rgba(20, 12, 8, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#ff6d18';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 10px "Cascadia Code", Consolas, ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('HEX SLA SHIELD · 50K RPS', cx, pillY + pillH * 0.5 + 0.5);
    }

    ctx.restore();
  }

  private drawCutawayXrayCalipers(
    ctx: CanvasRenderingContext2D,
    director: LivingWorldDirectorState,
    weight: number,
    stackHalfW: number,
    maxSafeRightX: number,
    isCompact: boolean,
    isDaylight: boolean
  ): void {
    const desiredRailX = this.tierX[2] + stackHalfW + (isCompact ? 10 : 18);
    const railX = isCompact
      ? Math.min(maxSafeRightX, desiredRailX)
      : Math.min(maxSafeRightX - 82, desiredRailX);
    const labels = XRAY_TIER_LABELS;

    ctx.save();
    ctx.globalAlpha = Math.min(1, weight) * (isDaylight ? 0.85 : 0.92);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = -director.elapsed * 18;
    ctx.beginPath();
    ctx.moveTo(railX, this.tierY[0]);
    ctx.lineTo(railX, this.tierY[4]);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 5; i++) {
      const ty = this.tierY[i];
      const tx = this.tierX[i] + stackHalfW * 0.72;
      ctx.strokeStyle = i === 2 ? '#ff8a3d' : '#38bdf8';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(railX + 6, ty);
      ctx.stroke();

      ctx.fillStyle = i === 2 ? '#ff8a3d' : '#22d3ee';
      ctx.beginPath();
      ctx.arc(railX, ty, 3, 0, Math.PI * 2);
      ctx.fill();

      if (!isCompact) {
        const tagX = railX + 10;
        const tagY = ty - 9;
        drawRoundedRectPath(ctx, tagX, tagY, 72, 18, 5);
        ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
        ctx.fill();
        ctx.strokeStyle = i === 2 ? 'rgba(255,138,61,0.75)' : 'rgba(56,189,248,0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 9px "Cascadia Code", Consolas, ui-monospace, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(labels[i], tagX + 6, ty + 0.5);
      }
    }
    ctx.restore();
  }

  private drawSlaVerifiedHalo(
    ctx: CanvasRenderingContext2D,
    director: LivingWorldDirectorState,
    crownX: number,
    crownY: number,
    stackHalfW: number,
    isDaylight: boolean,
    locale: Locale
  ): void {
    const w = director.slaWeight;
    const rx = Math.max(66, stackHalfW * 0.94);
    const ry = rx * 0.24;
    const haloY = Math.max(76, crownY - 6);

    ctx.save();
    ctx.globalAlpha = w * (isDaylight ? 0.85 : 0.96);

    const glow = ctx.createRadialGradient(crownX, haloY, 8, crownX, haloY, rx * 1.15);
    glow.addColorStop(0, 'rgba(16, 232, 152, 0.24)');
    glow.addColorStop(0.65, 'rgba(16, 232, 152, 0.08)');
    glow.addColorStop(1, 'rgba(16, 232, 152, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(crownX, haloY, rx * 1.15, ry * 2.1, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#10e898';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(crownX, haloY, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(16, 232, 152, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = director.elapsed * 26;
    ctx.beginPath();
    ctx.ellipse(crownX, haloY, rx * 0.84, ry * 0.82, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + director.elapsed * 0.55;
      const nx = crownX + Math.cos(a) * rx;
      const ny = haloY + Math.sin(a) * ry;
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#10e898';
      ctx.beginPath();
      ctx.arc(nx, ny, i % 3 === 0 ? 2.8 : 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    const scanProg = (director.elapsed * 0.42) % 1;
    const scanY = lerp(this.tierY[4], this.tierY[0], scanProg);
    const scanFade = Math.sin(scanProg * Math.PI);
    ctx.globalAlpha = w * scanFade * 0.72;
    ctx.strokeStyle = '#10e898';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(this.tierX[2], scanY, stackHalfW * 1.05, stackHalfW * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = w;
    const label = locale === 'vi' ? 'SLA 99.99% · ĐÃ XÁC THỰC' : 'SLA 99.99% · VERIFIED';
    const pw = 162;
    const ph = 22;
    const px = crownX - pw * 0.5;
    const py = Math.max(54, haloY - ry - 26);
    drawRoundedRectPath(ctx, px, py, pw, ph, 11);
    ctx.fillStyle = 'rgba(6, 22, 18, 0.94)';
    ctx.fill();
    ctx.strokeStyle = '#10e898';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.strokeStyle = '#10e898';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(px + 10, py + 11);
    ctx.lineTo(px + 13.5, py + 14.5);
    ctx.lineTo(px + 19.5, py + 8);
    ctx.stroke();

    ctx.fillStyle = '#d1fae5';
    ctx.font = '700 10px "Cascadia Code", Consolas, ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, px + 25, py + ph * 0.5 + 0.5);
    ctx.restore();
  }

  /**
   * LEFT INTERACTIVE MACHINE:
   * Articulated Laser Architecture-Auditor Robotic Arm / Optical Scanner Rig.
   * Obsidian-and-amber multi-jointed gantry mounted on a glowing telemetry pedestal,
   * aiming a volumetric optical scan beam directly at whichever tier (T1..T5) is active.
   */
  private drawOpticalAuditorRig(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    director: LivingWorldDirectorState,
    isDaylight: boolean,
    highlighted: boolean,
    targetX: number,
    targetY: number,
    emitterOut: Float32Array
  ): void {
    const s = scale;
    const phaseSpec = getChoreographyPhaseSpec(director.phase);
    const accentHex = phaseSpec.accentHex;
    const amberHex = '#ff6d18';
    const elev = director.auditorAimElevation; // 0 (bottom T5) .. 1 (top T1)
    const yawShift = director.auditorTurretYaw * 3.5 * s;
    const pulse = director.auditorServoPulse;

    ctx.save();

    // 1. Studio Ground Contact Shadow & Telemetry Base Halo
    const shadowGrad = ctx.createRadialGradient(x, y + 6 * s, 6 * s, x, y + 6 * s, 58 * s);
    shadowGrad.addColorStop(0, isDaylight ? 'rgba(15, 23, 42, 0.30)' : 'rgba(2, 6, 14, 0.90)');
    shadowGrad.addColorStop(1, 'rgba(2, 6, 14, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(x, y + 6 * s, 58 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Machined Obsidian Circular Sub-Deck Pad
    const deckGrad = ctx.createLinearGradient(x - 46 * s, y - 6 * s, x + 46 * s, y + 10 * s);
    deckGrad.addColorStop(0, '#1e293d');
    deckGrad.addColorStop(0.5, '#0b111e');
    deckGrad.addColorStop(1, '#24324a');
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.ellipse(x, y + 2 * s, 46 * s, 12.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = highlighted ? accentHex : 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = (highlighted ? 2.0 : 1.2) * s;
    ctx.stroke();

    // Glowing Recessed Pedestal Perimeter Telemetry Ring
    ctx.strokeStyle = amberHex;
    ctx.globalAlpha = highlighted ? 0.95 : 0.48 + pulse * 0.26;
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.ellipse(x, y + 0.5 * s, 37 * s, 9.2 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Rotating Interactive Hover/Inspect Target Reticle
    if (highlighted) {
      ctx.save();
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 1.5 * s;
      ctx.setLineDash([6 * s, 4 * s]);
      ctx.lineDashOffset = -director.elapsed * 26;
      ctx.beginPath();
      ctx.ellipse(x, y + 2 * s, 53 * s, 15.5 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 2. Heavy Beveled Obsidian Telemetry Pedestal Plinth (y -> y - 40*s)
    const plinthGrad = ctx.createLinearGradient(x - 30 * s, y - 38 * s, x + 30 * s, y);
    plinthGrad.addColorStop(0, '#27344d');
    plinthGrad.addColorStop(0.45, '#111929');
    plinthGrad.addColorStop(0.85, '#0a101d');
    plinthGrad.addColorStop(1, '#1d293e');

    ctx.fillStyle = plinthGrad;
    ctx.beginPath();
    ctx.moveTo(x - 31 * s, y + 1 * s);
    ctx.lineTo(x + 31 * s, y + 1 * s);
    ctx.lineTo(x + 24 * s, y - 36 * s);
    ctx.lineTo(x - 24 * s, y - 36 * s);
    ctx.closePath();
    ctx.fill();

    // Dual-tone studio rim edges (cool cyan left, warm molten amber right facing monument)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(x - 31 * s, y + 1 * s);
    ctx.lineTo(x - 24 * s, y - 36 * s);
    ctx.lineTo(x, y - 36 * s);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 138, 61, 0.65)';
    ctx.beginPath();
    ctx.moveTo(x, y - 36 * s);
    ctx.lineTo(x + 24 * s, y - 36 * s);
    ctx.lineTo(x + 31 * s, y + 1 * s);
    ctx.stroke();

    // Miniature Live Telemetry Oscilloscope Bezel Embedded in Pedestal Front Face
    drawRoundedRectPath(ctx, x - 18 * s, y - 27 * s, 36 * s, 17 * s, 3 * s);
    ctx.fillStyle = '#060b14';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 109, 24, 0.55)';
    ctx.lineWidth = 1.0 * s;
    ctx.stroke();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 1.25 * s;
    ctx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const wx = x - 14 * s + k * 3.5 * s;
      const amp = 2.6 + director.burstWeight * 2.2;
      const wy = y - 18.5 * s + Math.sin(director.elapsed * 5.2 + k * 0.95) * amp * s;
      if (k === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();

    // 3 Tiny Status Micro-Diodes on Pedestal Lower Trim
    for (let d = 0; d < 3; d++) {
      const dx = x - 10 * s + d * 10 * s;
      const dy = y - 5.5 * s;
      ctx.fillStyle = d === 0 ? '#10e898' : d === 1 ? amberHex : accentHex;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Rotating Azimuth Turret Collar + Brushed Titanium Bearing Ring
    const turretY = y - 48 * s;
    const collarGrad = ctx.createLinearGradient(x - 19 * s, turretY, x + 19 * s, turretY);
    collarGrad.addColorStop(0, '#334155');
    collarGrad.addColorStop(0.35, '#0f172a');
    collarGrad.addColorStop(0.75, '#475569');
    collarGrad.addColorStop(1, '#1e293b');
    drawRoundedRectPath(ctx, x - 19 * s + yawShift * 0.25, y - 49 * s, 38 * s, 13 * s, 3.5 * s);
    ctx.fillStyle = collarGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.30)';
    ctx.lineWidth = 1.0 * s;
    ctx.stroke();

    // Amber Azimuth Servo Band
    ctx.fillStyle = amberHex;
    ctx.globalAlpha = 0.78 + pulse * 0.22;
    ctx.fillRect(x - 16 * s + yawShift * 0.25, y - 43.5 * s, 32 * s, 2.2 * s);
    ctx.globalAlpha = 1;

    // 4. Articulated 2-Link Robotic Gantry Arm Kinematics
    const shoulderX = x + yawShift * 0.4;
    const shoulderY = y - 54 * s;

    // Lower boom sweeps back-left and pitches smoothly with target tier elevation
    const lowerAngle = lerp(-2.14, -1.78, elev) + Math.sin(director.elapsed * 1.4) * 0.015;
    const lowerLen = 58 * s;
    const elbowX = shoulderX + Math.cos(lowerAngle) * lowerLen;
    const elbowY = shoulderY + Math.sin(lowerAngle) * lowerLen;

    // Upper cantilevered forearm extends forward-right toward the monolith at target elevation
    const upperAngle = lerp(0.16, -0.46, elev) + Math.cos(director.elapsed * 1.8) * 0.018;
    const upperLen = 52 * s;
    const wristX = elbowX + Math.cos(upperAngle) * upperLen;
    const wristY = elbowY + Math.sin(upperAngle) * upperLen;

    // 4a. Twin Hydraulic Actuator Piston connecting Pedestal Front Lug -> Lower Boom Midpoint
    const lugX = x + 15 * s;
    const lugY = y - 42 * s;
    const attachX = lerp(shoulderX, elbowX, 0.56);
    const attachY = lerp(shoulderY, elbowY, 0.56);
    const midPistX = lerp(lugX, attachX, 0.52);
    const midPistY = lerp(lugY, attachY, 0.52);

    // Outer Hydraulic Cylinder Barrel
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 5.4 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lugX, lugY);
    ctx.lineTo(midPistX, midPistY);
    ctx.stroke();

    // Polished Chrome Piston Rod
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(midPistX, midPistY);
    ctx.lineTo(attachX, attachY);
    ctx.stroke();

    // 4b. Braided Fiber-Optic Conduit Loop around Elbow
    ctx.strokeStyle = 'rgba(255, 138, 61, 0.65)';
    ctx.lineWidth = 2.0 * s;
    ctx.beginPath();
    ctx.moveTo(shoulderX - 6 * s, shoulderY - 2 * s);
    ctx.quadraticCurveTo(elbowX - 18 * s, elbowY - 8 * s, lerp(elbowX, wristX, 0.35), lerp(elbowY, wristY, 0.35) - 6 * s);
    ctx.stroke();

    // 4c. Lower Tapered Obsidian-Titanium Boom Arm
    this.drawMachinedArmSegment(
      ctx,
      shoulderX,
      shoulderY,
      elbowX,
      elbowY,
      9.2 * s,
      6.8 * s,
      amberHex,
      s
    );

    // 4d. Shoulder Servo Drum
    this.drawServoJointDrum(ctx, shoulderX, shoulderY, 11.5 * s, amberHex, director.elapsed, s);

    // 4e. Upper Cantilevered Carbon-Obsidian Forearm Boom
    this.drawMachinedArmSegment(
      ctx,
      elbowX,
      elbowY,
      wristX,
      wristY,
      7.2 * s,
      5.0 * s,
      accentHex,
      s
    );

    // 4f. Rotary Elbow Servo Drum (with encoder LED arc + hex center bolt)
    this.drawServoJointDrum(ctx, elbowX, elbowY, 10.6 * s, accentHex, -director.elapsed * 1.4, s);

    // 5. Articulated Optical Laser Scanner Head aimed directly at Active Tier (T1..T5)
    const rawAim = Math.atan2(targetY - wristY, targetX - wristX);
    const aimAngle = clamp(rawAim, -1.05, 0.92);

    ctx.save();
    ctx.translate(wristX, wristY);
    ctx.rotate(aimAngle);

    // Wrist Gimbal Knuckle
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, 0, 6.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.1 * s;
    ctx.stroke();

    // Trapezoidal Aerospace Optical Scanner Chassis
    const headGrad = ctx.createLinearGradient(-4 * s, -12 * s, 26 * s, 12 * s);
    headGrad.addColorStop(0, '#2a3852');
    headGrad.addColorStop(0.5, '#111a2c');
    headGrad.addColorStop(1, '#1e2c44');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.moveTo(-4 * s, -9.5 * s);
    ctx.lineTo(20 * s, -11.5 * s);
    ctx.lineTo(28 * s, -7.2 * s);
    ctx.lineTo(28 * s, 7.2 * s);
    ctx.lineTo(20 * s, 10.8 * s);
    ctx.lineTo(-4 * s, 8.8 * s);
    ctx.closePath();
    ctx.fill();

    // Crisp Titanium Upper Chamfer + Warm Copper Side Trim
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = 1.15 * s;
    ctx.beginPath();
    ctx.moveTo(-4 * s, -9.5 * s);
    ctx.lineTo(20 * s, -11.5 * s);
    ctx.lineTo(28 * s, -7.2 * s);
    ctx.stroke();

    ctx.fillStyle = amberHex;
    ctx.fillRect(3 * s, -4.5 * s, 14 * s, 2.1 * s);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.85)';
    ctx.fillRect(5 * s, 2.2 * s, 11 * s, 1.8 * s);

    // Top-Mounted LiDAR Rangefinder Pod
    drawRoundedRectPath(ctx, 2 * s, -16.5 * s, 15 * s, 5.5 * s, 2 * s);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 0.9 * s;
    ctx.stroke();
    ctx.fillStyle = pulse > 0.35 ? '#10e898' : '#22d3ee';
    ctx.beginPath();
    ctx.arc(14 * s, -13.7 * s, 1.6 * s, 0, Math.PI * 2);
    ctx.fill();

    // Front Multi-Element Sapphire Optical Emitter Barrel & Glowing Lens
    drawRoundedRectPath(ctx, 27 * s, -6.4 * s, 7.5 * s, 12.8 * s, 2.2 * s);
    ctx.fillStyle = '#475569';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 0.9 * s;
    ctx.stroke();

    // Glowing Recessed Optical Lens Aperture
    const lensGlow = ctx.createRadialGradient(34.5 * s, 0, 0.8 * s, 34.5 * s, 0, 10.5 * s);
    lensGlow.addColorStop(0, '#ffffff');
    lensGlow.addColorStop(0.35, accentHex);
    lensGlow.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = lensGlow;
    ctx.beginPath();
    ctx.arc(34.5 * s, 0, 10.5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(34.2 * s, 0, 2.2 * s, 4.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore(); // end optical scanner head
    ctx.restore(); // end rig

    // Export exact world-space emitter aperture coordinates for the volumetric laser beam
    emitterOut[0] = wristX + Math.cos(aimAngle) * 35.5 * s;
    emitterOut[1] = wristY + Math.sin(aimAngle) * 35.5 * s;
  }

  private drawMachinedArmSegment(
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    r0: number,
    r1: number,
    accentHex: string,
    s: number
  ): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    const grad = ctx.createLinearGradient(x0 + nx * r0, y0 + ny * r0, x0 - nx * r0, y0 - ny * r0);
    grad.addColorStop(0, '#334155');
    grad.addColorStop(0.45, '#111a2c');
    grad.addColorStop(1, '#1e2b42');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x0 + nx * r0, y0 + ny * r0);
    ctx.lineTo(x1 + nx * r1, y1 + ny * r1);
    ctx.lineTo(x1 - nx * r1, y1 - ny * r1);
    ctx.lineTo(x0 - nx * r0, y0 - ny * r0);
    ctx.closePath();
    ctx.fill();

    // Precision metallic bevel edge highlights
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.36)';
    ctx.lineWidth = 1.15 * s;
    ctx.beginPath();
    ctx.moveTo(x0 + nx * r0, y0 + ny * r0);
    ctx.lineTo(x1 + nx * r1, y1 + ny * r1);
    ctx.stroke();

    // Recessed glowing optical power channel down arm centerline
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.moveTo(lerp(x0, x1, 0.16), lerp(y0, y1, 0.16));
    ctx.lineTo(lerp(x0, x1, 0.84), lerp(y0, y1, 0.84));
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  private drawServoJointDrum(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    accentHex: string,
    spinPhase: number,
    s: number
  ): void {
    const drumGrad = ctx.createRadialGradient(
      cx - radius * 0.25,
      cy - radius * 0.25,
      radius * 0.1,
      cx,
      cy,
      radius
    );
    drumGrad.addColorStop(0, '#64748b');
    drumGrad.addColorStop(0.5, '#1e293b');
    drumGrad.addColorStop(1, '#090f1d');

    ctx.fillStyle = drumGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
    ctx.lineWidth = 1.1 * s;
    ctx.stroke();

    // Recessed dark rotary bearing cavity
    ctx.fillStyle = '#090e1a';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.64, 0, Math.PI * 2);
    ctx.fill();

    // Glowing Servo Encoder Telemetry Arc
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2.0 * s;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.78, spinPhase, spinPhase + Math.PI * 1.15);
    ctx.stroke();

    // Precision Hex Titanium Center Bolt
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    drawHexagonPath(ctx, cx, cy, radius * 0.34);
    ctx.fill();
  }

  /**
   * Volumetric Optical Laser Scan Beam + Traveling Diagnostic Pulse Rings
   * projecting cleanly from the Left Optical Auditor lens onto the active 3D tier!
   */
  private drawVolumetricAuditBeam(
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    accentHex: string,
    director: LivingWorldDirectorState,
    scale: number,
    isDaylight: boolean
  ): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const angle = Math.atan2(dy, dx);
    const nx = -dy / len;
    const ny = dx / len;
    const s = scale;

    const rStart = 3.2 * s;
    const rEnd = (16 + director.xrayWeight * 12 + director.burstWeight * 6) * s;

    ctx.save();

    // 1. Translucent Volumetric Laser Cone
    const coneGrad = ctx.createLinearGradient(x0, y0, x1, y1);
    coneGrad.addColorStop(0, accentHex);
    coneGrad.addColorStop(0.55, 'rgba(34, 211, 238, 0.16)');
    coneGrad.addColorStop(1, 'rgba(34, 211, 238, 0.04)');

    ctx.globalAlpha = isDaylight ? 0.28 : 0.34;
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(x0 + nx * rStart, y0 + ny * rStart);
    ctx.lineTo(x1 + nx * rEnd, y1 + ny * rEnd);
    ctx.lineTo(x1 - nx * rEnd, y1 - ny * rEnd);
    ctx.lineTo(x0 - nx * rStart, y0 - ny * rStart);
    ctx.closePath();
    ctx.fill();

    // Crisp Volumetric Edge Boundary Filaments
    ctx.globalAlpha = isDaylight ? 0.35 : 0.42;
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x0 + nx * rStart, y0 + ny * rStart);
    ctx.lineTo(x1 + nx * rEnd, y1 + ny * rEnd);
    ctx.moveTo(x0 - nx * rStart, y0 - ny * rStart);
    ctx.lineTo(x1 - nx * rEnd, y1 - ny * rEnd);
    ctx.stroke();

    // 2. Central Coherent High-Energy Optical Core Spine
    const coreGrad = ctx.createLinearGradient(x0, y0, x1, y1);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.25, accentHex);
    coreGrad.addColorStop(1, accentHex);
    ctx.globalAlpha = isDaylight ? 0.72 : 0.88;
    ctx.strokeStyle = coreGrad;
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // 3. Three Traveling Foreshortened Diagnostic Pulse Rings marching down the beam
    for (let k = 0; k < 3; k++) {
      const prog = (director.auditorScanSweep + k / 3) % 1;
      const rx = lerp(x0, x1, prog);
      const ry = lerp(y0, y1, prog);
      const ringRadius = lerp(rStart + 2.5 * s, rEnd * 0.92, prog);
      const fade = Math.sin(prog * Math.PI);

      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(angle);
      ctx.globalAlpha = fade * (isDaylight ? 0.74 : 0.92);
      ctx.strokeStyle = k === 0 ? '#ffffff' : accentHex;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.ellipse(0, 0, ringRadius * 0.32, ringRadius, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Precision 4-Corner Optical Lock Bracket Reticle on the Scanned Tier Flank
    const retR = (10.5 + Math.sin(director.elapsed * 4.8) * 1.6) * s;
    const arm = 4.2 * s;
    ctx.globalAlpha = isDaylight ? 0.82 : 0.96;
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    // Top-left bracket
    ctx.moveTo(x1 - retR, y1 - retR + arm);
    ctx.lineTo(x1 - retR, y1 - retR);
    ctx.lineTo(x1 - retR + arm, y1 - retR);
    // Top-right bracket
    ctx.moveTo(x1 + retR - arm, y1 - retR);
    ctx.lineTo(x1 + retR, y1 - retR);
    ctx.lineTo(x1 + retR, y1 - retR + arm);
    // Bottom-right bracket
    ctx.moveTo(x1 + retR, y1 + retR - arm);
    ctx.lineTo(x1 + retR, y1 + retR);
    ctx.lineTo(x1 + retR - arm, y1 + retR);
    // Bottom-left bracket
    ctx.moveTo(x1 - retR + arm, y1 + retR);
    ctx.lineTo(x1 - retR, y1 + retR);
    ctx.lineTo(x1 - retR, y1 + retR - arm);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x1, y1, 2.3 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * RIGHT INTERACTIVE MACHINE:
   * Autonomous 50K RPS Load-Generator & Failover Satellite Drone / Shield Emitter.
   * Hovering multi-ring orbital benchmark probe with 3D-layered spinning gyro-rings,
   * faceted obsidian core pod, inductive docking pad, and live energy conduit muzzle!
   */
  private drawLoadProbeDrone(
    ctx: CanvasRenderingContext2D,
    x: number,
    deckY: number,
    scale: number,
    director: LivingWorldDirectorState,
    isDaylight: boolean,
    highlighted: boolean,
    emitterOut: Float32Array
  ): void {
    const s = scale;
    const phaseSpec = getChoreographyPhaseSpec(director.phase);
    const primaryAccent =
      director.slaWeight > 0.35
        ? '#10e898'
        : director.burstWeight > 0.35
          ? '#ff6d18'
          : '#22d3ee';
    const secondaryAccent = director.burstWeight > 0.35 ? '#fbbf24' : '#10e898';

    const hoverY = deckY - 108 * s + director.probeHoverOffset * 6.8 * s;
    const hoverScaleShadow = 1 - director.probeHoverOffset * 0.06;

    ctx.save();

    // 1. Low-Profile Inductive Magnetic Docking Pad on Floor Deck
    const shadowGrad = ctx.createRadialGradient(
      x,
      deckY + 6 * s,
      5 * s,
      x,
      deckY + 6 * s,
      54 * s * hoverScaleShadow
    );
    shadowGrad.addColorStop(0, isDaylight ? 'rgba(15, 23, 42, 0.26)' : 'rgba(2, 6, 14, 0.86)');
    shadowGrad.addColorStop(1, 'rgba(2, 6, 14, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(x, deckY + 6 * s, 54 * s * hoverScaleShadow, 15.5 * s * hoverScaleShadow, 0, 0, Math.PI * 2);
    ctx.fill();

    // Machined Obsidian Docking Emitter Plinth
    const padGrad = ctx.createLinearGradient(x - 42 * s, deckY - 5 * s, x + 42 * s, deckY + 9 * s);
    padGrad.addColorStop(0, '#1e293d');
    padGrad.addColorStop(0.5, '#0b1220');
    padGrad.addColorStop(1, '#24344d');
    ctx.fillStyle = padGrad;
    ctx.beginPath();
    ctx.ellipse(x, deckY + 2 * s, 42 * s, 11.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = highlighted ? primaryAccent : 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = (highlighted ? 2.0 : 1.2) * s;
    ctx.stroke();

    // Inductive Charging Ring on Docking Pad
    ctx.strokeStyle = primaryAccent;
    ctx.globalAlpha = highlighted ? 0.96 : 0.54 + Math.sin(director.elapsed * 3.1) * 0.22;
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.ellipse(x, deckY + 0.5 * s, 28 * s, 7.2 * s, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle Upward Anti-Gravity Repulsor Projection Cone from Pad to Hovering Drone
    const repulsorGrad = ctx.createLinearGradient(x, deckY, x, hoverY + 24 * s);
    repulsorGrad.addColorStop(0, primaryAccent);
    repulsorGrad.addColorStop(0.45, 'rgba(34, 211, 238, 0.14)');
    repulsorGrad.addColorStop(1, 'rgba(34, 211, 238, 0.0)');
    ctx.globalAlpha = isDaylight ? 0.18 : 0.24;
    ctx.fillStyle = repulsorGrad;
    ctx.beginPath();
    ctx.moveTo(x - 24 * s, deckY);
    ctx.lineTo(x + 24 * s, deckY);
    ctx.lineTo(x + 12 * s, hoverY + 22 * s);
    ctx.lineTo(x - 12 * s, hoverY + 22 * s);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Highlighted Rotating Hover/Inspect Reticle around Pad
    if (highlighted) {
      ctx.save();
      ctx.strokeStyle = primaryAccent;
      ctx.lineWidth = 1.5 * s;
      ctx.setLineDash([6 * s, 4 * s]);
      ctx.lineDashOffset = director.elapsed * 26;
      ctx.beginPath();
      ctx.ellipse(x, deckY + 2 * s, 49 * s, 14.5 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 2. Hovering Multi-Ring Orbital Benchmark Probe Assembly
    const outerRx = 50 * s;
    const outerRy = 19.5 * s;
    const outerTilt = -0.34 + Math.sin(director.elapsed * 0.9) * 0.06;

    const innerRx = 37 * s;
    const innerRy = 15 * s;
    const innerTilt = 0.58 + Math.cos(director.elapsed * 1.15) * 0.07;

    // 2a. BACK ARCS of Spinning Gyroscopic Rings (behind central satellite pod for true 3D depth!)
    ctx.save();
    ctx.translate(x, hoverY);

    // Outer Titanium Ring — Back Half (PI .. 2*PI)
    ctx.save();
    ctx.rotate(outerTilt);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.52)';
    ctx.lineWidth = 4.2 * s;
    ctx.beginPath();
    ctx.ellipse(0, 0, outerRx, outerRy, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.1 * s;
    ctx.beginPath();
    ctx.ellipse(0, 0, outerRx, outerRy, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner Energy Conduit Ring — Back Half
    ctx.save();
    ctx.rotate(innerTilt);
    ctx.strokeStyle = secondaryAccent;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 2.4 * s;
    ctx.setLineDash([7 * s, 5 * s]);
    ctx.lineDashOffset = director.probeGyroInnerAngle * 24 * s;
    ctx.beginPath();
    ctx.ellipse(0, 0, innerRx, innerRy, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Back-side orbiting gyro nodes (sin(angle) < 0)
    this.drawOrbitingGyroNodes(
      ctx,
      outerRx,
      outerRy,
      outerTilt,
      director.probeGyroOuterAngle,
      primaryAccent,
      false,
      s
    );

    // 2b. 4 Symmetric Armored Radiator Fins / Emitter Petals around Satellite Core
    ctx.globalAlpha = 1;
    for (let f = 0; f < 4; f++) {
      const fa = Math.PI * 0.25 + f * Math.PI * 0.5;
      ctx.save();
      ctx.rotate(fa);
      const finGrad = ctx.createLinearGradient(15 * s, -6 * s, 30 * s, 6 * s);
      finGrad.addColorStop(0, '#1e293b');
      finGrad.addColorStop(0.55, '#0f172a');
      finGrad.addColorStop(1, '#334155');
      ctx.fillStyle = finGrad;
      ctx.beginPath();
      ctx.moveTo(15 * s, -5.2 * s);
      ctx.lineTo(28 * s, -3.2 * s);
      ctx.lineTo(31 * s, 0);
      ctx.lineTo(28 * s, 3.2 * s);
      ctx.lineTo(15 * s, 5.2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.34)';
      ctx.lineWidth = 0.9 * s;
      ctx.stroke();

      // Tiny glowing emitter strip on fin centerline
      ctx.fillStyle = f % 2 === 0 ? primaryAccent : secondaryAccent;
      ctx.fillRect(19 * s, -1.0 * s, 7.5 * s, 2.0 * s);
      ctx.restore();
    }

    // 2c. Faceted Hexagonal Obsidian Core Satellite Pod
    const podR = 20.5 * s;
    const podGrad = ctx.createRadialGradient(-5 * s, -6 * s, 3 * s, 0, 0, podR * 1.15);
    podGrad.addColorStop(0, '#334463');
    podGrad.addColorStop(0.52, '#131d31');
    podGrad.addColorStop(1, '#080e1a');
    ctx.fillStyle = podGrad;
    ctx.beginPath();
    drawHexagonPath(ctx, 0, 0, podR);
    ctx.fill();

    // Brushed Titanium Chamfer Rim
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = 1.35 * s;
    ctx.stroke();

    // Inner Recessed Armored Bezel Ring
    ctx.strokeStyle = primaryAccent;
    ctx.globalAlpha = 0.65 + director.probeBeamCharge * 0.35;
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.arc(-2.5 * s, 0, 12.2 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Left-Aimed Quantum Load-Injector Plasma Aperture Eye (facing the 5-tier monument!)
    const eyeX = -4.0 * s;
    const eyeY = 0;
    ctx.fillStyle = '#050a14';
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 9.6 * s, 0, Math.PI * 2);
    ctx.fill();

    const irisGrad = ctx.createRadialGradient(eyeX - 1.5 * s, eyeY - 1.5 * s, 1 * s, eyeX, eyeY, 9 * s);
    irisGrad.addColorStop(0, '#ffffff');
    irisGrad.addColorStop(0.32, primaryAccent);
    irisGrad.addColorStop(0.75, secondaryAccent);
    irisGrad.addColorStop(1, 'rgba(10, 18, 32, 0.9)');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, (6.4 + director.probeBeamCharge * 1.8) * s, 0, Math.PI * 2);
    ctx.fill();

    // Crisp White Core Specular Reflection
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(eyeX - 1.8 * s, eyeY - 2.0 * s, 2.0 * s, 0, Math.PI * 2);
    ctx.fill();

    // Subtle Side-Mounted Shield Emitter Horns on Left Edge of Pod
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(-18 * s, -8 * s);
    ctx.lineTo(-27 * s, -5.5 * s);
    ctx.lineTo(-24 * s, -2.5 * s);
    ctx.lineTo(-17 * s, -4 * s);
    ctx.closePath();
    ctx.moveTo(-18 * s, 8 * s);
    ctx.lineTo(-27 * s, 5.5 * s);
    ctx.lineTo(-24 * s, 2.5 * s);
    ctx.lineTo(-17 * s, 4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = primaryAccent;
    ctx.beginPath();
    ctx.arc(-26.5 * s, -4.5 * s, 1.7 * s, 0, Math.PI * 2);
    ctx.arc(-26.5 * s, 4.5 * s, 1.7 * s, 0, Math.PI * 2);
    ctx.fill();

    // 2d. FRONT ARCS of Spinning Gyroscopic Rings (crossing cleanly IN FRONT of the core pod!)
    // Inner Counter-Rotating Energy Conduit Ring — Front Half (0 .. PI)
    ctx.save();
    ctx.rotate(innerTilt);
    ctx.strokeStyle = secondaryAccent;
    ctx.globalAlpha = 0.88;
    ctx.lineWidth = 2.6 * s;
    ctx.setLineDash([8 * s, 4.5 * s]);
    ctx.lineDashOffset = director.probeGyroInnerAngle * 24 * s;
    ctx.beginPath();
    ctx.ellipse(0, 0, innerRx, innerRy, 0, 0, Math.PI);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Outer Machined Titanium Gyro Ring — Front Half (0 .. PI)
    ctx.save();
    ctx.rotate(outerTilt);
    const frontRingGrad = ctx.createLinearGradient(-outerRx, 0, outerRx, 0);
    frontRingGrad.addColorStop(0, '#475569');
    frontRingGrad.addColorStop(0.35, '#e2e8f0');
    frontRingGrad.addColorStop(0.65, '#64748b');
    frontRingGrad.addColorStop(1, '#cbd5e1');
    ctx.strokeStyle = frontRingGrad;
    ctx.lineWidth = 4.6 * s;
    ctx.beginPath();
    ctx.ellipse(0, 0, outerRx, outerRy, 0, 0, Math.PI);
    ctx.stroke();

    // Glowing phase-colored equatorial energy stripe along outer gyro ring front
    ctx.strokeStyle = phaseSpec.secondaryHex;
    ctx.globalAlpha = 0.72 + director.burstWeight * 0.28;
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.ellipse(0, 0, outerRx, outerRy, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.restore();

    // Front-side orbiting gyro nodes (sin(angle) >= 0)
    this.drawOrbitingGyroNodes(
      ctx,
      outerRx,
      outerRy,
      outerTilt,
      director.probeGyroOuterAngle,
      primaryAccent,
      true,
      s
    );

    ctx.restore(); // end hover translate
    ctx.restore(); // end drone

    // Export left emitter muzzle coordinates for live load packet conduits & shield tether
    emitterOut[0] = x - 27 * s;
    emitterOut[1] = hoverY;
  }

  private drawOrbitingGyroNodes(
    ctx: CanvasRenderingContext2D,
    rx: number,
    ry: number,
    tilt: number,
    spinAngle: number,
    accentHex: string,
    frontPass: boolean,
    s: number
  ): void {
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    for (let i = 0; i < 4; i++) {
      const a = spinAngle + i * (Math.PI * 0.5);
      const sinA = Math.sin(a);
      if (frontPass ? sinA < 0 : sinA >= 0) continue;

      const lx = Math.cos(a) * rx;
      const ly = sinA * ry;
      const px = lx * cosT - ly * sinT;
      const py = lx * sinT + ly * cosT;

      ctx.globalAlpha = frontPass ? 0.98 : 0.45;
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(px, py, (frontPass ? 4.4 : 3.4) * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.0 * s;
      ctx.stroke();

      ctx.fillStyle = i % 2 === 0 ? accentHex : '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, (frontPass ? 2.1 : 1.5) * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Curved Cyan/Amber/Emerald Energy Conduits & Fired 50K RPS Load Packets
   * streaming live from the Right Orbital Load Probe into tiers T1..T5 of the 5-Tier Stack!
   */
  private drawProbeLoadConduits(
    ctx: CanvasRenderingContext2D,
    emitterX: number,
    emitterY: number,
    stackHalfW: number,
    selectedTier: StackTierIndex,
    director: LivingWorldDirectorState,
    isDaylight: boolean
  ): void {
    const isBurst = director.burstWeight > 0.35;
    const isSla = director.slaWeight > 0.35;
    const railCol = isBurst ? '#ff8a3d' : isSla ? '#10e898' : '#22d3ee';
    const packetCol = isBurst ? '#fbbf24' : isSla ? '#10e898' : '#22d3ee';
    const haloRgb = isBurst ? '255, 138, 61' : isSla ? '16, 232, 152' : '34, 211, 238';

    ctx.save();

    // 1. Subtle Luminous Curved Energy Conduit Guide Rails into T1, Active Tier, and T4/T5
    for (let rail = 0; rail < 3; rail++) {
      const ti = rail === 0 ? 0 : rail === 1 ? selectedTier : 3;
      const tx = this.tierX[ti] + stackHalfW * 0.56;
      const ty = this.tierY[ti];
      const cpx = lerp(emitterX, tx, 0.48);
      const cpy = lerp(emitterY, ty, 0.36) + (rail === 0 ? -24 : rail === 2 ? 22 : -6);

      ctx.globalAlpha = (isDaylight ? 0.34 : 0.48) * (0.68 + director.probeBeamCharge * 0.32);
      ctx.strokeStyle = rail === 1 ? packetCol : railCol;
      ctx.lineWidth = rail === 1 ? 1.75 : 1.25;
      ctx.setLineDash([6, 4.5]);
      ctx.lineDashOffset = director.elapsed * (34 + director.burstWeight * 48);
      ctx.beginPath();
      ctx.moveTo(emitterX, emitterY);
      ctx.quadraticCurveTo(cpx, cpy, tx, ty);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Emitter Nozzle Plasma Muzzle Flare
    const muzzleGlow = ctx.createRadialGradient(emitterX, emitterY, 1, emitterX, emitterY, 14);
    muzzleGlow.addColorStop(0, '#ffffff');
    muzzleGlow.addColorStop(0.4, packetCol);
    muzzleGlow.addColorStop(1, `rgba(${haloRgb}, 0)`);
    ctx.globalAlpha = isDaylight ? 0.65 : 0.88;
    ctx.fillStyle = muzzleGlow;
    ctx.beginPath();
    ctx.arc(emitterX, emitterY, 14, 0, Math.PI * 2);
    ctx.fill();

    // 2. Fired Live Load Packets flying along Quadratic Bezier Conduits into Tiers T1..T5
    const pool = director.probePackets;
    for (let i = 0; i < PROBE_PACKET_COUNT; i++) {
      const o = i * PROBE_PACKET_STRIDE;
      const prog = pool[o];
      const ti = clamp(pool[o + 2] | 0, 0, 4);
      const arcLift = pool[o + 3];

      const tx = this.tierX[ti] + stackHalfW * 0.54;
      const ty = this.tierY[ti];
      const cpx = lerp(emitterX, tx, 0.5);
      const cpy = lerp(emitterY, ty, 0.42) + arcLift * (18 + (ti - 2) * 8);

      const x = quadBezier(emitterX, cpx, tx, prog);
      const y = quadBezier(emitterY, cpy, ty, prog);
      const tailT = Math.max(0, prog - (0.16 + director.burstWeight * 0.06));
      const xPrev = quadBezier(emitterX, cpx, tx, tailT);
      const yPrev = quadBezier(emitterY, cpy, ty, tailT);

      const fade = Math.sin(prog * Math.PI);
      if (fade < 0.06) continue;

      const alphaBase = (isDaylight ? 0.78 : 0.96) * fade;
      const pGrad = ctx.createLinearGradient(xPrev, yPrev, x, y);
      pGrad.addColorStop(0, `rgba(${haloRgb}, 0)`);
      pGrad.addColorStop(0.55, `rgba(${haloRgb}, 0.55)`);
      pGrad.addColorStop(1, packetCol);

      ctx.globalAlpha = alphaBase;
      ctx.strokeStyle = pGrad;
      ctx.lineWidth = 2.6 + director.burstWeight * 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xPrev, yPrev);
      ctx.lineTo(x, y);
      ctx.stroke();

      ctx.globalAlpha = alphaBase * 0.34;
      ctx.fillStyle = packetCol;
      ctx.beginPath();
      ctx.arc(x, y, 6.8 + director.burstWeight * 1.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alphaBase;
      ctx.fillStyle = packetCol;
      ctx.beginPath();
      ctx.arc(x, y, 3.4 + director.burstWeight * 0.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();

      // Arrival impact micro-ripple when load packet enters stack tier
      if (prog > 0.86) {
        const imp = (prog - 0.86) / 0.14;
        ctx.globalAlpha = (1 - imp) * (isDaylight ? 0.65 : 0.88);
        ctx.strokeStyle = packetCol;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(tx, ty, 3 + imp * 10, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 3. During SLA 99.99% Verified Phase, project crisp emerald verification lock arc into T4/T5
    if (director.slaWeight > 0.08) {
      const lockX = this.tierX[3] + stackHalfW * 0.56;
      const lockY = this.tierY[3];
      ctx.globalAlpha = director.slaWeight * (isDaylight ? 0.78 : 0.92);
      ctx.strokeStyle = '#10e898';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(emitterX, emitterY);
      ctx.lineTo(lockX, lockY);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(lockX, lockY, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawMachineCalloutBadge(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
    metric: string,
    accentHex: string,
    isCompact: boolean,
    highlighted: boolean
  ): void {
    ctx.save();
    drawRoundedRectPath(ctx, x, y, w, h, 10);
    ctx.fillStyle = 'rgba(9, 13, 22, 0.93)';
    ctx.fill();
    ctx.strokeStyle = highlighted ? accentHex : 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = highlighted ? 1.55 : 1.05;
    ctx.stroke();

    // Subtle telemetry connector stem beneath badge
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + h);
    ctx.lineTo(x + w * 0.5, y + h + 10);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Small glowing status indicator dot (zero emoji!)
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(x + 11, y + (isCompact ? 11 : 13), 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = accentHex;
    ctx.font = `700 ${isCompact ? 8.3 : 9.3}px "Cascadia Code", Consolas, ui-monospace, monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 19, y + (isCompact ? 11.5 : 13.5), w - 25);

    ctx.fillStyle = '#f1f5f9';
    ctx.font = `700 ${isCompact ? 8.8 : 10.2}px "Cascadia Code", Consolas, ui-monospace, monospace`;
    ctx.fillText(metric, x + 10, y + (isCompact ? 24 : 28.5), w - 18);
    ctx.restore();
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
}

export function getPhaseIndex(phaseId: HeroChoreographyPhaseId): number {
  const idx = HERO_CHOREOGRAPHY_PHASES.findIndex((p) => p.id === phaseId);
  return idx < 0 ? 0 : idx;
}
