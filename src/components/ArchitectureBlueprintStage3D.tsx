import React, { startTransition, useEffect, useMemo, useRef, useState } from 'react';
import { formatMoney } from '../engines/catalog';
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
import type { Currency, Locale, TemplateProduct, ThemeMode } from '../engines/types';
import type { A4ProposalPayload } from './ArchitectureConfiguratorSection';
import { ArchitectureStackWebGL2Renderer } from '../webgl/architectureStackRenderer';
import {
  IconCode,
  IconExternal,
  IconLayers,
  IconPlay,
  IconPrinter,
  IconSliders,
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

const DEFAULT_PRESET = STACK_PRESETS[0];
const HOVER_SAMPLE_INTERVAL_MS = 40;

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
  const rendererRef = useRef<ArchitectureStackWebGL2Renderer | null>(null);
  const hoveredTierRef = useRef<StackTierIndex | -1>(-1);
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
  const fpsPillRef = useRef<HTMLSpanElement | null>(null);
  const [webglError, setWebglError] = useState<boolean>(false);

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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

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
        }
      );
      if (effectivePaused) {
        renderer.setPaused(true);
      }
      rendererRef.current = renderer;
    } catch {
      setWebglError(true);
      return;
    }

    let resizeRafId = 0;
    const observer = new ResizeObserver(() => {
      if (resizeRafId) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        renderer?.resize();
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

    window.addEventListener('keydown', attachWheelIfNeeded, { passive: true });
    window.addEventListener('keyup', detachWheelIfReleased, { passive: true });
    window.addEventListener('blur', detachWheelOnBlur, { passive: true });

    return () => {
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      if (wheelAttached) canvas.removeEventListener('wheel', onModifierWheel);
      window.removeEventListener('keydown', attachWheelIfNeeded);
      window.removeEventListener('keyup', detachWheelIfReleased);
      window.removeEventListener('blur', detachWheelOnBlur);
      observer.disconnect();
      renderer?.dispose();
      rendererRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    rendererRef.current?.setPaused(effectivePaused);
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
  }, [levels, selectedTier, quote.targetRps, lightingMode, exploded, theme]);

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
    startTransition(() => {
      setLevels([...found.levels]);
      setPresetId(found.id);
      setSelectedTier(focusTier);
    });
  };

  const handleCycleTier = (tierIdx: StackTierIndex) => {
    rendererRef.current?.nudgeCameraForTier(tierIdx);
    startTransition(() => {
      setSelectedTier(tierIdx);
      setLevels((prev) => cycleStackTierLevel(prev, tierIdx));
      setPresetId('custom');
    });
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

    const hit = renderer.pickTierAtClientPoint(e.clientX, e.clientY);
    if (hit !== hoveredTierRef.current) {
      hoveredTierRef.current = hit;
      e.currentTarget.style.cursor = hit !== -1 ? 'pointer' : 'grab';
      renderer.setHoveredTier(hit);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    e.currentTarget.style.cursor = hoveredTierRef.current !== -1 ? 'pointer' : 'grab';
    if (!wasMoved && rendererRef.current) {
      const hit = rendererRef.current.pickTierAtClientPoint(e.clientX, e.clientY);
      if (hit !== -1) {
        handleCycleTier(hit);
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

  return (
    <div
      className="card-luxury card-ultra flex flex-col overflow-hidden rounded-3xl"
      data-testid="hero-webgl2-stage-card"
    >
      <div className="relative h-[400px] w-full overflow-hidden bg-[#090d16] sm:h-[500px] lg:h-[580px]">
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
          }}
          className="block h-full w-full touch-pan-y select-none"
          style={{
            width: '100%',
            height: '100%',
            cursor: 'grab',
            visibility: stageMode === 'quantum' ? 'visible' : 'hidden',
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

            {/* Spacer for top unified control bar */}
            <div className="h-14 shrink-0" />

            {/* Bottom Active Flagship Info + Action Cluster + 6-Thumbnail Switcher */}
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

              {/* 6-Flagship Instant Thumbnail Switcher */}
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
          <div className="pointer-events-auto flex items-center gap-1.5">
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
                className="font-mono-num inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#090d16]/92 px-2.5 py-1.5 text-[10.5px] font-semibold whitespace-nowrap text-white"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
                <span ref={fpsPillRef} data-testid="live-fps-pill" className="text-[#10b981] tabular-nums">
                  60 FPS
                </span>
                <span className="text-white/30">|</span>
                <span className="text-[#ff8a3d]">{(quote.targetRps / 1000).toFixed(0)}k RPS</span>
                <span className="hidden text-white/30 2xl:inline">|</span>
                <span className="hidden text-slate-300 2xl:inline">
                  {activeTierSpec.code} · {activeTierLevelSpec.tag}
                </span>
              </div>
            )}
          </div>

          {stageMode === 'quantum' && (
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                data-testid="stage-lighting-btn"
                onClick={handleCycleLighting}
                className="font-mono-num inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#090d16]/92 px-2.5 py-1.5 text-[10.5px] font-semibold whitespace-nowrap text-white transition-colors hover:border-[#ff4d00]"
              >
                <IconSliders className="h-3.5 w-3.5 text-[#ff6e3d]" />
                <span>Lighting: {lightingLabel}</span>
              </button>

              <button
                type="button"
                data-testid="stage-cutaway-btn"
                onClick={() => startTransition(() => setExploded((v) => !v))}
                className="font-mono-num inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[10.5px] font-semibold whitespace-nowrap text-white transition-colors"
                style={{
                  backgroundColor: exploded ? '#ff4d00' : 'rgba(9,13,22,0.92)',
                  borderColor: exploded ? '#ff4d00' : 'rgba(255,255,255,0.2)',
                }}
              >
                <IconLayers className="h-3.5 w-3.5" />
                <span>{exploded ? 'Assembled View' : 'Explode Cutaway'}</span>
              </button>

              <button
                type="button"
                aria-label="Zoom in 3D blueprint"
                title="Zoom in (or Ctrl+Scroll)"
                onClick={() => rendererRef.current?.zoomBy(-180)}
                className="font-mono-num inline-flex h-7 w-7 items-center justify-center rounded-xl border border-white/20 bg-[#090d16]/92 text-xs font-bold text-white transition-colors hover:border-[#ff4d00]"
              >
                +
              </button>
              <button
                type="button"
                aria-label="Zoom out 3D blueprint"
                title="Zoom out (or Ctrl+Scroll)"
                onClick={() => rendererRef.current?.zoomBy(180)}
                className="font-mono-num inline-flex h-7 w-7 items-center justify-center rounded-xl border border-white/20 bg-[#090d16]/92 text-xs font-bold text-white transition-colors hover:border-[#ff4d00]"
              >
                -
              </button>
            </div>
          )}
        </div>

        {/* Bottom Quantum Core Callout & T1..T5 Tier Pills */}
        {stageMode === 'quantum' && (
          <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-10 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div
              data-testid="stage-active-tier-callout"
              className="max-w-sm rounded-xl border border-white/15 bg-[#090d16]/92 px-3.5 py-2 text-white"
            >
              <div className="font-mono-num flex items-center gap-2 text-[10px] font-bold tracking-wider uppercase text-[#ff8a3d]">
                <span>{activeTierSpec.title[locale]}</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[#10b981]">
                  {activeTierLevelSpec.tag}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-200">{activeTierLevelSpec.detail[locale]}</p>
            </div>

            <div
              className="pointer-events-auto flex flex-wrap items-center gap-1"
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
                    onClick={() => handleCycleTier(tier.index)}
                    className="font-mono-num inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold text-white transition-colors"
                    style={{
                      backgroundColor: isSel ? 'rgba(255,77,0,0.28)' : 'rgba(9,13,22,0.92)',
                      borderColor: isSel ? '#ff6d18' : 'rgba(255,255,255,0.18)',
                    }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
                    <span>T{tier.index + 1}</span>
                    <span className="text-white/75">{tier.levels[lvl].tag}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div
        className="border-t px-4 py-3.5"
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
          className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3"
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
