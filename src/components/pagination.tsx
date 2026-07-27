/**
 * @file 分页组件 — 统一的分页控件
 *
 * 设计原则：上一页/下一页 + 页码，meta-mono 样式
 */
'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  className?: string;
}

export function Pagination({ page, totalPages, onChange, className = '' }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <div className={`flex items-center justify-center gap-2 ${className}`}>
      <button
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className="p-2 text-[var(--muted-foreground)] hover:text-[var(--foreground)] disabled:opacity-30 disabled:hover:text-[var(--muted-foreground)] transition-colors"
        aria-label="上一页"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <span className="meta-mono text-[11px] text-[var(--muted-foreground)]">
        {page} / {totalPages}
      </span>
      <button
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        className="p-2 text-[var(--muted-foreground)] hover:text-[var(--foreground)] disabled:opacity-30 disabled:hover:text-[var(--muted-foreground)] transition-colors"
        aria-label="下一页"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
