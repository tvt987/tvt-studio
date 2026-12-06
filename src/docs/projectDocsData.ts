import overviewMd from '../../docs/01-project-overview.md?raw';
import userGuideMd from '../../docs/02-user-guide.md?raw';
import techArchMd from '../../docs/03-tech-architecture.md?raw';
import engSkillsMd from '../../docs/04-engineering-skills.md?raw';

export interface ProjectDocEntry {
  id: 'overview' | 'user-guide' | 'tech-architecture' | 'engineering-skills';
  index: 0 | 1 | 2 | 3;
  code: '01' | '02' | '03' | '04';
  fileName: string;
  tabLabel: { vi: string; en: string };
  title: { vi: string; en: string };
  summary: { vi: string; en: string };
  markdown: string;
}

export const PROJECT_DOCS: readonly ProjectDocEntry[] = [
  {
    id: 'overview',
    index: 0,
    code: '01',
    fileName: 'docs/01-project-overview.md',
    tabLabel: { vi: '01 Tổng Quan', en: '01 Overview' },
    title: {
      vi: 'Tổng Quan Dự Án & Hệ Sinh Thái 68 Hệ Thống',
      en: 'Project Overview & 68-System Live Ecosystem',
    },
    summary: {
      vi: 'Bài toán B2B, 65 hệ thống Full-Stack, 38 Pro Tools v9.0 và ROI kinh doanh.',
      en: 'B2B domain problem, 65 Full-Stack systems, 38 Pro Tools v9.0, and business ROI.',
    },
    markdown: overviewMd,
  },
  {
    id: 'user-guide',
    index: 1,
    code: '02',
    fileName: 'docs/02-user-guide.md',
    tabLabel: { vi: '02 Hướng Dẫn', en: '02 User Guide' },
    title: {
      vi: 'Hướng Dẫn Tương Tác & Vận Hành TVT Studio',
      en: 'Interactive User Guide & Workflows',
    },
    summary: {
      vi: 'Điều khiển WebGL2 5 tầng, lọc 65 hệ thống, Ctrl+K, Audit SQL -> SOW và VietQR.',
      en: '5-tier WebGL2 stage, 65-system filters, Ctrl+K launcher, SQL Audit SOW & VietQR.',
    },
    markdown: userGuideMd,
  },
  {
    id: 'tech-architecture',
    index: 2,
    code: '03',
    fileName: 'docs/03-tech-architecture.md',
    tabLabel: { vi: '03 Công Nghệ', en: '03 Tech Stack' },
    title: {
      vi: 'Công Nghệ Bên Trong & Kiến Trúc 60 FPS',
      en: 'Tech Stack, WebGL2 Engine & 60 FPS Architecture',
    },
    summary: {
      vi: 'React 19 Zero-Dep, 3 Custom GLSL Shaders, Rollup code-split, Supabase RLS & CSP.',
      en: 'Zero-dep React 19, 3 custom GLSL shaders, Rollup chunking, Supabase RLS & strict CSP.',
    },
    markdown: techArchMd,
  },
  {
    id: 'engineering-skills',
    index: 3,
    code: '04',
    fileName: 'docs/04-engineering-skills.md',
    tabLabel: { vi: '04 Kỹ Năng', en: '04 Eng Skills' },
    title: {
      vi: 'Ma Trận Kỹ Năng Kỹ Thuật Solution Architect',
      en: 'Solution Architect & Engineering Skills Matrix',
    },
    summary: {
      vi: 'Đối chiếu năng lực kiến trúc, đồ họa GPU, AST parser, CRC16 FinTech và CI QA.',
      en: 'Verified skills in system architecture, WebGL2 math, AST parsing, CRC16 & CI QA.',
    },
    markdown: engSkillsMd,
  },
] as const;

export interface DocHeadingItem {
  id: string;
  level: 1 | 2 | 3 | 4;
  text: string;
}

export type InlineToken =
  | { kind: 'text'; text: string }
  | { kind: 'strong'; text: string }
  | { kind: 'em'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'link'; label: string; href: string };

