import React, { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatMoney } from '../engines/catalog';
import {
  createLivingWorldState,
  getChoreographyPhaseSpec,
  getNextChoreographyPhase,
  HERO_ACTOR_INSPECT_SPECS,
  HERO_CHOREOGRAPHY_PHASES,
  HERO_TIER_INSPECT_SPECS,
  setLivingWorldPhase,
  stepLivingWorldKinematics,
  type HeroActorId,
  type HeroChoreographyPhaseId,
  type LivingWorldDirectorState,
} from '../engines/heroLivingWorld';
import {
  buildStackA4Proposal,
  calculateStackQuote,
  cycleStackTierLevel,
  STACK_PRESETS,
  STACK_TIERS,
  type StackLightingMode,
  type StackPresetId,
  type StackTierIndex,
  type StackTierLevel,
} from '../engines/stackBlueprint3d';
import { StudioAudioFoley } from '../engines/studioAudioFoley';
import type { Currency, Locale, TemplateProduct, ThemeMode } from '../engines/types';
import type { A4ProposalPayload } from './ArchitectureConfiguratorSection';
import { ArchitectureStackWebGL2Renderer } from '../webgl/architectureStackRenderer';
import { LivingWorldOverlayRenderer, type StageFrameSync } from '../webgl/livingWorldOverlay';
import {
  IconActivity,
  IconClose,
  IconCode,
  IconExternal,
  IconLayers,
  IconPlay,
  IconPrinter,
  IconSliders,
  IconVolumeOff,
  IconVolumeOn,
} from './Icons';

interface ArchitectureBlueprintStage3DProps {
  locale: Locale;
  currency: Currency;
  theme: ThemeMode;
  products: TemplateProduct[];
  paused?: boolean;
  onExportA4Proposal: (payload: A4ProposalPayload) => void;
  onOpenAuditSow?: () => void;
  onOpenSandbox?: (product: TemplateProduct) => void;
}

type StageMode = 'quantum' | 'flagships';
type InspectorTarget =
  | { kind: 'tier'; tierIndex: StackTierIndex }
  | { kind: 'actor'; actorId: HeroActorId }
  | null;

const DEFAULT_PRESET = STACK_PRESETS[0];
const HOVER_SAMPLE_INTERVAL_MS = 40;
const AUTO_CYCLE_INTERVAL_MS = 7500;

const VIP_3D_FLAGSHIP_IDS = [
  'aurora-fusion-tokamak',
  'vortex-cfd-aero',
  'chronos-horology',
  'velox-ev-motors',
  'aeroforge-digital-twin',
  'helix-protein-forge',
] as const;

