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
  PROBE_PACKET_COUNT,
  PROBE_PACKET_STRIDE,
  setLivingWorldPhase,
  stepLivingWorldKinematics,
  SURGE_DART_COUNT,
  SURGE_STRIDE,
} from '../heroLivingWorld';
import { StudioAudioFoley } from '../studioAudioFoley';

describe('Wave 19/21A — Context-Authentic Non-Human Interactive Machines, 4-Phase Director & Procedural Web Audio Foley', () => {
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
      expect(phase.auditorBadgeTitle.vi.length).toBeGreaterThan(6);
      expect(phase.auditorBadgeMetric.vi.length).toBeGreaterThan(4);
      expect(phase.probeBadgeTitle.en.length).toBeGreaterThan(6);
      expect(phase.probeBadgeMetric.en.length).toBeGreaterThan(4);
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

  it('advances robotic optical auditor & orbital load-probe kinematics in-place with zero buffer reallocations across all 4 phases', () => {
    const state = createLivingWorldState('edge-60fps');
    const packetsRef = state.packets;
    const surgeRef = state.surgeDarts;
    const lockRef = state.lockPulses;
    const probePacketsRef = state.probePackets;

    expect(packetsRef).toHaveLength(PACKET_POOL_COUNT * PACKET_STRIDE);
    expect(surgeRef).toHaveLength(SURGE_DART_COUNT * SURGE_STRIDE);
    expect(lockRef).toHaveLength(LOCK_PULSE_COUNT * LOCK_PULSE_STRIDE);
    expect(probePacketsRef).toHaveLength(PROBE_PACKET_COUNT * PROBE_PACKET_STRIDE);

    // Step through 50K RPS Burst phase and verify Hex Shield deployment + counter-rotating gyros
    setLivingWorldPhase(state, 'rps-burst');
    for (let f = 0; f < 45; f++) {
      stepLivingWorldKinematics(state, 0.03, 50000, 3, false);
    }
    expect(state.packets).toBe(packetsRef);
    expect(state.surgeDarts).toBe(surgeRef);
    expect(state.lockPulses).toBe(lockRef);
    expect(state.probePackets).toBe(probePacketsRef);
    expect(state.burstWeight).toBeGreaterThan(0.9);
    expect(state.probeShieldDeploy).toBeGreaterThan(0.9);
    expect(state.probeBeamCharge).toBeGreaterThan(0.9);
    expect(state.slaWeight).toBeLessThan(0.05);
    expect(state.auditorAimElevation).toBeGreaterThanOrEqual(0);
    expect(state.auditorAimElevation).toBeLessThanOrEqual(1);

    // Verify packet & probePacket progress stays strictly normalized in [0, 1) and finite
    for (let i = 0; i < PACKET_POOL_COUNT; i++) {
      const p = state.packets[i * PACKET_STRIDE];
      expect(Number.isFinite(p)).toBe(true);
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThan(1);
    }
    for (let i = 0; i < PROBE_PACKET_COUNT; i++) {
      const p = state.probePackets[i * PROBE_PACKET_STRIDE];
      expect(Number.isFinite(p)).toBe(true);
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThan(1);
    }

    // Step through Cutaway X-Ray phase and verify auditor aims toward middle tiers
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
    expect(state.probeShieldDeploy).toBeGreaterThan(0.5);
    expect(state.auditorServoPulse).toBeGreaterThanOrEqual(0);
    expect(state.auditorServoPulse).toBeLessThanOrEqual(1);
    expect(state.auditorScanSweep).toBeGreaterThanOrEqual(0);
    expect(state.auditorScanSweep).toBeLessThan(1);
  });

  it('exposes complete click-to-inspect ROI & engineering metadata for all 5 tiers and both non-human architectural machines', () => {
    expect(HERO_TIER_INSPECT_SPECS).toHaveLength(5);
    for (let i = 0; i < 5; i++) {
      const tier = HERO_TIER_INSPECT_SPECS[i];
      expect(tier.tierIndex).toBe(i);
      expect(tier.specs.length).toBeGreaterThanOrEqual(2);
      expect(tier.roiProof.vi.length).toBeGreaterThan(15);
      expect(tier.roiProof.en.length).toBeGreaterThan(15);
      expect(tier.latencyTarget.length).toBeGreaterThan(3);
    }

    expect(HERO_ACTOR_INSPECT_SPECS['optical-auditor'].badge).toBe('OPTICAL AUDITOR · 60 FPS <48KB');
    expect(HERO_ACTOR_INSPECT_SPECS['optical-auditor'].proofBullets.length).toBeGreaterThanOrEqual(2);
    expect(HERO_ACTOR_INSPECT_SPECS['load-probe'].badge).toBe('50K RPS LOAD PROBE · 99.99% SLA');
    expect(HERO_ACTOR_INSPECT_SPECS['load-probe'].proofBullets.length).toBeGreaterThanOrEqual(2);
    expect(HERO_ACTOR_INSPECT_SPECS['load-probe'].roiHighlight.en).toContain('99.99%');
  });

  it('keeps Procedural Web Audio Foley muted by default and gracefully safe in Node/headless runtime', () => {
    const foley = new StudioAudioFoley();
    expect(foley.isEnabled()).toBe(false);
    expect(foley.isPaused()).toBe(false);

    const next = foley.toggle();
    expect(typeof next).toBe('boolean');
    expect(foley.isAvailable()).toBe(false);
    expect(next).toBe(false);

    expect(() => foley.playTierClick(0, 2)).not.toThrow();
    expect(() => foley.playPhaseSwitch('rps-burst')).not.toThrow();
    expect(() => foley.playPhaseSwitch('cutaway-xray')).not.toThrow();
    expect(() => foley.playPhaseSwitch('sla-verified')).not.toThrow();
    expect(() => foley.playCutawayToggle(true)).not.toThrow();
    expect(() => foley.playActorInspect('optical-auditor')).not.toThrow();
    expect(() => foley.playActorInspect('load-probe')).not.toThrow();

    foley.setPaused(true);
    expect(foley.isPaused()).toBe(true);
    expect(() => foley.dispose()).not.toThrow();
    expect(() => foley.dispose()).not.toThrow();
  });

  it('enforces Wave 21A non-human purity, zero emojis, zero SAST, zero backdrop-filter, zero PointLight & lightweight audio', () => {
    const stageFiles = [
      'src/engines/heroLivingWorld.ts',
      'src/engines/studioAudioFoley.ts',
      'src/webgl/livingWorldOverlay.ts',
      'src/webgl/architectureStackRenderer.ts',
      'src/components/ArchitectureBlueprintStage3D.tsx',
    ];
    const strictEmojiRe = /[\u2600-\u27BF\u{1F000}-\u{1FAFF}]|\p{Emoji_Presentation}/u;
    const sastRe = /\b(dangerouslySetInnerHTML|innerHTML\s*=|eval\s*\(|new\s+Function\s*\()/;

    for (const rel of stageFiles) {
      const content = readFileSync(resolve(rootDir, rel), 'utf8');
      expect(content.match(strictEmojiRe), `Forbidden emoji/dingbat in ${rel}`).toBeNull();
      expect(sastRe.test(content), `SAST pattern in ${rel}`).toBe(false);
      expect(content).not.toContain('backdrop-blur');
      expect(content).not.toContain('backdrop-filter');
      expect(content).not.toContain('PointLight');
      expect(content).not.toMatch(/\.mp3|\.wav|\.ogg/i);
    }

    // Verify cartoon human actors are 100% retired from hero Living World engine & overlay
    const overlaySrc = readFileSync(resolve(rootDir, 'src/webgl/livingWorldOverlay.ts'), 'utf8');
    const engineSrc = readFileSync(resolve(rootDir, 'src/engines/heroLivingWorld.ts'), 'utf8');
    expect(overlaySrc).not.toContain('drawObservationDeckAndArchitect');
    expect(overlaySrc).not.toContain('drawObservationDeckAndCto');
    expect(engineSrc).not.toContain('KIẾN TRÚC SƯ');
    expect(engineSrc).not.toContain('KIỂM ĐỊNH');

    const foleyBytes = statSync(resolve(rootDir, 'src/engines/studioAudioFoley.ts')).size;
    expect(foleyBytes).toBeLessThan(6500);
  });
});
