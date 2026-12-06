import React, { startTransition, useMemo, useState } from 'react';
import {
  ARCHITECTURE_VERTICALS,
  BACKEND_CORES,
  buildPrefilledMailtoHref,
  calculateArchitectureEstimate,
  generateArchitectureSowMarkdown,
  matchRecommendedSystems,
  SECURITY_MODULES,
  SPRINT_MAX_DAYS,
  SPRINT_MIN_DAYS,
  SPRINT_PRESETS,
  VISUAL_TIERS,
  type ArchitectureConfigInput,
  type ArchitectureEstimateResult,
  type ArchitectureVerticalId,
  type BackendCoreId,
  type SecurityModuleId,
  type VisualTierId,
} from '../engines/architectureConfigurator';
import { formatMoney, STUDIO_CONTACT } from '../engines/catalog';
import type {
  ArchAuditFinding,
  FinOpsAndEffortEstimate,
} from '../engines/structuralArchAuditor';
import type { Currency, Locale, TemplateProduct } from '../engines/types';
import { downloadTextFile } from '../utils/download';
import { ArchitectureBlueprintSvg } from './ArchitectureBlueprintSvg';
import {
  IconArrowUpRight,
  IconCheck,
  IconClock,
  IconCode,
  IconCopy,
  IconDownload,
  IconLayers,
  IconMail,
  IconMonitor,
  IconPhone,
  IconPrinter,
  IconShield,
  IconSliders,
} from './Icons';

export interface A4ProposalPayload {
  input: ArchitectureConfigInput;
  result: ArchitectureEstimateResult;
  recommendedSystems: TemplateProduct[];
  auditFindings?: ArchAuditFinding[];
  auditFinops?: FinOpsAndEffortEstimate;
}

interface ArchitectureConfiguratorSectionProps {
  locale: Locale;
  currency: Currency;
  products: TemplateProduct[];
  onPreviewLive: (product: TemplateProduct) => void;
  onExportA4Proposal: (payload: A4ProposalPayload) => void;
  onOpenAuditSow?: () => void;
}

