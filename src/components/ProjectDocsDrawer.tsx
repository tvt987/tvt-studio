import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  parseInlineTokens,
  parseMarkdownBlocks,
  PROJECT_DOCS,
  type MarkdownBlock,
} from '../docs/projectDocsData';
import type { Locale } from '../engines/types';
import { IconBookOpen, IconCheck, IconClose, IconCopy } from './Icons';

interface ProjectDocsDrawerProps {
  isOpen: boolean;
  locale: Locale;
  initialTab?: 0 | 1 | 2 | 3;
  onClose: () => void;
}

const InlineMarkdown: React.FC<{ text: string }> = ({ text }) => {
  const tokens = useMemo(() => parseInlineTokens(text), [text]);
  return (
    <>
      {tokens.map((tok, idx) => {
        if (tok.kind === 'strong') {
          const nestedParts = tok.text.split(/(`[^`]+`)/g);
          return (
            <strong key={idx} className="font-semibold" style={{ color: 'var(--ink-primary)' }}>
              {nestedParts.map((part, pIdx) =>
                part.startsWith('`') && part.endsWith('`') ? (
                  <code
                    key={pIdx}
                    className="font-mono-num rounded border px-1.5 py-0.5 text-[11.5px] font-medium"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--cyan)',
                    }}
                  >
                    {part.slice(1, -1)}
                  </code>
                ) : (
                  <React.Fragment key={pIdx}>{part}</React.Fragment>
                )
              )}
            </strong>
          );
        }
        if (tok.kind === 'em') {
          return (
            <em key={idx} className="italic">
              {tok.text}
            </em>
          );
        }
        if (tok.kind === 'code') {
          return (
            <code
              key={idx}
              className="font-mono-num rounded border px-1.5 py-0.5 text-[11.5px] font-medium"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--cyan)',
              }}
            >
              {tok.text}
            </code>
          );
        }
        if (tok.kind === 'link') {
          const isExternal = tok.href.startsWith('http://') || tok.href.startsWith('https://');
          return (
            <a
              key={idx}
              href={tok.href}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              className="font-medium underline decoration-dotted underline-offset-4 transition-colors hover:opacity-85"
              style={{ color: 'var(--accent)' }}
            >
              {tok.label}
            </a>
          );
        }
        return <React.Fragment key={idx}>{tok.text}</React.Fragment>;
      })}
    </>
  );
};

const MarkdownBlockView: React.FC<{ block: MarkdownBlock }> = ({ block }) => {
  switch (block.kind) {
    case 'heading': {
      if (block.level === 1) {
        return (
          <h1
            id={block.id}
            className="font-display scroll-mt-4 border-b pb-3 text-xl font-extrabold tracking-tight sm:text-2xl"
            style={{ color: 'var(--ink-primary)', borderColor: 'var(--border-hairline)' }}
          >
            <InlineMarkdown text={block.text} />
          </h1>
        );
      }
      if (block.level === 2) {
        return (
          <h2
            id={block.id}
            className="font-display mt-7 scroll-mt-4 flex items-center gap-2 text-base font-bold tracking-tight sm:text-lg"
            style={{ color: 'var(--ink-primary)' }}
          >
            <span
              className="inline-block h-4 w-1 shrink-0 rounded-full"
              style={{ backgroundColor: 'var(--accent)' }}
              aria-hidden="true"
            />
            <span>
              <InlineMarkdown text={block.text} />
            </span>
          </h2>
        );
      }
      if (block.level === 3) {
        return (
          <h3
            id={block.id}
            className="mt-5 scroll-mt-4 text-sm font-bold tracking-tight sm:text-[15px]"
            style={{ color: 'var(--ink-primary)' }}
          >
            <InlineMarkdown text={block.text} />
          </h3>
        );
      }
      return (
        <h4
          id={block.id}
          className="mt-4 scroll-mt-4 text-xs font-bold tracking-wider uppercase"
          style={{ color: 'var(--accent)' }}
        >
          <InlineMarkdown text={block.text} />
        </h4>
      );
    }

    case 'paragraph':
      return (
        <p className="mt-3 text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
          <InlineMarkdown text={block.text} />
        </p>
      );

    case 'blockquote':
      return (
        <blockquote
          className="mt-4 space-y-1.5 rounded-xl border-l-3 px-4 py-3 text-xs leading-relaxed sm:text-[13px]"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--accent)',
            color: 'var(--ink-secondary)',
          }}
        >
          {block.lines.map((line, idx) => (
            <p key={idx}>
              <InlineMarkdown text={line} />
            </p>
          ))}
        </blockquote>
      );

    case 'code-block':
      return (
        <div
          className="mt-4 overflow-hidden rounded-xl border"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div
            className="flex items-center justify-between border-b px-3.5 py-1.5"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <span
              className="font-mono-num text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: 'var(--ink-muted)' }}
            >
              {block.language}
            </span>
          </div>
          <pre
            className="font-mono-num overflow-x-auto p-3.5 text-[11.5px] leading-relaxed sm:text-xs"
            style={{ color: 'var(--ink-primary)' }}
          >
            <code>{block.code}</code>
          </pre>
        </div>
      );

    case 'unordered-list':
      return (
        <ul
          className="mt-3 space-y-2 pl-5 text-[13.5px] leading-relaxed list-disc"
          style={{ color: 'var(--ink-secondary)' }}
        >
          {block.items.map((item, idx) => (
            <li key={idx}>
              <InlineMarkdown text={item} />
            </li>
          ))}
        </ul>
      );

    case 'ordered-list':
      return (
        <ol
          className="mt-3 space-y-2 pl-5 text-[13.5px] leading-relaxed list-decimal"
          style={{ color: 'var(--ink-secondary)' }}
        >
          {block.items.map((item, idx) => (
            <li key={idx}>
              <InlineMarkdown text={item} />
            </li>
          ))}
        </ol>
      );

    case 'table':
      return (
        <div
          className="mt-4 overflow-x-auto rounded-xl border"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
            <thead>
              <tr
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderBottom: '1px solid var(--border-strong)',
                }}
              >
                {block.headers.map((header, idx) => (
                  <th
                    key={idx}
                    className="px-3.5 py-2.5 font-semibold whitespace-nowrap"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    <InlineMarkdown text={header} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  style={{
                    borderTop: rIdx > 0 ? '1px solid var(--border-hairline)' : undefined,
                    backgroundColor: rIdx % 2 === 1 ? 'var(--bg-canvas)' : 'transparent',
                  }}
                >
                  {block.headers.map((_, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-3.5 py-2.5 align-top leading-snug"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      <InlineMarkdown text={row[cIdx] ?? ''} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case 'hr':
      return <hr className="my-5 border-0 border-t" style={{ borderColor: 'var(--border-hairline)' }} />;
  }
};

export const ProjectDocsDrawer: React.FC<ProjectDocsDrawerProps> = ({
  isOpen,
  locale,
  initialTab = 0,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<number>(initialTab);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const articleRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    window.dispatchEvent(new CustomEvent('tvt:pause-bg-webgl', { detail: { paused: true } }));
    return () => {
      window.dispatchEvent(new CustomEvent('tvt:pause-bg-webgl', { detail: { paused: false } }));
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (articleRef.current) {
      articleRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  const activeDoc = PROJECT_DOCS[activeTab] ?? PROJECT_DOCS[0];
  const parsed = useMemo(() => parseMarkdownBlocks(activeDoc.markdown), [activeDoc.markdown]);

  if (!isOpen || typeof document === 'undefined') {
    return null;
  }

  const handleCopyMarkdown = () => {
    const content = activeDoc.markdown;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(content).then(() => {
        setCopiedId(activeDoc.id);
        window.setTimeout(() => {
          setCopiedId((curr) => (curr === activeDoc.id ? null : curr));
        }, 2200);
      });
    }
  };

  const handleJumpToSection = (headingId: string) => {
    const container = articleRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(`[id="${CSS.escape(headingId)}"]`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const wordCount = activeDoc.markdown.trim().split(/\s+/).length;

  return createPortal(
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4 lg:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        data-testid="project-docs-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={
          locale === 'vi'
            ? 'Tài Liệu Kỹ Thuật TVT Studio v18.0'
            : 'TVT Studio v18.0 Engineering Documentation Dossier'
        }
        onClick={(e) => e.stopPropagation()}
        className="flex h-[92vh] max-h-[840px] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-modal)',
          color: 'var(--ink-primary)',
        }}
      >
        {/* Top Modal Header */}
        <div
          className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-6"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent-border)',
                color: 'var(--accent)',
              }}
            >
              <IconBookOpen className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="font-mono-num text-[10px] font-bold tracking-[0.14em] uppercase"
                  style={{ color: 'var(--accent)' }}
                >
                  TVT STUDIO v18.0 · ENGINEERING DOSSIER
                </span>
                <span
                  className="font-mono-num hidden rounded border px-1.5 py-0.5 text-[10px] font-semibold sm:inline-block"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  {activeDoc.fileName}
                </span>
              </div>
              <h2 className="font-display truncate text-sm font-extrabold sm:text-base">
                {activeDoc.title[locale]}
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              data-testid="project-docs-copy-btn"
              className="btn-secondary inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold sm:h-9"
              aria-label={locale === 'vi' ? 'Sao chép Markdown' : 'Copy Markdown'}
            >
              {copiedId === activeDoc.id ? (
                <>
                  <IconCheck className="h-3.5 w-3.5" style={{ color: 'var(--emerald)' }} />
                  <span style={{ color: 'var(--emerald)' }}>
                    {locale === 'vi' ? 'Đã chép .md' : 'Copied .md'}
                  </span>
                </>
              ) : (
                <>
                  <IconCopy className="h-3.5 w-3.5" />
                  <span>{locale === 'vi' ? 'Copy Markdown' : 'Copy Markdown'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              data-testid="project-docs-close-btn"
              className="btn-ghost flex h-8 w-8 items-center justify-center rounded-lg sm:h-9 sm:w-9"
              aria-label={locale === 'vi' ? 'Đóng tài liệu (Esc)' : 'Close docs (Esc)'}
              title="Esc"
            >
              <IconClose className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 4 Standalone Document Tabs */}
        <div
          role="tablist"
          aria-label={locale === 'vi' ? '4 Tài liệu dự án' : '4 Project Documents'}
          className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b px-4 py-2.5 sm:px-6"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          {PROJECT_DOCS.map((doc) => {
            const isSelected = activeTab === doc.index;
            return (
              <button
                key={doc.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-testid={`project-docs-tab-${doc.index}`}
                onClick={() => setActiveTab(doc.index)}
                className="flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                  borderColor: isSelected ? 'var(--accent)' : 'var(--border-hairline)',
                  color: isSelected ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                }}
              >
                <span
                  className="font-mono-num rounded px-1.5 py-0.5 text-[10px] font-bold"
                  style={{
                    backgroundColor: isSelected ? 'var(--accent)' : 'var(--bg-surface)',
                    color: isSelected ? '#ffffff' : 'var(--ink-muted)',
                  }}
                >
                  {doc.code}
                </span>
                <span className="whitespace-nowrap">
                  {doc.tabLabel[locale].replace(/^\d+\s+/, '')}
                </span>
              </button>
            );
          })}
        </div>

        {/* Mobile/Tablet Compact Quick Section Jump Strip */}
        {parsed.headings.length > 0 && (
          <div
            className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b px-4 py-2 lg:hidden"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <span
              className="font-mono-num shrink-0 text-[10px] font-bold uppercase"
              style={{ color: 'var(--ink-muted)' }}
            >
              {locale === 'vi' ? 'Mục lục:' : 'Jump:'}
            </span>
            {parsed.headings
              .filter((h) => h.level === 2)
              .map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => handleJumpToSection(h.id)}
                  className="shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  {h.text}
                </button>
              ))}
          </div>
        )}

        {/* Main Content: Left TOC Sidebar + Right Pure-JSX Markdown Reader */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Desktop Quick Section Jump Sidebar */}
          <aside
            aria-label={locale === 'vi' ? 'Chuyển nhanh mục lục' : 'Quick section jump'}
            className="scroll-contain hidden w-64 shrink-0 flex-col border-r p-4 overflow-y-auto lg:flex"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div
              className="font-mono-num mb-2 text-[10px] font-bold tracking-[0.14em] uppercase"
              style={{ color: 'var(--ink-muted)' }}
            >
              {locale === 'vi' ? 'CHUYỂN NHANH MỤC LỤC' : 'QUICK SECTION JUMP'}
            </div>
            <p className="mb-3 text-[11px] leading-snug" style={{ color: 'var(--ink-muted)' }}>
              {activeDoc.summary[locale]}
            </p>
            <nav className="space-y-1">
              {parsed.headings.map((heading) => (
                <button
                  key={heading.id}
                  type="button"
                  onClick={() => handleJumpToSection(heading.id)}
                  className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs leading-snug transition-colors hover:bg-[var(--bg-elevated)] ${
                    heading.level === 3 ? 'pl-5 text-[11px]' : 'font-semibold'
                  }`}
                  style={{
                    color: heading.level === 2 ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                  }}
                >
                  {heading.text}
                </button>
              ))}
            </nav>
          </aside>

          {/* Scrollable Document Body */}
          <div
            ref={articleRef}
            data-testid="project-docs-article"
            className="scroll-contain min-w-0 flex-1 overflow-y-auto px-4 py-5 sm:px-7 sm:py-6"
          >
            <article className="mx-auto max-w-3xl pb-8">
              {parsed.blocks.map((block, idx) => (
                <MarkdownBlockView key={`${activeDoc.id}-${idx}`} block={block} />
              ))}
            </article>
          </div>
        </div>

        {/* Status Footer */}
        <div
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-[11px] sm:px-6"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--ink-muted)',
          }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono-num font-semibold" style={{ color: 'var(--ink-secondary)' }}>
              {activeDoc.fileName}
            </span>
            <span className="font-mono-num">
              {parsed.headings.length} {locale === 'vi' ? 'mục' : 'sections'} · {wordCount}{' '}
              {locale === 'vi' ? 'từ' : 'words'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span
              className="font-mono-num inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
              style={{
                backgroundColor: 'var(--emerald-soft)',
                borderColor: 'var(--emerald)',
                color: 'var(--emerald)',
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: 'var(--emerald)' }}
              />
              <span>{locale === 'vi' ? 'WebGL2 Nền: Tạm Dừng (0% GPU)' : 'Bg WebGL2: Paused (0% GPU)'}</span>
            </span>
            <span className="font-mono-num hidden sm:inline">Esc · {locale === 'vi' ? 'Đóng' : 'Close'}</span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
