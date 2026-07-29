/**
 * @file 活动筛选栏 — 搜索 + 状态 + 标签
 *
 * 设计原则：
 *   - 受控组件，由调用方维护筛选状态
 *   - 标签列表由调用方传入（已从 events 提取）
 *   - 状态按钮组：全部/即将开始/进行中/已结束
 *
 * 移动端兼容：
 *   - 状态/标签按钮横向滚动
 *   - 搜索框全宽
 */
'use client';

import type { EventItem } from '@/modules/events/types';

/** 活动状态筛选值 */
export type StatusFilter = '' | 'upcoming' | 'ongoing' | 'ended';

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: '', label: '全部' },
  { value: 'upcoming', label: '即将开始' },
  { value: 'ongoing', label: '进行中' },
  { value: 'ended', label: '已结束' },
];

interface EventFilterBarProps {
  searchInput: string;
  statusFilter: StatusFilter;
  tagFilter: string;
  events: EventItem[];
  onSearchChange: (value: string) => void;
  onStatusChange: (value: StatusFilter) => void;
  onTagChange: (value: string) => void;
}

/**
 * 活动筛选栏组件
 *
 * 受控组件，提供搜索、状态筛选和标签筛选功能
 *
 * @param props.searchInput - 搜索关键词
 * @param props.statusFilter - 当前状态筛选值
 * @param props.tagFilter - 当前标签筛选值
 * @param props.events - 活动列表（用于提取标签）
 * @param props.onSearchChange - 搜索关键词变更回调
 * @param props.onStatusChange - 状态筛选变更回调
 * @param props.onTagChange - 标签筛选变更回调
 * @returns 活动筛选栏 UI
 */
export function EventFilterBar({
  searchInput,
  statusFilter,
  tagFilter,
  events,
  onSearchChange,
  onStatusChange,
  onTagChange,
}: EventFilterBarProps) {
  const allTags = extractAllTags(events);

  return (
    <div className="border-t border-b border-[var(--border)] py-6 sm:py-8 mb-0">
      <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
        {/* 搜索框 */}
        <div className="flex-1 w-full">
          <div className="meta-mono mb-2">Search</div>
          <input
            type="text"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="搜索活动..."
            className="w-full bg-transparent border border-[var(--border)] px-4 py-2.5 text-[13px] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)] font-mono transition-colors"
          />
        </div>

        {/* 状态筛选 */}
        <div className="flex-shrink-0">
          <div className="meta-mono mb-2">Status</div>
          <div className="flex gap-0 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => onStatusChange(opt.value)}
                className={`whitespace-nowrap px-4 py-2.5 text-[11px] font-mono uppercase tracking-wider border border-[var(--border)] transition-colors ${
                  statusFilter === opt.value
                    ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                    : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 标签筛选 */}
      {allTags.length > 0 && (
        <div className="flex-shrink-0 w-full">
          <div className="meta-mono mb-2">Tags</div>
          <div className="flex gap-0 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0 flex-wrap">
            <button
              onClick={() => onTagChange('')}
              className={`whitespace-nowrap px-4 py-2.5 text-[11px] font-mono uppercase tracking-wider border border-[var(--border)] transition-colors ${
                tagFilter === ''
                  ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                  : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--primary)]'
              }`}
            >
              全部
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => onTagChange(tag === tagFilter ? '' : tag)}
                className={`whitespace-nowrap px-4 py-2.5 text-[11px] font-mono uppercase tracking-wider border border-[var(--border)] transition-colors ${
                  tagFilter === tag
                    ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                    : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--primary)]'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** 从活动列表中提取所有唯一标签 */
function extractAllTags(events: EventItem[]): string[] {
  const tagSet = new Set<string>();
  for (const e of events) {
    for (const t of e.tags) tagSet.add(t);
    for (const t of e.topics) tagSet.add(t);
  }
  return Array.from(tagSet).sort();
}
