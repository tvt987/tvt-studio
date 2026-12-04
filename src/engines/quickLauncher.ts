import { formatMoney } from './catalog';
import { isEditableTarget } from './keyboardGuard';
import { PRO_TOOLS, TOOLS_BASE_URL, type ProToolItem } from './proTools';
import type { Currency, Locale, TemplateProduct } from './types';

export { isEditableTarget };

export type QuickLauncherScope = 'all' | 'system' | 'tool';

export interface QuickLauncherItem {
  kind: 'system' | 'tool';
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  meta: string;
  href: string;
  searchHaystack: string;
  titleNormalized: string;
  product?: TemplateProduct;
  tool?: ProToolItem;
}

export function normalizeSearchText(value: string): string {
  return value
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function stepSelectionIndex(current: number, delta: number, total: number): number {
  if (total <= 0) return 0;
  const normalized = ((current % total) + total) % total;
  return (normalized + delta + total) % total;
}

export function buildQuickLauncherItems(
  products: TemplateProduct[],
  locale: Locale,
  currency: Currency,
  tools: ProToolItem[] = PRO_TOOLS
): QuickLauncherItem[] {
  const systemItems: QuickLauncherItem[] = products.map((product) => {
    const backendTag = product.stack.find((s) => s.includes('.NET 10') || s.includes('FastAPI')) ?? product.stack[0] ?? 'Full-Stack';
    const priceLabel = formatMoney(currency === 'VND' ? product.priceVnd : product.priceUsd, currency);
    const haystack = normalizeSearchText(
      [
        product.id,
        product.sku,
        product.name,
        product.subtitle.vi,
        product.subtitle.en,
        product.tagline.vi,
        product.tagline.en,
        product.categoryLabel.vi,
        product.categoryLabel.en,
        product.metricsBadge,
        'system template web flagship',
        ...product.stack,
      ].join(' ')
    );

    return {
      kind: 'system',
      id: `sys:${product.id}`,
      title: product.name,
      subtitle: product.subtitle[locale],
      badge: backendTag,
      meta: `${priceLabel} · ${product.categoryLabel[locale]}`,
      href: product.liveUrl,
      searchHaystack: haystack,
      titleNormalized: normalizeSearchText(product.name),
      product,
    };
  });

  const toolItems: QuickLauncherItem[] = tools.map((tool) => {
    const haystack = normalizeSearchText(
      [
        tool.slug,
        tool.group,
        tool.title.vi,
        tool.title.en,
        tool.desc.vi,
        tool.desc.en,
        'pro tool free utility cong cu mien phi',
      ].join(' ')
    );

    return {
      kind: 'tool',
      id: `tool:${tool.slug}`,
      title: tool.title[locale],
      subtitle: tool.desc[locale],
      badge: tool.group,
      meta: locale === 'vi' ? `Pro Tool Miễn Phí · #/${tool.slug}` : `Free Pro Tool · #/${tool.slug}`,
      href: `${TOOLS_BASE_URL}#/${tool.slug}`,
      searchHaystack: haystack,
      titleNormalized: normalizeSearchText(`${tool.title.vi} ${tool.title.en} ${tool.slug}`),
      tool,
    };
  });

  return [...systemItems, ...toolItems];
}

export function filterQuickLauncherItems(
  items: QuickLauncherItem[],
  query: string,
  scope: QuickLauncherScope = 'all'
): QuickLauncherItem[] {
  const scoped = scope === 'all' ? items : items.filter((item) => item.kind === scope);
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return scoped;

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const scored: Array<{ item: QuickLauncherItem; score: number }> = [];

  for (const item of scoped) {
    if (!tokens.every((token) => item.searchHaystack.includes(token))) continue;

    let score = 1;
    if (item.titleNormalized.includes(normalizedQuery)) score += 6;
    if (item.titleNormalized.startsWith(normalizedQuery)) score += 4;
    for (const token of tokens) {
      if (item.titleNormalized.includes(token)) score += 2;
    }
    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.item);
}
