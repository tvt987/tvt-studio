import { formatDeliveryRange, formatMoney, getLicensePrice, getSavingsPercent } from './catalog';
import type { Currency, Locale, TemplateProduct } from './types';

export const MAX_COMPARE_SYSTEMS = 3;

export interface SystemComparisonEntry {
  product: TemplateProduct;
  backendLabel: string;
  engine3dLabel: string;
  ciTestCount: number | null;
  ciDisplayLabel: string;
  standardPriceFormatted: string;
  fullSourcePriceFormatted: string;
  savingsPercent: number;
  deliveryRangeLabel: string;
  priceTierLabel: string;
  isFastest: boolean;
  isBestValue: boolean;
  isHighestCi: boolean;
}

export function toggleCompareSelection(
  currentIds: string[],
  productId: string,
  maxItems: number = MAX_COMPARE_SYSTEMS
): { nextIds: string[]; capped: boolean } {
  if (currentIds.includes(productId)) {
    return {
      nextIds: currentIds.filter((id) => id !== productId),
      capped: false,
    };
  }
  if (currentIds.length >= maxItems) {
    return {
      nextIds: currentIds,
      capped: true,
    };
  }
  return {
    nextIds: [...currentIds, productId],
    capped: false,
  };
}

export function extractCiTestCount(product: TemplateProduct): number | null {
  const sources = [
    product.metricsBadge,
    product.previewBadge ?? '',
    product.tagline.en,
    product.architectureNote.en,
  ];
  for (const text of sources) {
    const match = text.match(/(\d{2,4})\s*CI\b/i);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  return null;
}

export function extractBackendLabel(product: TemplateProduct): string {
  const stackStr = product.stack.join(' ').toLowerCase();
  if (stackStr.includes('.net 10') || stackStr.includes('dotnet')) {
    return '.NET 10 (C#)';
  }
  if (stackStr.includes('fastapi')) {
    return 'Python FastAPI';
  }
  return product.stack[0] ?? 'Full-Stack';
}

export function extractEngine3dLabel(product: TemplateProduct): string {
  const blob = [product.metricsBadge, ...product.stack, product.architectureNote.en].join(' ');
  if (/three\.js/i.test(blob)) {
    return 'Three.js 3D PBR';
  }
  if (/webgpu|glsl/i.test(blob)) {
    return 'WebGPU / GLSL';
  }
  if (/webgl|pmrem|hdri/i.test(blob)) {
    return 'WebGL 3D Stage';
  }
  return 'React 19 2D Canvas/SVG';
}

export function extractPriceTierLabel(product: TemplateProduct, locale: Locale): string {
  if (product.priceVnd >= 3_500_000) {
    return locale === 'vi' ? 'Frontier Enterprise' : 'Frontier Enterprise';
  }
  if (product.priceVnd > 2_000_000) {
    return locale === 'vi' ? 'Flagship Pro' : 'Flagship Pro';
  }
  return locale === 'vi' ? 'Fast-Launch SME' : 'Fast-Launch SME';
}

export function buildSystemComparisonEntries(
  products: TemplateProduct[],
  currency: Currency,
  locale: Locale
): SystemComparisonEntry[] {
  const bounded = products.slice(0, MAX_COMPARE_SYSTEMS);
  if (bounded.length === 0) return [];

  const minDays = Math.min(...bounded.map((p) => p.deliveryDaysMin));
  const maxDays = Math.max(...bounded.map((p) => p.deliveryDaysMin));
  const minPrice = Math.min(...bounded.map((p) => p.priceVnd));
  const maxPrice = Math.max(...bounded.map((p) => p.priceVnd));
  const ciCounts = bounded.map((p) => extractCiTestCount(p));
  const validCi = ciCounts.filter((c): c is number => c !== null);
  const maxCi = validCi.length > 0 ? Math.max(...validCi) : null;
  const minCi = validCi.length > 0 ? Math.min(...validCi) : null;

  return bounded.map((product, idx) => {
    const ciCount = ciCounts[idx];
    return {
      product,
      backendLabel: extractBackendLabel(product),
      engine3dLabel: extractEngine3dLabel(product),
      ciTestCount: ciCount,
      ciDisplayLabel:
        ciCount !== null
          ? `${ciCount} CI tests`
          : locale === 'vi'
            ? 'CI Xanh (100%)'
            : 'Verified CI Suite',
      standardPriceFormatted: formatMoney(getLicensePrice(product, 'standard', currency), currency),
      fullSourcePriceFormatted: formatMoney(getLicensePrice(product, 'full-source', currency), currency),
      savingsPercent: getSavingsPercent(product, currency),
      deliveryRangeLabel: formatDeliveryRange(product, locale),
      priceTierLabel: extractPriceTierLabel(product, locale),
      isFastest: bounded.length > 1 && maxDays > minDays && product.deliveryDaysMin === minDays,
      isBestValue: bounded.length > 1 && maxPrice > minPrice && product.priceVnd === minPrice,
      isHighestCi:
        bounded.length > 1 &&
        maxCi !== null &&
        minCi !== null &&
        maxCi > minCi &&
        ciCount === maxCi,
    };
  });
}
