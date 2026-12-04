import React from 'react';
import { MAX_COMPARE_SYSTEMS } from '../engines/systemComparator';
import type { Locale, TemplateProduct } from '../engines/types';
import { IconClose, IconLayers } from './Icons';

interface CompareFloatingTrayProps {
  products: TemplateProduct[];
  locale: Locale;
  onRemoveProduct: (id: string) => void;
  onClearAll: () => void;
  onOpenCompare: () => void;
}

export const CompareFloatingTray: React.FC<CompareFloatingTrayProps> = ({
  products,
  locale,
  onRemoveProduct,
  onClearAll,
  onOpenCompare,
}) => {
  if (products.length === 0) return null;

  return (
    <div
      className="no-print fixed right-3 bottom-4 left-3 z-40 mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 shadow-2xl backdrop-blur-md sm:right-6 sm:bottom-5 sm:left-6 sm:px-4"
      style={{
        backgroundColor: 'var(--bg-glass)',
        borderColor: 'var(--accent)',
        boxShadow: 'var(--shadow-modal)',
      }}
      role="region"
      aria-label={locale === 'vi' ? 'Khay so sánh hệ thống' : 'System compare tray'}
      data-testid="compare-floating-tray"
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <span
          className="font-mono-num inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-bold"
          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
        >
          <IconLayers className="h-3.5 w-3.5" />
          <span>
            {products.length}/{MAX_COMPARE_SYSTEMS}
          </span>
        </span>

        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {products.map((product) => (
            <span
              key={product.id}
              className="inline-flex max-w-[170px] items-center gap-1.5 rounded-full border py-0.5 pr-1 pl-1.5 text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--ink-primary)',
              }}
            >
              <img
                src={product.previewImage}
                alt=""
                width={20}
                height={14}
                loading="lazy"
                decoding="async"
                className="h-3.5 w-5 shrink-0 rounded-sm object-cover"
              />
              <span className="truncate">{product.name.replace(/\s+v\d+\.\d+$/, '')}</span>
              <button
                type="button"
                onClick={() => onRemoveProduct(product.id)}
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full hover:bg-[var(--accent)] hover:text-white"
                style={{ color: 'var(--ink-muted)' }}
                aria-label={`Remove ${product.name} from compare tray`}
              >
                <IconClose className="h-2.5 w-2.5" />
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onClearAll}
          data-testid="compare-tray-clear-btn"
          className="btn-ghost rounded-xl px-2.5 py-1.5 text-[11px] font-semibold"
        >
          {locale === 'vi' ? 'Xóa' : 'Clear'}
        </button>
        <button
          type="button"
          onClick={onOpenCompare}
          data-testid="compare-tray-open-btn"
          className="btn-primary rounded-xl px-3.5 py-1.5 text-xs font-bold"
        >
          {locale === 'vi'
            ? `So Sánh (${products.length}/${MAX_COMPARE_SYSTEMS})`
            : `Compare (${products.length}/${MAX_COMPARE_SYSTEMS})`}
        </button>
      </div>
    </div>
  );
};
