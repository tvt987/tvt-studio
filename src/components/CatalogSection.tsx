import React, {
  memo,
  startTransition,
  useCallback,
  useDeferredValue,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  countCatalogStacks,
  filterAndSortCatalog,
  filterCatalogByStack,
  formatDeliveryRange,
  formatMoney,
  getCategoryCounts,
  getLicensePrice,
  getOriginalLicensePrice,
  getSavingsPercent,
} from '../engines/catalog';
import type {
  CatalogSort,
  Currency,
  LicenseTier,
  Locale,
  ProductCategory,
  TechStackFilter,
  TemplateProduct,
} from '../engines/types';
import {
  IconArrowUpRight,
  IconCart,
  IconCheck,
  IconExternal,
  IconLayers,
  IconSearch,
} from './Icons';

interface CatalogSectionProps {
  products: TemplateProduct[];
  locale: Locale;
  currency: Currency;
  compareIds: string[];
  onPreviewLive: (product: TemplateProduct) => void;
  onInspectDetails: (product: TemplateProduct, license: LicenseTier) => void;
  onAddToCart: (product: TemplateProduct, license: LicenseTier) => void;
  onToggleCompare: (productId: string) => void;
  onOpenCompare: () => void;
  onOpenInquiry: (product: TemplateProduct) => void;
}

interface CatalogProductCardProps {
  product: TemplateProduct;
  locale: Locale;
  currency: Currency;
  selectedLicense: LicenseTier;
  isCompared: boolean;
  isJustAdded: boolean;
  onPreviewLive: (product: TemplateProduct) => void;
  onInspectDetails: (product: TemplateProduct, license: LicenseTier) => void;
  onSelectLicense: (productId: string, license: LicenseTier) => void;
  onAdd: (product: TemplateProduct, license: LicenseTier) => void;
  onToggleCompare: (productId: string) => void;
  onOpenInquiry: (product: TemplateProduct) => void;
}

