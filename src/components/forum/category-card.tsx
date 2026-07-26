/**
 * @file 版块卡片 — /forum 首页版块网格单元
 *
 * 设计原则：
 *   - 工业角标 ark-corner-bracket 包裹版块名 — 强化终端观感
 *   - 12 栏栅格内部排版：左侧编号 + 中部信息 + 右侧统计 meta-mono
 *   - 克制 hover — 仅边框变 primary，不浮起、不发光（card-minimal）
 *   - 直角边框 + 1px 发丝线 — 与 /events 卡片视觉一致
 *
 * 视觉层次：
 *   - [ NN ] section-marker 编号（左上角）
 *   - 版块名 display-serif 大号衬线（中部主信息）
 *   - 描述 meta-mono 等宽小字（次级信息）
 *   - 主题数 / 帖子数 meta-mono（右下角统计）
 *   - ark-corner-bracket 角标装饰（四角）
 *
 * 移动端兼容：
 *   - 单列布局时卡片占满宽度
 *   - 编号与统计在小屏保持显示，描述换行
 *   - 触摸点击区域足够大（整张卡片可点击）
 */

'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { ForumCategory } from '@/lib/shared/forum-types';

interface ForumCategoryCardProps {
  /** 版块数据 */
  category: ForumCategory;
  /** 卡片编号（从 1 起），用于 [ NN ] 标记 */
  index: number;
  /** 额外 className */
  className?: string;
}

export function ForumCategoryCard({
  category,
  index,
  className = '',
}: ForumCategoryCardProps) {
  const [hovered, setHovered] = useState(false);

  const num = String(index).padStart(2, '0');

  return (
    <Link
      href={`/forum/${category.slug}`}
      className={`block group focus-amber ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label={`进入版块 ${category.name}`}
    >
      <article
        className={`relative h-full p-6 sm:p-8 border border-[var(--border)] bg-[var(--card)] card-minimal ark-corner-bracket ${
          hovered ? 'border-[var(--primary)]' : ''
        }`}
      >
        {/* 编号 + 版块名 */}
        <div className="flex items-baseline justify-between mb-6">
          <div className="section-marker">[ {num} ]</div>
          {category.icon && (
            <span className="meta-mono text-[var(--muted-foreground)]">
              {category.icon}
            </span>
          )}
        </div>

        {/* 版块名 — 衬线大标题 */}
        <h3 className="display-serif text-[clamp(24px,3vw,32px)] text-[var(--foreground)] mb-3 leading-[1.1]">
          {category.name}
        </h3>

        {/* 描述 — 等宽小字 */}
        {category.description && (
          <p className="meta-mono normal-case tracking-normal text-[12px] leading-[1.7] text-[var(--muted-foreground)] mb-6 line-clamp-2">
            {category.description}
          </p>
        )}

        {/* 统计 — 底部 meta-mono */}
        <div className="flex items-end justify-between pt-4 border-t border-[var(--border)]">
          <div className="flex gap-4 sm:gap-6">
            <div>
              <div className="meta-mono text-[10px] mb-1">Topics</div>
              <div className="font-mono text-[18px] text-[var(--foreground)] tabular-nums">
                {category.topicCount}
              </div>
            </div>
            <div>
              <div className="meta-mono text-[10px] mb-1">Posts</div>
              <div className="font-mono text-[18px] text-[var(--foreground)] tabular-nums">
                {category.postCount}
              </div>
            </div>
          </div>
          <span
            className={`meta-mono transition-opacity ${
              hovered ? 'opacity-100 text-[var(--primary)]' : 'opacity-40'
            }`}
          >
            Enter →
          </span>
        </div>
      </article>
    </Link>
  );
}