export const ArchitectureConfiguratorSection: React.FC<ArchitectureConfiguratorSectionProps> = ({
  locale,
  currency,
  products,
  onPreviewLive,
  onExportA4Proposal,
  onOpenAuditSow,
}) => {
  const [vertical, setVertical] = useState<ArchitectureVerticalId>('retail-commerce');
  const [backendCore, setBackendCore] = useState<BackendCoreId>('dotnet-10');
  const [visualTier, setVisualTier] = useState<VisualTierId>('interactive-3d');
  const [modules, setModules] = useState<SecurityModuleId[]>(['owasp-csp', 'vietqr-stripe']);
  const [sprintDays, setSprintDays] = useState<number>(10);
  const [clientName, setClientName] = useState<string>('');
  const [copiedSow, setCopiedSow] = useState<boolean>(false);

  const configInput: ArchitectureConfigInput = useMemo(
    () => ({
      vertical,
      backendCore,
      visualTier,
      modules,
      sprintDays,
      clientName,
    }),
    [vertical, backendCore, visualTier, modules, sprintDays, clientName]
  );

  const result = useMemo(() => calculateArchitectureEstimate(configInput), [configInput]);

  const recommendedSystems = useMemo(
    () => matchRecommendedSystems(configInput, products, 3),
    [configInput, products]
  );

  const mailtoHref = useMemo(
    () => buildPrefilledMailtoHref(configInput, result, locale, currency),
    [configInput, result, locale, currency]
  );

  const toggleModule = (id: SecurityModuleId) => {
    setModules((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopySow = async () => {
    const markdown = generateArchitectureSowMarkdown(configInput, result, locale, recommendedSystems);
    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedSow(true);
      window.setTimeout(() => setCopiedSow(false), 2200);
    } catch {
      downloadTextFile(`TVT-Studio-SOW-${vertical}.md`, markdown);
    }
  };

  const handleDownloadSow = () => {
    const markdown = generateArchitectureSowMarkdown(configInput, result, locale, recommendedSystems);
    const slug = (clientName.trim() || vertical).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadTextFile(`TVT-Studio-Architecture-SOW-${slug}.md`, markdown);
  };

  const paceLabel =
    result.paceTier === 'rush'
      ? locale === 'vi'
        ? 'Sprint Tăng Tốc (+22%)'
        : 'Rush Sprint (+22%)'
      : result.paceTier === 'comprehensive'
        ? locale === 'vi'
          ? 'Triển Khai Chuyên Sâu (-6%)'
          : 'Comprehensive (-6%)'
        : locale === 'vi'
          ? 'Tiến Độ Tiêu Chuẩn'
          : 'Standard Cadence';

  return (
    <section
      id="arch-studio"
      data-testid="architecture-configurator-section"
      className="scroll-mt-20 border-t py-14 lg:py-20"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        {/* Section Editorial Header */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div
              className="font-mono-num inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.16em] uppercase"
              style={{ color: 'var(--accent)' }}
            >
              <IconLayers className="h-3.5 w-3.5" />
              <span>
                {locale === 'vi'
                  ? 'TVT B2B SYSTEM ARCHITECT & PROPOSAL STUDIO · v18.0'
                  : 'TVT B2B SYSTEM ARCHITECT & PROPOSAL STUDIO · v18.0'}
              </span>
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight sm:text-4xl">
              {locale === 'vi'
                ? 'Cấu Hình Kiến Trúc Trực Tiếp & Xuất Bản Đề Xuất A4'
                : 'Scope-to-Architecture Configurator & A4 Proposal Studio'}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed sm:text-base" style={{ color: 'var(--ink-secondary)' }}>
              {locale === 'vi'
                ? 'Chọn lĩnh vực, lõi Backend (.NET 10 / FastAPI / Hybrid), tầng 3D và module bảo mật — nhận ngay sơ đồ kiến trúc SVG cập nhật tức thì, cam kết RPS / p99 SLA, lộ trình 30/40/30 và bản Proposal A4 sẵn sàng in PDF.'
                : 'Select your vertical, backend core (.NET 10 / FastAPI / Hybrid), 3D visual tier, and security modules — generate a live SVG architecture blueprint, RPS & p99 SLA targets, 30/40/30 milestones, and a print-ready A4 technical proposal.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenAuditSow && (
              <button
                type="button"
                onClick={onOpenAuditSow}
                data-testid="arch-open-audit-sow-btn"
                className="btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold sm:text-sm"
              >
                <IconCode className="h-4 w-4" style={{ color: 'var(--cyan)' }} />
                <span>Audit SQL/OpenAPI → Instant SOW</span>
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                onExportA4Proposal({
                  input: configInput,
                  result,
                  recommendedSystems,
                })
              }
              data-testid="arch-export-a4-top-btn"
              className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold sm:text-sm"
            >
              <IconPrinter className="h-4 w-4" />
              <span>{locale === 'vi' ? 'Xuất Bản Đề Xuất A4 (PDF)' : 'Export A4 Proposal (PDF)'}</span>
            </button>
          </div>
        </div>

        {/* Interactive Split Studio */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Controls Column (5 cols) */}
          <div
            className="min-w-0 space-y-6 rounded-2xl border p-5 sm:p-6 lg:col-span-5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            {/* Optional Client / Project Name */}
            <div>
              <label
                htmlFor="arch-client-name"
                className="font-mono-num block text-[11px] font-bold tracking-wider uppercase"
                style={{ color: 'var(--ink-muted)' }}
              >
                {locale === 'vi' ? 'Tên Doanh Nghiệp / Dự Án (Hiển Thị Trên A4)' : 'Client / Project Name (Shown on A4 Proposal)'}
              </label>
              <input
                id="arch-client-name"
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                data-testid="arch-client-name-input"
                placeholder={
                  locale === 'vi'
                    ? 'VD: Hệ Thống Loyalty & POS 500 Điểm Bán'
                    : 'e.g., Acme Multi-Region Clearing & AI Portal'
                }
                className="input-studio mt-2 h-10 w-full rounded-xl px-3.5 text-xs sm:text-sm"
              />
            </div>

            {/* 1. Industry Vertical */}
            <div>
              <div className="font-mono-num text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--ink-muted)' }}>
                1. {locale === 'vi' ? 'Lĩnh Vực Triển Khai' : 'Industry Vertical'}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {ARCHITECTURE_VERTICALS.map((item) => {
                  const active = vertical === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setVertical(item.id)}
                      aria-pressed={active}
                      data-testid={`arch-vertical-${item.id}`}
                      className="filter-pill-smooth rounded-xl border px-3 py-2 text-left text-xs font-semibold"
                      style={{
                        backgroundColor: active ? 'var(--accent)' : 'var(--bg-canvas)',
                        borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                        color: active ? '#ffffff' : 'var(--ink-secondary)',
                      }}
                    >
                      {item.label[locale]}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                {result.vertical.summary[locale]}
              </p>
            </div>

            {/* 2. Backend Core */}
            <div>
              <div className="font-mono-num text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--ink-muted)' }}>
                2. {locale === 'vi' ? 'Lõi Backend & Hiệu Năng' : 'Backend Core Architecture'}
              </div>
              <div className="mt-2.5 grid grid-cols-1 gap-2">
                {BACKEND_CORES.map((core) => {
                  const active = backendCore === core.id;
                  return (
                    <button
                      key={core.id}
                      type="button"
                      onClick={() => setBackendCore(core.id)}
                      aria-pressed={active}
                      data-testid={`arch-backend-${core.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                        borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                      }}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold" style={{ color: 'var(--ink-primary)' }}>
                          {core.label[locale]}
                        </div>
                        <div className="font-mono-num mt-0.5 truncate text-[10px]" style={{ color: 'var(--ink-secondary)' }}>
                          {core.stackSummary}
                        </div>
                      </div>
                      <span className="font-mono-num shrink-0 text-xs font-bold" style={{ color: active ? 'var(--accent)' : 'var(--ink-muted)' }}>
                        +{formatMoney(currency === 'VND' ? core.priceVnd : core.priceUsd, currency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. 3D / Visual Tier */}
            <div>
              <div className="font-mono-num text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--ink-muted)' }}>
                3. {locale === 'vi' ? 'Tầng Hiển Thị 3D / Visual' : '3D & Visual Tier'}
              </div>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {VISUAL_TIERS.map((tier) => {
                  const active = visualTier === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setVisualTier(tier.id)}
                      aria-pressed={active}
                      data-testid={`arch-visual-${tier.id}`}
                      className="flex flex-col justify-between rounded-xl border p-3 text-left transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--cyan-soft)' : 'var(--bg-canvas)',
                        borderColor: active ? 'var(--cyan)' : 'var(--border-hairline)',
                      }}
                    >
                      <div>
                        <span className="font-mono-num text-[9px] font-bold uppercase" style={{ color: active ? 'var(--cyan)' : 'var(--ink-muted)' }}>
                          {tier.badge}
                        </span>
                        <div className="mt-1 text-xs font-bold leading-snug" style={{ color: 'var(--ink-primary)' }}>
                          {tier.label[locale]}
                        </div>
                      </div>
                      <div className="font-mono-num mt-2 text-[11px] font-bold" style={{ color: active ? 'var(--cyan)' : 'var(--ink-secondary)' }}>
                        {tier.priceVnd === 0
                          ? locale === 'vi'
                            ? 'Đã bao gồm'
                            : 'Included'
                          : `+${formatMoney(currency === 'VND' ? tier.priceVnd : tier.priceUsd, currency)}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Security & Payment Modules */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-num text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--ink-muted)' }}>
                  4. {locale === 'vi' ? 'Bảo Mật & Cổng Thanh Toán' : 'Security & Payment Modules'}
                </span>
                <span className="font-mono-num text-[11px] font-bold" style={{ color: 'var(--emerald)' }}>
                  {modules.length}/4
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SECURITY_MODULES.map((mod) => {
                  const active = modules.includes(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => toggleModule(mod.id)}
                      aria-pressed={active}
                      data-testid={`arch-module-${mod.id}`}
                      className="flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--emerald-soft)' : 'var(--bg-canvas)',
                        borderColor: active ? 'var(--emerald)' : 'var(--border-hairline)',
                      }}
                    >
                      <span
                        className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border"
                        style={{
                          backgroundColor: active ? 'var(--emerald)' : 'transparent',
                          borderColor: active ? 'var(--emerald)' : 'var(--border-strong)',
                          color: '#ffffff',
                        }}
                      >
                        {active && <IconCheck className="h-3 w-3" />}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold leading-snug" style={{ color: 'var(--ink-primary)' }}>
                          {mod.shortLabel}
                        </div>
                        <div className="font-mono-num mt-0.5 text-[10px] font-semibold" style={{ color: active ? 'var(--emerald)' : 'var(--ink-muted)' }}>
                          +{formatMoney(currency === 'VND' ? mod.priceVnd : mod.priceUsd, currency)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. Sprint Pace (5-21 Days) */}
            <div className="border-t pt-4" style={{ borderColor: 'var(--border-hairline)' }}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-num inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--ink-muted)' }}>
                  <IconClock className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                  <span>5. {locale === 'vi' ? 'Tiến Độ Sprint (5–21 Ngày)' : 'Sprint Pace (5–21 Days)'}</span>
                </span>
                <span className="font-mono-num text-xs font-extrabold" style={{ color: 'var(--accent)' }} data-testid="arch-sprint-readout">
                  {result.sprintDays} {locale === 'vi' ? 'ngày' : 'days'} · {paceLabel}
                </span>
              </div>
              <input
                type="range"
                min={SPRINT_MIN_DAYS}
                max={SPRINT_MAX_DAYS}
                step={1}
                value={sprintDays}
                onChange={(e) => {
                  const nextDays = Number(e.target.value);
                  startTransition(() => setSprintDays(nextDays));
                }}
                className="mt-3 w-full accent-[var(--accent)]"
                aria-label={locale === 'vi' ? 'Số ngày Sprint triển khai' : 'Sprint delivery days'}
                data-testid="arch-sprint-slider"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SPRINT_PRESETS.map((days) => {
                  const active = sprintDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setSprintDays(days)}
                      data-testid={`arch-sprint-preset-${days}`}
                      className="font-mono-num rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--ink-primary)' : 'var(--bg-canvas)',
                        borderColor: active ? 'var(--ink-primary)' : 'var(--border-hairline)',
                        color: active ? 'var(--bg-surface)' : 'var(--ink-secondary)',
                      }}
                    >
                      {days}d
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Live SVG Blueprint, SLA & Proposal Export Column (7 cols) */}
          <div className="min-w-0 space-y-5 lg:col-span-7">
            {/* Live Dynamic SVG Architecture Blueprint Card */}
            <div
              className="overflow-hidden rounded-2xl border p-4 sm:p-5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <IconSliders className="h-4 w-4" style={{ color: 'var(--cyan)' }} />
                  <span className="font-mono-num text-xs font-bold uppercase" style={{ color: 'var(--ink-primary)' }}>
                    {locale === 'vi' ? 'Sơ Đồ Kiến Trúc SVG Thời Gian Thực' : 'Dynamic Live SVG Architecture Blueprint'}
                  </span>
                </div>
                <span
                  className="font-mono-num rounded-full border px-2.5 py-0.5 text-[10px] font-bold"
                  style={{
                    backgroundColor: 'var(--emerald-soft)',
                    borderColor: 'var(--emerald)',
                    color: 'var(--emerald)',
                  }}
                >
                  {locale === 'vi' ? 'CẬP NHẬT TỨC THÌ' : 'REAL-TIME TOPOLOGY'}
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--border-hairline)' }}>
                <ArchitectureBlueprintSvg result={result} locale={locale} />
              </div>

              {/* SLA Metrics Strip */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}>
                  <div className="text-[10px] font-semibold uppercase" style={{ color: 'var(--ink-muted)' }}>
                    Target Throughput
                  </div>
                  <div className="font-mono-num mt-1 text-base font-extrabold" style={{ color: 'var(--cyan)' }} data-testid="arch-target-rps">
                    {result.targetRps.toLocaleString('en-US')}+ RPS
                  </div>
                </div>
                <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}>
                  <div className="text-[10px] font-semibold uppercase" style={{ color: 'var(--ink-muted)' }}>
                    p99 Latency SLA
                  </div>
                  <div className="font-mono-num mt-1 text-base font-extrabold" style={{ color: 'var(--emerald)' }} data-testid="arch-p99-sla">
                    &lt;= {result.p99LatencyMs} ms
                  </div>
                </div>
                <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}>
                  <div className="text-[10px] font-semibold uppercase" style={{ color: 'var(--ink-muted)' }}>
                    Uptime SLA
                  </div>
                  <div className="font-mono-num mt-1 text-base font-extrabold" style={{ color: 'var(--ink-primary)' }}>
                    {result.availabilitySla}
                  </div>
                </div>
                <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}>
                  <div className="text-[10px] font-semibold uppercase" style={{ color: 'var(--ink-muted)' }}>
                    CI Gate Coverage
                  </div>
                  <div className="font-mono-num mt-1 text-base font-extrabold" style={{ color: 'var(--accent)' }}>
                    {result.ciTargetTests}+ Tests
                  </div>
                </div>
              </div>
            </div>

            {/* Transparent Investment + 30/40/30 Milestones + Export Actions */}
            <div
              className="rounded-2xl border p-5 sm:p-6"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--border-hairline)' }}>
                <div>
                  <span className="font-mono-num text-[10px] font-bold tracking-wider uppercase" style={{ color: 'var(--accent)' }}>
                    {locale === 'vi' ? 'DỰ TOÁN TRỌN GÓI & LỘ TRÌNH 30% / 40% / 30%' : 'TURNKEY INVESTMENT & 30% / 40% / 30% MILESTONES'}
                  </span>
                  <h3 className="font-display mt-1 text-lg font-bold">
                    {result.vertical.label[locale]} · {result.backendCore.shortTag}
                  </h3>
                </div>
                <div className="text-right">
                  <div className="font-mono-num text-2xl font-extrabold sm:text-3xl" style={{ color: 'var(--ink-primary)' }} data-testid="arch-total-price">
                    {formatMoney(currency === 'VND' ? result.totalVnd : result.totalUsd, currency)}
                  </div>
                  <div className="font-mono-num text-xs" style={{ color: 'var(--ink-muted)' }}>
                    {formatMoney(currency === 'VND' ? result.totalUsd : result.totalVnd, currency === 'VND' ? 'USD' : 'VND')} · {result.sprintDays}{' '}
                    {locale === 'vi' ? 'ngày' : 'days'}
                  </div>
                </div>
              </div>

              {/* 30 / 40 / 30 Milestone Grid */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {result.milestones.map((stage) => (
                  <div
                    key={stage.stage}
                    className="rounded-xl border p-3.5"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-mono-num rounded px-1.5 py-0.5 text-[10px] font-bold"
                        style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                      >
                        {stage.percentLabel}
                      </span>
                      <span className="font-mono-num text-sm font-extrabold" style={{ color: 'var(--ink-primary)' }}>
                        {formatMoney(currency === 'VND' ? stage.amountVnd : stage.amountUsd, currency)}
                      </span>
                    </div>
                    <div className="mt-2 text-xs font-bold" style={{ color: 'var(--ink-primary)' }}>
                      {stage.label[locale]}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug" style={{ color: 'var(--ink-muted)' }}>
                      {stage.deliverable[locale]}
                    </p>
                  </div>
                ))}
              </div>

              {/* Action Buttons Row: A4 Export, Copy SOW, Download .md, Email & Zalo */}
              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                <button
                  type="button"
                  onClick={() =>
                    onExportA4Proposal({
                      input: configInput,
                      result,
                      recommendedSystems,
                    })
                  }
                  data-testid="arch-export-a4-btn"
                  className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold"
                >
                  <IconPrinter className="h-4 w-4" />
                  <span>{locale === 'vi' ? 'Xuất Proposal A4 (In PDF)' : 'Export A4 Proposal (PDF)'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopySow}
                  data-testid="arch-copy-sow-btn"
                  className="btn-secondary inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold"
                >
                  {copiedSow ? <IconCheck className="h-4 w-4" style={{ color: 'var(--emerald)' }} /> : <IconCopy className="h-4 w-4" />}
                  <span>
                    {copiedSow
                      ? locale === 'vi'
                        ? 'Đã Chép Markdown SOW!'
                        : 'Copied Markdown SOW!'
                      : locale === 'vi'
                        ? 'Chép Markdown SOW'
                        : 'Copy Markdown SOW'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadSow}
                  data-testid="arch-download-sow-btn"
                  className="btn-ghost inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold"
                >
                  <IconDownload className="h-4 w-4" />
                  <span>{locale === 'vi' ? 'Tải File SOW (.md)' : 'Download SOW (.md)'}</span>
                </button>
              </div>

              <div
                className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="inline-flex items-center gap-1.5 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                  <IconShield className="h-3.5 w-3.5" style={{ color: 'var(--emerald)' }} />
                  <span>
                    {locale === 'vi'
                      ? 'Gửi trực tiếp cấu hình này cho Kỹ Sư để nhận phản hồi trong 15 phút:'
                      : 'Send this exact architecture spec directly to the Principal Architect:'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={mailtoHref}
                    data-testid="arch-mailto-cta"
                    className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                  >
                    <IconMail className="h-3.5 w-3.5" style={{ color: 'var(--cyan)' }} />
                    <span>{locale === 'vi' ? 'Gửi Email Kèm Spec' : 'Email Prefilled Spec'}</span>
                  </a>
                  <a
                    href={STUDIO_CONTACT.zaloUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="arch-zalo-cta"
                    className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                  >
                    <IconPhone className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                    <span className="font-mono-num">Zalo {STUDIO_CONTACT.phoneDisplay}</span>
                    <IconArrowUpRight className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>

            {/* Matching Live Proof-of-Work Systems from 64 Catalog */}
            {recommendedSystems.length > 0 && (
              <div
                className="rounded-2xl border p-4 sm:p-5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="font-mono-num text-[10px] font-bold tracking-wider uppercase" style={{ color: 'var(--ink-muted)' }}>
                  {locale === 'vi'
                    ? 'HỆ THỐNG LIVE TƯƠNG ĐỒNG TRONG KHO 64 HỆ THỐNG'
                    : 'MATCHING LIVE REFERENCE SYSTEMS FROM 64-SYSTEM CATALOG'}
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {recommendedSystems.map((sys) => (
                    <button
                      key={sys.id}
                      type="button"
                      onClick={() => onPreviewLive(sys)}
                      className="group flex flex-col justify-between rounded-xl border p-3 text-left transition-colors hover:border-[var(--accent)]"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <div>
                        <div className="truncate text-xs font-bold group-hover:text-[var(--accent)]" style={{ color: 'var(--ink-primary)' }}>
                          {sys.name}
                        </div>
                        <div className="font-mono-num mt-1 truncate text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                          {sys.metricsBadge}
                        </div>
                      </div>
                      <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
                        <IconMonitor className="h-3 w-3" />
                        <span>{locale === 'vi' ? 'Xem Live Preview' : 'Open Live Preview'}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
