import React, { startTransition, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { PRO_TOOLS } from '../engines/proTools';
import {
  buildQuickLauncherItems,
  filterQuickLauncherItems,
  stepSelectionIndex,
  type QuickLauncherItem,
  type QuickLauncherScope,
} from '../engines/quickLauncher';
import type { Currency, LicenseTier, Locale, TemplateProduct } from '../engines/types';
import {
  IconArrowUpRight,
  IconClose,
  IconCode,
  IconKeyboard,
  IconLayers,
  IconSearch,
} from './Icons';

interface QuickLauncherModalProps {
  isOpen: boolean;
  products: TemplateProduct[];
  locale: Locale;
  currency: Currency;
  onClose: () => void;
  onPreviewLive: (product: TemplateProduct) => void;
  onInspectDetails: (product: TemplateProduct, license: LicenseTier) => void;
  onOpenShortcuts: () => void;
}

export const QuickLauncherModal: React.FC<QuickLauncherModalProps> = ({
  isOpen,
  products,
  locale,
  currency,
  onClose,
  onPreviewLive,
  onInspectDetails,
  onOpenShortcuts,
}) => {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [scope, setScope] = useState<QuickLauncherScope>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const allItems = useMemo(
    () => buildQuickLauncherItems(products, locale, currency, PRO_TOOLS),
    [products, locale, currency]
  );

  const results = useMemo(
    () => filterQuickLauncherItems(allItems, deferredQuery, scope),
    [allItems, deferredQuery, scope]
  );

  useEffect(() => {
    if (!isOpen) return;
    setActiveIndex(0);
    const timer = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 20);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [deferredQuery, scope]);

  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(`[data-launcher-idx="${activeIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, isOpen]);

  if (!isOpen) return null;

  const launchItem = (item: QuickLauncherItem, openSpecs = false) => {
    onClose();
    if (item.kind === 'system' && item.product) {
      if (openSpecs) {
        onInspectDetails(item.product, 'standard');
      } else {
        onPreviewLive(item.product);
      }
      return;
    }
    window.open(item.href, '_blank', 'noopener,noreferrer');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((curr) => stepSelectionIndex(curr, 1, results.length));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((curr) => stepSelectionIndex(curr, -1, results.length));
      return;
    }
    if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      launchItem(results[activeIndex], e.shiftKey);
    }
  };

  const scopeTabs: Array<{ id: QuickLauncherScope; label: string; count: number }> = [
    { id: 'all', label: locale === 'vi' ? 'Tất Cả' : 'All', count: products.length + PRO_TOOLS.length },
    { id: 'system', label: locale === 'vi' ? 'Hệ Thống' : 'Systems', count: products.length },
    { id: 'tool', label: 'Pro Tools', count: PRO_TOOLS.length },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-3 pt-14 pb-6 sm:px-4 sm:pt-20"
      onClick={onClose}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-label={
        locale === 'vi'
          ? 'Tìm nhanh 64 Hệ Thống & 38 Pro Tools'
          : 'Quick Launcher — 64 Systems & 38 Pro Tools'
      }
      data-testid="quick-launcher-modal"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-modal)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div
          className="flex items-center gap-3 border-b px-4 py-3.5"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <IconSearch className="h-4.5 w-4.5 shrink-0" style={{ color: 'var(--accent)' }} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              locale === 'vi'
                ? 'Tìm 64 Hệ Thống (.NET 10, FastAPI, 3D) & 38 Pro Tools (SQL Audit, Chaos, PKCE)...'
                : 'Search 64 Systems (.NET 10, FastAPI, 3D) & 38 Pro Tools (SQL Audit, Chaos, PKCE)...'
            }
            className="w-full bg-transparent text-sm font-medium focus:outline-none"
            style={{ color: 'var(--ink-primary)' }}
            aria-label={locale === 'vi' ? 'Nhập từ khóa tìm kiếm nhanh' : 'Quick search query'}
            data-testid="quick-launcher-input"
          />
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
            aria-label={locale === 'vi' ? 'Đóng' : 'Close'}
          >
            <IconClose className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Scope Filter Strip */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Quick launcher scope">
            {scopeTabs.map((tab) => {
              const active = scope === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => startTransition(() => setScope(tab.id))}
                  data-testid={`launcher-scope-${tab.id}`}
                  className="filter-pill-smooth inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                    borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                    color: active ? '#ffffff' : 'var(--ink-secondary)',
                  }}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono-num text-[10px] opacity-80">{tab.count}</span>
                </button>
              );
            })}
          </div>
          <span
            className="font-mono-num text-[11px] font-semibold"
            style={{ color: 'var(--ink-muted)' }}
            data-testid="quick-launcher-count"
          >
            {results.length} {locale === 'vi' ? 'kết quả' : 'matches'}
          </span>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          className="scroll-contain max-h-[54vh] overflow-y-auto p-2"
          role="listbox"
          aria-label={locale === 'vi' ? 'Danh sách kết quả tìm nhanh' : 'Quick launcher results'}
        >
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs" style={{ color: 'var(--ink-muted)' }}>
              {locale === 'vi'
                ? 'Không tìm thấy hệ thống hoặc Pro Tool phù hợp. Thử "Three.js", "FastAPI", "Chaos" hoặc "SQL".'
                : 'No matching systems or Pro Tools. Try "Three.js", "FastAPI", "Chaos", or "SQL".'}
            </div>
          ) : (
            results.map((item, idx) => {
              const isSelected = idx === activeIndex;
              const isSystem = item.kind === 'system';

              return (
                <div
                  key={item.id}
                  role="option"
                  aria-selected={isSelected}
                  data-launcher-idx={idx}
                  data-testid={`launcher-item-${item.id}`}
                  onMouseEnter={() => {
                    if (activeIndex !== idx) setActiveIndex(idx);
                  }}
                  onClick={() => launchItem(item, false)}
                  className="filter-pill-smooth flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5"
                  style={{
                    backgroundColor: isSelected ? 'var(--bg-elevated)' : 'transparent',
                    borderColor: isSelected ? 'var(--accent-border)' : 'transparent',
                  }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                      style={{
                        backgroundColor: isSystem ? 'var(--accent-soft)' : 'var(--cyan-soft)',
                        borderColor: isSystem ? 'var(--accent-border)' : 'var(--border-hairline)',
                        color: isSystem ? 'var(--accent)' : 'var(--cyan)',
                      }}
                    >
                      {isSystem ? <IconLayers className="h-4 w-4" /> : <IconCode className="h-4 w-4" />}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="truncate text-xs font-bold sm:text-[13px]"
                          style={{ color: 'var(--ink-primary)' }}
                        >
                          {item.title}
                        </span>
                        <span
                          className="font-mono-num shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase"
                          style={{
                            backgroundColor: isSystem ? 'var(--bg-surface)' : 'var(--emerald-soft)',
                            color: isSystem ? 'var(--ink-secondary)' : 'var(--emerald)',
                          }}
                        >
                          {item.badge}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                        {item.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className="font-mono-num hidden text-[10px] sm:inline"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {item.meta}
                    </span>
                    {isSystem && item.product && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          launchItem(item, true);
                        }}
                        className="btn-ghost rounded-lg px-2 py-1 text-[10px] font-semibold"
                      >
                        {locale === 'vi' ? 'Chi Tiết' : 'Specs'}
                      </button>
                    )}
                    <span
                      className="inline-flex h-6 w-6 items-center justify-center rounded-md"
                      style={{
                        backgroundColor: isSelected ? 'var(--accent)' : 'var(--bg-elevated)',
                        color: isSelected ? '#ffffff' : 'var(--ink-muted)',
                      }}
                    >
                      <IconArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Keyboard Navigation Footer */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-[11px]"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--ink-muted)',
          }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="font-mono-num rounded border px-1.5 py-0.5 text-[10px]" style={{ borderColor: 'var(--border-strong)' }}>
                Up/Down
              </kbd>
              <span>{locale === 'vi' ? 'Chọn' : 'Navigate'}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="font-mono-num rounded border px-1.5 py-0.5 text-[10px]" style={{ borderColor: 'var(--border-strong)' }}>
                Enter
              </kbd>
              <span>{locale === 'vi' ? 'Mở Live' : 'Launch'}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="font-mono-num rounded border px-1.5 py-0.5 text-[10px]" style={{ borderColor: 'var(--border-strong)' }}>
                Esc
              </kbd>
              <span>{locale === 'vi' ? 'Đóng' : 'Close'}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenShortcuts();
            }}
            className="inline-flex items-center gap-1.5 font-semibold transition-colors hover:text-[var(--accent)]"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <IconKeyboard className="h-3.5 w-3.5" />
            <kbd className="font-mono-num rounded border px-1 py-0.5 text-[10px]" style={{ borderColor: 'var(--border-strong)' }}>
              ?
            </kbd>
            <span>{locale === 'vi' ? 'Phím tắt · L đổi VI/EN' : 'Shortcuts · L VI/EN'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
