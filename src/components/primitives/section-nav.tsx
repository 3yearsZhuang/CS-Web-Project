/**
 * @file SectionNav — section-marker 导航风格 Tab 共享组件
 *
 * 设计原则：
 *   - 统一项目中所有"编号 + 标签"章节式导航 tab
 *   - 受控组件，由调用方维护选中状态
 *   - opacity 渐变指示 active/inactive（非填充背景）
 *
 * 视觉语言：
 *   - 每项由 section-marker `[ NN ]` 编号 + meta-mono 标签组成
 *   - active: opacity-100
 *   - inactive: opacity-40 + hover:opacity-70
 *   - text-left，编号在上、标签在下
 *
 * 布局：
 *   - 通过 layoutClassName 由调用方控制 flex 方向、gap、换行
 *   - 例：移动端换行 "flex flex-wrap gap-x-5 gap-y-3"
 *   - 例：桌面竖排 "flex md:flex-col gap-4 md:gap-5"
 *
 * 移动端兼容：
 *   - 调用方通过 layoutClassName 自适应横排/竖排/换行
 */

'use client';

/** SectionNav 选项 */
export interface SectionNavOption {
  /** 选项值 */
  value: string;
  /** 显示标签 */
  label: string;
  /** 章节编号，如 "01" */
  num: string;
}

interface SectionNavProps {
  /** 选项列表 */
  options: SectionNavOption[];
  /** 当前选中值 */
  value: string;
  /** 选中变更回调 */
  onChange: (value: string) => void;
  /** 内层 flex 容器类名，控制方向/gap/换行 */
  layoutClassName?: string;
  /** 外层容器类名 */
  className?: string;
  /** 标签与编号之间的间距类名，默认 mt-1.5 */
  labelSpacingClassName?: string;
}

/**
 * 章节式导航 Tab
 *
 * 统一替代 FloatingCapsuleSidebar 移动端 tab 条、ProfileForumTab sub-tab 等编号导航实现。
 * 每项以 section-marker 编号 + meta-mono 标签呈现，opacity 指示激活态。
 */
export function SectionNav({
  options,
  value,
  onChange,
  layoutClassName = 'flex flex-wrap gap-x-5 gap-y-3',
  className = '',
  labelSpacingClassName = 'mt-1.5',
}: SectionNavProps) {
  return (
    <div className={`${layoutClassName} ${className}`}>
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`focus-amber text-left transition-opacity shrink-0 ${
              active ? 'opacity-100' : 'opacity-40 hover:opacity-70'
            }`}
          >
            <div className="section-marker">[ {opt.num} ]</div>
            <div className={`meta-mono text-[11px] ${labelSpacingClassName}`}>{opt.label}</div>
          </button>
        );
      })}
    </div>
  );
}
