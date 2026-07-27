/**
 * @file 管理员面板共享 UI 外壳 — 从 src/app/admin/page.tsx 底部提取
 *
 * 注意：
 *   admin/page.tsx 原本内联了 ModalShell / Field 两个本地组件，其 API 与视觉
 *   与全局 @/components/modal-shell、@/components/field 并不一致：
 *     - 本地 ModalShell：无 open prop（条件渲染）、meta-mono 标题、✕ 文本关闭、bg-black/70
 *     - 本地 Field：支持 count prop（如「0/120」字符计数）
 *   为保持 admin 终端既有的视觉身份与功能（字符计数、meta-mono 标题）不回归，
 *   子面板继续使用此处保留的精确副本，而非切换到全局组件。
 */

'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useFocusTrap } from '@/shared/hooks/use-focus-trap';

/* ============= 模态框外壳 ============= */

export function ModalShell({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  // 焦点陷阱：打开时聚焦首个元素，Tab 循环限制在容器内，关闭后还原焦点
  useFocusTrap(true, dialogRef);

  // Esc 关闭
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    // 锁定滚动
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-lg my-8 bg-[var(--background)] border border-[var(--border)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题栏 */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[var(--border)]">
          <div className="meta-mono text-[var(--primary)]">{title}</div>
          <button
            type="button"
            onClick={onClose}
            className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] text-[14px] leading-none"
            aria-label="关闭"
          >
            ✕
          </button>
        </div>
        {/* 内容 */}
        <div className="px-5 sm:px-6 py-6">{children}</div>
      </div>
    </div>
  );
}

/* ============= 表单字段容器 ============= */

export function Field({
  label,
  count,
  children,
}: {
  label: string;
  count?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="meta-mono mb-2 flex items-center justify-between text-[var(--muted-foreground)]">
        <span>[ {label} ]</span>
        {count && <span>{count}</span>}
      </label>
      {children}
    </div>
  );
}
