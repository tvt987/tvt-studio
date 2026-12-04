import React, { useMemo } from 'react';
import { buildSystemComparisonEntries, MAX_COMPARE_SYSTEMS } from '../engines/systemComparator';
import type { Currency, LicenseTier, Locale, TemplateProduct } from '../engines/types';
import { IconCart, IconClose, IconExternal, IconMonitor, IconShield } from './Icons';

interface CompareDrawerProps {
  isOpen: boolean;
  products: TemplateProduct[];
  locale: Locale;
  currency: Currency;
  onClose: () => void;
  onRemoveProduct: (id: string) => void;
  onPreviewLive: (product: TemplateProduct) => void;
  onAddToCart: (product: TemplateProduct, license: LicenseTier) => void;
}

export const CompareDrawer: React.FC<CompareDrawerProps> = ({
  isOpen,
  products,
  locale,
  currency,
  onClose,
  onRemoveProduct,
  onPreviewLive,
  onAddToCart,
}) => {
  const entries = useMemo(
    () => buildSystemComparisonEntries(products, currency, locale),
    [products, currency, locale]
  );

  if (!isOpen || entries.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Compare Systems Side-By-Side"
      data-testid="compare-drawer-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="scroll-contain max-h-[90vh] w-full max-w-6xl overflow-y-auto rounded-2xl border"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        <div
          className="sticky top-0 z-10 flex items-center justify-between border-b px-5 py-4 backdrop-blur-md sm:px-6"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div>
            <span className="font-mono-num text-[11px] font-semibold uppercase" style={{ color: 'var(--accent)' }}>
              SIDE-BY-SIDE SYSTEM COMPARATOR · {entries.length}/{MAX_COMPARE_SYSTEMS} OF 64 SYSTEMS
            </span>
            <h2 className="font-display text-lg font-extrabold">
              {locale === 'vi'
                ? 'So Sánh Trực Tiếp Stack, 3D Engine, CI Tests & Chi Phí'
                : 'Compare Stack, 3D Engine, CI Tests, Delivery & Pricing'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost flex h-9 w-9 items-center justify-center rounded-lg"
            aria-label="Close compare modal"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>

        <div
          className={`grid grid-cols-1 gap-4 p-5 sm:p-6 ${
            entries.length === 1
              ? 'mx-auto max-w-md md:grid-cols-1'
              : entries.length === 2
                ? 'md:grid-cols-2'
                : 'md:grid-cols-3'
          }`}
        >
          {entries.map((entry) => {
            const { product } = entry;
            return (
              <div
                key={product.id}
                data-testid={`compare-col-${product.id}`}
                className="flex flex-col justify-between rounded-2xl border p-4"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: entry.isHighestCi ? 'var(--cyan)' : 'var(--border-hairline)',
                }}
              >
                <div>
                  <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-black">
                    <img
                      src={product.previewImage}
                      alt={product.name}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                      {entry.isHighestCi && (
                        <span
                          className="font-mono-num rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase"
                          style={{ backgroundColor: 'var(--cyan)', color: '#090a0d' }}
                        >
                          TOP CI
                        </span>
                      )}
                      {entry.isFastest && (
                        <span
                          className="font-mono-num rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase"
                          style={{ backgroundColor: 'var(--emerald)', color: '#090a0d' }}
                        >
                          {locale === 'vi' ? 'NHANH NHẤT' : 'FASTEST'}
                        </span>
                      )}
                      {entry.isBestValue && (
                        <span
                          className="font-mono-num rounded-md px-1.5 py-0.5 text-[9px] font-bold text-white uppercase"
                          style={{ backgroundColor: 'var(--accent)' }}
                        >
                          {locale === 'vi' ? 'GIÁ TỐT NHẤT' : 'BEST VALUE'}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveProduct(product.id)}
                      className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-lg bg-black/75 text-white hover:bg-[var(--accent)]"
                      aria-label={`Remove ${product.name} from compare`}
                    >
                      <IconClose className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <h3 className="font-display truncate text-base font-bold">{product.name}</h3>
                    <span className="font-mono-num shrink-0 text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                      {product.sku}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
                    {product.subtitle[locale]}
                  </p>

                  {/* Structured Technical & Commercial Matrix */}
                  <dl className="mt-4 space-y-2.5 border-t pt-3.5 text-xs" style={{ borderColor: 'var(--border-hairline)' }}>
                    <div className="flex items-center justify-between gap-2">
                      <dt style={{ color: 'var(--ink-muted)' }}>{locale === 'vi' ? 'Lõi Backend' : 'Backend Stack'}</dt>
                      <dd className="font-mono-num font-bold" style={{ color: 'var(--cyan)' }}>
                        {entry.backendLabel}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt style={{ color: 'var(--ink-muted)' }}>3D Engine</dt>
                      <dd className="font-mono-num font-semibold" style={{ color: 'var(--ink-primary)' }}>
                        {entry.engine3dLabel}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt style={{ color: 'var(--ink-muted)' }}>CI Tests</dt>
                      <dd className="font-mono-num inline-flex items-center gap-1 font-bold" style={{ color: 'var(--emerald)' }}>
                        <IconShield className="h-3 w-3" />
                        <span>{entry.ciDisplayLabel}</span>
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt style={{ color: 'var(--ink-muted)' }}>{locale === 'vi' ? 'Phân Khúc' : 'Price Tier'}</dt>
                      <dd className="font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                        {entry.priceTierLabel}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt style={{ color: 'var(--ink-muted)' }}>Standard Deploy</dt>
                      <dd className="font-mono-num font-bold">
                        {entry.standardPriceFormatted}
                        {entry.savingsPercent > 0 && (
                          <span className="ml-1.5 text-[10px]" style={{ color: 'var(--emerald)' }}>
                            -{entry.savingsPercent}%
                          </span>
                        )}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt style={{ color: 'var(--ink-muted)' }}>Full Source +30%</dt>
                      <dd className="font-mono-num font-bold" style={{ color: 'var(--accent)' }}>
                        {entry.fullSourcePriceFormatted}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt style={{ color: 'var(--ink-muted)' }}>{locale === 'vi' ? 'Thời Gian Bàn Giao' : 'Delivery Days'}</dt>
                      <dd className="font-mono-num font-semibold">{entry.deliveryRangeLabel}</dd>
                    </div>
                  </dl>

                  <div className="mt-3.5 flex flex-wrap gap-1 border-t pt-3" style={{ borderColor: 'var(--border-hairline)' }}>
                    {product.stack.map((tech) => (
                      <span
                        key={tech}
                        className="font-mono-num rounded border px-1.5 py-0.5 text-[10px]"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--ink-secondary)',
                        }}
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-12 gap-2 border-t pt-3.5" style={{ borderColor: 'var(--border-hairline)' }}>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onPreviewLive(product);
                    }}
                    className="btn-secondary col-span-5 inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-semibold"
                  >
                    <IconMonitor className="h-3.5 w-3.5" />
                    <span>Live Preview</span>
                  </button>
                  <a
                    href={product.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost col-span-2 inline-flex items-center justify-center rounded-xl py-2 text-xs font-semibold"
                    aria-label={`Open ${product.name} fullscreen`}
                    title={locale === 'vi' ? 'Mở toàn màn hình' : 'Open fullscreen'}
                  >
                    <IconExternal className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(product, 'standard');
                      onClose();
                    }}
                    className="btn-primary col-span-5 inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-semibold"
                  >
                    <IconCart className="h-3.5 w-3.5" />
                    <span>{locale === 'vi' ? 'Thêm Giỏ' : 'Add Cart'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
