import React from 'react';
import { STUDIO_CONTACT } from '../engines/catalog';
import type { Currency, Locale, TemplateProduct, ThemeMode } from '../engines/types';
import type { A4ProposalPayload } from './ArchitectureConfiguratorSection';
import { ArchitectureBlueprintStage3D } from './ArchitectureBlueprintStage3D';
import { IconArrowDown, IconArrowUpRight, IconPhone, IconSliders } from './Icons';

interface HeroSectionProps {
  locale: Locale;
  currency: Currency;
  theme: ThemeMode;
  products: TemplateProduct[];
  paused?: boolean;
  onExportA4Proposal: (payload: A4ProposalPayload) => void;
  onOpenAuditSow?: () => void;
  onOpenSandbox?: (product: TemplateProduct) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  locale,
  currency,
  theme,
  products,
  paused = false,
  onExportA4Proposal,
  onOpenAuditSow,
  onOpenSandbox,
}) => {
  const trustStats = [
    {
      value: '67',
      label:
        locale === 'vi'
          ? 'Live Apps · 64 Hệ Thống · 38 Tools v9.0'
          : 'Live Apps · 64 Systems · 38 Tools v9.0',
    },
    {
      value: 'Wave 12',
      label:
        locale === 'vi'
          ? 'AAA Visual Edition (.NET 10 / FastAPI)'
          : 'AAA Visual Edition (.NET 10 / FastAPI)',
    },
    {
      value: '700+',
      label: locale === 'vi' ? 'Siêu Thị Thực Chiến' : 'Retail Stores Scale',
    },
    {
      value: locale === 'vi' ? '2–10 Ngày' : '2–10 Days',
      label: locale === 'vi' ? 'Bàn Giao & Proposal A4' : 'Turnkey & A4 SOW',
    },
  ];

  return (
    <section
      id="top"
      className="studio-grid-bg relative overflow-hidden border-b"
      style={{ borderColor: 'var(--border-hairline)' }}
    >
      {/* Pure GPU radial gradient glow (zero CSS filter:blur compositor penalty during scroll) */}
      <div
        className="pointer-events-none absolute -top-44 right-1/4 h-[560px] w-[560px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(242, 92, 42, 0.14) 0%, rgba(242, 92, 42, 0.04) 42%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      <div className="mx-auto max-w-[1440px] px-4 pt-5 pb-10 sm:px-6 lg:px-6 lg:pt-6 lg:pb-12">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[440px_minmax(0,1fr)] lg:gap-6">
          {/* Left Principal Architect Editorial Column */}
          <div className="flex flex-col justify-between lg:pt-3">
            <div>
              <div
                className="mb-5 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--emerald)' }}
                />
                <span
                  className="font-mono-num text-[10px] font-semibold tracking-[0.12em] uppercase"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {locale === 'vi'
                    ? 'TVT STUDIO v18.0 · WAVE 12 AAA · CHỈ TỪ 990K'
                    : 'TVT STUDIO v18.0 · WAVE 12 AAA · FROM $39'}
                </span>
              </div>

              <h1 className="font-display text-3xl leading-[1.06] font-extrabold tracking-tight sm:text-4xl lg:text-[46px]">
                {locale === 'vi' ? (
                  <>
                    Website{' '}
                    <span
                      className="font-editorial font-normal italic"
                      style={{ color: 'var(--accent)' }}
                    >
                      Flagship
                    </span>{' '}
                    &amp; Hệ Thống 3D Đẳng Cấp.
                  </>
                ) : (
                  <>
                    Flagship{' '}
                    <span
                      className="font-editorial font-normal italic"
                      style={{ color: 'var(--accent)' }}
                    >
                      Websites
                    </span>{' '}
                    &amp; Bespoke 3D Systems.
                  </>
                )}
              </h1>

              <p
                className="mt-4 max-w-md text-sm leading-relaxed sm:text-[15px]"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {locale === 'vi'
                  ? '67 Live Apps · 64 Hệ Thống Full-Stack & 38 Pro Tools v9.0. Chạm trực tiếp từng tầng trên mô hình WebGL2 5 tầng để nâng cấp cấu hình, kiểm toán SQL/OpenAPI và xuất Proposal A4 tức thì.'
                  : '67 Live Apps · 64 Full-Stack Systems & 38 Pro Tools v9.0. Click any tier on the live WebGL2 5-tier stack to configure capacity (1k–50k RPS), audit SQL/OpenAPI & export branded A4 SOW.'}
              </p>

              {/* Primary CTA Cluster */}
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <a
                  href="#catalog"
                  className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-semibold sm:text-sm"
                >
                  <span>
                    {locale === 'vi' ? 'Khám Phá 64 Hệ Thống' : 'Explore 64 Systems'}
                  </span>
                  <IconArrowDown className="h-4 w-4" />
                </a>

                <a
                  href="#arch-studio"
                  className="btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold sm:text-sm"
                >
                  <IconSliders className="h-4 w-4" />
                  <span>{locale === 'vi' ? 'Kiến Trúc & A4' : 'Arch Studio'}</span>
                </a>
              </div>

              <div className="mt-4">
                <a
                  href={STUDIO_CONTACT.zaloUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium transition-colors hover:text-[var(--accent)] sm:text-sm"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  <IconPhone className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                  <span className="font-mono-num">Zalo {STUDIO_CONTACT.phoneDisplay}</span>
                  <IconArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            {/* Executive 2x2 KPI Telemetry Matrix (Zero vertical bloat at 1440x900) */}
            <div
              className="mt-6 grid grid-cols-2 overflow-hidden rounded-2xl border"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              {trustStats.map((stat, idx) => (
                <div
                  key={stat.label}
                  className={`px-4 py-3.5 ${idx < 2 ? 'border-b' : ''} ${
                    idx % 2 === 0 ? 'border-r' : ''
                  }`}
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div
                    className="font-mono-num text-xl font-bold tracking-tight sm:text-2xl"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    {stat.value}
                  </div>
                  <div
                    className="mt-0.5 text-[11px] font-medium leading-snug"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Dominant Zero-Dep Pure WebGL2 5-Tier Interactive Architecture Stage */}
          <div className="min-w-0">
            <ArchitectureBlueprintStage3D
              locale={locale}
              currency={currency}
              theme={theme}
              products={products}
              paused={paused}
              onExportA4Proposal={onExportA4Proposal}
              onOpenAuditSow={onOpenAuditSow}
              onOpenSandbox={onOpenSandbox}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
