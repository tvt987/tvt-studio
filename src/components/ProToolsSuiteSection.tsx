import React from 'react';
import { PRO_TOOLS, TOOLS_BASE_URL } from '../engines/proTools';
import type { Locale } from '../engines/types';
import { IconArrowUpRight, IconCode, IconShield } from './Icons';

export { PRO_TOOLS, TOOLS_BASE_URL };

interface ProToolsSuiteSectionProps {
  locale: Locale;
}

export const ProToolsSuiteSection: React.FC<ProToolsSuiteSectionProps> = ({ locale }) => {
  return (
    <section
      id="pro-tools"
      className="scroll-mt-20 border-t py-16 lg:py-24"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="font-mono-num text-xs font-semibold tracking-widest uppercase" style={{ color: 'var(--cyan)' }}>
              {locale === 'vi'
                ? 'BỘ 36 CÔNG CỤ MIỄN PHÍ v7.0 · 20 ENGINEERING + 16 BUSINESS · 100% LOCAL-FIRST'
                : 'FREE 36 PRO TOOLS SUITE v7.0 · 20 ENGINEERING + 16 BUSINESS · 100% LOCAL-FIRST'}
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight sm:text-4xl">
              {locale === 'vi'
                ? '36 Pro Tools Miễn Phí Trọn Đời'
                : '36 Free Business & Dev Tools'}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed sm:text-base" style={{ color: 'var(--ink-secondary)' }}>
              {locale === 'vi'
                ? 'Chạy 100% cục bộ trên trình duyệt — bảo mật dữ liệu tuyệt đối, 36 engine chuẩn sản xuất (20 Engineering + 16 Business · 408 CI tests xanh).'
                : '100% client-side in your browser — zero server uploads, 36 production-grade engines (20 Engineering + 16 Business · 408 CI tests green).'}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a
                href={TOOLS_BASE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
              >
                <IconCode className="h-4 w-4" />
                <span>{locale === 'vi' ? 'Mở Toàn Bộ 36 Pro Tools' : 'Launch All 36 Pro Tools'}</span>
                <IconArrowUpRight className="h-4 w-4" />
              </a>
              <span
                className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--emerald)',
                }}
              >
                <IconShield className="h-4 w-4" />
                <span>{locale === 'vi' ? '0₫ · Không quảng cáo · Chạy offline' : '$0 · Zero Ads · Client-Side'}</span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <a
              href={TOOLS_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="surface-card group block overflow-hidden rounded-2xl transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#090b10]">
                <img
                  src="./media/tvt-tools.webp"
                  alt="TVT Pro Tools Suite v7.0 — 36 Business & Engineering Utilities"
                  width={1280}
                  height={800}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span className="font-mono-num absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-md border border-white/20 bg-black/75 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md">
                  <span>36 PRO ENGINES · v7.0</span>
                  <IconArrowUpRight className="h-3 w-3" />
                </span>
              </div>
            </a>
          </div>
        </div>

        {/* 36 Clickable Direct Tool Deep-Link Cards (12 Balanced Rows of 3 · content-visibility: auto) */}
        <div className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {PRO_TOOLS.map((tool, index) => (
            <a
              key={tool.slug}
              href={`${TOOLS_BASE_URL}#/${tool.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="pro-tool-card-cv group flex flex-col justify-between rounded-2xl border p-4 hover:border-[var(--accent)]"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-[10px] font-bold" style={{ color: 'var(--ink-muted)' }}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span
                    className="font-mono-num rounded px-1.5 py-0.5 text-[9px] font-bold"
                    style={{
                      backgroundColor: tool.group === 'BUSINESS' ? 'var(--emerald-soft)' : 'var(--cyan-soft)',
                      color: tool.group === 'BUSINESS' ? 'var(--emerald)' : 'var(--cyan)',
                    }}
                  >
                    {tool.group}
                  </span>
                </div>
                <h3 className="font-display mt-2 text-xs font-bold leading-snug group-hover:text-[var(--accent)] sm:text-[13px]">
                  {tool.title[locale]}
                </h3>
                <p className="mt-1.5 text-[11px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {tool.desc[locale]}
                </p>
              </div>
              <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
                <span>{locale === 'vi' ? 'Mở công cụ' : 'Open tool'}</span>
                <IconArrowUpRight className="h-3 w-3" />
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};
