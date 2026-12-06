import React, { startTransition, useDeferredValue, useMemo, useState } from 'react';
import {
  AUDIT_LAB_PRESETS,
  buildAuditA4ProposalPayload,
  buildAuditCustomScopeConfig,
  mapAuditToSowEstimate,
  MAX_AUDIT_CHARS,
} from '../engines/auditToSowBridge';
import { formatMoney } from '../engines/catalog';
import type { Currency, CustomScopeConfig, Locale, TemplateProduct } from '../engines/types';
import type { A4ProposalPayload } from './ArchitectureConfiguratorSection';
import {
  IconCart,
  IconCheck,
  IconClose,
  IconCode,
  IconPrinter,
  IconShield,
  IconSliders,
} from './Icons';

interface ArchitectureAuditLabProps {
  isOpen: boolean;
  locale: Locale;
  currency: Currency;
  products: TemplateProduct[];
  onClose: () => void;
  onExportA4Proposal: (payload: A4ProposalPayload) => void;
  onAddCustomToCart: (config: CustomScopeConfig) => void;
}

const DEFAULT_PRESET = AUDIT_LAB_PRESETS[0];

export const ArchitectureAuditLab: React.FC<ArchitectureAuditLabProps> = ({
  isOpen,
  locale,
  currency,
  products,
  onClose,
  onExportA4Proposal,
  onAddCustomToCart,
}) => {
  const [presetId, setPresetId] = useState<string>(DEFAULT_PRESET.id);
  const [clientName, setClientName] = useState<string>(DEFAULT_PRESET.clientName);
  const [targetRps, setTargetRps] = useState<number>(DEFAULT_PRESET.targetRps);
  const [sqlDdl, setSqlDdl] = useState<string>(DEFAULT_PRESET.sqlDdl);
  const [openApiJson, setOpenApiJson] = useState<string>(DEFAULT_PRESET.openApiJson);

  const deferredSql = useDeferredValue(sqlDdl);
  const deferredOpenApi = useDeferredValue(openApiJson);
  const deferredRps = useDeferredValue(targetRps);

  const auditEstimate = useMemo(
    () => mapAuditToSowEstimate(deferredSql, deferredOpenApi, deferredRps),
    [deferredSql, deferredOpenApi, deferredRps]
  );

  if (!isOpen) return null;

  const { report, safeRps, deliveryDays, totalVnd, totalUsd, milestones } = auditEstimate;
  const riskScore = report.metrics.architectureRiskScore;
  const riskColor =
    riskScore >= 40 ? '#ef4444' : riskScore >= 15 ? '#f59e0b' : 'var(--emerald)';

  const handleApplyPreset = (id: string) => {
    const found = AUDIT_LAB_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setPresetId(found.id);
    setClientName(found.clientName);
    setTargetRps(found.targetRps);
    startTransition(() => {
      setSqlDdl(found.sqlDdl);
      setOpenApiJson(found.openApiJson);
    });
  };

  const handleExportA4 = () => {
    const payload = buildAuditA4ProposalPayload(auditEstimate, products, clientName, sqlDdl);
    onExportA4Proposal(payload);
  };

  const handleAddToCart = () => {
    const scopeConfig = buildAuditCustomScopeConfig(auditEstimate, clientName);
    onAddCustomToCart(scopeConfig);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={
        locale === 'vi'
          ? 'Kiểm Toán Kiến Trúc SQL DDL + OpenAPI 3.1 sang SOW Tức Thì'
          : 'SQL DDL + OpenAPI 3.1 Structural Audit to Instant SOW'
      }
      data-testid="arch-audit-sow-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="scroll-contain flex max-h-[93vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        {/* Modal Top Header */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--cyan-soft)',
                borderColor: 'var(--cyan)',
                color: 'var(--cyan)',
              }}
            >
              <IconCode className="h-4 w-4" />
            </span>
            <div>
              <div className="font-mono-num text-[10px] font-bold tracking-wider uppercase" style={{ color: 'var(--accent)' }}>
                TVT STUDIO v18.0 · STRUCTURAL AST AUDITOR · ZERO-UPLOAD 64KB SANDBOX
              </div>
              <h2 className="font-display text-base font-extrabold sm:text-lg">
                {locale === 'vi'
                  ? 'Kiểm Toán SQL DDL + OpenAPI 3.1 → Dự Toán FinOps & Xuất SOW Tức Thì'
                  : 'SQL DDL + OpenAPI 3.1 Architecture Auditor → FinOps & Instant SOW'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            data-testid="audit-modal-close-btn"
            className="btn-ghost flex h-8 w-8 items-center justify-center rounded-lg"
            aria-label={locale === 'vi' ? 'Đóng cửa sổ kiểm toán' : 'Close architecture auditor'}
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Two-Column Workbench Body */}
        <div className="scroll-contain grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-4 sm:p-6 lg:grid-cols-12">
          {/* Left Column: Presets + Target RPS + SQL DDL & OpenAPI 3.1 Inputs (6 cols) */}
          <div className="min-w-0 space-y-4 lg:col-span-6">
            {/* Curated Realistic Presets */}
            <div>
              <div className="font-mono-num text-[10px] font-bold tracking-wider uppercase" style={{ color: 'var(--ink-muted)' }}>
                {locale === 'vi' ? 'MẪU KIỂM TOÁN 1 CHẠM (PRESETS)' : '1-CLICK REALISTIC SCHEMA PRESETS'}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {AUDIT_LAB_PRESETS.map((p) => {
                  const active = presetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      data-testid={`audit-preset-${p.id}`}
                      onClick={() => handleApplyPreset(p.id)}
                      className="rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--accent)' : 'var(--bg-canvas)',
                        borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                        color: active ? '#ffffff' : 'var(--ink-secondary)',
                      }}
                    >
                      {p.label[locale]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Client Name + Target RPS Slider */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="audit-client-name"
                  className="font-mono-num block text-[10px] font-bold uppercase"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {locale === 'vi' ? 'Tên Dự Án / Doanh Nghiệp' : 'Project / Client Title'}
                </label>
                <input
                  id="audit-client-name"
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  maxLength={120}
                  className="input-studio mt-1.5 h-9 w-full rounded-xl px-3 text-xs"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="audit-target-rps"
                    className="font-mono-num text-[10px] font-bold uppercase"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    {locale === 'vi' ? 'Lưu Lượng Mục Tiêu' : 'Target Throughput'}
                  </label>
                  <span className="font-mono-num text-xs font-extrabold" style={{ color: 'var(--cyan)' }}>
                    {safeRps.toLocaleString('en-US')} RPS
                  </span>
                </div>
                <input
                  id="audit-target-rps"
                  type="range"
                  min={200}
                  max={50000}
                  step={200}
                  value={targetRps}
                  onChange={(e) => {
                    const nextVal = Number(e.target.value);
                    setPresetId('custom');
                    setTargetRps(nextVal);
                  }}
                  data-testid="audit-rps-slider"
                  className="mt-2.5 w-full accent-[var(--accent)]"
                />
              </div>
            </div>

            {/* SQL DDL Input */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="audit-sql-ddl"
                  className="font-mono-num text-[11px] font-bold uppercase"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  1. PostgreSQL / SQL Server DDL (CREATE TABLE &amp; INDEX)
                </label>
                <span className="font-mono-num text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                  {sqlDdl.length.toLocaleString('en-US')} / 65,536 B
                </span>
              </div>
              <textarea
                id="audit-sql-ddl"
                value={sqlDdl}
                maxLength={MAX_AUDIT_CHARS}
                onChange={(e) => {
                  setPresetId('custom');
                  setSqlDdl(e.target.value.slice(0, MAX_AUDIT_CHARS));
                }}
                rows={9}
                spellCheck={false}
                data-testid="audit-sql-textarea"
                className="input-studio font-mono-num mt-1.5 w-full rounded-xl p-3 text-[11px] leading-relaxed"
              />
            </div>

            {/* OpenAPI 3.1 JSON Input */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="audit-openapi-json"
                  className="font-mono-num text-[11px] font-bold uppercase"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  2. OpenAPI 3.1 Specification (JSON paths &amp; parameters)
                </label>
                <span className="font-mono-num text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                  {openApiJson.length.toLocaleString('en-US')} / 65,536 B
                </span>
              </div>
              <textarea
                id="audit-openapi-json"
                value={openApiJson}
                maxLength={MAX_AUDIT_CHARS}
                onChange={(e) => {
                  setPresetId('custom');
                  setOpenApiJson(e.target.value.slice(0, MAX_AUDIT_CHARS));
                }}
                rows={8}
                spellCheck={false}
                data-testid="audit-openapi-textarea"
                className="input-studio font-mono-num mt-1.5 w-full rounded-xl p-3 text-[11px] leading-relaxed"
              />
            </div>
          </div>

          {/* Right Column: Live AST Findings, Cloud FinOps & Instant SOW Handoff (6 cols) */}
          <div className="min-w-0 space-y-4 lg:col-span-6">
            {/* AST Risk + FinOps Telemetry Grid */}
            <div
              className="rounded-2xl border p-4"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <IconSliders className="h-4 w-4" style={{ color: 'var(--cyan)' }} />
                  <span className="font-mono-num text-xs font-bold uppercase">
                    {locale === 'vi'
                      ? 'CHỈ SỐ RỦI RO KIẾN TRÚC & ĐỊNH CỠ CLOUD FINOPS'
                      : 'ARCHITECTURE RISK & CLOUD FINOPS SIZING'}
                  </span>
                </div>
                <span
                  className="font-mono-num rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold"
                  style={{
                    borderColor: riskColor,
                    color: riskColor,
                  }}
                  data-testid="audit-risk-score"
                >
                  Risk {riskScore}/100 · {report.findings.length}{' '}
                  {locale === 'vi' ? 'cảnh báo' : 'findings'}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border p-2.5" style={{ borderColor: 'var(--border-hairline)' }}>
                  <div className="text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>
                    Tables / FKs
                  </div>
                  <div className="font-mono-num mt-0.5 text-sm font-extrabold">
                    {report.metrics.tableCount} / {report.metrics.fkCount}
                  </div>
                </div>
                <div className="rounded-xl border p-2.5" style={{ borderColor: 'var(--border-hairline)' }}>
                  <div className="text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>
                    Compute + PG
                  </div>
                  <div className="font-mono-num mt-0.5 text-sm font-extrabold" style={{ color: 'var(--cyan)' }}>
                    {report.finops.appInstances}x App · {report.finops.postgresVcpu} vCPU
                  </div>
                </div>
                <div className="rounded-xl border p-2.5" style={{ borderColor: 'var(--border-hairline)' }}>
                  <div className="text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>
                    Redis Tier
                  </div>
                  <div className="font-mono-num mt-0.5 truncate text-xs font-extrabold" style={{ color: 'var(--emerald)' }}>
                    {report.finops.redisTier}
                  </div>
                </div>
                <div className="rounded-xl border p-2.5" style={{ borderColor: 'var(--border-hairline)' }}>
                  <div className="text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>
                    Cloud FinOps
                  </div>
                  <div className="font-mono-num mt-0.5 text-sm font-extrabold" style={{ color: 'var(--accent)' }}>
                    ${report.finops.monthlyInfraUsd}/mo
                  </div>
                </div>
              </div>
            </div>

            {/* Instant Turnkey SOW Pricing + Exact 30/40/30 Milestones */}
            <div
              className="rounded-2xl border p-4"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
              }}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--border-hairline)' }}>
                <div>
                  <div className="font-mono-num text-[10px] font-bold uppercase" style={{ color: 'var(--accent)' }}>
                    {locale === 'vi'
                      ? 'BÁO GIÁ SOW TỰ ĐỘNG TỪ AST (30% · 40% · 30%)'
                      : 'DETERMINISTIC AST-TO-SOW QUOTE (30% · 40% · 30%)'}
                  </div>
                  <div className="mt-0.5 text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                    {locale === 'vi'
                      ? `Ước tính ${report.finops.estimatedPersonDays} ngày công -> bàn giao trong ${deliveryDays} ngày làm việc`
                      : `${report.finops.estimatedPersonDays} person-days -> ${deliveryDays} business days delivery`}
                  </div>
                </div>
                <div className="text-right">
                  <div
                    className="font-mono-num text-xl font-extrabold sm:text-2xl"
                    style={{ color: 'var(--ink-primary)' }}
                    data-testid="audit-sow-total"
                  >
                    {formatMoney(currency === 'VND' ? totalVnd : totalUsd, currency)}
                  </div>
                  <div className="font-mono-num text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                    {formatMoney(
                      currency === 'VND' ? totalUsd : totalVnd,
                      currency === 'VND' ? 'USD' : 'VND'
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                {milestones.map((m) => (
                  <div
                    key={m.stage}
                    className="rounded-xl border p-2.5"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="font-mono-num rounded px-1.5 py-0.5 text-[9px] font-bold"
                        style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                      >
                        {m.percentLabel}
                      </span>
                      <span className="font-mono-num text-xs font-extrabold">
                        {formatMoney(currency === 'VND' ? m.amountVnd : m.amountUsd, currency)}
                      </span>
                    </div>
                    <div className="mt-1 truncate text-[11px] font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                      {m.label[locale]}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  data-testid="audit-export-a4-btn"
                  onClick={handleExportA4}
                  className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
                >
                  <IconPrinter className="h-4 w-4" />
                  <span>
                    {locale === 'vi'
                      ? 'Xuất Bản Proposal A4 Kèm SQL Fix'
                      : 'Export A4 SOW Proposal + SQL Fixes'}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="audit-add-cart-btn"
                  onClick={handleAddToCart}
                  className="btn-secondary inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
                >
                  <IconCart className="h-4 w-4" style={{ color: 'var(--emerald)' }} />
                  <span>
                    {locale === 'vi'
                      ? 'Thêm Gói SOW Vào Giỏ Hàng'
                      : 'Add Audited SOW Scope to Cart'}
                  </span>
                </button>
              </div>
            </div>

            {/* Actionable Remediation SQL & OpenAPI Findings (Pure React text nodes) */}
            <div
              className="rounded-2xl border p-4"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-num text-xs font-bold uppercase">
                  {locale === 'vi'
                    ? 'CHI TIẾT LỖ HỔNG & MÃ SQL / OPENAPI KHẮC PHỤC'
                    : 'REMEDIATION SQL & OPENAPI PATCHES'}
                </span>
                <IconShield className="h-4 w-4" style={{ color: 'var(--emerald)' }} />
              </div>

              {report.findings.length === 0 ? (
                <div
                  className="mt-3 flex items-center gap-2.5 rounded-xl border p-3.5 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--emerald-soft)',
                    borderColor: 'var(--emerald)',
                    color: 'var(--emerald)',
                  }}
                >
                  <IconCheck className="h-4 w-4 shrink-0" />
                  <span>
                    {locale === 'vi'
                      ? '0 cảnh báo kiến trúc! Toàn bộ khóa ngoại đã có Index, bảng nóng có row_version và API có phân trang + Idempotency-Key.'
                      : 'Zero structural warnings! All foreign keys are indexed, hot tables enforce row_version, and endpoints include pagination + Idempotency-Key.'}
                  </span>
                </div>
              ) : (
                <div className="mt-3 max-h-[250px] space-y-2.5 overflow-y-auto pr-1">
                  {report.findings.map((finding) => {
                    const sevColor =
                      finding.severity === 'CRITICAL'
                        ? '#ef4444'
                        : finding.severity === 'HIGH'
                          ? '#f59e0b'
                          : '#38bdf8';
                    return (
                      <div
                        key={finding.id}
                        className="rounded-xl border p-3"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-hairline)',
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className="font-mono-num rounded px-1.5 py-0.5 text-[10px] font-extrabold"
                            style={{
                              backgroundColor: 'rgba(255,255,255,0.06)',
                              color: sevColor,
                            }}
                          >
                            {finding.severity} · {finding.category}
                          </span>
                          <span className="font-mono-num text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                            {finding.target}
                          </span>
                        </div>
                        <div className="mt-1.5 text-xs font-bold" style={{ color: 'var(--ink-primary)' }}>
                          {finding.title}
                        </div>
                        <pre
                          className="font-mono-num mt-2 overflow-x-auto rounded-lg border p-2.5 text-[11px] leading-relaxed"
                          style={{
                            backgroundColor: 'var(--bg-canvas)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--cyan)',
                          }}
                        >
                          <code>{finding.remediationSqlOrSpec}</code>
                        </pre>
                        <div className="mt-1.5 text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                          {finding.provenBenchmark} · Ref: {finding.referenceRepo}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
