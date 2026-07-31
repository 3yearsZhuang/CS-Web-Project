/**
 * @file InlineTabs — 下划线风格内联 Tab 共享组件
 *
 * 设计原则：
 *   - 统一项目中所有"下划线指示器"风格的紧凑 tab 切换
 *   - 受控组件，由调用方维护选中状态
 *   - 轻量内联形态，适用于排序、编辑/预览等小范围切换
 *
 * 视觉语言：
 *   - 水平排列，无外边框
 *   - active: primary 色文字 + primary 色下划线（border-b）
 *   - inactive: muted-foreground 文字 + 透明下划线，hover 转 foreground
 *   - 11px 等宽字体 uppercase tracking-wider（可通过 uppercase 关闭）
 *
 * 移动端兼容：
 *   - 默认紧贴排列，无横滚
 *   - 调用方可通过 className 传入 overflow-x-auto 启用横滚
 */

'use client';

/** InlineTabs 选项 */
export interface InlineTabsOption {
  /** 选项值 */
  value: string;
  /** 显示标签 */
  label: string;
}

interface InlineTabsProps {
  /** 选项列表 */
  options: InlineTabsOption[];
  /** 当前选中值 */
  value: string;
  /** 选中变更回调 */
  onChange: (value: string) => void;
  /** 可选区块标题（如 "Sort"），渲染在左侧 */
  label?: string;
  /** 是否大写显示标签，默认 true */
  uppercase?: boolean;
  /** 额外类名 */
  className?: string;
  /** 选项间 gap，默认 gap-4 */
  gapClassName?: string;
}

/**
 * 下划线风格内联 Tab
 *
 * 统一替代 ReplySortBar、MarkdownEditorBase Edit/Preview 等下划线 tab 实现。
 * 水平紧凑排列，active 项以 primary 色下划线指示。
 */
export function InlineTabs({
  options,
  value,
  onChange,
  label,
  uppercase = true,
  className = '',
  gapClassName = 'gap-4',
}: InlineTabsProps) {
  return (
    <div className={`flex items-center ${gapClassName} ${className}`}>
      {label && (
        <span className="meta-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted-foreground)]">
          {label}
        </span>
      )}
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`meta-mono text-[11px] transition-colors pb-0.5 focus-amber ${
              uppercase ? 'uppercase tracking-wider' : ''
            } ${
              active
                ? 'text-[var(--foreground)] border-b border-[var(--primary)]'
                : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)] border-b border-transparent'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
