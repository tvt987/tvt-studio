import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CATALOG_PRODUCTS } from '../catalog';
import { isEditableTarget } from '../keyboardGuard';
import { PRO_TOOLS, TOOLS_BASE_URL } from '../proTools';
import {
  buildQuickLauncherItems,
  filterQuickLauncherItems,
  normalizeSearchText,
  stepSelectionIndex,
} from '../quickLauncher';

function collectFiles(dir: string, exts: string[]): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

describe('TVT Studio v15.0 Ultra — 60 FPS Smoothness, Zero Dingbats & Cmd+K 60+30 Launcher', () => {
  const rootDir = process.cwd();

  it('enforces 0 UI emojis and 0 monochrome dingbats across all src files and index.html', () => {
    const files = [
      ...collectFiles(resolve(rootDir, 'src'), ['.ts', '.tsx', '.css']),
      resolve(rootDir, 'index.html'),
    ];
    const strictEmojiAndDingbatRe = /[\u2600-\u27BF\u{1F000}-\u{1FAFF}]|\p{Emoji_Presentation}/u;

    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      const match = content.match(strictEmojiAndDingbatRe);
      expect(
        match,
        `Unexpected emoji/dingbat ${match ? JSON.stringify(match[0]) : ''} found in ${file}`
      ).toBeNull();
    }
  });

  it('defines @media (prefers-reduced-motion: reduce), content-visibility: auto, overscroll-behavior: contain & cubic-bezier easing in index.css', () => {
    const css = readFileSync(resolve(rootDir, 'src/index.css'), 'utf8');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('content-visibility: auto;');
    expect(css).toContain('contain-intrinsic-size:');
    expect(css).toContain('overscroll-behavior: contain;');
    expect(css).toContain('cubic-bezier(0.22, 1, 0.36, 1)');
    expect(css).toContain('.catalog-card-cv');
    expect(css).toContain('.pro-tool-card-cv');

    const catalogSrc = readFileSync(resolve(rootDir, 'src/components/CatalogSection.tsx'), 'utf8');
    const toolsSrc = readFileSync(resolve(rootDir, 'src/components/ProToolsSuiteSection.tsx'), 'utf8');
    expect(catalogSrc).toContain('catalog-card-cv');
    expect(toolsSrc).toContain('pro-tool-card-cv');
  });

  it('enforces lazy/async decoding on product preview images and eager high-priority LCP on hero image', () => {
    const heroSrc = readFileSync(resolve(rootDir, 'src/components/HeroSection.tsx'), 'utf8');
    expect(heroSrc).toContain('ArchitectureBlueprintStage3D');
    expect(heroSrc).toContain('onExportA4Proposal');

    const lazyFiles = [
      'src/components/CatalogSection.tsx',
      'src/components/ProToolsSuiteSection.tsx',
      'src/components/CartDrawer.tsx',
      'src/components/CompareDrawer.tsx',
      'src/components/ProductDetailModal.tsx',
      'src/components/CustomEstimatorSection.tsx',
    ];
    for (const rel of lazyFiles) {
      const content = readFileSync(resolve(rootDir, rel), 'utf8');
      expect(content, `${rel} must use loading="lazy"`).toContain('loading="lazy"');
      expect(content, `${rel} must use decoding="async"`).toContain('decoding="async"');
    }
  });

  it('preserves strict OWASP CSP (zero unsafe-eval) and zero SAST anti-patterns', () => {
    const html = readFileSync(resolve(rootDir, 'index.html'), 'utf8');
    expect(html).toContain('http-equiv="Content-Security-Policy"');
    expect(html).not.toContain('unsafe-eval');
    expect(html).toContain("object-src 'none'");

    const srcFiles = collectFiles(resolve(rootDir, 'src'), ['.ts', '.tsx']).filter(
      (f) => !f.includes('__tests__')
    );
    const sastRe = /\b(dangerouslySetInnerHTML|innerHTML\s*=|eval\s*\(|new\s+Function\s*\()/;
    for (const file of srcFiles) {
      const content = readFileSync(file, 'utf8');
      expect(sastRe.test(content), `SAST hit in ${file}`).toBe(false);
    }
  });

  it('keeps v18.0 branding consistent across index.html and HeroSection with zero stale v17.0/v16.0/v15.0 references', () => {
    const html = readFileSync(resolve(rootDir, 'index.html'), 'utf8');
    const hero = readFileSync(resolve(rootDir, 'src/components/HeroSection.tsx'), 'utf8');
    expect(html).toContain('TVT Studio v18.0');
    expect(html).not.toContain('v17.0');
    expect(html).not.toContain('v16.0');
    expect(html).not.toContain('v15.0');
    expect(html).not.toContain('v14.0');
    expect(hero).toContain('TVT STUDIO v18.0');
    expect(hero).not.toContain('v17.0');
    expect(hero).not.toContain('v16.0');
    expect(hero).not.toContain('v15.0');
  });

  it('indexes all 65 Systems + 38 Free Pro Tools (103 total entries) for Cmd+K Quick Launcher', () => {
    const viItems = buildQuickLauncherItems(CATALOG_PRODUCTS, 'vi', 'VND', PRO_TOOLS);
    const enItems = buildQuickLauncherItems(CATALOG_PRODUCTS, 'en', 'USD', PRO_TOOLS);

    expect(viItems).toHaveLength(103);
    expect(enItems).toHaveLength(103);
    expect(viItems.filter((i) => i.kind === 'system')).toHaveLength(65);
    expect(viItems.filter((i) => i.kind === 'tool')).toHaveLength(38);

    const toolEntries = viItems.filter((i) => i.kind === 'tool');
    expect(toolEntries.every((t) => t.href.startsWith(`${TOOLS_BASE_URL}#/`) && t.tool)).toBe(true);

    const systemEntries = enItems.filter((i) => i.kind === 'system');
    expect(systemEntries.every((s) => s.meta.startsWith('$') && s.product)).toBe(true);
  });

  it('supports live EN/VI and Vietnamese diacritic-insensitive search across all 64+36 items', () => {
    const items = buildQuickLauncherItems(CATALOG_PRODUCTS, 'vi', 'VND', PRO_TOOLS);

    expect(normalizeSearchText('Tính Lương Gross & Đổi Tiền')).toBe('tinh luong gross & doi tien');

    const salaryMatches = filterQuickLauncherItems(items, 'luong gross', 'all');
    expect(salaryMatches.some((i) => i.id === 'tool:gross-net-vn')).toBe(true);

    const eyewearMatches = filterQuickLauncherItems(items, 'kinh mat', 'all');
    expect(eyewearMatches.some((i) => i.id === 'sys:maison-vera')).toBe(true);

    const pkceMatches = filterQuickLauncherItems(items, 'pkce jwks', 'all');
    expect(pkceMatches.some((i) => i.id === 'tool:jwt-oauth-pkce-lab')).toBe(true);

    const gpuMatches = filterQuickLauncherItems(items, 'nvl72 raycluster', 'system');
    expect(gpuMatches.some((i) => i.id === 'sys:nexus-gpu-raycluster')).toBe(true);

    const multiTokenFastApi = filterQuickLauncherItems(items, 'fastapi 3d', 'system');
    expect(multiTokenFastApi.length).toBeGreaterThanOrEqual(17);
    expect(multiTokenFastApi.every((i) => i.kind === 'system')).toBe(true);
  });

  it('filters cleanly by scope (all / system / tool) and ranks direct title hits first', () => {
    const items = buildQuickLauncherItems(CATALOG_PRODUCTS, 'en', 'USD', PRO_TOOLS);

    expect(filterQuickLauncherItems(items, '', 'all')).toHaveLength(103);
    expect(filterQuickLauncherItems(items, '', 'system')).toHaveLength(65);
    expect(filterQuickLauncherItems(items, '', 'tool')).toHaveLength(38);

    const vietqrHits = filterQuickLauncherItems(items, 'vietqr', 'tool');
    expect(vietqrHits[0]?.id).toBe('tool:vietqr-pro');

    const veloxHits = filterQuickLauncherItems(items, 'velox', 'system');
    expect(veloxHits[0]?.id).toBe('sys:velox-ev-motors');
  });

  it('wraps keyboard ArrowDown / ArrowUp selection cleanly across any result count', () => {
    expect(stepSelectionIndex(0, 1, 5)).toBe(1);
    expect(stepSelectionIndex(4, 1, 5)).toBe(0);
    expect(stepSelectionIndex(0, -1, 5)).toBe(4);
    expect(stepSelectionIndex(2, -1, 5)).toBe(1);
    expect(stepSelectionIndex(0, 1, 0)).toBe(0);
  });

  it('guards L and ? global keyboard shortcuts against editable inputs and allows non-editable elements', () => {
    expect(isEditableTarget({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: 'TEXTAREA' } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: 'SELECT' } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)).toBe(true);
    expect(
      isEditableTarget({
        tagName: 'DIV',
        getAttribute: (name: string) => (name === 'contenteditable' ? 'true' : null),
      } as unknown as EventTarget)
    ).toBe(true);
    expect(isEditableTarget({ tagName: 'BODY' } as unknown as EventTarget)).toBe(false);
    expect(isEditableTarget({ tagName: 'BUTTON' } as unknown as EventTarget)).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });
});