const CatalogProductCard = memo<CatalogProductCardProps>(function CatalogProductCard({
  product,
  locale,
  currency,
  selectedLicense,
  isCompared,
  isJustAdded,
  onPreviewLive,
  onInspectDetails,
  onSelectLicense,
  onAdd,
  onToggleCompare,
  onOpenInquiry,
}) {
  const activePrice = getLicensePrice(product, selectedLicense, currency);
  const originalPrice = getOriginalLicensePrice(product, selectedLicense, currency);
  const savingsPct = getSavingsPercent(product, currency);
  const isUltra = product.priceVnd >= 20_000_000;
  const isVip = product.priceVnd >= 10_000_000;

  return (
    <article
      className={`card-luxury catalog-card-cv group flex flex-col overflow-hidden rounded-3xl ${isUltra ? 'card-ultra' : ''}`}
      data-testid={`product-card-${product.id}`}
    >
      {/* Unobstructed Full-Bleed Subject Artwork */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onPreviewLive(product)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onPreviewLive(product);
          }
        }}
        aria-label={`Live Demo ${product.name}`}
        className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-[#07080b]"
      >
        <img
          src={product.previewImage}
          alt={`${product.name} — ${product.subtitle[locale]}`}
          width={640}
          height={400}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
        />

        {/* Whisper-Subtle Bottom Vignette Only — Keeps Subject 100% Clear */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(7,8,11,0.14) 0%, rgba(7,8,11,0) 32%, rgba(7,8,11,0) 68%, rgba(7,8,11,0.62) 100%)',
          }}
        />

        {/* Single Top-Left Tier Pill */}
        <div className="absolute top-3.5 left-3.5">
          {product.priceVnd >= 25_000_000 ? (
            <span className="badge-ultra-gold font-mono-num inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-extrabold tracking-wider uppercase">
              ULTRA
            </span>
          ) : isVip ? (
            <span
              className="font-mono-num inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-white uppercase shadow-md"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              VIP PRO
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full border border-white/15 bg-black/50 px-2.5 py-1 text-[10px] font-semibold text-white/90">
              {product.categoryLabel[locale]}
            </span>
          )}
        </div>

        {/* Single Bottom-Right Live Preview Trigger Pill */}
        <button
          type="button"
          data-testid={`live-preview-${product.id}`}
          onClick={(e) => {
            e.stopPropagation();
            onPreviewLive(product);
          }}
          className="absolute right-3.5 bottom-3.5 inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/60 px-3 py-1.5 text-[11px] font-semibold text-white transition-all hover:border-[var(--accent)] hover:bg-[var(--accent)]"
        >
          <span>{locale === 'vi' ? 'Live Preview' : 'Live Preview'}</span>
          <IconArrowUpRight className="h-3 w-3" />
        </button>
      </div>

      {/* Ultra-Clean 4-Row Luxury Body */}
      <div className="flex flex-1 flex-col px-5 pt-4 pb-5">
        {/* Row 1: Title + Subtle Utility Controls */}
        <div className="flex items-start justify-between gap-2">
          <h3
            className="font-display truncate text-[18px] font-bold tracking-tight"
            style={{ color: 'var(--ink-primary)' }}
          >
            {product.name}
          </h3>
          <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => onToggleCompare(product.id)}
              data-testid={`compare-toggle-${product.id}`}
              aria-pressed={isCompared}
              className="filter-pill-smooth inline-flex items-center justify-center rounded-full border px-2 py-0.5 text-[10px] font-semibold"
              style={{
                backgroundColor: isCompared ? 'var(--accent)' : 'transparent',
                borderColor: isCompared ? 'var(--accent)' : 'var(--border-hairline)',
                color: isCompared ? '#ffffff' : 'var(--ink-muted)',
              }}
              title={locale === 'vi' ? 'So sánh mẫu' : 'Compare'}
            >
              {isCompared ? (
                <span className="inline-flex items-center justify-center">
                  <IconCheck className="h-3 w-3" />
                  <span className="sr-only">
                    {locale === 'vi' ? 'Đã chọn so sánh' : 'Selected for compare'}
                  </span>
                </span>
              ) : locale === 'vi' ? (
                '+ So sánh'
              ) : (
                '+ Compare'
              )}
            </button>
            <a
              href={product.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)]"
              style={{ color: 'var(--ink-muted)' }}
              aria-label={`Open ${product.name} in new tab`}
            >
              <IconExternal className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Row 2: Single Crisp 1-Line Subject Caption + Quiet Meta */}
        <p
          className="mt-1 truncate text-[13px]"
          style={{ color: 'var(--ink-secondary)' }}
          title={product.subtitle[locale]}
        >
          {product.subtitle[locale]}
        </p>
        <div className="font-mono-num mt-1.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
          {product.categoryLabel[locale]} · {formatDeliveryRange(product, locale)}
        </div>

        {/* Row 3: Clean Price + Compact Inline License Toggle */}
        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span
                className="font-mono-num text-[21px] font-bold tracking-tight"
                style={{ color: 'var(--ink-primary)' }}
              >
                {formatMoney(activePrice, currency)}
              </span>
              {savingsPct > 0 && (
                <span
                  className="font-mono-num rounded-full px-1.5 py-0.5 text-[10px] font-bold"
                  style={{
                    backgroundColor: 'var(--emerald-soft)',
                    color: 'var(--emerald)',
                  }}
                >
                  -{savingsPct}%
                </span>
              )}
            </div>
            <div
              className="font-mono-num text-[11px] line-through opacity-65"
              style={{ color: 'var(--ink-muted)' }}
            >
              {formatMoney(originalPrice, currency)}
            </div>
          </div>

          {/* Sleek Compact License Pill */}
          <div
            className="inline-flex shrink-0 items-center rounded-full border p-0.5"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-hairline)',
            }}
            role="group"
            aria-label={`License tier for ${product.name}`}
          >
            <button
              type="button"
              onClick={() => onSelectLicense(product.id, 'standard')}
              className="rounded-full px-2.5 py-1 text-[10px] font-semibold transition-all"
              style={{
                backgroundColor: selectedLicense === 'standard' ? 'var(--bg-surface)' : 'transparent',
                color: selectedLicense === 'standard' ? 'var(--ink-primary)' : 'var(--ink-muted)',
              }}
            >
              Deploy
            </button>
            <button
              type="button"
              onClick={() => onSelectLicense(product.id, 'full-source')}
              className="rounded-full px-2.5 py-1 text-[10px] font-semibold transition-all"
              style={{
                backgroundColor: selectedLicense === 'full-source' ? 'var(--bg-surface)' : 'transparent',
                color: selectedLicense === 'full-source' ? 'var(--accent)' : 'var(--ink-muted)',
              }}
            >
              Source +30%
            </button>
          </div>
        </div>

        {/* Row 4: Crisp Single Action Row */}
        <div className="mt-4 grid grid-cols-12 gap-2">
          <button
            type="button"
            onClick={() => onInspectDetails(product, selectedLicense)}
            data-testid={`product-specs-${product.id}`}
            className="btn-ghost col-span-4 inline-flex items-center justify-center rounded-xl px-2 py-2.5 text-xs font-semibold"
          >
            {locale === 'vi' ? 'Chi Tiết' : 'Specs'}
          </button>

          <button
            type="button"
            onClick={() => onOpenInquiry(product)}
            data-testid={`inquire-${product.id}`}
            className="btn-ghost col-span-3 inline-flex items-center justify-center rounded-xl px-2 py-2.5 text-xs font-semibold hover:text-[var(--accent)]"
          >
            {locale === 'vi' ? 'Tư Vấn' : 'Chat'}
          </button>

          <button
            type="button"
            onClick={() => onAdd(product, selectedLicense)}
            className="btn-primary col-span-5 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold"
            data-testid={`add-to-cart-${product.id}`}
          >
            {isJustAdded ? (
              <>
                <IconCheck className="h-3.5 w-3.5" />
                <span>{locale === 'vi' ? 'Đã Thêm' : 'Added'}</span>
              </>
            ) : (
              <>
                <IconCart className="h-3.5 w-3.5" />
                <span>{locale === 'vi' ? 'Thêm Giỏ' : 'Add Cart'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
});

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  products,
  locale,
  currency,
  compareIds,
  onPreviewLive,
  onInspectDetails,
  onAddToCart,
  onToggleCompare,
  onOpenCompare,
  onOpenInquiry,
}) => {
  const [category, setCategory] = useState<ProductCategory>('all');
  const [stackFilter, setStackFilter] = useState<TechStackFilter>('all');
  const [vipOnly, setVipOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [sortBy, setSortBy] = useState<CatalogSort>('featured');
  const [cardLicenses, setCardLicenses] = useState<Record<string, LicenseTier>>({});
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [showAllCatalog, setShowAllCatalog] = useState<boolean>(false);

  // Ref-stabilized parent handlers so React.memo cards never re-render when unrelated parent state updates
  const handlersRef = useRef({
    onPreviewLive,
    onInspectDetails,
    onAddToCart,
    onToggleCompare,
    onOpenInquiry,
  });
  handlersRef.current = {
    onPreviewLive,
    onInspectDetails,
    onAddToCart,
    onToggleCompare,
    onOpenInquiry,
  };

  const stablePreviewLive = useCallback((product: TemplateProduct) => {
    handlersRef.current.onPreviewLive(product);
  }, []);

  const stableInspectDetails = useCallback((product: TemplateProduct, license: LicenseTier) => {
    handlersRef.current.onInspectDetails(product, license);
  }, []);

  const stableSelectLicense = useCallback((productId: string, license: LicenseTier) => {
    setCardLicenses((prev) =>
      prev[productId] === license ? prev : { ...prev, [productId]: license }
    );
  }, []);

  const stableAdd = useCallback((product: TemplateProduct, chosenLicense: LicenseTier) => {
    handlersRef.current.onAddToCart(product, chosenLicense);
    setRecentlyAddedId(product.id);
    window.setTimeout(() => {
      setRecentlyAddedId((curr) => (curr === product.id ? null : curr));
    }, 1400);
  }, []);

  const stableToggleCompare = useCallback((productId: string) => {
    handlersRef.current.onToggleCompare(productId);
  }, []);

  const stableOpenInquiry = useCallback((product: TemplateProduct) => {
    handlersRef.current.onOpenInquiry(product);
  }, []);

  const compareSet = useMemo(() => new Set(compareIds), [compareIds]);
  const counts = useMemo(() => getCategoryCounts(products), [products]);
  const stackCounts = useMemo(() => countCatalogStacks(products), [products]);
  const vipCount = useMemo(() => products.filter((p) => p.priceVnd <= 2_000_000).length, [products]);

  const visibleProducts = useMemo(() => {
    const byCategoryAndQuery = filterAndSortCatalog(
      products,
      category,
      deferredSearchQuery,
      sortBy
    );
    const byStack = filterCatalogByStack(byCategoryAndQuery, stackFilter);
    return vipOnly ? byStack.filter((p) => p.priceVnd <= 2_000_000) : byStack;
  }, [products, category, stackFilter, deferredSearchQuery, sortBy, vipOnly]);

  const hasActiveFilters =
    category !== 'all' ||
    stackFilter !== 'all' ||
    vipOnly ||
    deferredSearchQuery.trim().length > 0;

  const renderedProducts = useMemo(() => {
    if (hasActiveFilters || showAllCatalog) return visibleProducts;
    return visibleProducts.slice(0, 12);
  }, [visibleProducts, hasActiveFilters, showAllCatalog]);

  const stackTabs: Array<{ id: TechStackFilter; label: string }> = [
    { id: 'all', label: locale === 'vi' ? 'All Stacks' : 'All Stacks' },
    { id: 'dotnet', label: '.NET 10 Backend' },
    { id: 'fastapi', label: 'Python FastAPI' },
    { id: 'threejs', label: 'Three.js 3D PBR' },
    { id: 'ai-rag', label: 'AI / RAG / MCP' },
  ];

  const categoryTabs: Array<{ id: ProductCategory; label: string }> = [
    { id: 'all', label: locale === 'vi' ? 'Tất Cả' : 'All' },
    { id: 'commerce-3d', label: locale === 'vi' ? '3D & Nội Thất' : '3D & Luxury' },
    { id: 'clinic-proptech', label: locale === 'vi' ? 'Y Tế & BĐS' : 'Clinic & PropTech' },
    { id: 'pos-fnb', label: locale === 'vi' ? 'Resort & F&B' : 'Resort & F&B' },
    { id: 'enterprise-b2b', label: locale === 'vi' ? 'FinTech & B2B' : 'FinTech & B2B' },
    { id: 'saas-ai', label: 'SaaS & AI' },
  ];

  const resetAllFilters = () => {
    setSearchQuery('');
    startTransition(() => {
      setCategory('all');
      setStackFilter('all');
      setVipOnly(false);
    });
  };

  return (
    <section id="catalog" className="mx-auto max-w-[1360px] scroll-mt-20 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      {/* Crisp Editorial Section Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="font-mono-num text-[11px] font-semibold tracking-[0.16em] uppercase" style={{ color: 'var(--accent)' }}>
            01 · {locale === 'vi' ? 'BỘ SƯU TẬP FLAGSHIP' : 'FLAGSHIP COLLECTION'}
          </div>
          <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight sm:text-4xl">
            {locale === 'vi' ? `${products.length} Hệ Thống & Website Live` : `${products.length} Live Commercial Systems`}
          </h2>
        </div>

        {/* Compact Promo Pill */}
        <div
          className="surface-elevated inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-xs"
          style={{ color: 'var(--ink-secondary)' }}
        >
          <span>{locale === 'vi' ? 'Ưu đãi:' : 'Promo:'}</span>
          <span className="font-mono-num font-bold" style={{ color: 'var(--accent)' }}>
            TVTLAUNCH15
          </span>
          <span style={{ color: 'var(--ink-muted)' }}>·</span>
          <span className="font-mono-num font-bold" style={{ color: 'var(--ink-primary)' }}>
            VIP500K
          </span>
        </div>
      </div>

      {/* Clean Filter & Search Bar */}
      <div
        className="mt-7 flex flex-col justify-between gap-3.5 border-y py-3.5 lg:flex-row lg:items-center"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Product categories">
          {categoryTabs.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => startTransition(() => setCategory(tab.id))}
                className="filter-pill-smooth inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'transparent',
                  borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                  color: active ? '#ffffff' : 'var(--ink-secondary)',
                }}
              >
                <span>{tab.label}</span>
                <span
                  className="font-mono-num text-[10px] opacity-75"
                  style={{ color: active ? '#ffffff' : 'var(--ink-muted)' }}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        {/* VIP Toggle + Search + Sort */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => startTransition(() => setVipOnly((v) => !v))}
            data-testid="filter-vip-10m-btn"
            className="filter-pill-smooth inline-flex h-9 shrink-0 items-center justify-center rounded-full border px-3.5 text-xs font-bold"
            style={{
              backgroundColor: vipOnly ? 'var(--accent)' : 'var(--accent-soft)',
              borderColor: 'var(--accent)',
              color: vipOnly ? '#ffffff' : 'var(--accent)',
            }}
          >
            {locale === 'vi' ? `Gói ≤ 2M₫ (${vipCount})` : `Under $80 (${vipCount})`}
          </button>

          <div className="relative flex-1 sm:w-48">
            <IconSearch
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 opacity-60"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={locale === 'vi' ? 'Tìm mẫu 3D, AI, POS...' : 'Search 3D, AI, POS...'}
              className="input-studio h-9 w-full rounded-full pr-3 pl-8 text-xs"
              aria-label={locale === 'vi' ? 'Tìm kiếm mẫu website' : 'Search templates'}
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => {
              const nextSort = e.target.value as CatalogSort;
              startTransition(() => setSortBy(nextSort));
            }}
            className="input-studio h-9 rounded-full px-3 text-xs font-medium"
            aria-label={locale === 'vi' ? 'Sắp xếp sản phẩm' : 'Sort products'}
          >
            <option value="featured">{locale === 'vi' ? 'Nổi bật nhất' : 'Featured'}</option>
            <option value="price-desc">{locale === 'vi' ? 'Giá cao → thấp' : 'Price: High → Low'}</option>
            <option value="price-asc">{locale === 'vi' ? 'Giá thấp → cao' : 'Price: Low → High'}</option>
            <option value="fastest">{locale === 'vi' ? 'Bàn giao nhanh' : 'Fastest'}</option>
          </select>
        </div>
      </div>

      {/* Architectural Tech-Stack Filter Pill Strip */}
      <div
        className="flex flex-col justify-between gap-2.5 border-b py-3 sm:flex-row sm:items-center"
        style={{ borderColor: 'var(--border-hairline)' }}
        data-testid="tech-stack-filter-bar"
      >
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label={locale === 'vi' ? 'Lọc theo kiến trúc công nghệ' : 'Filter by engineering stack'}
        >
          <span
            className="font-mono-num mr-1 inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.14em] uppercase"
            style={{ color: 'var(--ink-muted)' }}
          >
            <IconLayers className="h-3.5 w-3.5" style={{ color: 'var(--cyan)' }} />
            <span>{locale === 'vi' ? 'KIẾN TRÚC' : 'STACK'}</span>
          </span>

          {stackTabs.map((chip) => {
            const active = stackFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                data-testid={`stack-filter-${chip.id}`}
                onClick={() => startTransition(() => setStackFilter(chip.id))}
                className="filter-pill-smooth inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: active ? 'var(--ink-primary)' : 'var(--bg-surface)',
                  borderColor: active ? 'var(--ink-primary)' : 'var(--border-hairline)',
                  color: active ? 'var(--bg-surface)' : 'var(--ink-secondary)',
                }}
              >
                {active && (
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: 'var(--cyan)' }}
                  />
                )}
                <span>{chip.label}</span>
                <span
                  className="font-mono-num text-[10px]"
                  style={{
                    color: active ? 'var(--bg-surface)' : 'var(--ink-muted)',
                    opacity: active ? 0.85 : 1,
                  }}
                >
                  ({stackCounts[chip.id]})
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-2.5 text-[11px]">
          <span
            className="font-mono-num font-semibold"
            style={{ color: 'var(--ink-secondary)' }}
            data-testid="catalog-visible-count"
          >
            {locale === 'vi'
              ? `Hiển thị ${visibleProducts.length}/${products.length} hệ thống`
              : `Showing ${visibleProducts.length}/${products.length} systems`}
          </span>
          {(hasActiveFilters || searchQuery.trim().length > 0) && (
            <button
              type="button"
              data-testid="catalog-reset-filters-btn"
              onClick={resetAllFilters}
              className="font-mono-num rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--ink-secondary)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              {locale === 'vi' ? 'Đặt lại' : 'Reset'}
            </button>
          )}
        </div>
      </div>

      {/* Active Compare Strip */}
      {compareIds.length > 0 && (
        <div
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent-border)',
          }}
        >
          <div className="text-xs font-semibold sm:text-sm">
            {locale === 'vi'
              ? `Đang chọn so sánh ${compareIds.length}/3 mẫu`
              : `Comparing ${compareIds.length}/3 templates`}
          </div>
          <button
            type="button"
            onClick={onOpenCompare}
            className="btn-primary rounded-full px-4 py-1.5 text-xs font-semibold"
            data-testid="open-compare-drawer-btn"
          >
            {locale === 'vi' ? `So Sánh Ngay (${compareIds.length})` : `Compare Now (${compareIds.length})`}
          </button>
        </div>
      )}

      {/* Luxury Gallery Product Grid */}
      {visibleProducts.length === 0 ? (
        <div className="surface-card mt-8 rounded-2xl p-12 text-center">
          <p className="text-sm font-semibold">
            {locale === 'vi' ? 'Không tìm thấy mẫu phù hợp.' : 'No templates match your filter.'}
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="btn-secondary mt-4 rounded-full px-5 py-2 text-xs font-semibold"
          >
            {locale === 'vi' ? 'Đặt lại bộ lọc' : 'Reset filters'}
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-7 md:grid-cols-2 xl:grid-cols-3">
          {renderedProducts.map((product) => (
            <CatalogProductCard
              key={product.id}
              product={product}
              locale={locale}
              currency={currency}
              selectedLicense={cardLicenses[product.id] ?? 'standard'}
              isCompared={compareSet.has(product.id)}
              isJustAdded={recentlyAddedId === product.id}
              onPreviewLive={stablePreviewLive}
              onInspectDetails={stableInspectDetails}
              onSelectLicense={stableSelectLicense}
              onAdd={stableAdd}
              onToggleCompare={stableToggleCompare}
              onOpenInquiry={stableOpenInquiry}
            />
          ))}
        </div>
      )}
      {!hasActiveFilters && !showAllCatalog && visibleProducts.length > 12 && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            data-testid="catalog-show-all-btn"
            onClick={() => startTransition(() => setShowAllCatalog(true))}
            className="btn-secondary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold"
          >
            <span>
              {locale === 'vi'
                ? `Xem Toàn Bộ ${visibleProducts.length} Hệ Thống Live (+${visibleProducts.length - 12})`
                : `Show All ${visibleProducts.length} Live Systems (+${visibleProducts.length - 12})`}
            </span>
          </button>
        </div>
      )}
    </section>
  );
};
