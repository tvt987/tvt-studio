import {
  getChoreographyPhaseSpec,
  HERO_CHOREOGRAPHY_PHASES,
  LOCK_PULSE_COUNT,
  LOCK_PULSE_STRIDE,
  PACKET_POOL_COUNT,
  PACKET_STRIDE,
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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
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

  // Pre-allocated hitboxes & hand anchor scratchpads (ZERO per-frame allocations!)
  private readonly architectBox: ActorHitBox = { x: 0, y: 0, w: 0, h: 0 };
  private readonly ctoBox: ActorHitBox = { x: 0, y: 0, w: 0, h: 0 };
  private readonly tierX = new Float32Array(5);
  private readonly tierY = new Float32Array(5);
  private readonly archHandOut = new Float32Array(2);
  private readonly ctoHandOut = new Float32Array(2);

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
    const a = this.architectBox;
    if (a.w > 0 && localX >= a.x && localX <= a.x + a.w && localY >= a.y && localY <= a.y + a.h) {
      return 'architect';
    }
    const c = this.ctoBox;
    if (c.w > 0 && localX >= c.x && localX <= c.x + c.w && localY >= c.y && localY <= c.y + c.h) {
      return 'cto';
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

    // 1. Dynamic Luminous Request-Packet Shuttles & Distributed Lock Pulses around 5-tier stack
    this.drawDistributedLockPulses(ctx, director, stackHalfW, isDaylight);
    this.drawRequestPacketShuttles(ctx, director, stackHalfW, selectedTier, isDaylight);

    // 2. Phase-Specific Spectacles synchronized 1:1 with the 3D monolith
    if (director.burstWeight > 0.03) {
      this.drawSurgeDeflectionShield(ctx, director, stackHalfW, isDaylight);
    }
    if (director.xrayWeight > 0.03 || explodeFactor > 0.08) {
      this.drawCutawayXrayCalipers(
        ctx,
        director,
        Math.max(director.xrayWeight, explodeFactor),
        stackHalfW,
        cssW,
        isCompact,
        isDaylight
      );
    }
    if (director.slaWeight > 0.03) {
      this.drawSlaVerifiedHalo(ctx, director, crownX, crownY, stackHalfW, isDaylight, opts.locale);
    }

    // 3. Foreground Observation Decks + Sculpted Animated Human Actors
    const scale = isCompact
      ? Math.max(0.56, Math.min(0.68, cssW / 600))
      : Math.max(0.76, Math.min(1.04, cssH / 520));

    const deckY = isCompact ? cssH * 0.805 : cssH * 0.832;
    const archX = isCompact ? cssW * 0.145 : Math.max(82, Math.min(cssW * 0.138, 146));
    const ctoX = isCompact ? cssW * 0.855 : Math.min(cssW - 82, Math.max(cssW * 0.862, cssW - 146));

    // Target 3D tier anchor for Architect's telemetry pointer beam
    const targetTierIdx = selectedTier;
    const beamTargetX = this.tierX[targetTierIdx] - stackHalfW * 0.52;
    const beamTargetY = this.tierY[targetTierIdx];

    // Draw Architect (Left Deck)
    this.drawObservationDeckAndArchitect(
      ctx,
      archX,
      deckY,
      scale,
      director,
      isDaylight,
      opts.hoveredActor === 'architect' || opts.inspectedActor === 'architect',
      beamTargetX,
      beamTargetY,
      this.archHandOut
    );

    // Draw Architect -> Active Tier Holographic Telemetry Beam
    this.drawTelemetryBeam(
      ctx,
      this.archHandOut[0],
      this.archHandOut[1],
      beamTargetX,
      beamTargetY,
      phaseSpec.accentHex,
      director.elapsed,
      isDaylight
    );

    // Draw Enterprise CTO Reviewer (Right Deck)
    this.drawObservationDeckAndCto(
      ctx,
      ctoX,
      deckY,
      scale,
      director,
      isDaylight,
      opts.hoveredActor === 'cto' || opts.inspectedActor === 'cto',
      this.ctoHandOut
    );

    // During Phase 4 (SLA 99.99%), project emerald verified approval arc from CTO toward T5/T4 lock
    if (director.slaWeight > 0.06) {
      const verifyTargetX = this.tierX[3] + stackHalfW * 0.56;
      const verifyTargetY = this.tierY[3];
      ctx.save();
      ctx.globalAlpha = director.slaWeight * (isDaylight ? 0.82 : 0.92);
      this.drawTelemetryBeam(
        ctx,
        this.ctoHandOut[0],
        this.ctoHandOut[1],
        verifyTargetX,
        verifyTargetY,
        '#10e898',
        director.elapsed + 1.2,
        isDaylight
      );
      ctx.restore();
    }

    // 4. Clean Floating Actor Telemetry Callouts (strictly clamped inside safe frame!)
    if (!isCompact || cssW >= 370) {
      const badgeW = isCompact ? 116 : 158;
      const badgeH = isCompact ? 34 : 40;
      const archBadgeX = Math.max(10, Math.min(archX - badgeW * 0.44, cssW * 0.34 - badgeW));
      const archBadgeY = Math.max(58, deckY - 196 * scale - badgeH);
      this.drawActorCalloutBadge(
        ctx,
        archBadgeX,
        archBadgeY,
        badgeW,
        badgeH,
        phaseSpec.architectBadgeTitle[opts.locale],
        phaseSpec.architectBadgeMetric[opts.locale],
        phaseSpec.accentHex,
        isCompact,
        opts.hoveredActor === 'architect' || opts.inspectedActor === 'architect'
      );

      const ctoBadgeX = Math.min(cssW - badgeW - 10, Math.max(cssW * 0.66, ctoX - badgeW * 0.56));
      const ctoBadgeY = Math.max(58, deckY - 196 * scale - badgeH);
      this.drawActorCalloutBadge(
        ctx,
        ctoBadgeX,
        ctoBadgeY,
        badgeW,
        badgeH,
        phaseSpec.ctoBadgeTitle[opts.locale],
        phaseSpec.ctoBadgeMetric[opts.locale],
        director.slaWeight > 0.35 ? '#10e898' : phaseSpec.secondaryHex,
        isCompact,
        opts.hoveredActor === 'cto' || opts.inspectedActor === 'cto'
      );
    }

    // Update hitboxes cleanly for click-to-inspect
    const hitW = 104 * scale;
    const hitH = 194 * scale;
    this.architectBox.x = archX - hitW * 0.5;
    this.architectBox.y = deckY - hitH + 18 * scale;
    this.architectBox.w = hitW;
    this.architectBox.h = hitH;

    this.ctoBox.x = ctoX - hitW * 0.5;
    this.ctoBox.y = deckY - hitH + 18 * scale;
    this.ctoBox.w = hitW;
    this.ctoBox.h = hitH;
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

      // t runs 0 (top T1) -> 1 (bottom T5) for downlink, reversed for uplink
      const t = dir > 0 ? progress : 1 - progress;
      const trailSpan = 0.108 + director.burstWeight * 0.045;
      const tPrev =
        dir > 0 ? Math.max(0, progress - trailSpan) : Math.min(1, 1 - progress + trailSpan);

      const bow = Math.sin(t * Math.PI);
      const bowPrev = Math.sin(tPrev * Math.PI);
      const lateralScale = stackHalfW * (0.80 + director.xrayWeight * 0.16);

      const x = lerp(topX, botX, t) + laneOffset * lateralScale * (0.62 + bow * 0.42);
      const y = lerp(topY, botY, t);
      const xPrev = lerp(topX, botX, tPrev) + laneOffset * lateralScale * (0.62 + bowPrev * 0.42);
      const yPrev = lerp(topY, botY, tPrev);

      // Edge fade smoothly at top/bottom endpoints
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

      // Tapered luminous comet trail
      const grad = ctx.createLinearGradient(xPrev, yPrev, x, y);
      grad.addColorStop(0, `rgba(${haloRgb}, 0)`);
      grad.addColorStop(0.55, `rgba(${haloRgb}, 0.48)`);
      grad.addColorStop(1, strokeCol);
      ctx.globalAlpha = alphaBase * 0.92;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.6 + director.burstWeight * 1.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xPrev, yPrev);
      ctx.lineTo(x, y);
      ctx.stroke();

      // Soft outer halo bloom
      ctx.globalAlpha = alphaBase * 0.34;
      ctx.fillStyle = strokeCol;
      ctx.beginPath();
      ctx.arc(x, y, 8.0 + director.burstWeight * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Glowing packet capsule head
      ctx.globalAlpha = alphaBase;
      ctx.fillStyle = strokeCol;
      ctx.beginPath();
      ctx.arc(x, y, 3.8 + director.burstWeight * 1.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = coreCol;
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Horizontal cross-tier bus pulse streaking smoothly across the selected tier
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

  private drawSurgeDeflectionShield(
    ctx: CanvasRenderingContext2D,
    director: LivingWorldDirectorState,
    stackHalfW: number,
    isDaylight: boolean
  ): void {
    const w = director.burstWeight;
    const cx = this.tierX[2];
    const cy = this.tierY[2] - 8;
    const rx = stackHalfW * 1.34;
    const ry = Math.max(120, Math.abs(this.tierY[4] - this.tierY[0]) * 0.74);

    ctx.save();
    // Translucent curved protective shield dome
    const domeGrad = ctx.createRadialGradient(cx, cy - ry * 0.25, rx * 0.55, cx, cy, rx * 1.08);
    domeGrad.addColorStop(0, 'rgba(255, 109, 24, 0.0)');
    domeGrad.addColorStop(0.76, `rgba(255, 109, 24, ${(isDaylight ? 0.08 : 0.14) * w})`);
    domeGrad.addColorStop(1, `rgba(251, 191, 36, ${(isDaylight ? 0.24 : 0.36) * w})`);

    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.06, Math.PI * 1.94);
    ctx.strokeStyle = `rgba(255, 138, 61, ${(isDaylight ? 0.65 : 0.85) * w})`;
    ctx.lineWidth = 2.2;
    ctx.fill();
    ctx.stroke();

    // Inner geodesic dashed harmonic shield arcs
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -director.elapsed * 42;
    ctx.strokeStyle = `rgba(251, 191, 36, ${(isDaylight ? 0.48 : 0.70) * w})`;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.94, ry * 0.94, 0, Math.PI * 1.11, Math.PI * 1.89);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.88, ry * 0.88, 0, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
    ctx.setLineDash([]);

    // Incoming 50K RPS surge darts deflecting cleanly on the shield outer rim!
    const darts = director.surgeDarts;
    for (let i = 0; i < SURGE_DART_COUNT; i++) {
      const o = i * SURGE_STRIDE;
      const prog = darts[o];
      const ang = darts[o + 1];
      const flash = darts[o + 3];

      const impactX = cx + Math.cos(ang) * rx;
      const impactY = cy + Math.sin(ang) * ry;
      const startX = cx + Math.cos(ang) * (rx + 66);
      const startY = cy + Math.sin(ang) * (ry + 52);

      const curX = lerp(startX, impactX, prog);
      const curY = lerp(startY, impactY, prog);
      const tailX = lerp(startX, impactX, Math.max(0, prog - 0.22));
      const tailY = lerp(startY, impactY, Math.max(0, prog - 0.22));

      ctx.globalAlpha = w * (0.35 + prog * 0.65);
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

      // Deflection ripple spark at rim
      if (flash > 0.04) {
        ctx.globalAlpha = flash * w * 0.9;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(impactX, impactY, 4 + (1 - flash) * 16, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Crisp shield status micro-pill cleanly above top arc
    const pillW = 156;
    const pillH = 22;
    const pillX = cx - pillW * 0.5;
    const pillY = Math.max(48, cy - ry - 18);
    ctx.globalAlpha = w * 0.96;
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
    ctx.fillText('50K RPS SHIELD · ACTIVE', cx, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
  }

  private drawCutawayXrayCalipers(
    ctx: CanvasRenderingContext2D,
    director: LivingWorldDirectorState,
    weight: number,
    stackHalfW: number,
    cssW: number,
    isCompact: boolean,
    isDaylight: boolean
  ): void {
    const railX = Math.min(cssW - (isCompact ? 42 : 178), this.tierX[2] + stackHalfW + (isCompact ? 10 : 22));
    const labels = XRAY_TIER_LABELS;

    ctx.save();
    ctx.globalAlpha = Math.min(1, weight) * (isDaylight ? 0.85 : 0.92);

    // Vertical architectural dimension spine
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
        ctx.fillStyle = 'rgba(9, 13, 22, 0.90)';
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

    // Emerald radial halo bloom behind top crystal
    const glow = ctx.createRadialGradient(crownX, haloY, 8, crownX, haloY, rx * 1.15);
    glow.addColorStop(0, 'rgba(16, 232, 152, 0.24)');
    glow.addColorStop(0.65, 'rgba(16, 232, 152, 0.08)');
    glow.addColorStop(1, 'rgba(16, 232, 152, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(crownX, haloY, rx * 1.15, ry * 2.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer double emerald holographic ring with rotating ticks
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

    // 12 precision emerald verification nodes rotating cleanly along the halo
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + director.elapsed * 0.55;
      const nx = crownX + Math.cos(a) * rx;
      const ny = haloY + Math.sin(a) * ry;
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#10e898';
      ctx.beginPath();
      ctx.arc(nx, ny, i % 3 === 0 ? 2.8 : 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rising emerald verification scan ring from T5 Vault to T1 Crown
    const scanProg = (director.elapsed * 0.42) % 1;
    const scanY = lerp(this.tierY[4], this.tierY[0], scanProg);
    const scanFade = Math.sin(scanProg * Math.PI);
    ctx.globalAlpha = w * scanFade * 0.72;
    ctx.strokeStyle = '#10e898';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(this.tierX[2], scanY, stackHalfW * 1.05, stackHalfW * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Emerald verified crown pill
    ctx.globalAlpha = w;
    const label = locale === 'vi' ? 'SLA 99.99% · ĐÃ XÁC THỰC' : 'SLA 99.99% · VERIFIED';
    const pw = 160;
    const ph = 22;
    const px = crownX - pw * 0.5;
    const py = Math.max(54, haloY - ry - 26);
    drawRoundedRectPath(ctx, px, py, pw, ph, 11);
    ctx.fillStyle = 'rgba(6, 22, 18, 0.94)';
    ctx.fill();
    ctx.strokeStyle = '#10e898';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Small check glyph inside pill (pure Canvas vector, zero emoji!)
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

  private drawObservationDeck(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    accentHex: string,
    highlighted: boolean,
    isDaylight: boolean,
    elapsed: number,
    consoleSide: -1 | 1 = -1
  ): void {
    const s = scale;
    ctx.save();
    // Soft ambient studio contact shadow under balcony pad
    const shadowGrad = ctx.createRadialGradient(x, y + 8 * s, 6 * s, x, y + 8 * s, 62 * s);
    shadowGrad.addColorStop(0, isDaylight ? 'rgba(15, 23, 42, 0.28)' : 'rgba(2, 6, 14, 0.88)');
    shadowGrad.addColorStop(1, 'rgba(2, 6, 14, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(x, y + 8 * s, 62 * s, 19 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Machined obsidian circular observation deck slab
    const padGrad = ctx.createLinearGradient(x - 45 * s, y - 8 * s, x + 45 * s, y + 12 * s);
    padGrad.addColorStop(0, '#1a2336');
    padGrad.addColorStop(0.5, '#0b111e');
    padGrad.addColorStop(1, '#202b40');
    ctx.fillStyle = padGrad;
    ctx.beginPath();
    ctx.ellipse(x, y + 4 * s, 46 * s, 13.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Beveled metallic rim
    ctx.strokeStyle = highlighted ? accentHex : 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = (highlighted ? 2.2 : 1.3) * s;
    ctx.stroke();

    // Inner glowing holographic floor telemetry ring
    const pulse = 0.65 + 0.35 * Math.sin(elapsed * 2.8);
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = highlighted ? 0.94 : 0.44 + pulse * 0.22;
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.ellipse(x, y + 2 * s, 35 * s, 9.6 * s, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Sleek angled obsidian holographic command lectern beside each actor
    const pedX = x + consoleSide * 35 * s;
    const pedBaseY = y + 3 * s;
    ctx.globalAlpha = 0.94;
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(pedX - 4.8 * s, pedBaseY);
    ctx.lineTo(pedX + 4.8 * s, pedBaseY);
    ctx.lineTo(pedX + 2.8 * s, pedBaseY - 60 * s);
    ctx.lineTo(pedX - 2.8 * s, pedBaseY - 60 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.30)';
    ctx.lineWidth = 1 * s;
    ctx.stroke();

    // Glowing holographic mini console screen angled atop lectern
    ctx.save();
    ctx.translate(pedX, pedBaseY - 64 * s);
    ctx.rotate(consoleSide * 0.16);
    drawRoundedRectPath(ctx, -15 * s, -10 * s, 30 * s, 17 * s, 3.2 * s);
    ctx.fillStyle = 'rgba(8, 17, 32, 0.94)';
    ctx.fill();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 1.3 * s;
    ctx.beginPath();
    for (let k = 0; k <= 6; k++) {
      const wx = (-10.5 + k * 3.5) * s;
      const wy = (-1.5 + Math.sin(elapsed * 4.2 + k * 0.9 + consoleSide) * 3.2) * s;
      if (k === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();
    ctx.restore();

    // Highlighted interactive focus reticle when hovered or inspected
    if (highlighted) {
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = accentHex;
      ctx.setLineDash([5 * s, 4 * s]);
      ctx.lineDashOffset = -elapsed * 22;
      ctx.beginPath();
      ctx.ellipse(x, y + 4 * s, 52 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  /**
   * Sculpted Animated Human Actor #1 (Lower-Left Observation Deck):
   * Principal Solution Architect — Truong Van Tinh (Digital Twin)
   * Returns [handTipX, handTipY] in CSS pixels for the holographic telemetry laser beam!
   */
  private drawObservationDeckAndArchitect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    director: LivingWorldDirectorState,
    isDaylight: boolean,
    highlighted: boolean,
    targetX: number,
    targetY: number,
    handOut: Float32Array
  ): void {
    const phaseSpec = getChoreographyPhaseSpec(director.phase);
    this.drawObservationDeck(
      ctx,
      x,
      y,
      scale,
      phaseSpec.accentHex,
      highlighted,
      isDaylight,
      director.elapsed
    );

    const s = scale;
    const breathY = director.architectBreath * 2.0 * s;
    const swayX = Math.sin(director.elapsed * 1.1) * 1.2 * s;
    const headTilt = Math.sin(director.elapsed * 1.45) * 0.032;

    ctx.save();
    ctx.translate(x + swayX, y);

    // 1. Grounded Shoes & Tailored Charcoal Trousers (sleek executive proportions)
    ctx.fillStyle = '#0f172a';
    // Left leg
    drawRoundedRectPath(ctx, -14.5 * s, -60 * s, 11.8 * s, 57 * s, 5 * s);
    ctx.fill();
    // Right leg
    drawRoundedRectPath(ctx, 2.5 * s, -60 * s, 11.8 * s, 57 * s, 5 * s);
    ctx.fill();
    // Subtle trouser highlight crease
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(-8.5 * s, -52 * s);
    ctx.lineTo(-8.5 * s, -8 * s);
    ctx.moveTo(8 * s, -52 * s);
    ctx.lineTo(8 * s, -8 * s);
    ctx.stroke();

    // Sleek dark dress shoes grounded cleanly on deck
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(-9 * s, -2 * s, 8.8 * s, 3.6 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(9.5 * s, -1.5 * s, 9.4 * s, 3.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Tailored Midnight-Navy Architectural Blazer Torso (broader executive shoulders)
    const torsoTopY = -122 * s - breathY;
    const jacketGrad = ctx.createLinearGradient(-25 * s, torsoTopY, 27 * s, -54 * s);
    jacketGrad.addColorStop(0, '#13203b');
    jacketGrad.addColorStop(0.55, '#1d2f52');
    jacketGrad.addColorStop(1, '#2a3e66');

    ctx.fillStyle = jacketGrad;
    ctx.beginPath();
    ctx.moveTo(-23 * s, torsoTopY + 11 * s);
    ctx.quadraticCurveTo(-19 * s, torsoTopY, -8 * s, torsoTopY - 2 * s);
    ctx.lineTo(10 * s, torsoTopY - 2 * s);
    ctx.quadraticCurveTo(22 * s, torsoTopY, 25 * s, torsoTopY + 12 * s);
    ctx.lineTo(18.5 * s, -56 * s);
    ctx.lineTo(-18.5 * s, -56 * s);
    ctx.closePath();
    ctx.fill();

    // Studio directional rim lights on blazer silhouette (cyan left + warm amber right facing monolith!)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
    ctx.lineWidth = 1.45 * s;
    ctx.beginPath();
    ctx.moveTo(-18.5 * s, -57 * s);
    ctx.lineTo(-23 * s, torsoTopY + 11 * s);
    ctx.quadraticCurveTo(-19 * s, torsoTopY, -8 * s, torsoTopY - 2 * s);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 138, 61, 0.56)';
    ctx.beginPath();
    ctx.moveTo(10 * s, torsoTopY - 2 * s);
    ctx.quadraticCurveTo(22 * s, torsoTopY, 25 * s, torsoTopY + 12 * s);
    ctx.lineTo(18.5 * s, -57 * s);
    ctx.stroke();

    // Crisp White Collared Shirt V-Insert + Tailored Blazer Lapels
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-6 * s, torsoTopY - 1 * s);
    ctx.lineTo(8 * s, torsoTopY - 1 * s);
    ctx.lineTo(2 * s, torsoTopY + 26 * s);
    ctx.closePath();
    ctx.fill();

    // Subtle molten-amber Architect tie / lapel accent + TVT copper lapel pin
    ctx.fillStyle = '#f25c2a';
    ctx.beginPath();
    ctx.moveTo(0.2 * s, torsoTopY + 4 * s);
    ctx.lineTo(3.2 * s, torsoTopY + 4 * s);
    ctx.lineTo(2.4 * s, torsoTopY + 24 * s);
    ctx.lineTo(0.8 * s, torsoTopY + 24 * s);
    ctx.closePath();
    ctx.fill();

    // Structured blazer lapels
    ctx.fillStyle = '#111c33';
    ctx.beginPath();
    ctx.moveTo(-8 * s, torsoTopY);
    ctx.lineTo(-1 * s, torsoTopY + 26 * s);
    ctx.lineTo(-11 * s, torsoTopY + 19 * s);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(10 * s, torsoTopY);
    ctx.lineTo(4 * s, torsoTopY + 26 * s);
    ctx.lineTo(14 * s, torsoTopY + 19 * s);
    ctx.closePath();
    ctx.fill();

    // 18K Rose-Copper lapel pin
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(10 * s, torsoTopY + 13 * s, 1.9 * s, 0, Math.PI * 2);
    ctx.fill();

    // 3. Left Arm operating the angled holographic studio console lectern
    const leftShoulderX = -21 * s;
    const leftShoulderY = torsoTopY + 12 * s;
    const leftHandX = -32 * s;
    const leftHandY = torsoTopY + 49 * s + Math.sin(director.elapsed * 2.2) * 1.4 * s;
    ctx.strokeStyle = '#1a2a4a';
    ctx.lineWidth = 9.2 * s;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(leftShoulderX, leftShoulderY);
    ctx.lineTo(-29 * s, torsoTopY + 34 * s);
    ctx.lineTo(leftHandX, leftHandY);
    ctx.stroke();

    // Crisp white shirt cuff + warm hand resting on lectern console
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(leftHandX + 1.5 * s, leftHandY - 2.2 * s, 4.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c19d';
    ctx.beginPath();
    ctx.arc(leftHandX - 1.0 * s, leftHandY + 1.2 * s, 3.9 * s, 0, Math.PI * 2);
    ctx.fill();

    // 4. Articulated Right Arm gesturing smoothly toward the active 3D tier!
    const rightShoulderX = 22 * s;
    const rightShoulderY = torsoTopY + 12 * s;
    const pointLift = lerp(18, -14, director.architectPointElevation);
    const waveOffset = director.architectGestureWave * 2.4 * s;
    const elbowX = 35 * s;
    const elbowY = torsoTopY + (23 + pointLift * 0.4) * s;
    const handLocalX = 48 * s;
    const handLocalY = torsoTopY + (10 + pointLift) * s + waveOffset;

    ctx.strokeStyle = '#22355c';
    ctx.lineWidth = 9.0 * s;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(rightShoulderX, rightShoulderY);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(handLocalX, handLocalY);
    ctx.stroke();

    // Crisp white cuff + warm shaded gesturing hand + subtle holographic emitter ring
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(handLocalX - 2.5 * s, handLocalY + 0.4 * s, 4.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c19d';
    ctx.beginPath();
    ctx.arc(handLocalX + 2 * s, handLocalY, 4.4 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = phaseSpec.accentHex;
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.arc(handLocalX + 4 * s, handLocalY, 7.2 * s, 0, Math.PI * 2);
    ctx.stroke();

    // 5. Sculpted Neck & Bright Open Expressive 3D-Shaded Head (sleek executive scale, ZERO HAIR OVER FACE!)
    const headCenterX = 1.5 * s;
    const headCenterY = torsoTopY - 19 * s;
    const headR = 14.4 * s;

    ctx.save();
    ctx.translate(headCenterX, headCenterY);
    ctx.rotate(headTilt);

    // Neck
    ctx.fillStyle = '#dfa882';
    drawRoundedRectPath(ctx, -5.2 * s, headR * 0.62, 10.4 * s, 12.5 * s, 4 * s);
    ctx.fill();

    // Back-side hair silhouette (strictly behind ear/cranium!)
    ctx.fillStyle = '#181a24';
    ctx.beginPath();
    ctx.arc(-2 * s, -2.5 * s, headR * 1.07, Math.PI * 0.65, Math.PI * 1.98);
    ctx.fill();

    // Ear
    ctx.fillStyle = '#e7b18a';
    ctx.beginPath();
    ctx.ellipse(-headR * 0.92, 1.5 * s, 3.2 * s, 4.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Face oval with luminous warm 3D radial shading
    const skinGrad = ctx.createRadialGradient(
      3.5 * s,
      -4 * s,
      2 * s,
      0,
      1 * s,
      headR * 1.15
    );
    skinGrad.addColorStop(0, '#ffdfc4');
    skinGrad.addColorStop(0.62, '#f2c19b');
    skinGrad.addColorStop(1, '#d49a73');
    ctx.fillStyle = skinGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, headR * 0.92, headR * 1.04, 0, 0, Math.PI * 2);
    ctx.fill();

    // Styled Modern Architectural Hair — swept UP & BACK cleanly above forehead line (y < -headR*0.42)!
    const hairGrad = ctx.createLinearGradient(-headR, -headR * 1.35, headR, -headR * 0.4);
    hairGrad.addColorStop(0, '#141720');
    hairGrad.addColorStop(0.55, '#262b3b');
    hairGrad.addColorStop(1, '#171a24');
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.96, -headR * 0.25);
    ctx.quadraticCurveTo(-headR * 1.02, -headR * 1.06, -headR * 0.18, -headR * 1.24);
    ctx.quadraticCurveTo(headR * 0.72, -headR * 1.22, headR * 0.96, -headR * 0.46);
    // Clean high hairline leaving 100% of forehead & brows bright and open!
    ctx.quadraticCurveTo(headR * 0.42, -headR * 0.72, -headR * 0.36, -headR * 0.64);
    ctx.quadraticCurveTo(-headR * 0.78, -headR * 0.54, -headR * 0.96, -headR * 0.25);
    ctx.closePath();
    ctx.fill();

    // Subtle specular sheen along upper hair crown
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.45, -headR * 0.96);
    ctx.quadraticCurveTo(headR * 0.08, -headR * 1.12, headR * 0.56, -headR * 0.84);
    ctx.stroke();

    // Arched Expressive Eyebrows
    ctx.strokeStyle = '#1f2330';
    ctx.lineWidth = 1.75 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6.8 * s, -4.8 * s);
    ctx.quadraticCurveTo(-3.6 * s, -6.5 * s, -0.6 * s, -5.0 * s);
    ctx.moveTo(3.2 * s, -5.0 * s);
    ctx.quadraticCurveTo(6.5 * s, -6.6 * s, 9.6 * s, -4.8 * s);
    ctx.stroke();

    // Expressive 3D Eyes (White Sclera + Dark Iris + Bright White Catchlights + Natural Blink)
    const eyeOpen = 1 - director.architectBlink * 0.88;
    const gazeX = Math.max(-0.8, Math.min(1.1, (targetX - x) / 360)) * 1.1 * s;
    const gazeY = Math.max(-0.8, Math.min(0.8, (targetY - (y + headCenterY)) / 260)) * 0.8 * s;

    for (let e = 0; e < 2; e++) {
      const ex = (e === 0 ? -3.5 : 6.4) * s;
      const ey = -1.2 * s;
      if (eyeOpen > 0.2) {
        // Crisp white sclera
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex, ey, 3.1 * s, 2.35 * s * eyeOpen, 0, 0, Math.PI * 2);
        ctx.fill();

        // Dark expressive iris + pupil
        ctx.fillStyle = '#1b1f2e';
        ctx.beginPath();
        ctx.arc(ex + gazeX, ey + gazeY, 1.75 * s * Math.min(1, eyeOpen + 0.15), 0, Math.PI * 2);
        ctx.fill();

        // Bright white catchlight dot (brings eyes instantly alive!)
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + gazeX + 0.65 * s, ey + gazeY - 0.65 * s, 0.72 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      // Upper lash line
      ctx.strokeStyle = '#181c28';
      ctx.lineWidth = 1.25 * s;
      ctx.beginPath();
      ctx.moveTo(ex - 3.2 * s, ey - 0.2 * s);
      ctx.quadraticCurveTo(ex, ey - 2.6 * s * eyeOpen, ex + 3.2 * s, ey - 0.2 * s);
      ctx.stroke();
    }

    // Subtle warm cheek blush & sculpted nose contour
    ctx.fillStyle = 'rgba(239, 132, 114, 0.16)';
    ctx.beginPath();
    ctx.ellipse(-5.4 * s, 3.4 * s, 2.8 * s, 1.6 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(8.2 * s, 3.4 * s, 2.8 * s, 1.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(173, 115, 80, 0.58)';
    ctx.lineWidth = 1.2 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1.8 * s, -0.8 * s);
    ctx.lineTo(2.7 * s, 3.6 * s);
    ctx.lineTo(0.8 * s, 4.3 * s);
    ctx.stroke();

    // Warm Confident Smile (bright crisp mouth arc + subtle white smile highlight)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-2.6 * s, 7.2 * s);
    ctx.quadraticCurveTo(1.8 * s, 11.4 * s, 6.4 * s, 7.1 * s);
    ctx.quadraticCurveTo(1.8 * s, 8.6 * s, -2.6 * s, 7.2 * s);
    ctx.fill();

    ctx.strokeStyle = '#b45a4a';
    ctx.lineWidth = 1.35 * s;
    ctx.beginPath();
    ctx.moveTo(-3.1 * s, 7.0 * s);
    ctx.quadraticCurveTo(1.8 * s, 11.6 * s, 6.8 * s, 6.9 * s);
    ctx.stroke();

    ctx.restore(); // end head transform
    ctx.restore(); // end actor transform

    handOut[0] = x + swayX + handLocalX + 5 * s;
    handOut[1] = y + handLocalY;
  }

  /**
   * Sculpted Animated Human Actor #2 (Lower-Right Observation Deck):
   * Enterprise CTO Reviewer inspecting telemetry & issuing SLA 99.99% sign-off!
   * Writes [handTipX, handTipY] in CSS pixels into `handOut` for the emerald approval beam.
   */
  private drawObservationDeckAndCto(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    director: LivingWorldDirectorState,
    isDaylight: boolean,
    highlighted: boolean,
    handOut: Float32Array
  ): void {
    const phaseSpec = getChoreographyPhaseSpec(director.phase);
    const deckAccent = director.slaWeight > 0.35 ? '#10e898' : phaseSpec.secondaryHex;
    this.drawObservationDeck(
      ctx,
      x,
      y,
      scale,
      deckAccent,
      highlighted,
      isDaylight,
      director.elapsed + 1.4,
      1
    );

    const s = scale;
    const breathY = director.ctoBreath * 1.8 * s;
    const swayX = Math.sin(director.elapsed * 0.95 + 1.2) * 1.1 * s;
    const headNod = director.ctoNod * 0.048;

    ctx.save();
    ctx.translate(x + swayX, y);

    // 1. Tailored Charcoal Executive Trousers & Grounded Shoes
    ctx.fillStyle = '#131a26';
    drawRoundedRectPath(ctx, -14 * s, -60 * s, 11.4 * s, 57 * s, 5 * s);
    ctx.fill();
    drawRoundedRectPath(ctx, 2.5 * s, -60 * s, 11.4 * s, 57 * s, 5 * s);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(-9 * s, -1.5 * s, 9 * s, 3.6 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(8.5 * s, -2 * s, 8.5 * s, 3.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Tailored Graphite-Slate Executive Blazer
    const torsoTopY = -120 * s - breathY;
    const suitGrad = ctx.createLinearGradient(-24 * s, torsoTopY, 23 * s, -54 * s);
    suitGrad.addColorStop(0, '#2a3448');
    suitGrad.addColorStop(0.5, '#1d2536');
    suitGrad.addColorStop(1, '#121826');
    ctx.fillStyle = suitGrad;
    ctx.beginPath();
    ctx.moveTo(-23 * s, torsoTopY + 11 * s);
    ctx.quadraticCurveTo(-19 * s, torsoTopY, -9 * s, torsoTopY - 2 * s);
    ctx.lineTo(9 * s, torsoTopY - 2 * s);
    ctx.quadraticCurveTo(20 * s, torsoTopY, 22 * s, torsoTopY + 11 * s);
    ctx.lineTo(17.5 * s, -56 * s);
    ctx.lineTo(-17.5 * s, -56 * s);
    ctx.closePath();
    ctx.fill();

    // Crisp studio rim highlights (amber inner rim facing monolith, emerald/cyan outer rim)
    ctx.strokeStyle = 'rgba(255, 138, 61, 0.50)';
    ctx.lineWidth = 1.45 * s;
    ctx.beginPath();
    ctx.moveTo(-17.5 * s, -57 * s);
    ctx.lineTo(-23 * s, torsoTopY + 11 * s);
    ctx.quadraticCurveTo(-19 * s, torsoTopY, -9 * s, torsoTopY - 2 * s);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(16, 232, 152, 0.44)';
    ctx.beginPath();
    ctx.moveTo(9 * s, torsoTopY - 2 * s);
    ctx.quadraticCurveTo(20 * s, torsoTopY, 22 * s, torsoTopY + 11 * s);
    ctx.lineTo(17.5 * s, -57 * s);
    ctx.stroke();

    // Crisp Executive Blouse/Shirt + Emerald Security Lanyard Badge
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-7.5 * s, torsoTopY - 1 * s);
    ctx.lineTo(6.5 * s, torsoTopY - 1 * s);
    ctx.lineTo(-1 * s, torsoTopY + 25 * s);
    ctx.closePath();
    ctx.fill();

    // Emerald security badge lanyard
    ctx.strokeStyle = '#10e898';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(-5.5 * s, torsoTopY);
    ctx.lineTo(-1 * s, torsoTopY + 28 * s);
    ctx.lineTo(4.5 * s, torsoTopY);
    ctx.stroke();
    drawRoundedRectPath(ctx, -5 * s, torsoTopY + 27 * s, 8 * s, 10 * s, 2 * s);
    ctx.fillStyle = '#0b1724';
    ctx.fill();
    ctx.strokeStyle = '#10e898';
    ctx.lineWidth = 1 * s;
    ctx.stroke();

    // 3. Outer Right Arm operating the Executive Audit Console lectern
    const outerHandX = 32 * s;
    const outerHandY = torsoTopY + 47 * s + Math.cos(director.elapsed * 2.0) * 1.2 * s;
    ctx.strokeStyle = '#192233';
    ctx.lineWidth = 8.8 * s;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(20 * s, torsoTopY + 12 * s);
    ctx.lineTo(29 * s, torsoTopY + 34 * s);
    ctx.lineTo(outerHandX, outerHandY);
    ctx.stroke();

    // Crisp cuff + warm shaded hand resting cleanly at the executive audit console
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(outerHandX - 1.5 * s, outerHandY - 2.2 * s, 4.1 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c4a2';
    ctx.beginPath();
    ctx.arc(outerHandX + 1.0 * s, outerHandY + 1.2 * s, 3.8 * s, 0, Math.PI * 2);
    ctx.fill();

    // 4. Inner Left Arm — natural executive posture, raising smoothly during SLA 99.99% sign-off!
    const approveLift = director.ctoApproveLift * 26 * s;
    const handLocalX = lerp(-28, -44, director.ctoApproveLift) * s;
    const handLocalY =
      torsoTopY + 36 * s - approveLift + Math.sin(director.elapsed * 2.4) * 1.6 * s;
    const elbowX = lerp(-30, -33, director.ctoApproveLift) * s;
    const elbowY = torsoTopY + 32 * s - approveLift * 0.42;

    ctx.strokeStyle = '#242f44';
    ctx.lineWidth = 8.8 * s;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-20 * s, torsoTopY + 11 * s);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(handLocalX, handLocalY);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(handLocalX + 2.2 * s, handLocalY + 0.5 * s, 4.1 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c4a2';
    ctx.beginPath();
    ctx.arc(handLocalX - 1.5 * s, handLocalY, 4.0 * s, 0, Math.PI * 2);
    ctx.fill();

    // Subtle emerald verified ring around CTO's raised sign-off hand during SLA phase
    if (director.slaWeight > 0.12) {
      ctx.save();
      ctx.globalAlpha = director.slaWeight * 0.95;
      ctx.strokeStyle = '#10e898';
      ctx.lineWidth = 1.7 * s;
      ctx.beginPath();
      ctx.arc(handLocalX - 3 * s, handLocalY, 8.5 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Sculpted Neck & Bright Open Expressive 3D Head (facing 3/4 left toward monolith)
    const headCenterX = -1.5 * s;
    const headCenterY = torsoTopY - 19 * s;
    const headR = 14.2 * s;

    ctx.save();
    ctx.translate(headCenterX, headCenterY);
    ctx.rotate(headNod);

    // Neck
    ctx.fillStyle = '#dfa986';
    drawRoundedRectPath(ctx, -5 * s, headR * 0.62, 10 * s, 12 * s, 4 * s);
    ctx.fill();

    // Back executive swept hair silhouette (behind head!)
    ctx.fillStyle = '#2b242c';
    ctx.beginPath();
    ctx.arc(2.5 * s, -1.5 * s, headR * 1.1, -Math.PI * 0.92, Math.PI * 0.36);
    ctx.fill();

    // Right Ear
    ctx.fillStyle = '#e7b490';
    ctx.beginPath();
    ctx.ellipse(headR * 0.92, 1.5 * s, 3.1 * s, 4.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Luminous warm face oval
    const skinGrad = ctx.createRadialGradient(-3.5 * s, -4 * s, 2 * s, 0, 1 * s, headR * 1.15);
    skinGrad.addColorStop(0, '#ffe3cb');
    skinGrad.addColorStop(0.62, '#f2c3a0');
    skinGrad.addColorStop(1, '#d39c78');
    ctx.fillStyle = skinGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, headR * 0.92, headR * 1.04, 0, 0, Math.PI * 2);
    ctx.fill();

    // Swept Executive Hair — strictly ABOVE forehead brow line (ZERO face occlusion!)
    const hairGrad = ctx.createLinearGradient(-headR, -headR * 1.3, headR, -headR * 0.35);
    hairGrad.addColorStop(0, '#362d38');
    hairGrad.addColorStop(0.5, '#4b3f4d');
    hairGrad.addColorStop(1, '#251f27');
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    ctx.moveTo(headR * 0.98, -headR * 0.22);
    ctx.quadraticCurveTo(headR * 1.04, -headR * 1.08, headR * 0.14, -headR * 1.24);
    ctx.quadraticCurveTo(-headR * 0.72, -headR * 1.2, -headR * 0.95, -headR * 0.44);
    // Clean high hairline leaving 100% of forehead & brows bright and open!
    ctx.quadraticCurveTo(-headR * 0.42, -headR * 0.72, headR * 0.38, -headR * 0.64);
    ctx.quadraticCurveTo(headR * 0.8, -headR * 0.54, headR * 0.98, -headR * 0.22);
    ctx.closePath();
    ctx.fill();

    // Subtle silver executive temple highlight
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.moveTo(headR * 0.45, -headR * 0.96);
    ctx.quadraticCurveTo(-headR * 0.08, -headR * 1.1, -headR * 0.52, -headR * 0.84);
    ctx.stroke();

    // Arched Eyebrows
    ctx.strokeStyle = '#2d2430';
    ctx.lineWidth = 1.65 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-9.4 * s, -4.8 * s);
    ctx.quadraticCurveTo(-6.3 * s, -6.5 * s, -3.1 * s, -5.0 * s);
    ctx.moveTo(0.8 * s, -5.0 * s);
    ctx.quadraticCurveTo(3.9 * s, -6.5 * s, 6.8 * s, -4.8 * s);
    ctx.stroke();

    // Expressive 3D Eyes (White Sclera + Dark Iris + Bright White Catchlight + Natural Blink)
    const eyeOpen = 1 - director.ctoBlink * 0.88;
    for (let e = 0; e < 2; e++) {
      const ex = (e === 0 ? -6.3 : 3.6) * s;
      const ey = -1.2 * s;
      if (eyeOpen > 0.2) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex, ey, 3.0 * s, 2.3 * s * eyeOpen, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1e2230';
        ctx.beginPath();
        ctx.arc(ex - 0.7 * s, ey, 1.7 * s * Math.min(1, eyeOpen + 0.15), 0, Math.PI * 2);
        ctx.fill();

        // Crisp white specular catchlight
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 0.15 * s, ey - 0.65 * s, 0.7 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#1e1c28';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(ex - 3.0 * s, ey - 0.2 * s);
      ctx.quadraticCurveTo(ex, ey - 2.5 * s * eyeOpen, ex + 3.0 * s, ey - 0.2 * s);
      ctx.stroke();
    }

    // Ultra-thin brushed-titanium glasses frames (open clear lenses, eyes 100% visible!)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.lineWidth = 1.0 * s;
    drawRoundedRectPath(ctx, -10.2 * s, -4.2 * s, 7.8 * s, 5.8 * s, 2.4 * s);
    ctx.stroke();
    drawRoundedRectPath(ctx, -0.3 * s, -4.2 * s, 7.8 * s, 5.8 * s, 2.4 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2.4 * s, -1.5 * s);
    ctx.lineTo(-0.3 * s, -1.5 * s);
    ctx.stroke();

    // Nose & warm approving smile
    ctx.strokeStyle = 'rgba(173, 115, 80, 0.56)';
    ctx.lineWidth = 1.15 * s;
    ctx.beginPath();
    ctx.moveTo(-1.8 * s, -0.8 * s);
    ctx.lineTo(-2.6 * s, 3.5 * s);
    ctx.lineTo(-0.8 * s, 4.2 * s);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-6.2 * s, 7.1 * s);
    ctx.quadraticCurveTo(-1.8 * s, 11.1 * s, 2.7 * s, 7.2 * s);
    ctx.quadraticCurveTo(-1.8 * s, 8.5 * s, -6.2 * s, 7.1 * s);
    ctx.fill();

    ctx.strokeStyle = '#b55c4e';
    ctx.lineWidth = 1.3 * s;
    ctx.beginPath();
    ctx.moveTo(-6.6 * s, 6.9 * s);
    ctx.quadraticCurveTo(-1.8 * s, 11.3 * s, 3.1 * s, 7.0 * s);
    ctx.stroke();

    ctx.restore(); // end head
    ctx.restore(); // end CTO actor

    handOut[0] = x + swayX + handLocalX - 4 * s;
    handOut[1] = y + handLocalY;
  }

  private drawTelemetryBeam(
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    colorHex: string,
    elapsed: number,
    isDaylight: boolean
  ): void {
    ctx.save();
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, colorHex);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.15)');

    ctx.globalAlpha = isDaylight ? 0.52 : 0.62;
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 5]);
    ctx.lineDashOffset = -elapsed * 42;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);

    // Moving photon pulse along laser pointer beam
    const pulseT = (elapsed * 0.9) % 1;
    const px = lerp(x0, x1, pulseT);
    const py = lerp(y0, y1, pulseT);
    ctx.globalAlpha = isDaylight ? 0.8 : 0.95;
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.arc(px, py, 3.0, 0, Math.PI * 2);
    ctx.fill();

    // Precision target reticle locked onto active 3D tier edge
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x1, y1, 6.5 + Math.sin(elapsed * 4.5) * 1.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x1, y1, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawActorCalloutBadge(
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
    ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
    ctx.fill();
    ctx.strokeStyle = highlighted ? accentHex : 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = highlighted ? 1.5 : 1.05;
    ctx.stroke();

    // Subtle AR holographic connector stem beneath badge
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.48;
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
    ctx.font = `700 ${isCompact ? 8.5 : 9.5}px "Cascadia Code", Consolas, ui-monospace, monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 19, y + (isCompact ? 11.5 : 13.5), w - 26);

    ctx.fillStyle = '#f1f5f9';
    ctx.font = `700 ${isCompact ? 9 : 10.5}px "Cascadia Code", Consolas, ui-monospace, monospace`;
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
