import React, { useState } from 'react';
import { CATALOG_PRODUCTS, STUDIO_CONTACT } from '../engines/catalog';
import type { Locale, TemplateProduct } from '../engines/types';
import {
  IconArrowDown,
  IconArrowUpRight,
  IconPhone,
  IconPlay,
  IconSliders,
} from './Icons';

interface HeroSectionProps {
  locale: Locale;
  onPreviewLive?: (product: TemplateProduct) => void;
}

const FEATURED_SLIDE_IDS = [
  'velox-ev-motors',
  'nexus-gpu-raycluster',
  'aegis-zero-trust-iam',
  'synapse-robotics-ik',
  'helios-climate-grid',
  'vectradoc-rag',
];

export const HeroSection: React.FC<HeroSectionProps> = ({ locale, onPreviewLive }) => {
  const slides = FEATURED_SLIDE_IDS
    .map((id) => CATALOG_PRODUCTS.find((p) => p.id === id))
    .filter((p): p is TemplateProduct => Boolean(p));

  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [showUltraReel, setShowUltraReel] = useState(false);
  const [reelMuted, setReelMuted] = useState(true);
  const activeSlide = slides[activeSlideIdx] ?? CATALOG_PRODUCTS[0];

  const trustStats = [
    {
      value: '67',
      label: locale === 'vi' ? 'Live Apps (64 Hệ Thống + 36 Tools)' : 'Live Apps (64 Systems + 36 Tools)',
    },
    {
      value: '10,300+',
      label: locale === 'vi' ? 'Tests Xanh (.NET 10 / FastAPI / UI)' : 'Green CI Tests (.NET 10 / FastAPI / UI)',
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
      {/* Subtle architectural vermilion glow */}
      <div
        className="pointer-events-none absolute -top-36 right-1/4 h-[460px] w-[460px] rounded-full opacity-15 blur-[130px]"
        style={{ background: 'radial-gradient(circle, var(--accent) 0%, transparent 70%)' }}
        aria-hidden="true"
      />

      <div className="mx-auto max-w-[1360px] px-4 pt-12 pb-12 sm:px-6 lg:px-8 lg:pt-16 lg:pb-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6">
            <div
              className="mb-6 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
              }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--emerald)' }} />
              <span
                className="font-mono-num text-[11px] font-semibold tracking-[0.14em] uppercase"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {locale === 'vi'
                  ? 'TVT STUDIO v16.0 · B2B ARCHITECT & PROPOSAL STUDIO · CHỈ TỪ 990K'
                  : 'TVT STUDIO v16.0 · B2B SYSTEM ARCHITECT & PROPOSAL STUDIO · FROM $39'}
              </span>
            </div>

            <h1 className="font-display text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-5xl lg:text-[54px]">
              {locale === 'vi' ? (
                <>
                  Website{' '}
                  <span className="font-editorial font-normal italic" style={{ color: 'var(--accent)' }}>
                    Flagship
                  </span>{' '}
                  &amp; Hệ Thống 3D Đẳng Cấp.
                </>
              ) : (
                <>
                  Flagship{' '}
                  <span className="font-editorial font-normal italic" style={{ color: 'var(--accent)' }}>
                    Websites
                  </span>{' '}
                  &amp; Bespoke 3D Systems.
                </>
              )}
            </h1>

            <p
              className="mt-5 max-w-lg text-base leading-relaxed sm:text-[17px]"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {locale === 'vi'
                ? '64 hệ thống Full-Stack & 36 Pro Tools v7.0 chạy thật 100% (từ 990K – 3.99M₫) — cấu hình kiến trúc SVG trực tiếp, xuất bản đề xuất A4 & hợp tác Freelance/Remote không qua trung gian.'
                : '64 live full-stack systems & 36 Pro Tools v7.0 ($39–$159) — interactive Scope-to-Architecture SVG configurator, branded A4 proposal export & direct 1-on-1 remote engineering.'}
            </p>

            {/* Primary CTA Cluster */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#catalog"
                className="btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold"
              >
                <span>{locale === 'vi' ? 'Khám Phá 64 Hệ Thống Live' : 'Explore 64 Live Systems'}</span>
                <IconArrowDown className="h-4 w-4" />
              </a>

              <a
                href="#arch-studio"
                className="btn-secondary inline-flex items-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold"
              >
                <IconSliders className="h-4 w-4" />
                <span>{locale === 'vi' ? 'Cấu Hình Kiến Trúc & A4' : 'Arch Studio & A4 Proposal'}</span>
              </a>

              <a
                href={STUDIO_CONTACT.zaloUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 text-sm font-medium transition-colors hover:text-[var(--accent)]"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <IconPhone className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                <span className="font-mono-num">Zalo {STUDIO_CONTACT.phoneDisplay}</span>
                <IconArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Right Real Live Website Preview Showcase + Interactive Cinema Showreel */}
          <div className="lg:col-span-6">
            <div className="card-luxury card-ultra overflow-hidden rounded-3xl">
              {/* Live Product Screenshot or Cinema Showreel */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#090a0d]">
                {showUltraReel ? (
                  <video
                    src="./media/tvt-ultra-showreel.mp4"
                    poster={activeSlide.previewImage}
                    autoPlay
                    loop
                    muted={reelMuted}
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={activeSlide.previewImage}
                    alt={`${activeSlide.name} — Real Live Interface`}
                    width={1280}
                    height={800}
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                    className="h-full w-full object-cover object-top"
                  />
                )}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(9,10,13,0.08) 0%, rgba(9,10,13,0) 64%, rgba(9,10,13,0.74) 100%)',
                  }}
                />

                {/* Top-right Showreel Cinema & 48kHz Audio Toggle */}
                <div className="absolute top-3.5 right-3.5 flex items-center gap-2">
                  {showUltraReel && (
                    <button
                      type="button"
                      onClick={() => setReelMuted((m) => !m)}
                      className="font-mono-num inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/75 px-3 py-1 text-[10px] font-semibold text-white backdrop-blur-md transition-colors hover:border-[var(--accent)]"
                    >
                      <span>{reelMuted ? (locale === 'vi' ? 'Bật Âm 48kHz' : 'Unmute 48kHz') : (locale === 'vi' ? 'Đang Phát Âm' : 'Sound On')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowUltraReel((v) => !v)}
                    className="font-mono-num inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold text-white backdrop-blur-md transition-colors"
                    style={{
                      backgroundColor: showUltraReel ? 'var(--accent)' : 'rgba(0,0,0,0.72)',
                      borderColor: showUltraReel ? 'var(--accent)' : 'rgba(255,255,255,0.24)',
                    }}
                  >
                    {showUltraReel ? (
                      <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    ) : (
                      <IconPlay className="h-2.5 w-2.5" />
                    )}
                    <span>
                      {showUltraReel
                        ? locale === 'vi'
                          ? 'Đóng Showreel'
                          : 'Exit Showreel'
                        : locale === 'vi'
                          ? 'Showreel Ultra (28s)'
                          : 'Ultra Showreel (28s)'}
                    </span>
                  </button>
                </div>

                {/* Real Product Name + Direct Live Link */}
                <div className="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-mono-num inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-[10px] font-semibold text-white/90 backdrop-blur-md">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
                      <span className="truncate">
                        {showUltraReel
                          ? locale === 'vi'
                            ? 'TVT Studio Showreel · Veo 3.1 + 3D Flagships'
                            : 'TVT Studio Showreel · Veo 3.1 + 3D Flagships'
                          : activeSlide.name}
                      </span>
                    </span>
                  </div>

                  {onPreviewLive ? (
                    <button
                      type="button"
                      onClick={() => onPreviewLive(activeSlide)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/25 bg-black/70 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)]"
                    >
                      <span>{locale === 'vi' ? 'Mở Live Demo' : 'Live Demo'}</span>
                      <IconArrowUpRight className="h-3 w-3" />
                    </button>
                  ) : (
                    <a
                      href={activeSlide.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/25 bg-black/70 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)]"
                    >
                      <span>{locale === 'vi' ? 'Mở Live Demo' : 'Live Demo'}</span>
                      <IconArrowUpRight className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              {/* Clean Instant Project Switcher Strip */}
              <div
                className="flex flex-wrap items-center gap-1.5 border-t px-4 py-3"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
                role="tablist"
                aria-label="Featured flagship previews"
              >
                {slides.map((item, idx) => {
                  const isActive = !showUltraReel && idx === activeSlideIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setShowUltraReel(false);
                        setActiveSlideIdx(idx);
                      }}
                      className="rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors"
                      style={{
                        backgroundColor: isActive ? 'var(--accent)' : 'var(--bg-elevated)',
                        borderColor: isActive ? 'var(--accent)' : 'var(--border-hairline)',
                        color: isActive ? '#ffffff' : 'var(--ink-secondary)',
                      }}
                    >
                      {item.name.replace(/\s+v\d+\.\d+$/, '')}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Minimalist Executive KPI Bar */}
        <div
          className="mt-10 grid grid-cols-2 overflow-hidden rounded-2xl border lg:mt-14 lg:grid-cols-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          {trustStats.map((stat, idx) => (
            <div
              key={stat.label}
              className={`px-5 py-4 sm:px-6 sm:py-5 ${idx < 3 ? 'border-b lg:border-r lg:border-b-0' : ''} ${
                idx % 2 === 0 ? 'border-r lg:border-r' : ''
              }`}
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div
                className="font-mono-num text-2xl font-bold tracking-tight sm:text-[28px]"
                style={{ color: 'var(--ink-primary)' }}
              >
                {stat.value}
              </div>
              <div
                className="mt-1 text-xs font-medium sm:text-[13px]"
                style={{ color: 'var(--ink-muted)' }}
              >
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