export type MarkdownBlock =
  | { kind: 'heading'; level: 1 | 2 | 3 | 4; id: string; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'blockquote'; lines: string[] }
  | { kind: 'code-block'; language: string; code: string }
  | { kind: 'unordered-list'; items: string[] }
  | { kind: 'ordered-list'; items: string[] }
  | { kind: 'table'; headers: string[]; rows: string[][] }
  | { kind: 'hr' };

export function stripMarkdownInline(raw: string): string {
  return raw
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .trim();
}

export function slugifyHeading(raw: string, fallbackIndex: number): string {
  const cleaned = stripMarkdownInline(raw)
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned ? `sec-${cleaned}-${fallbackIndex}` : `sec-heading-${fallbackIndex}`;
}

export function isSafeDocHref(rawHref: string): boolean {
  const trimmed = rawHref.trim().toLowerCase();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('/')
  );
}

function splitTableRow(line: string): string[] {
  const stripped = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return stripped.split('|').map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((cell) => /^:?-{2,}:?$/.test(cell));
}

export function parseMarkdownBlocks(markdown: string): {
  blocks: MarkdownBlock[];
  headings: DocHeadingItem[];
} {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  const headings: DocHeadingItem[] = [];
  let i = 0;
  let headingCounter = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim() || 'text';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ kind: 'code-block', language, code: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ kind: 'hr' });
      i++;
      continue;
    }

    // Heading (# .. ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4;
      const text = headingMatch[2].trim();
      const id = slugifyHeading(text, headingCounter++);
      blocks.push({ kind: 'heading', level, id, text });
      if (level === 2 || level === 3) {
        headings.push({ id, level, text: stripMarkdownInline(text) });
      }
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ kind: 'blockquote', lines: quoteLines });
      continue;
    }

    // Pipe Table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
      const headers = splitTableRow(lines[i]);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length) {
        const rowTrim = lines[i].trim();
        if (!rowTrim || !rowTrim.includes('|')) break;
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push({ kind: 'table', headers, rows });
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i++;
      }
      blocks.push({ kind: 'unordered-list', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ kind: 'ordered-list', items });
      continue;
    }

    // Paragraph (join consecutive non-special lines)
    const paraLines: string[] = [trimmed];
    i++;
    while (i < lines.length) {
      const nextTrim = lines[i].trim();
      if (
        !nextTrim ||
        nextTrim.startsWith('```') ||
        nextTrim.startsWith('>') ||
        /^(#{1,4})\s+/.test(nextTrim) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(nextTrim) ||
        /^[-*+]\s+/.test(nextTrim) ||
        /^\d+\.\s+/.test(nextTrim) ||
        (nextTrim.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(nextTrim);
      i++;
    }
    blocks.push({ kind: 'paragraph', text: paraLines.join(' ') });
  }

  return { blocks, headings };
}

const INLINE_TOKEN_RE = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|\*[^*\n]+\*)/g;

export function parseInlineTokens(input: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  INLINE_TOKEN_RE.lastIndex = 0;

  while ((match = INLINE_TOKEN_RE.exec(input)) !== null) {
    if (match.index > cursor) {
      tokens.push({ kind: 'text', text: input.slice(cursor, match.index) });
    }
    const segment = match[0];
    if (segment.startsWith('`') && segment.endsWith('`')) {
      tokens.push({ kind: 'code', text: segment.slice(1, -1) });
    } else if (segment.startsWith('**') && segment.endsWith('**')) {
      tokens.push({ kind: 'strong', text: segment.slice(2, -2) });
    } else if (segment.startsWith('*') && segment.endsWith('*')) {
      tokens.push({ kind: 'em', text: segment.slice(1, -1) });
    } else if (segment.startsWith('[')) {
      const linkMatch = segment.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeDocHref(linkMatch[2])) {
        tokens.push({ kind: 'link', label: linkMatch[1], href: linkMatch[2].trim() });
      } else {
        tokens.push({ kind: 'text', text: segment });
      }
    } else {
      tokens.push({ kind: 'text', text: segment });
    }
    cursor = match.index + segment.length;
  }

  if (cursor < input.length) {
    tokens.push({ kind: 'text', text: input.slice(cursor) });
  }
  return tokens;
}