export const ArchitectureBlueprintStage3D: React.FC<ArchitectureBlueprintStage3DProps> = ({
  locale,
  currency,
  theme,
  products,
  paused = false,
  onExportA4Proposal,
  onOpenAuditSow,
  onOpenSandbox,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<ArchitectureStackWebGL2Renderer | null>(null);
  const overlayRef = useRef<LivingWorldOverlayRenderer | null>(null);
  const foleyRef = useRef<StudioAudioFoley | null>(null);
  const directorRef = useRef<LivingWorldDirectorState>(createLivingWorldState('edge-60fps'));

  const hoveredTierRef = useRef<StackTierIndex | -1>(-1);
  const hoveredActorRef = useRef<HeroActorId | null>(null);
  const lastHoverSampleMsRef = useRef<number>(0);
  const dragRef = useRef<{ active: boolean; moved: boolean; x: number; y: number }>({
    active: false,
    moved: false,
    x: 0,
    y: 0,
  });

  const [stageMode, setStageMode] = useState<StageMode>('quantum');
  const [activeFlagshipId, setActiveFlagshipId] = useState<string>(VIP_3D_FLAGSHIP_IDS[0]);

  const [levels, setLevels] = useState<
    [StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel]
  >([...DEFAULT_PRESET.levels]);
  const [presetId, setPresetId] = useState<StackPresetId | 'custom'>(DEFAULT_PRESET.id);
  const [selectedTier, setSelectedTier] = useState<StackTierIndex>(0);
  const [lightingMode, setLightingMode] = useState<StackLightingMode>(
    theme === 'light' ? 'daylight' : 'obsidian'
  );
  const [exploded, setExploded] = useState<boolean>(false);
  const [activePhase, setActivePhase] = useState<HeroChoreographyPhaseId>('edge-60fps');
  const [autoCycle, setAutoCycle] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [inspector, setInspector] = useState<InspectorTarget>(null);

  const fpsPillRef = useRef<HTMLSpanElement | null>(null);
  const [webglError, setWebglError] = useState<boolean>(false);

  // Refs read by the 60 FPS overlay render loop (ZERO React re-render pressure!)
  const localeRef = useRef<Locale>(locale);
  const explodedRef = useRef<boolean>(exploded);
  const inspectorRef = useRef<InspectorTarget>(inspector);
  localeRef.current = locale;
  explodedRef.current = exploded;
  inspectorRef.current = inspector;

  const vipFlagships = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    return VIP_3D_FLAGSHIP_IDS.map((id) => byId.get(id)).filter(
      (item): item is TemplateProduct => Boolean(item)
    );
  }, [products]);

  const activeFlagship = useMemo(
    () => vipFlagships.find((p) => p.id === activeFlagshipId) ?? vipFlagships[0] ?? null,
    [vipFlagships, activeFlagshipId]
  );

  const effectivePaused = paused || stageMode === 'flagships';

  useEffect(() => {
    setLightingMode(theme === 'light' ? 'daylight' : 'obsidian');
  }, [theme]);

  const quote = useMemo(() => calculateStackQuote(levels, presetId), [levels, presetId]);
  const activeTierSpec = STACK_TIERS[selectedTier];
  const activeTierLevelSpec = activeTierSpec.levels[levels[selectedTier]];
  const activePhaseSpec = useMemo(() => getChoreographyPhaseSpec(activePhase), [activePhase]);

  // Synchronized Living World frame callback invoked inside WebGL2 renderFrame (single rAF loop!)
  const handleFrameSync = useCallback((sync: StageFrameSync) => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const director = directorRef.current;
    if (!sync.isReduced) {
      stepLivingWorldKinematics(
        director,
        sync.dt,
        sync.targetRps,
        sync.selectedTier,
        explodedRef.current
      );
    }
    const currInspect = inspectorRef.current;
    overlay.render(sync, director, {
      locale: localeRef.current,
      hoveredActor: hoveredActorRef.current,
      inspectedActor: currInspect?.kind === 'actor' ? currInspect.actorId : null,
      inspectedTier: currInspect?.kind === 'tier' ? currInspect.tierIndex : null,
    });
  }, []);

  // Mount WebGL2 Renderer + Synchronized Canvas2D Overlay + Opt-in Web Audio Foley
  useEffect(() => {
    const canvas = canvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    if (!canvas) return;

    const foley = new StudioAudioFoley();
    foleyRef.current = foley;

    let overlay: LivingWorldOverlayRenderer | null = null;
    if (overlayCanvas) {
      try {
        overlay = new LivingWorldOverlayRenderer(overlayCanvas);
        overlayRef.current = overlay;
      } catch {
        overlay = null;
      }
    }

    let renderer: ArchitectureStackWebGL2Renderer | null = null;
    try {
      renderer = new ArchitectureStackWebGL2Renderer(
        canvas,
        {
          levels,
          selectedTier,
          hoveredTier: hoveredTierRef.current,
          targetRps: quote.targetRps,
          lightingMode,
          exploded,
          uiTheme: theme,
        },
        (sampleFps) => {
          if (fpsPillRef.current) {
            fpsPillRef.current.textContent = `${sampleFps} FPS`;
          }
        },
        handleFrameSync
      );
      if (effectivePaused) {
        renderer.setPaused(true);
      }
      rendererRef.current = renderer;
    } catch {
      setWebglError(true);
      foley.dispose();
      overlay?.dispose();
      return;
    }

    let resizeRafId = 0;
    const observer = new ResizeObserver(() => {
      if (resizeRafId) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        renderer?.resize();
        renderer?.forceSyncOverlay();
      });
    });
    observer.observe(canvas);

    // Dynamic modifier-only non-passive wheel listener: zero compositor scroll blocking when scrolling page
    let wheelAttached = false;
    const onModifierWheel = (ev: WheelEvent) => {
      if (!(ev.ctrlKey || ev.metaKey || ev.altKey)) return;
      ev.preventDefault();
      renderer?.zoomBy(ev.deltaY);
    };
    const attachWheelIfNeeded = (ev: KeyboardEvent) => {
      if (!wheelAttached && (ev.key === 'Control' || ev.key === 'Meta' || ev.key === 'Alt')) {
        canvas.addEventListener('wheel', onModifierWheel, { passive: false });
        wheelAttached = true;
      }
    };
    const detachWheelIfReleased = (ev: KeyboardEvent) => {
      if (wheelAttached && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        canvas.removeEventListener('wheel', onModifierWheel);
        wheelAttached = false;
      }
    };
    const detachWheelOnBlur = () => {
      if (wheelAttached) {
        canvas.removeEventListener('wheel', onModifierWheel);
        wheelAttached = false;
      }
    };
    const onVisibility = () => {
      foley.setPaused(document.hidden || effectivePaused);
    };
    const onPauseBgEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{ paused?: boolean }>).detail;
      foley.setPaused(Boolean(detail?.paused) || document.hidden);
    };

    window.addEventListener('keydown', attachWheelIfNeeded, { passive: true });
    window.addEventListener('keyup', detachWheelIfReleased, { passive: true });
    window.addEventListener('blur', detachWheelOnBlur, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('tvt:pause-bg-webgl', onPauseBgEvent as EventListener);

    return () => {
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      if (wheelAttached) canvas.removeEventListener('wheel', onModifierWheel);
      window.removeEventListener('keydown', attachWheelIfNeeded);
      window.removeEventListener('keyup', detachWheelIfReleased);
      window.removeEventListener('blur', detachWheelOnBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('tvt:pause-bg-webgl', onPauseBgEvent as EventListener);
      observer.disconnect();
      renderer?.dispose();
      rendererRef.current = null;
      overlay?.dispose();
      overlayRef.current = null;
      foley.dispose();
      foleyRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    rendererRef.current?.setPaused(effectivePaused);
    foleyRef.current?.setPaused(effectivePaused || document.hidden);
  }, [effectivePaused]);

  useEffect(() => {
    rendererRef.current?.updateState({
      levels,
      selectedTier,
      hoveredTier: hoveredTierRef.current,
      targetRps: quote.targetRps,
      lightingMode,
      exploded,
      uiTheme: theme,
    });
    rendererRef.current?.forceSyncOverlay();
  }, [levels, selectedTier, quote.targetRps, lightingMode, exploded, theme, locale, inspector]);

  const applyChoreographyPhase = useCallback(
    (phaseId: HeroChoreographyPhaseId, userInitiated: boolean) => {
      const spec = getChoreographyPhaseSpec(phaseId);
      setLivingWorldPhase(directorRef.current, phaseId);
      if (stageMode !== 'quantum') {
        setStageMode('quantum');
      }
      rendererRef.current?.setCameraTarget(
        spec.cameraAzimuth,
        spec.cameraElevation,
        spec.cameraDistance
      );
      if (userInitiated) {
        foleyRef.current?.playPhaseSwitch(phaseId);
      }
      startTransition(() => {
        setActivePhase(phaseId);
        setSelectedTier(spec.focusTier);
        setExploded(spec.triggersExplode);
        if (userInitiated) {
          setAutoCycle(false);
        }
      });
      rendererRef.current?.forceSyncOverlay();
    },
    [stageMode]
  );

  // Gentle Auto-Cycle Choreography timer (pauses cleanly when hidden, paused, or inspecting!)
  useEffect(() => {
    if (!autoCycle || effectivePaused || inspector !== null) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const next = getNextChoreographyPhase(directorRef.current.phase);
      applyChoreographyPhase(next, false);
    }, AUTO_CYCLE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [autoCycle, effectivePaused, inspector, applyChoreographyPhase]);

  const handleSelectPreset = (id: StackPresetId) => {
    const found = STACK_PRESETS.find((p) => p.id === id);
    if (!found) return;
    const focusTier: StackTierIndex =
      id === 'luxury-3d-storefront'
        ? 0
        : id === 'b2b-saas-erp'
          ? 1
          : id === 'applied-ai-rag'
            ? 4
            : 2;
    if (stageMode !== 'quantum') {
      setStageMode('quantum');
    }
    rendererRef.current?.nudgeCameraForTier(focusTier);
    foleyRef.current?.playTierClick(focusTier, found.levels[focusTier]);
    startTransition(() => {
      setLevels([...found.levels]);
      setPresetId(found.id);
      setSelectedTier(focusTier);
    });
  };

  const handleCycleTier = (tierIdx: StackTierIndex, openInspector = true) => {
    const nextLevels = cycleStackTierLevel(levels, tierIdx);
    rendererRef.current?.nudgeCameraForTier(tierIdx);
    foleyRef.current?.playTierClick(tierIdx, nextLevels[tierIdx]);
    startTransition(() => {
      setSelectedTier(tierIdx);
      setLevels(nextLevels);
      setPresetId('custom');
      if (openInspector) {
        setInspector({ kind: 'tier', tierIndex: tierIdx });
      }
    });
  };

  const handleSetTierLevelDirect = (tierIdx: StackTierIndex, targetLvl: StackTierLevel) => {
    if (levels[tierIdx] === targetLvl) return;
    const nextLevels: [
      StackTierLevel,
      StackTierLevel,
      StackTierLevel,
      StackTierLevel,
      StackTierLevel,
    ] = [levels[0], levels[1], levels[2], levels[3], levels[4]];
    nextLevels[tierIdx] = targetLvl;
    foleyRef.current?.playTierClick(tierIdx, targetLvl);
    startTransition(() => {
      setLevels(nextLevels);
      setSelectedTier(tierIdx);
      setPresetId('custom');
    });
  };

  const handleToggleCutaway = () => {
    const nextExploded = !exploded;
    foleyRef.current?.playCutawayToggle(nextExploded);
    const nextPhase: HeroChoreographyPhaseId = nextExploded
      ? 'cutaway-xray'
      : activePhase === 'cutaway-xray'
        ? 'edge-60fps'
        : activePhase;
    setLivingWorldPhase(directorRef.current, nextPhase);
    startTransition(() => {
      setExploded(nextExploded);
      setActivePhase(nextPhase);
      setAutoCycle(false);
    });
  };

  const handleToggleSound = () => {
    const foley = foleyRef.current;
    if (!foley) return;
    const next = foley.toggle();
    setSoundEnabled(next);
  };

  const handleCycleLighting = () => {
    startTransition(() => {
      setLightingMode((prev) =>
        prev === 'obsidian' ? 'daylight' : prev === 'daylight' ? 'thermal' : 'obsidian'
      );
    });
  };

  const handleOpenA4Proposal = () => {
    const payload = buildStackA4Proposal(levels, presetId, products);
    onExportA4Proposal(payload);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, moved: false, x: e.clientX, y: e.clientY };
    e.currentTarget.style.cursor = 'grabbing';
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.x;
      const dy = e.clientY - dragRef.current.y;
      if (Math.hypot(dx, dy) > 4) {
        dragRef.current.moved = true;
      }
      dragRef.current.x = e.clientX;
      dragRef.current.y = e.clientY;
      renderer.orbitBy(dx, dy);
      return;
    }

    const now = performance.now();
    if (renderer.isScrolling() || now - lastHoverSampleMsRef.current < HOVER_SAMPLE_INTERVAL_MS) {
      return;
    }
    lastHoverSampleMsRef.current = now;

    // 1. Check interactive flanking machines (Optical Auditor & Load Probe) first (cached rect = 0 layout thrash!)
    const rect = renderer.getCachedRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    const actorHit = overlayRef.current?.pickActorAtLocalPoint(localX, localY) ?? null;

    if (actorHit !== hoveredActorRef.current) {
      hoveredActorRef.current = actorHit;
      renderer.forceSyncOverlay();
    }

    if (actorHit) {
      if (hoveredTierRef.current !== -1) {
        hoveredTierRef.current = -1;
        renderer.setHoveredTier(-1);
      }
      e.currentTarget.style.cursor = 'pointer';
      return;
    }

    // 2. Raycast 3D 5-tier architecture monolith
    const hit = renderer.pickTierAtClientPoint(e.clientX, e.clientY);
    if (hit !== hoveredTierRef.current) {
      hoveredTierRef.current = hit;
      e.currentTarget.style.cursor = hit !== -1 ? 'pointer' : 'grab';
      renderer.setHoveredTier(hit);
    } else if (!actorHit) {
      e.currentTarget.style.cursor = hit !== -1 ? 'pointer' : 'grab';
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    e.currentTarget.style.cursor =
      hoveredActorRef.current || hoveredTierRef.current !== -1 ? 'pointer' : 'grab';

    if (!wasMoved && rendererRef.current) {
      // 1. Direct Click-to-Inspect Actor
      const rect = rendererRef.current.getCachedRect();
      const actorHit =
        overlayRef.current?.pickActorAtLocalPoint(e.clientX - rect.left, e.clientY - rect.top) ??
        null;
      if (actorHit) {
        foleyRef.current?.playActorInspect(actorHit);
        startTransition(() => {
          setInspector((prev) =>
            prev?.kind === 'actor' && prev.actorId === actorHit
              ? null
              : { kind: 'actor', actorId: actorHit }
          );
        });
        return;
      }

      // 2. Direct Click-to-Inspect Tier (and cycle level smoothly if already inspecting that tier!)
      const hit = rendererRef.current.pickTierAtClientPoint(e.clientX, e.clientY);
      if (hit !== -1) {
        const alreadyInspecting = inspector?.kind === 'tier' && inspector.tierIndex === hit;
        if (alreadyInspecting) {
          handleCycleTier(hit, true);
        } else {
          rendererRef.current.nudgeCameraForTier(hit);
          foleyRef.current?.playTierClick(hit, levels[hit]);
          startTransition(() => {
            setSelectedTier(hit);
            setInspector({ kind: 'tier', tierIndex: hit });
          });
        }
      } else if (inspector !== null) {
        startTransition(() => setInspector(null));
      }
    }
  };

  const formattedQuote =
    currency === 'VND'
      ? formatMoney(quote.turnkeyVnd, 'VND')
      : formatMoney(quote.turnkeyUsd, 'USD');

  const lightingLabel =
    lightingMode === 'obsidian'
      ? 'Obsidian'
      : lightingMode === 'daylight'
        ? 'Daylight'
        : 'Thermal';

  const inspectedTierData =
    inspector?.kind === 'tier'
      ? {
          tier: STACK_TIERS[inspector.tierIndex],
          spec: HERO_TIER_INSPECT_SPECS[inspector.tierIndex],
          level: levels[inspector.tierIndex],
        }
      : null;

  const inspectedActorData =
    inspector?.kind === 'actor' ? HERO_ACTOR_INSPECT_SPECS[inspector.actorId] : null;

  return (
    <div
      className="card-luxury card-ultra flex flex-col overflow-hidden rounded-3xl"
      data-testid="hero-webgl2-stage-card"
    >
      <div className="relative h-[410px] w-full overflow-hidden bg-[#090d16] sm:h-[470px] lg:h-[514px]">
        <canvas
          ref={canvasRef}
          data-testid="hero-architecture-canvas"
          aria-label={
            locale === 'vi'
              ? 'Mô hình WebGL2 5 tầng kiến trúc doanh nghiệp tương tác'
              : 'Interactive WebGL2 5-tier enterprise architecture stack'
          }
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={(e) => {
            dragRef.current.active = false;
            if (hoveredTierRef.current !== -1) {
              hoveredTierRef.current = -1;
              e.currentTarget.style.cursor = 'grab';
              rendererRef.current?.setHoveredTier(-1);
            }
            if (hoveredActorRef.current !== null) {
              hoveredActorRef.current = null;
              rendererRef.current?.forceSyncOverlay();
            }
          }}
          className="block h-full w-full touch-pan-y select-none"
          style={{
            width: '100%',
            height: '100%',
            cursor: 'grab',
            visibility: stageMode === 'quantum' ? 'visible' : 'hidden',
          }}
        />

        {/* Synchronized HiDPI Living World Canvas2D Overlay (Optical Auditor Rig, Load Probe Drone, Packet Shuttles, Hex SLA Shield & SLA Halo) */}
        <canvas
          ref={overlayCanvasRef}
          data-testid="hero-living-world-overlay"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block h-full w-full select-none"
          style={{
            width: '100%',
            height: '100%',
            visibility: stageMode === 'quantum' && !webglError ? 'visible' : 'hidden',
          }}
        />

        {webglError && stageMode === 'quantum' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#090d16]/95 p-6 text-center text-xs text-slate-300">
            WebGL2 Hardware Context Unavailable
          </div>
        )}

        {/* VIP 3D Flagships Instant Interactive Gallery Mode (pauses WebGL2 cleanly -> 0 GPU cost!) */}
        {stageMode === 'flagships' && activeFlagship && (
          <div
            data-testid="vip-flagships-stage"
            className="absolute inset-0 flex flex-col justify-between bg-[#080c14]"
          >
            <img
              src={activeFlagship.previewImage}
              alt={activeFlagship.name}
              className="absolute inset-0 h-full w-full object-cover object-top"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(7,10,18,0.82) 0%, rgba(7,10,18,0.12) 26%, rgba(7,10,18,0.22) 55%, rgba(7,10,18,0.96) 100%)',
              }}
            />

            <div className="h-14 shrink-0" />

            <div className="relative z-10 flex flex-col gap-3 px-4 pb-3.5">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-lg rounded-2xl border border-white/15 bg-[#090d16]/94 px-3.5 py-2.5 text-white">
                  <div className="font-mono-num flex flex-wrap items-center gap-2 text-[10px] font-bold tracking-wider uppercase">
                    <span className="text-[#ff8a3d]">VIP 3D FLAGSHIP</span>
                    <span className="text-white/30">|</span>
                    <span className="text-[#22d3ee]">{activeFlagship.metricsBadge}</span>
                  </div>
                  <h3 className="mt-0.5 text-sm font-extrabold tracking-tight text-white sm:text-base">
                    {activeFlagship.name}
                  </h3>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-300">
                    {activeFlagship.subtitle[locale]}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={activeFlagship.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="flagship-open-live-btn"
                    className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                  >
                    <span>{locale === 'vi' ? 'Mở Live 3D ↗' : 'Open Live 3D ↗'}</span>
                    <IconExternal className="h-3.5 w-3.5" />
                  </a>
                  {onOpenSandbox && (
                    <button
                      type="button"
                      data-testid="flagship-open-sandbox-btn"
                      onClick={() => onOpenSandbox(activeFlagship)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#0d1320] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#22d3ee]"
                    >
                      <IconPlay className="h-3 w-3 text-[#22d3ee]" />
                      <span>{locale === 'vi' ? 'Xem Trong Sandbox' : 'Open in Sandbox'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div
                className="grid grid-cols-3 gap-2 sm:grid-cols-6"
                role="tablist"
                aria-label={locale === 'vi' ? 'Chọn tác phẩm 3D VIP Pro' : 'Select VIP 3D flagship'}
              >
                {vipFlagships.map((item) => {
                  const isCurrent = item.id === activeFlagship.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      data-testid={`vip-flagship-thumb-${item.id}`}
                      onClick={() => setActiveFlagshipId(item.id)}
                      className="group relative overflow-hidden rounded-xl border text-left transition-colors"
                      style={{
                        borderColor: isCurrent ? '#ff6e3d' : 'rgba(255,255,255,0.16)',
                        backgroundColor: '#0b101b',
                      }}
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden">
                        <img
                          src={item.previewImage}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-cover object-top transition-transform duration-200 group-hover:scale-105"
                        />
                      </div>
                      <div className="truncate bg-[#090d16]/95 px-1.5 py-1 text-[10px] font-semibold text-white">
                        {item.name.replace(/\s+v\d+\.\d+$/, '')}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Unified Single-Row Top Control Bar */}
        <div className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-1.5">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            {/* Sleek 2-Mode Stage Switcher Pill */}
            <div
              className="inline-flex items-center rounded-xl border border-white/15 bg-[#090d16]/94 p-0.5"
              role="tablist"
              aria-label="Hero 3D stage mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={stageMode === 'quantum'}
                data-testid="stage-mode-quantum"
                onClick={() => setStageMode('quantum')}
                className="font-mono-num rounded-[9px] px-2.5 py-1 text-[10.5px] font-bold whitespace-nowrap transition-colors"
                style={{
                  backgroundColor: stageMode === 'quantum' ? '#ff4d00' : 'transparent',
                  color: stageMode === 'quantum' ? '#ffffff' : '#cbd5e1',
                }}
              >
                Quantum Core 3D
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={stageMode === 'flagships'}
                data-testid="stage-mode-flagships"
                onClick={() => setStageMode('flagships')}
                className="font-mono-num rounded-[9px] px-2.5 py-1 text-[10.5px] font-bold whitespace-nowrap transition-colors"
                style={{
                  backgroundColor: stageMode === 'flagships' ? '#ff4d00' : 'transparent',
                  color: stageMode === 'flagships' ? '#ffffff' : '#cbd5e1',
                }}
              >
                VIP 3D Flagships
              </button>
            </div>

            {stageMode === 'quantum' && (
              <div
                data-testid="hero-stage-hud-pill"
                className="font-mono-num inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#090d16]/94 px-2.5 py-1.5 text-[10.5px] font-semibold whitespace-nowrap text-white"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
                <span ref={fpsPillRef} data-testid="live-fps-pill" className="text-[#10b981] tabular-nums">
                  60 FPS
                </span>
                <span className="text-white/30">|</span>
                <span className="text-[#ff8a3d]">{(quote.targetRps / 1000).toFixed(0)}k RPS</span>
              </div>
            )}
          </div>

          {stageMode === 'quantum' && (
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              {/* Opt-In Procedural Web Audio Studio Foley Toggle (Muted by default!) */}
              <button
                type="button"
                data-testid="stage-sound-btn"
                aria-pressed={soundEnabled}
                onClick={handleToggleSound}
                className="font-mono-num inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[10.5px] font-semibold whitespace-nowrap text-white transition-colors"
                style={{
                  backgroundColor: soundEnabled ? 'rgba(16, 185, 129, 0.22)' : 'rgba(9, 13, 22, 0.94)',
                  borderColor: soundEnabled ? '#10b981' : 'rgba(255, 255, 255, 0.2)',
                }}
              >
                {soundEnabled ? (
                  <IconVolumeOn className="h-3.5 w-3.5 text-[#10e898]" />
                ) : (
                  <IconVolumeOff className="h-3.5 w-3.5 text-slate-400" />
                )}
                <span>
                  {locale === 'vi'
                    ? soundEnabled
                      ? 'Âm Thanh: BẬT'
                      : 'Âm Thanh: TẮT'
                    : soundEnabled
                      ? 'Sound: ON'
                      : 'Sound: OFF'}
                </span>
              </button>

              <button
                type="button"
                data-testid="stage-lighting-btn"
                onClick={handleCycleLighting}
                className="font-mono-num hidden items-center gap-1.5 rounded-xl border border-white/20 bg-[#090d16]/94 px-2.5 py-1.5 text-[10.5px] font-semibold whitespace-nowrap text-white transition-colors hover:border-[#ff4d00] sm:inline-flex"
              >
                <IconSliders className="h-3.5 w-3.5 text-[#ff6e3d]" />
                <span>{lightingLabel}</span>
              </button>

              <button
                type="button"
                data-testid="stage-cutaway-btn"
                onClick={handleToggleCutaway}
                className="font-mono-num inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[10.5px] font-semibold whitespace-nowrap text-white transition-colors"
                style={{
                  backgroundColor: exploded ? '#ff4d00' : 'rgba(9,13,22,0.94)',
                  borderColor: exploded ? '#ff4d00' : 'rgba(255,255,255,0.2)',
                }}
              >
                <IconLayers className="h-3.5 w-3.5" />
                <span>{exploded ? (locale === 'vi' ? 'Thu Gọn' : 'Assembled') : (locale === 'vi' ? 'Mổ Xẻ 3D' : 'Cutaway')}</span>
              </button>

              <button
                type="button"
                aria-label="Zoom in 3D blueprint"
                title="Zoom in (or Ctrl+Scroll)"
                onClick={() => rendererRef.current?.zoomBy(-180)}
                className="font-mono-num hidden h-7 w-7 items-center justify-center rounded-xl border border-white/20 bg-[#090d16]/94 text-xs font-bold text-white transition-colors hover:border-[#ff4d00] sm:inline-flex"
              >
                +
              </button>
              <button
                type="button"
                aria-label="Zoom out 3D blueprint"
                title="Zoom out (or Ctrl+Scroll)"
                onClick={() => rendererRef.current?.zoomBy(180)}
                className="font-mono-num hidden h-7 w-7 items-center justify-center rounded-xl border border-white/20 bg-[#090d16]/94 text-xs font-bold text-white transition-colors hover:border-[#ff4d00] sm:inline-flex"
              >
                -
              </button>
            </div>
          )}
        </div>

        {/* Direct Click-to-Inspect Tier OR Actor Popover (cleanly docked below top HUD) */}
        {stageMode === 'quantum' && (inspectedTierData || inspectedActorData) && (
          <div
            data-testid="stage-inspector-popover"
            role="dialog"
            aria-label={
              inspectedTierData
                ? inspectedTierData.tier.title[locale]
                : inspectedActorData?.name ?? 'Inspector'
            }
            className={`absolute top-14 z-30 w-[min(320px,calc(100%-24px))] rounded-2xl border bg-[#090d16]/96 p-3.5 text-white shadow-2xl ${
              inspector?.kind === 'actor' && inspector.actorId === 'load-probe' ? 'right-3' : 'left-3'
            }`}
            style={{
              borderColor: inspectedTierData
                ? inspectedTierData.spec.accentHex
                : inspectedActorData?.accentHex ?? 'rgba(255,255,255,0.2)',
            }}
          >
            {inspectedTierData && (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div
                      className="font-mono-num text-[10px] font-bold tracking-wider uppercase"
                      style={{ color: inspectedTierData.spec.accentHex }}
                    >
                      {inspectedTierData.spec.roleBadge[locale]}
                    </div>
                    <h4 className="mt-0.5 text-xs font-extrabold leading-snug text-white">
                      {inspectedTierData.spec.headline[locale]}
                    </h4>
                  </div>
                  <button
                    type="button"
                    aria-label="Close inspector"
                    onClick={() => startTransition(() => setInspector(null))}
                    className="rounded-lg border border-white/15 bg-white/5 p-1 text-slate-300 transition-colors hover:text-white"
                  >
                    <IconClose className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="font-mono-num mt-2 flex items-center gap-2 text-[10px]">
                  <span className="rounded-md bg-white/10 px-2 py-0.5 font-bold text-[#22d3ee]">
                    {inspectedTierData.spec.latencyTarget}
                  </span>
                  <span className="rounded-md bg-white/10 px-2 py-0.5 font-bold text-[#10e898]">
                    {inspectedTierData.spec.throughputCeiling}
                  </span>
                </div>

                <ul className="mt-2 space-y-1 text-[11px] leading-snug text-slate-300">
                  {inspectedTierData.spec.specs.map((line) => (
                    <li key={line.en} className="flex items-start gap-1.5">
                      <span
                        className="mt-1.5 h-1 w-1 shrink-0 rounded-full"
                        style={{ backgroundColor: inspectedTierData.spec.accentHex }}
                      />
                      <span>{line[locale]}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-[10.5px] font-medium leading-snug text-emerald-200">
                  {inspectedTierData.spec.roiProof[locale]}
                </div>

                {/* Direct 1-Click Capacity Tier Selector (STD / PRO / ULTRA) */}
                <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-white/10 pt-2">
                  <span className="font-mono-num text-[10px] font-semibold uppercase text-slate-400">
                    {locale === 'vi' ? 'Cấp Cấu Hình:' : 'Capacity Tier:'}
                  </span>
                  <div className="inline-flex items-center gap-1">
                    {([0, 1, 2] as const).map((lvl) => {
                      const active = inspectedTierData.level === lvl;
                      const tag = inspectedTierData.tier.levels[lvl].tag;
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => handleSetTierLevelDirect(inspectedTierData.tier.index, lvl)}
                          className="font-mono-num rounded-md border px-2 py-0.5 text-[10px] font-bold transition-colors"
                          style={{
                            backgroundColor: active ? '#ff4d00' : 'rgba(255,255,255,0.06)',
                            borderColor: active ? '#ff4d00' : 'rgba(255,255,255,0.16)',
                            color: active ? '#ffffff' : '#cbd5e1',
                          }}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {inspectedActorData && (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div
                      className="font-mono-num text-[10px] font-bold tracking-wider uppercase"
                      style={{ color: inspectedActorData.accentHex }}
                    >
                      {inspectedActorData.badge}
                    </div>
                    <h4 className="mt-0.5 text-xs font-extrabold text-white">
                      {inspectedActorData.name}
                    </h4>
                    <div className="text-[10.5px] text-slate-400">
                      {inspectedActorData.role[locale]}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close inspector"
                    onClick={() => startTransition(() => setInspector(null))}
                    className="rounded-lg border border-white/15 bg-white/5 p-1 text-slate-300 transition-colors hover:text-white"
                  >
                    <IconClose className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="mt-2 text-[11px] leading-snug text-slate-200">
                  {inspectedActorData.summary[locale]}
                </p>

                <ul className="mt-2 space-y-1 text-[10.5px] leading-snug text-slate-300">
                  {inspectedActorData.proofBullets.map((item) => (
                    <li key={item.en} className="flex items-start gap-1.5">
                      <span
                        className="mt-1.5 h-1 w-1 shrink-0 rounded-full"
                        style={{ backgroundColor: inspectedActorData.accentHex }}
                      />
                      <span>{item[locale]}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-2 rounded-xl border border-white/12 bg-white/5 px-2.5 py-1.5 text-[10.5px] font-medium leading-snug text-[#ff9f68]">
                  {inspectedActorData.roiHighlight[locale]}
                </div>
              </>
            )}
          </div>
        )}

        {/* Bottom Center Quick T1..T5 Tier Pills (Positioned cleanly between Left & Right Observation Decks!) */}
        {stageMode === 'quantum' && (
          <div className="pointer-events-none absolute right-2 bottom-2.5 left-2 z-10 flex justify-center">
            <div
              className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-white/12 bg-[#090d16]/90 px-2 py-1"
              role="group"
              aria-label={locale === 'vi' ? 'Nâng cấp 5 tầng kiến trúc' : 'Upgrade 5 architecture tiers'}
            >
              {STACK_TIERS.map((tier) => {
                const lvl = levels[tier.index];
                const isSel = selectedTier === tier.index;
                const accent = lvl === 2 ? '#ff6d18' : lvl === 1 ? '#10e898' : '#24c6ff';
                return (
                  <button
                    key={tier.id}
                    type="button"
                    data-testid={`stack-tier-btn-${tier.index + 1}`}
                    onClick={() => handleCycleTier(tier.index, true)}
                    className="font-mono-num inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold text-white transition-colors"
                    style={{
                      backgroundColor: isSel ? 'rgba(255,77,0,0.28)' : 'rgba(15,20,34,0.92)',
                      borderColor: isSel ? '#ff6d18' : 'rgba(255,255,255,0.16)',
                    }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
                    <span>T{tier.index + 1}</span>
                    <span className="hidden text-white/75 sm:inline">{tier.levels[lvl].tag}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Wave 19 Living World 4-Phase Interactive Choreography Bar + Auto-Cycle Toggle */}
      <div
        className="border-t px-3.5 py-2.5"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-hairline)',
        }}
        data-testid="living-world-choreography-bar"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center"
            role="tablist"
            aria-label={
              locale === 'vi'
                ? 'Kịch bản trình diễn kiến trúc 4 pha'
                : '4-phase living architecture choreography'
            }
          >
            {HERO_CHOREOGRAPHY_PHASES.map((phase) => {
              const active = activePhase === phase.id;
              return (
                <button
                  key={phase.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`choreography-phase-${phase.id}`}
                  onClick={() => applyChoreographyPhase(phase.id, true)}
                  className="font-mono-num inline-flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[10.5px] font-bold transition-colors sm:justify-start"
                  style={{
                    backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                    borderColor: active ? phase.accentHex : 'var(--border-hairline)',
                    color: active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: active ? phase.accentHex : 'var(--ink-muted)',
                    }}
                  />
                  <span className="truncate">
                    {phase.orderLabel} {phase.label[locale]}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="choreography-auto-toggle"
            aria-pressed={autoCycle}
            onClick={() => setAutoCycle((prev) => !prev)}
            className="font-mono-num inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[10.5px] font-bold transition-colors"
            style={{
              backgroundColor: autoCycle ? 'var(--emerald-soft)' : 'var(--bg-surface)',
              borderColor: autoCycle ? 'var(--emerald)' : 'var(--border-hairline)',
              color: autoCycle ? 'var(--emerald)' : 'var(--ink-secondary)',
            }}
          >
            <IconActivity className="h-3.5 w-3.5" />
            <span>
              {locale === 'vi'
                ? autoCycle
                  ? 'Tự Động: BẬT'
                  : 'Tự Động: TẮT'
                : autoCycle
                  ? 'Auto: ON'
                  : 'Auto: OFF'}
            </span>
          </button>
        </div>

        {/* Live Phase & Active Tier Readout Strip (Zero canvas clutter!) */}
        <div
          data-testid="stage-active-tier-callout"
          className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px]"
          style={{ color: 'var(--ink-secondary)' }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="font-mono-num shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: activePhaseSpec.accentHex,
              }}
            >
              {activeTierSpec.code} · {activeTierLevelSpec.tag}
            </span>
            <span className="truncate">{activePhaseSpec.tagline[locale]}</span>
          </div>
          <span className="font-mono-num hidden text-[10px] xl:inline" style={{ color: 'var(--ink-muted)' }}>
            {locale === 'vi'
              ? 'Chạm tầng 3D, cánh tay quang học hoặc vệ tinh tải để xem ROI'
              : 'Click any 3D tier, optical auditor arm, or load probe to inspect ROI'}
          </span>
        </div>
      </div>

      {/* Turnkey Presets & Live Commercial Quote Footer */}
      <div
        className="border-t px-4 py-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Turnkey architecture presets"
        >
          {STACK_PRESETS.map((preset) => {
            const active = presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`stack-preset-${preset.id}`}
                onClick={() => handleSelectPreset(preset.id)}
                className="rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'var(--bg-elevated)',
                  borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                  color: active ? '#ffffff' : 'var(--ink-secondary)',
                }}
              >
                {preset.label[locale]}
              </button>
            );
          })}
        </div>

        <div
          className="mt-2.5 flex flex-wrap items-center justify-between gap-3 border-t pt-2.5"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="grid grid-cols-3 gap-3 sm:gap-5">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
                {locale === 'vi' ? 'Trọn Gói' : 'Turnkey'}
              </div>
              <div
                data-testid="stage-quote-price"
                className="font-mono-num text-sm font-bold sm:text-base"
                style={{ color: 'var(--accent)' }}
              >
                {formattedQuote}
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
                {locale === 'vi' ? 'Bàn Giao' : 'Delivery'}
              </div>
              <div className="font-mono-num text-sm font-bold sm:text-base" style={{ color: 'var(--ink-primary)' }}>
                {quote.deliveryDaysMin}–{quote.deliveryDaysMax} {locale === 'vi' ? 'Ngày' : 'Days'}
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
                {locale === 'vi' ? 'Chịu Tải' : 'Capacity'}
              </div>
              <div className="font-mono-num text-sm font-bold sm:text-base" style={{ color: 'var(--emerald)' }}>
                {quote.targetRps.toLocaleString('en-US')} RPS
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenAuditSow && (
              <button
                type="button"
                data-testid="hero-open-audit-sow-btn"
                onClick={onOpenAuditSow}
                className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
              >
                <IconCode className="h-3.5 w-3.5" style={{ color: 'var(--cyan)' }} />
                <span>
                  {locale === 'vi'
                    ? 'Audit SQL/OpenAPI → Instant SOW'
                    : 'Audit SQL/OpenAPI → Instant SOW'}
                </span>
              </button>
            )}

            <button
              type="button"
              data-testid="hero-export-a4-sow-btn"
              onClick={handleOpenA4Proposal}
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <IconPrinter className="h-3.5 w-3.5" />
              <span>{locale === 'vi' ? 'Xuất A4 SOW Proposal' : 'Export A4 SOW'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
