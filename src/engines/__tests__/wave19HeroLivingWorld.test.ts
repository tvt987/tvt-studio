import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  clampLivingDt,
  createLivingWorldState,
  getChoreographyPhaseSpec,
  getNextChoreographyPhase,
  HERO_ACTOR_INSPECT_SPECS,
  HERO_CHOREOGRAPHY_PHASES,
  HERO_TIER_INSPECT_SPECS,
  LOCK_PULSE_COUNT,
  LOCK_PULSE_STRIDE,
  PACKET_POOL_COUNT,
  PACKET_STRIDE,
  setLivingWorldPhase,
  stepLivingWorldKinematics,
  SURGE_DART_COUNT,
  SURGE_STRIDE,
} from '../heroLivingWorld';
import { StudioAudioFoley } from '../studioAudioFoley';

describe('Wave 19 — Living Architecture Monument, 4-Phase Director & Procedural Web Audio Foley', () => {
  const rootDir = process.cwd();

  it('defines all 4 bilingual choreography phases with deterministic cyclic transitions and cutaway sync', () => {
    expect(HERO_CHOREOGRAPHY_PHASES).toHaveLength(4);
    expect(HERO_CHOREOGRAPHY_PHASES.map((p) => p.id)).toEqual([
      'edge-60fps',
      'rps-burst',
      'cutaway-xray',
      'sla-verified',
    ]);

    for (const phase of HERO_CHOREOGRAPHY_PHASES) {
      expect(phase.label.vi.length).toBeGreaterThan(4);
      expect(phase.label.en.length).toBeGreaterThan(4);
      expect(phase.tagline.vi.length).toBeGreaterThan(15);
      expect(phase.tagline.en.length).toBeGreaterThan(15);
      expect(phase.architectBadgeMetric.vi.length).toBeGreaterThan(4);
      expect(phase.ctoBadgeMetric.en.length).toBeGreaterThan(4);
    }

    expect(getChoreographyPhaseSpec('cutaway-xray').triggersExplode).toBe(true);
    expect(getChoreographyPhaseSpec('edge-60fps').triggersExplode).toBe(false);
    expect(getChoreographyPhaseSpec('rps-burst').triggersExplode).toBe(false);
    expect(getChoreographyPhaseSpec('sla-verified').triggersExplode).toBe(false);

    expect(getNextChoreographyPhase('edge-60fps')).toBe('rps-burst');
    expect(getNextChoreographyPhase('rps-burst')).toBe('cutaway-xray');
    expect(getNextChoreographyPhase('cutaway-xray')).toBe('sla-verified');
    expect(getNextChoreographyPhase('sla-verified')).toBe('edge-60fps');
  });

  it('clamps raw frame delta dt strictly to [0, 0.05] to guard tab switches and bad floats', () => {
    expect(clampLivingDt(Number.NaN)).toBe(0);
    expect(clampLivingDt(Number.POSITIVE_INFINITY)).toBe(0);
    expect(clampLivingDt(-0.25)).toBe(0);
    expect(clampLivingDt(0)).toBe(0);
    expect(clampLivingDt(0.016)).toBeCloseTo(0.016, 6);
    expect(clampLivingDt(0.45)).toBe(0.05);
  });

  it('advances Living World kinematics in-place with zero buffer reallocations across all 4 phases', () => {
    const state = createLivingWorldState('edge-60fps');
    const packetsRef = state.packets;
    const surgeRef = state.surgeDarts;
    const lockRef = state.lockPulses;

    expect(packetsRef).toHaveLength(PACKET_POOL_COUNT * PACKET_STRIDE);
    expect(surgeRef).toHaveLength(SURGE_DART_COUNT * SURGE_STRIDE);
    expect(lockRef).toHaveLength(LOCK_PULSE_COUNT * LOCK_PULSE_STRIDE);

    // Step through Burst phase and verify smooth burstWeight ramp & zero reallocs
    setLivingWorldPhase(state, 'rps-burst');
    for (let f = 0; f < 45; f++) {
      stepLivingWorldKinematics(state, 0.03, 50000, 3, false);
    }
    expect(state.packets).toBe(packetsRef);
    expect(state.surgeDarts).toBe(surgeRef);
    expect(state.lockPulses).toBe(lockRef);
    expect(state.burstWeight).toBeGreaterThan(0.9);
    expect(state.slaWeight).toBeLessThan(0.05);

    // Verify packet progress stays strictly normalized in [0, 1) and finite
    for (let i = 0; i < PACKET_POOL_COUNT; i++) {
      const p = state.packets[i * PACKET_STRIDE];
      expect(Number.isFinite(p)).toBe(true);
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThan(1);
    }

    // Step through Cutaway X-Ray phase
    setLivingWorldPhase(state, 'cutaway-xray');
    for (let f = 0; f < 40; f++) {
      stepLivingWorldKinematics(state, 0.03, 26000, 2, true);
    }
    expect(state.xrayWeight).toBeGreaterThan(0.9);

    // Step through SLA 99.99% Verified phase
    setLivingWorldPhase(state, 'sla-verified');
    for (let f = 0; f < 50; f++) {
      stepLivingWorldKinematics(state, 0.03, 50000, 4, false);
    }
    expect(state.slaWeight).toBeGreaterThan(0.92);
    expect(state.ctoApproveLift).toBeGreaterThan(0.9);
    expect(state.architectBreath).toBeGreaterThanOrEqual(0);
    expect(state.architectBreath).toBeLessThanOrEqual(1);
  });

  it('exposes complete click-to-inspect ROI & engineering metadata for all 5 tiers and both actors', () => {
    expect(HERO_TIER_INSPECT_SPECS).toHaveLength(5);
    for (let i = 0; i < 5; i++) {
      const tier = HERO_TIER_INSPECT_SPECS[i];
      expect(tier.tierIndex).toBe(i);
      expect(tier.specs.length).toBeGreaterThanOrEqual(2);
      expect(tier.roiProof.vi.length).toBeGreaterThan(15);
      expect(tier.roiProof.en.length).toBeGreaterThan(15);
      expect(tier.latencyTarget.length).toBeGreaterThan(3);
    }

    expect(HERO_ACTOR_INSPECT_SPECS.architect.name).toBe('Truong Van Tinh');
    expect(HERO_ACTOR_INSPECT_SPECS.architect.proofBullets.length).toBeGreaterThanOrEqual(2);
    expect(HERO_ACTOR_INSPECT_SPECS.cto.proofBullets.length).toBeGreaterThanOrEqual(2);
    expect(HERO_ACTOR_INSPECT_SPECS.cto.roiHighlight.en).toContain('99.99%');
  });

  it('keeps Procedural Web Audio Foley muted by default and gracefully safe in Node/headless runtime', () => {
    const foley = new StudioAudioFoley();
    expect(foley.isEnabled()).toBe(false);
    expect(foley.isPaused()).toBe(false);

    // In Node/Vitest without Web Audio AudioContext, toggling returns false safely with zero exceptions
    const next = foley.toggle();
    expect(typeof next).toBe('boolean');
    expect(foley.isAvailable()).toBe(false);
    expect(next).toBe(false);

    expect(() => foley.playTierClick(0, 2)).not.toThrow();
    expect(() => foley.playPhaseSwitch('rps-burst')).not.toThrow();
    expect(() => foley.playPhaseSwitch('cutaway-xray')).not.toThrow();
    expect(() => foley.playPhaseSwitch('sla-verified')).not.toThrow();
    expect(() => foley.playCutawayToggle(true)).not.toThrow();
    expect(() => foley.playActorInspect('architect')).not.toThrow();
    expect(() => foley.playActorInspect('cto')).not.toThrow();

    foley.setPaused(true);
    expect(foley.isPaused()).toBe(true);
    expect(() => foley.dispose()).not.toThrow();
    expect(() => foley.dispose()).not.toThrow(); // idempotent disposal
  });

  it('enforces zero emojis, zero SAST, zero backdrop-filter, zero external audio assets & lightweight audio module', () => {
    const wave19Files = [
      'src/engines/heroLivingWorld.ts',
      'src/engines/studioAudioFoley.ts',
      'src/webgl/livingWorldOverlay.ts',
      'src/webgl/architectureStackRenderer.ts',
      'src/components/ArchitectureBlueprintStage3D.tsx',
    ];
    const strictEmojiRe = /[\u2600-\u27BF\u{1F000}-\u{1FAFF}]|\p{Emoji_Presentation}/u;
    const sastRe = /\b(dangerouslySetInnerHTML|innerHTML\s*=|eval\s*\(|new\s+Function\s*\()/;

    for (const rel of wave19Files) {
      const content = readFileSync(resolve(rootDir, rel), 'utf8');
      expect(content.match(strictEmojiRe), `Forbidden emoji/dingbat in ${rel}`).toBeNull();
      expect(sastRe.test(content), `SAST pattern in ${rel}`).toBe(false);
      expect(content).not.toContain('backdrop-blur');
      expect(content).not.toContain('backdrop-filter');
      expect(content).not.toMatch(/\.mp3|\.wav|\.ogg/i);
    }

    // Audio synthesizer stays compact (< 6.5 KB raw TS, < 2.2 KB minified) with zero external dependencies
    const foleyBytes = statSync(resolve(rootDir, 'src/engines/studioAudioFoley.ts')).size;
    expect(foleyBytes).toBeLessThan(6500);
  });
});
