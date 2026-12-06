import React, { useState } from 'react';
import {
  buildPrefilledMailtoHref,
  generateArchitectureSowMarkdown,
} from '../engines/architectureConfigurator';
import { formatMoney, STUDIO_CONTACT } from '../engines/catalog';
import type { Currency, Locale } from '../engines/types';
import { downloadTextFile } from '../utils/download';
import { ArchitectureBlueprintSvg } from './ArchitectureBlueprintSvg';
import type { A4ProposalPayload } from './ArchitectureConfiguratorSection';
import {
  IconCheck,
  IconClose,
  IconCopy,
  IconDownload,
  IconMail,
  IconPrinter,
} from './Icons';

interface A4ProposalPrintModalProps {
  payload: A4ProposalPayload | null;
  locale: Locale;
  currency: Currency;
  onClose: () => void;
}

export const A4ProposalPrintModal: React.FC<A4ProposalPrintModalProps> = ({
  payload,
  locale,
  currency,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!payload) return null;

  const { input, result, recommendedSystems, auditFindings, auditFinops } = payload;
  const preparedDate = new Date().toISOString().slice(0, 10);
  const docCode = `TVT-ARCH-${preparedDate.replace(/-/g, '')}`;
  const projectHeading =
    input.clientName?.trim() ||
    (locale === 'vi' ? 'Đề Xuất Kiến Trúc Hệ Thống B2B' : 'Enterprise Technical Architecture Proposal');

  const mailtoHref = buildPrefilledMailtoHref(input, result, locale, currency);

  const buildFullMarkdown = (): string => {
    const baseMd = generateArchitectureSowMarkdown(input, result, locale, recommendedSystems);
    if (!auditFinops && (!auditFindings || auditFindings.length === 0)) {
      return baseMd;
    }
    const extraLines: string[] = ['', '## 6. SQL DDL + OpenAPI 3.1 Structural Audit & Cloud FinOps', ''];
    if (auditFinops) {
      extraLines.push(
        `- **Sizing (${auditFinops.targetRps.toLocaleString('en-US')} RPS)**: ${auditFinops.appInstances}x App Replicas · ${auditFinops.postgresVcpu} PostgreSQL vCPU · ${auditFinops.redisTier} · Est. Cloud Infra **$${auditFinops.monthlyInfraUsd}/month** (${auditFinops.estimatedPersonDays} person-days)`
      );
    }
    if (auditFindings && auditFindings.length > 0) {
      extraLines.push('');
      for (const f of auditFindings) {
        extraLines.push(`- **[${f.severity}] ${f.title}** (\`${f.target}\`):`);
        extraLines.push('  ```sql');
        extraLines.push(`  ${f.remediationSqlOrSpec}`);
        extraLines.push('  ```');
      }
    }
    extraLines.push('');
    return `${baseMd}\n${extraLines.join('\n')}`;
  };

  const handleCopyMarkdown = async () => {
    const md = buildFullMarkdown();
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      downloadTextFile(`${docCode}.md`, md);
    }
  };

  const handleDownloadMarkdown = () => {
    const md = buildFullMarkdown();
    downloadTextFile(`${docCode}-Proposal.md`, md);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'vi' ? 'Bản Đề Xuất Kỹ Thuật A4' : 'Branded A4 Technical Proposal'}
      data-testid="a4-proposal-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="printable-invoice-shell scroll-contain max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        {/* Screen-Only Action Bar */}
        <div
          className="no-print sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-center gap-2">
            <span
              className="font-mono-num rounded px-2 py-0.5 text-[10px] font-bold"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              A4 PRINT-READY
            </span>
            <span className="font-mono-num text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
              {docCode}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              data-testid="a4-print-trigger-btn"
              className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold"
            >
              <IconPrinter className="h-3.5 w-3.5" />
              <span>{locale === 'vi' ? 'In / Lưu PDF A4' : 'Print / Save A4 PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold"
            >
              {copied ? (
                <IconCheck className="h-3.5 w-3.5" style={{ color: 'var(--emerald)' }} />
              ) : (
                <IconCopy className="h-3.5 w-3.5" />
              )}
              <span>{copied ? (locale === 'vi' ? 'Đã Chép!' : 'Copied!') : 'Copy SOW'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold"
            >
              <IconDownload className="h-3.5 w-3.5" />
              <span>.md</span>
            </button>

            <a
              href={mailtoHref}
              className="btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold"
            >
              <IconMail className="h-3.5 w-3.5" />
              <span>Email</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="btn-ghost flex h-8 w-8 items-center justify-center rounded-lg"
              aria-label={locale === 'vi' ? 'Đóng bản đề xuất A4' : 'Close A4 proposal'}
            >
              <IconClose className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Branded White A4 Paper Sheet */}
        <div className="p-4 sm:p-7">
          <article className="printable-invoice-card printable-proposal-sheet mx-auto rounded-xl border border-slate-300 bg-white p-6 text-slate-900 sm:p-9">
            {/* A4 Letterhead */}
            <header className="grid grid-cols-1 gap-4 border-b-2 border-slate-900 pb-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
              <div className="min-w-0">
                <div className="font-mono-num text-[11px] font-bold tracking-[0.18em] text-[#d44115] uppercase">
                  TVT STUDIO v18.0 · ARCHITECTURAL IT ENGINEERING
                </div>
                <h1 className="font-display mt-1.5 text-2xl font-extrabold text-slate-950">
                  {projectHeading}
                </h1>
                <p className="mt-1 text-xs text-slate-600">
                  {result.vertical.label[locale]} · {result.backendCore.label[locale]} · {result.visualTier.label[locale]}
                </p>
              </div>
              <div className="shrink-0 text-left text-xs text-slate-700 sm:text-right">
                <div className="font-mono-num font-bold text-slate-950">{docCode}</div>
                <div className="font-mono-num mt-0.5">{preparedDate}</div>
                <div className="mt-1 font-semibold">{STUDIO_CONTACT.architectName}</div>
                <div className="font-mono-num text-[11px] text-slate-600">
                  {STUDIO_CONTACT.email} · {STUDIO_CONTACT.phoneDisplay}
                </div>
              </div>
            </header>

            {/* Executive SLA Summary Strip */}
            <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="font-mono-num text-[10px] font-bold text-slate-500 uppercase">Target RPS</div>
                <div className="font-mono-num mt-1 text-base font-extrabold text-slate-950">
                  {result.targetRps.toLocaleString('en-US')}+ RPS
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="font-mono-num text-[10px] font-bold text-slate-500 uppercase">p99 Latency</div>
                <div className="font-mono-num mt-1 text-base font-extrabold text-slate-950">
                  &lt;= {result.p99LatencyMs} ms
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="font-mono-num text-[10px] font-bold text-slate-500 uppercase">Sprint Schedule</div>
                <div className="font-mono-num mt-1 text-base font-extrabold text-slate-950">
                  {result.sprintDays} {locale === 'vi' ? 'ngày' : 'days'}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="font-mono-num text-[10px] font-bold text-slate-500 uppercase">Availability SLA</div>
                <div className="font-mono-num mt-1 text-base font-extrabold text-slate-950">
                  {result.availabilitySla}
                </div>
              </div>
            </section>

            {/* Embedded Crisp Vector SVG Blueprint */}
            <section className="mt-6">
              <h2 className="font-mono-num text-xs font-bold tracking-wider text-slate-700 uppercase">
                01 · {locale === 'vi' ? 'SƠ ĐỒ KIẾN TRÚC HỆ THỐNG' : 'TARGET SYSTEM ARCHITECTURE BLUEPRINT'}
              </h2>
              <div className="mt-2.5 overflow-hidden rounded-xl border border-slate-200 bg-white p-2">
                <ArchitectureBlueprintSvg result={result} locale={locale} printFriendly />
              </div>
            </section>

            {/* Selected Security & Payment Modules */}
            <section className="mt-6">
              <h2 className="font-mono-num text-xs font-bold tracking-wider text-slate-700 uppercase">
                02 · {locale === 'vi' ? 'MODULE BẢO MẬT, PHÂN QUYỀN & THANH TOÁN' : 'SECURITY, GOVERNANCE & PAYMENT MODULES'}
              </h2>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {result.modules.length > 0 ? (
                  result.modules.map((mod) => (
                    <div key={mod.id} className="rounded-lg border border-slate-200 p-3">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-900">
                        <span>{mod.label[locale]}</span>
                        <span className="font-mono-num text-[#d44115]">
                          +{formatMoney(currency === 'VND' ? mod.priceVnd : mod.priceUsd, currency)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-slate-600">{mod.description[locale]}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-600">
                    {locale === 'vi'
                      ? 'Cấu hình bảo mật tiêu chuẩn HTTPS/TLS 1.3 và kiểm thử tự động CI.'
                      : 'Standard HTTPS/TLS 1.3 security posture with automated CI verification.'}
                  </p>
                )}
              </div>
            </section>

            {/* 30 / 40 / 30 Milestone Cost Table */}
            <section className="mt-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-mono-num text-xs font-bold tracking-wider text-slate-700 uppercase">
                  03 · {locale === 'vi' ? 'BẢNG DỰ TOÁN & LỘ TRÌNH 30% / 40% / 30%' : 'INVESTMENT & 30% / 40% / 30% MILESTONE SCHEDULE'}
                </h2>
                <div className="font-mono-num text-sm font-extrabold text-slate-950">
                  {formatMoney(result.totalVnd, 'VND')} / {formatMoney(result.totalUsd, 'USD')}
                </div>
              </div>

              <div className="mt-2.5 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-300 bg-slate-100 text-[11px] text-slate-700 uppercase">
                      <th className="px-3 py-2 font-bold">{locale === 'vi' ? 'Giai Đoạn' : 'Milestone Stage'}</th>
                      <th className="px-3 py-2 font-bold">{locale === 'vi' ? 'Tỷ Lệ' : 'Share'}</th>
                      <th className="px-3 py-2 font-bold">VNĐ</th>
                      <th className="px-3 py-2 font-bold">USD</th>
                      <th className="px-3 py-2 font-bold">{locale === 'vi' ? 'Nghiệm Thu' : 'Acceptance Criteria'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.milestones.map((m) => (
                      <tr key={m.stage} className="border-b border-slate-200">
                        <td className="px-3 py-2.5 font-semibold text-slate-900">{m.label[locale]}</td>
                        <td className="font-mono-num px-3 py-2.5 font-bold text-[#d44115]">{m.percentLabel}</td>
                        <td className="font-mono-num px-3 py-2.5 font-bold">{formatMoney(m.amountVnd, 'VND')}</td>
                        <td className="font-mono-num px-3 py-2.5 font-bold">{formatMoney(m.amountUsd, 'USD')}</td>
                        <td className="px-3 py-2.5 text-slate-600">{m.deliverable[locale]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Optional SQL DDL + OpenAPI 3.1 Structural Audit Findings & FinOps Section */}
            {(auditFinops || (auditFindings && auditFindings.length > 0)) && (
              <section className="mt-6" data-testid="a4-audit-findings-section">
                <h2 className="font-mono-num text-xs font-bold tracking-wider text-slate-700 uppercase">
                  04 ·{' '}
                  {locale === 'vi'
                    ? 'KIỂM TOÁN KIẾN TRÚC SQL DDL + OPENAPI 3.1 & CLOUD FINOPS'
                    : 'SQL DDL + OPENAPI 3.1 STRUCTURAL AUDIT & CLOUD FINOPS'}
                </h2>

                {auditFinops && (
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                      <div className="font-mono-num text-[10px] font-bold text-slate-500 uppercase">
                        Compute Replicas
                      </div>
                      <div className="font-mono-num mt-0.5 text-xs font-extrabold text-slate-950">
                        {auditFinops.appInstances}x Nodes · {auditFinops.postgresVcpu} PG vCPU
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                      <div className="font-mono-num text-[10px] font-bold text-slate-500 uppercase">
                        Redis Cache Tier
                      </div>
                      <div className="font-mono-num mt-0.5 text-xs font-extrabold text-slate-950">
                        {auditFinops.redisTier}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                      <div className="font-mono-num text-[10px] font-bold text-slate-500 uppercase">
                        Cloud Infra FinOps
                      </div>
                      <div className="font-mono-num mt-0.5 text-xs font-extrabold text-[#d44115]">
                        ${auditFinops.monthlyInfraUsd}/mo
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                      <div className="font-mono-num text-[10px] font-bold text-slate-500 uppercase">
                        Engineering Effort
                      </div>
                      <div className="font-mono-num mt-0.5 text-xs font-extrabold text-slate-950">
                        {auditFinops.estimatedPersonDays} person-days
                      </div>
                    </div>
                  </div>
                )}

                {auditFindings && auditFindings.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {auditFindings.map((finding) => (
                      <div
                        key={finding.id}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-900">
                          <span>
                            [{finding.severity}] {finding.title}
                          </span>
                          <span className="font-mono-num text-[11px] text-slate-600">
                            {finding.target}
                          </span>
                        </div>
                        <pre className="font-mono-num mt-1.5 overflow-x-auto rounded border border-slate-200 bg-white p-2 text-[11px] text-slate-800">
                          <code>{finding.remediationSqlOrSpec}</code>
                        </pre>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Footer & Sign-Off */}
            <footer className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-slate-300 pt-4 text-[11px] text-slate-600">
              <div>
                <div className="font-bold text-slate-900">
                  {STUDIO_CONTACT.architectName} — Principal Solution Architect
                </div>
                <div className="font-mono-num mt-0.5">
                  Zalo/Hotline: {STUDIO_CONTACT.phoneDisplay} · Email: {STUDIO_CONTACT.email}
                </div>
                <div className="font-mono-num mt-0.5">
                  Live Portfolio (64 Systems · 38 Pro Tools v9.0): https://tvt987.github.io/tvt-studio/
                </div>
              </div>
              <div className="text-right font-mono-num text-[10px] text-slate-500">
                <div>100% Source Code Transfer · 90-Day Warranty</div>
                <div>B2B Invoice / VietQR / Deel / Wise / Wire</div>
              </div>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
};
