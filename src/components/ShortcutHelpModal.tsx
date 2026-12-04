import React from 'react';
import type { Locale } from '../engines/types';
import { IconClose, IconKeyboard } from './Icons';

interface ShortcutHelpModalProps {
  isOpen: boolean;
  locale: Locale;
  onClose: () => void;
  onOpenQuickLauncher: () => void;
}

export const ShortcutHelpModal: React.FC<ShortcutHelpModalProps> = ({
  isOpen,
  locale,
  onClose,
  onOpenQuickLauncher,
}) => {
  if (!isOpen) return null;

  const shortcuts = [
    {
      keys: ['Ctrl', 'K'],
      altKeys: ['Cmd', 'K'],
      label:
        locale === 'vi'
          ? 'Mở Quick Launcher — tìm nhanh 64 Hệ Thống + 36 Pro Tools'
          : 'Open Quick Launcher — instant search across 64 Systems + 36 Pro Tools',
    },
    {
      keys: ['L'],
      label:
        locale === 'vi'
          ? 'Chuyển nhanh ngôn ngữ Tiếng Việt / English (khi không gõ ô nhập)'
          : 'Toggle Vietnamese / English locale (outside text inputs)',
    },
    {
      keys: ['?'],
      label:
        locale === 'vi'
          ? 'Mở hoặc đóng bảng hướng dẫn phím tắt này'
          : 'Toggle this keyboard shortcuts reference',
    },
    {
      keys: ['Esc'],
      label:
        locale === 'vi'
          ? 'Đóng hộp thoại, Quick Launcher hoặc giỏ hàng đang mở'
          : 'Close active modal, Quick Launcher, or drawer',
    },
    {
      keys: ['Ctrl', 'Shift', 'A'],
      label:
        locale === 'vi'
          ? 'Mở Owner Admin Console (CMS & Analytics)'
          : 'Open Owner Admin Console (CMS & Analytics)',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'vi' ? 'Bảng Phím Tắt TVT Studio' : 'TVT Studio Keyboard Shortcuts'}
      data-testid="shortcut-help-modal"
    >
      <div
        className="scroll-contain max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border p-5 shadow-2xl sm:p-6"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-modal)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <IconKeyboard className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold">
                {locale === 'vi' ? 'Phím Tắt VIP Pro' : 'VIP Pro Keyboard Shortcuts'}
              </h2>
              <p className="font-mono-num text-[10px] uppercase" style={{ color: 'var(--ink-muted)' }}>
                TVT STUDIO v16.0 · 64 SYSTEMS + 36 PRO TOOLS
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost flex h-8 w-8 items-center justify-center rounded-lg"
            aria-label={locale === 'vi' ? 'Đóng' : 'Close'}
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          {shortcuts.map((row) => (
            <div
              key={row.keys.join('+')}
              className="flex items-center justify-between gap-4 rounded-xl border px-3.5 py-2.5"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <span className="text-xs leading-snug" style={{ color: 'var(--ink-secondary)' }}>
                {row.label}
              </span>
              <div className="flex shrink-0 items-center gap-1">
                {row.keys.map((k) => (
                  <kbd
                    key={k}
                    className="font-mono-num rounded-md border px-1.5 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--ink-primary)',
                    }}
                  >
                    {k}
                  </kbd>
                ))}
                {row.altKeys && (
                  <>
                    <span className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                      /
                    </span>
                    {row.altKeys.map((k) => (
                      <kbd
                        key={`alt-${k}`}
                        className="font-mono-num rounded-md border px-1.5 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--ink-primary)',
                        }}
                      >
                        {k}
                      </kbd>
                    ))}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenQuickLauncher();
            }}
            className="btn-primary rounded-xl px-4 py-2 text-xs font-semibold"
          >
            {locale === 'vi' ? 'Mở Quick Launcher (Ctrl+K)' : 'Open Quick Launcher (Ctrl+K)'}
          </button>
        </div>
      </div>
    </div>
  );
};
