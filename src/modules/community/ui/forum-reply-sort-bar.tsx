/**
 * @file 回复排序选择器 — 最新/最早/最热
 *
 * 设计原则：
 *   - 受控组件，由调用方传入 sortMode 与 onChange
 *   - 复用 InlineTabs 共享组件统一下划线 tab 视觉
 *
 * 视觉层次：
 *   - 水平排列，选中项有 primary 色下划线
 */
'use client';

import { InlineTabs } from '@/components/primitives/inline-tabs';

/** 回复排序模式：最新、最早、最热 */
export type ReplySortMode = 'newest' | 'oldest' | 'hottest';

/** 回复排序选择器属性 */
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

/**
 * 回复排序选择器组件
 *
 * 受控组件，提供最新/最早/最热三种排序方式。
 * 选中项以 primary 色下划线指示。
 */
export function ReplySortBar({ sortMode, onChange, className = '' }: ReplySortBarProps) {
  return (
    <InlineTabs
      options={SORT_OPTIONS}
      value={sortMode}
      onChange={(v) => onChange(v as ReplySortMode)}
      label="Sort"
      uppercase={false}
      className={className}
    />
  );
}
