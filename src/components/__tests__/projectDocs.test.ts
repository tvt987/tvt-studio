import { describe, expect, it } from 'vitest';
import {
  isSafeDocHref,
  parseInlineTokens,
  parseMarkdownBlocks,
  PROJECT_DOCS,
  slugifyHeading,
} from '../../docs/projectDocsData';

describe('Wave 18 Project Documentation Dossier & Pure-JSX Markdown Parser', () => {
  it('loads all 4 standalone bilingual markdown files non-empty with exact metadata', () => {
    expect(PROJECT_DOCS).toHaveLength(4);
    expect(PROJECT_DOCS.map((d) => d.index)).toEqual([0, 1, 2, 3]);
    expect(PROJECT_DOCS.map((d) => d.fileName)).toEqual([
      'docs/01-project-overview.md',
      'docs/02-user-guide.md',
      'docs/03-tech-architecture.md',
      'docs/04-engineering-skills.md',
    ]);

    for (const doc of PROJECT_DOCS) {
      expect(doc.markdown.trim().length, `${doc.fileName} is too short`).toBeGreaterThan(2000);
      expect(doc.tabLabel.vi.length).toBeGreaterThan(3);
      expect(doc.tabLabel.en.length).toBeGreaterThan(3);
      expect(doc.title.vi.length).toBeGreaterThan(5);
      expect(doc.title.en.length).toBeGreaterThan(5);
    }
  });

  it('verifies each standalone doc covers required ground-truth codebase sections', () => {
    const [overview, guide, arch, skills] = PROJECT_DOCS.map((d) => d.markdown);

    // 01 Overview
    expect(overview).toContain('TVT Studio v18.0');
    expect(overview).toContain('65 SKUs');
    expect(overview).toContain('68 Live Systems');
    expect(overview).toContain('38 Tools');
    expect(overview).toContain('ArchitectureBlueprintStage3D');

    // 02 User Guide
    expect(guide).toContain('Ctrl+K');
    expect(guide).toContain('Quantum 5-Tier Stack');
    expect(guide).toContain('VIP 3D Flagships');
    expect(guide).toContain('Desktop 1440');
    expect(guide).toContain('VietQR');

    // 03 Tech Architecture
    expect(arch).toContain('^19.0.0');
    expect(arch).toContain('DraftingSlateFloorGLSL');
    expect(arch).toContain('ArchitectureSlabGlassGLSL');
    expect(arch).toContain('StackOpticalBusGLSL');
    expect(arch).toContain('tvt:pause-bg-webgl');
    expect(arch).toContain("object-src 'none'");
    expect(arch).toContain('sepay-webhook');

    // 04 Engineering Skills
    expect(skills).toContain('structuralArchAuditor.ts');
    expect(skills).toContain('CRC16-CCITT');
    expect(skills).toContain('123456789 -> 29B1');
    expect(skills).toContain('timingSafeEqual');
    expect(skills).toContain('golden_vectors.json');
  });

  it('enforces zero UI emojis, zero dingbats, and zero HTML injection tags across all 4 markdown docs', () => {
    const forbiddenEmojiOrDingbatRe = /[\u2600-\u27BF\u{1F000}-\u{1FAFF}]|\p{Emoji_Presentation}/u;
    const forbiddenHtmlRe = /<\s*(script|iframe|object|embed|style|svg)\b|javascript:|on(error|load|click)\s*=/i;

    for (const doc of PROJECT_DOCS) {
      const emojiMatch = doc.markdown.match(forbiddenEmojiOrDingbatRe);
      expect(
        emojiMatch,
        `Forbidden emoji/dingbat ${emojiMatch ? JSON.stringify(emojiMatch[0]) : ''} in ${doc.fileName}`
      ).toBeNull();

      const htmlMatch = doc.markdown.match(forbiddenHtmlRe);
      expect(
        htmlMatch,
        `Forbidden HTML/script pattern ${htmlMatch ? JSON.stringify(htmlMatch[0]) : ''} in ${doc.fileName}`
      ).toBeNull();
    }
  });

  it('parses headings, tables, lists, blockquotes, and code blocks cleanly across all 4 docs', () => {
    for (const doc of PROJECT_DOCS) {
      const { blocks, headings } = parseMarkdownBlocks(doc.markdown);
      expect(blocks.length, `No blocks parsed for ${doc.fileName}`).toBeGreaterThan(10);
      expect(headings.length, `Expected section headings in ${doc.fileName}`).toBeGreaterThanOrEqual(4);
      expect(blocks.some((b) => b.kind === 'heading' && b.level === 1)).toBe(true);
      expect(blocks.some((b) => b.kind === 'table')).toBe(true);
    }

    const archParsed = parseMarkdownBlocks(PROJECT_DOCS[2].markdown);
    expect(archParsed.blocks.some((b) => b.kind === 'code-block')).toBe(true);
  });

  it('sanitizes inline markdown links and slugifies Vietnamese section headings cleanly', () => {
    expect(isSafeDocHref('https://tvt987.github.io/tvt-studio/')).toBe(true);
    expect(isSafeDocHref('mailto:tinhkun102@gmail.com')).toBe(true);
    expect(isSafeDocHref('#catalog')).toBe(true);
    expect(isSafeDocHref('javascript:alert(1)')).toBe(false);
    expect(isSafeDocHref('data:text/html;base64,PHNjcmlwdD4=')).toBe(false);

    const safeTokens = parseInlineTokens('Use **React 19** with `tvt:pause-bg-webgl` and [Live](https://tvt987.github.io/tvt-studio/)');
    expect(safeTokens.some((t) => t.kind === 'strong' && t.text === 'React 19')).toBe(true);
    expect(safeTokens.some((t) => t.kind === 'code' && t.text === 'tvt:pause-bg-webgl')).toBe(true);
    expect(safeTokens.some((t) => t.kind === 'link' && t.href === 'https://tvt987.github.io/tvt-studio/')).toBe(true);

    const unsafeTokens = parseInlineTokens('Blocked [XSS](javascript:alert(1)) link');
    expect(unsafeTokens.some((t) => t.kind === 'link')).toBe(false);

    expect(slugifyHeading('1. Tổng Quan Dự Án & Kiến Trúc', 0)).toBe('sec-1-tong-quan-du-an-kien-truc-0');
  });
});
