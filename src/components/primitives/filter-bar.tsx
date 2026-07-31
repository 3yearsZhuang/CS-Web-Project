/**
 * @file FilterBar — 直角 segmented 筛选栏共享组件
 *
 * 设计原则：
 *   - 统一项目中所有"直角实心 segmented control"风格的切换栏
 *   - 受控组件，由调用方维护选中状态
 *   - 移动端自动横滚，桌面端紧贴排列
 *
 * 视觉语言：
 *   - gap-0 紧贴直角边框
 *   - active: bg-primary 实心填充
 *   - inactive: 透明背景 + hover 边框变 primary
 *   - 11px 等宽字体 uppercase tracking-wider
 *
 * 移动端兼容：
 *   - 按钮组横向滚动（-mx-4 px-4 偏移补偿）
 *   - 桌面端取消偏移（md:mx-0 md:px-0）
 */

'use client';

import { ScrollIndicator } from '@/components/effects/scroll-indicator';

/** 筛选选项 */
export interface FilterBarOption {
  /** 选项值 */
  value: string;
  /** 显示标签 */
  label: string;
  /** 可选编号前缀，如 "01" */
  num?: string;
}

interface FilterBarProps {
  /** 筛选选项列表 */
  options: FilterBarOption[];
  /** 当前选中值 */
  value: string;
  /** 选中变更回调 */
  onChange: (value: string) => void;
  /** 可选区块标题，如 "Status"、"Tags" */
  label?: string;
  /** 是否显示编号前缀，默认 false */
  showNumber?: boolean;
  /** 是否允许换行（标签筛选场景），默认 false */
  wrap?: boolean;
  /** 额外类名 */
  className?: string;
}

/**
 * 直角 segmented 筛选栏
 *
 * 统一替代 EventFilterBar 和 community 内联类型 Tab 中的重复实现。
 * 按钮紧贴排列，active 实心 primary 填充，移动端横滚。
 */
export function FilterBar({
  options,
  value,
  onChange,
  label,
  showNumber = false,
  wrap = false,
  className = '',
}: FilterBarProps) {
  return (
    <div className={className}>
      {label && <div className="meta-mono mb-2">{label}</div>}
      <ScrollIndicator className="sm:[&>*]:overflow-visible" gap="gap-0">
        <div
          className={`flex gap-0 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 ${wrap ? 'flex-wrap' : ''}`}
        >
          {options.map((opt) => {
            const active = value === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => onChange(opt.value)}
                className={`whitespace-nowrap px-4 py-2.5 text-[11px] font-mono uppercase tracking-wider border border-[var(--border)] transition-colors focus-amber ${
                  active
                    ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                    : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--primary)]'
                }`}
              >
                {showNumber && opt.num && (
                  <span className="opacity-60 mr-2">{opt.num}</span>
                )}
                {opt.label}
              </button>
            );
          })}
        </div>
      </ScrollIndicator>
    </div>
  );
}
