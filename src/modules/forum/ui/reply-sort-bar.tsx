/**
 * @file 回复排序选择器 — 最新/最早/最热
 *
 * 设计原则：
 *   - 受控组件，由调用方传入 sortMode 与 onChange
 *   - meta-mono 字体 + 下划线指示当前选中
 *
 * 视觉层次：
 *   - 水平排列，选中项有 primary 色下划线
 */
'use client';

export type ReplySortMode = 'newest' | 'oldest' | 'hottest';

interface ReplySortBarProps {
  sortMode: ReplySortMode;
  onChange: (mode: ReplySortMode) => void;
  className?: string;
}

const SORT_OPTIONS: { value: ReplySortMode; label: string }[] = [
  { value: 'newest', label: '最新' },
  { value: 'oldest', label: '最早' },
  { value: 'hottest', label: '最热' },
];

export function ReplySortBar({ sortMode, onChange, className = '' }: ReplySortBarProps) {
  return (
    <div className={`flex items-center gap-4 ${className}`}>
      <span className="meta-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted-foreground)]">
        Sort
      </span>
      {SORT_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`meta-mono text-[11px] transition-colors pb-0.5 focus-amber ${
            sortMode === opt.value
              ? 'text-[var(--foreground)] border-b border-[var(--primary)]'
              : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)] border-b border-transparent'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}