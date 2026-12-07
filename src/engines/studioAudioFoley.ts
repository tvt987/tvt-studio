import type { HeroActorId, HeroChoreographyPhaseId } from './heroLivingWorld';
import type { StackTierIndex, StackTierLevel } from './stackBlueprint3d';

type AudioCtor = new () => AudioContext;
type ToneStep = readonly [freq: number, gain: number, dur: number, type: OscillatorType, delay: number, end?: number];

const TIER_NOTES = [659.25, 587.33, 493.88, 392.0, 329.63] as const;
const PHASE_CHORDS: Record<HeroChoreographyPhaseId, readonly ToneStep[]> = {
  'edge-60fps': [[587.33, 0.036, 0.16, 'sine', 0], [880, 0.026, 0.24, 'sine', 0.055]],
  'rps-burst': [[440, 0.04, 0.15, 'triangle', 0], [659.25, 0.034, 0.17, 'triangle', 0.045], [880, 0.026, 0.21, 'sine', 0.09]],
  'cutaway-xray': [[280, 0.036, 0.2, 'sine', 0, 520], [698.46, 0.024, 0.2, 'triangle', 0.075]],
  'sla-verified': [[523.25, 0.034, 0.22, 'sine', 0], [659.25, 0.028, 0.24, 'sine', 0.05], [783.99, 0.024, 0.28, 'sine', 0.1], [1174.66, 0.016, 0.32, 'triangle', 0.15]],
};

function getAudioCtor(): AudioCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

/** Pure native Web Audio procedural foley (<4KB, zero external assets, muted by default). */
export class StudioAudioFoley {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private pad: GainNode | null = null;
  private oscA: OscillatorNode | null = null;
  private oscB: OscillatorNode | null = null;
  private enabled = false;
  private paused = false;
  private disposed = false;

  public isEnabled(): boolean { return this.enabled; }
  public isAvailable(): boolean { return getAudioCtor() !== null; }
  public isPaused(): boolean { return this.paused; }

  private ensureContext(): AudioContext | null {
    if (this.disposed) return null;
    if (this.ctx) return this.ctx;
    const Ctor = getAudioCtor();
    if (!Ctor) return null;
    try {
      const ctx = new Ctor();
      const t = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, t);
      master.connect(ctx.destination);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(360, t);
      const pad = ctx.createGain();
      pad.gain.setValueAtTime(0.0001, t);
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = oscB.type = 'sine';
      oscA.frequency.setValueAtTime(130.81, t);
      oscB.frequency.setValueAtTime(196.0, t);
      oscB.detune.setValueAtTime(4, t);
      oscA.connect(lp); oscB.connect(lp); lp.connect(pad); pad.connect(master);
      oscA.start(); oscB.start();
      this.ctx = ctx; this.master = master; this.pad = pad; this.oscA = oscA; this.oscB = oscB;
      return ctx;
    } catch { return null; }
  }

  private sync(): void {
    const { ctx, master, pad } = this;
    if (!ctx || !master || !pad) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    pad.gain.cancelScheduledValues(now);
    if (this.enabled && !this.paused && !this.disposed) {
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
      master.gain.setTargetAtTime(0.9, now, 0.04);
      pad.gain.setTargetAtTime(0.011, now, 0.25);
    } else {
      master.gain.setTargetAtTime(0.0001, now, 0.05);
      pad.gain.setTargetAtTime(0.0001, now, 0.05);
      if (ctx.state === 'running') void ctx.suspend().catch(() => {});
    }
  }

  public setEnabled(next: boolean): boolean {
    if (this.disposed) return false;
    this.enabled = next;
    if (next) {
      if (!this.ensureContext()) { this.enabled = false; return false; }
      this.sync();
      if (!this.paused) {
        this.tone(523.25, 0.04, 0.15, 'sine', 0);
        this.tone(783.99, 0.028, 0.22, 'triangle', 0.05);
      }
    } else this.sync();
    return this.enabled;
  }

  public toggle(): boolean { return this.setEnabled(!this.enabled); }
  public setPaused(nextPaused: boolean): void { if (this.paused !== nextPaused) { this.paused = nextPaused; this.sync(); } }

  private tone(freq: number, peak: number, dur: number, type: OscillatorType, delay = 0, end?: number): void {
    if (!this.enabled || this.paused || this.disposed || !this.ctx || !this.master) return;
    try {
      const t0 = this.ctx.currentTime + Math.max(0, delay);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (end && end > 20) osc.frequency.exponentialRampToValueAtTime(end, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(this.master);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    } catch { /* ignore */ }
  }

  public playTierClick(tier: StackTierIndex, level: StackTierLevel): void {
    const base = TIER_NOTES[tier] ?? 440;
    this.tone(base, 0.045, 0.18, 'sine', 0);
    if (level >= 1) this.tone(base * 1.5, 0.024, 0.22, 'triangle', 0.035);
    if (level === 2) this.tone(base * 2.0, 0.016, 0.26, 'sine', 0.07);
  }

  public playPhaseSwitch(phase: HeroChoreographyPhaseId): void {
    for (const s of PHASE_CHORDS[phase]) this.tone(s[0], s[1], s[2], s[3], s[4], s[5]);
  }

  public playCutawayToggle(exploded: boolean): void {
    this.tone(exploded ? 240 : 460, 0.038, 0.2, 'sine', 0, exploded ? 480 : 230);
  }

  public playActorInspect(actor: HeroActorId): void {
    this.tone(actor === 'optical-auditor' ? 523.25 : 493.88, 0.036, 0.15, 'sine', 0);
    this.tone(actor === 'optical-auditor' ? 659.25 : 739.99, 0.028, 0.21, 'triangle', 0.045);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.enabled = false;
    try { this.oscA?.stop(); this.oscB?.stop(); } catch { /* ignore */ }
    this.oscA = this.oscB = null;
    this.pad = this.master = null;
    if (this.ctx) { void this.ctx.close().catch(() => {}); this.ctx = null; }
  }
}
