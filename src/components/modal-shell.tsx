/**
 * @file 模态框外壳组件 — 从 admin/page.tsx 提取的统一 Modal 外壳
 *
 * 设计原则：
 * - 背景遮罩 + 居中卡片， Esc 关闭 + 锁定滚动
 * - 标题使用 meta-mono + display-serif 风格
 * - 右上角 X 图标关闭按钮，focus-amber 焦点环
 *
 * 动效：cubic-bezier(0.16,1,0.3,1)
 */
'use client';

import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidth?: string;
}

export function ModalShell({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
}: ModalShellProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`relative w-full ${maxWidth} my-8 bg-[var(--card)] border border-[var(--border)] shadow-2xl`}
        style={{ transitionTimingFunction: 'cubic-bezier(0.16,1,0.3,1)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题栏 */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[var(--border)]">
          <div className="display-serif text-[var(--primary)]">{title}</div>
          <button
            type="button"
            onClick={onClose}
            className="focus-amber p-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            style={{ transitionTimingFunction: 'cubic-bezier(0.16,1,0.3,1)' }}
            aria-label="关闭"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {/* 内容 */}
        <div className="px-5 sm:px-6 py-6">{children}</div>
      </div>
    </div>
  );
}
