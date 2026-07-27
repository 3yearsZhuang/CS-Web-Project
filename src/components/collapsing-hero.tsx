/**
 * @file src/components/collapsing-hero.tsx — Hero 折叠统一封装
 *
 * 设计原则：
 *   - 封装社区 / 论坛详情等多页复用的 Hero 折叠布局
 *   - 内部集成 useCollapsingHero hook，调用方只需提供内容
 *   - 消除各页重复的 transition class 字符串、grid 结构、collapsed 分支
 *
 * 视觉层次：
 *   - 展开态  min-h-[60vh] py-20 sm:py-32 + 大字号 + 完整副文案
 *   - 折叠态  sticky top-16 z-30 py-3 + hero-acrylic 毛玻璃 + 小字号 + 单行副文案
 *   - 800ms cubic-bezier(0.16,1,0.3,1) 过渡
 *
 * 移动端兼容：
 *   - clamp() 自适应字号
 *   - col-span-12 md:col-span-2/10 栅格在移动端堆叠
 *
 * 用法：
 *   <CollapsingHero
 *     index="00"
 *     marker="Community"
 *     title={<>汇聚<em className="text-[var(--primary)]">技术</em></>}
 *     subtitle="论坛主题、博客文章、社区成员"
 *     italicSuffix="/ Community"
 *   />
 */
'use client';

import { type ReactNode } from 'react';
import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import { PageHeaderBackground } from '@/components/page-header-background';
import { useCollapsingHero } from '@/shared/client/use-collapsing-hero';

export interface CollapsingHeroProps {
  /** 章节编号，显示为 [ 00 ] */
  index: string;
  /** 章节名称（用于 section-marker 标签） */
  marker?: string;
  /** 主标题（可含 JSX 强调色） */
  title: ReactNode;
  /** 副文案 */
  subtitle?: ReactNode;
  /** 标题后的衬线斜体后缀（如 / Community） */
  italicSuffix?: string;
  /** 背景图 page key（如 'forum' / 'community'） */
  backgroundKey?: string;
  /** data-section-nav 属性（默认与 index + marker 拼接） */
  sectionNav?: string;
  /** 折叠后胶囊侧栏的渲染回调（由调用方提供 FloatingCapsuleSidebar） */
  children?: ReactNode;
}

/** 统一 800ms 缓动 transition class */
const TRANSITION = 'transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)]';

/** Hero 折叠统一组件 */
export function CollapsingHero({
  index,
  marker,
  title,
  subtitle,
  italicSuffix,
  backgroundKey,
  sectionNav,
  children,
}: CollapsingHeroProps) {
  const { collapsed, capsuleVisible, onRevealComplete, onTitleClick } = useCollapsingHero();

  const sectionNavAttr = sectionNav ?? (marker ? `${index}|${marker}` : index);

  return (
    <section
      data-section-nav={sectionNavAttr}
      className={`relative px-4 sm:px-6 md:px-8 flex flex-col justify-center overflow-hidden ${TRANSITION} ${
        collapsed ? 'sticky top-16 z-30 py-3 sm:py-4 min-h-0 hero-acrylic' : 'py-20 sm:py-32 min-h-[60vh]'
      }`}
    >
      {/* 背景层 — 折叠时淡出 */}
      {backgroundKey && (
        <div className={`${TRANSITION} ${collapsed ? 'opacity-0' : 'opacity-100'}`}>
          <PageHeaderBackground pageKey={backgroundKey} />
        </div>
      )}

      <div className="relative z-10 max-w-[1600px] mx-auto w-full">
        <StaggerContainer onComplete={onRevealComplete}>
          <div className={`grid grid-cols-12 gap-0 ${collapsed ? 'items-center' : ''}`}>
            {/* 左侧编号 */}
            <div className={`col-span-12 md:col-span-2 ${collapsed ? 'mb-0' : 'mb-6 md:mb-0'}`}>
              <div className="section-marker">[ {index} ]</div>
            </div>

            {/* 右侧标题 + 副文案 */}
            <div className="col-span-12 md:col-span-10">
              <RevealTitle>
                <h1
                  className={`display-serif text-[var(--foreground)] ${TRANSITION} ${
                    collapsed
                      ? 'cursor-pointer text-[clamp(22px,4vw,36px)] leading-[1.2]'
                      : 'text-[clamp(36px,9vw,120px)] leading-[1.05] sm:leading-[0.95]'
                  }`}
                  onClick={collapsed ? onTitleClick : undefined}
                >
                  {title}
                  {italicSuffix && (
                    <span
                      className={`display-serif italic text-[var(--muted-foreground)] ${TRANSITION} ${
                        collapsed
                          ? 'text-[clamp(12px,1.6vw,18px)] ml-2 align-baseline'
                          : 'text-[clamp(14px,2vw,24px)] ml-3 align-baseline'
                      }`}
                    >
                      {italicSuffix}
                    </span>
                  )}
                </h1>
              </RevealTitle>

              {subtitle && (
                <RevealItem>
                  <div
                    className={`overflow-hidden ${TRANSITION} ${
                      collapsed ? 'max-h-[14px] opacity-30 mt-1' : 'max-h-[200px] opacity-100 mt-8 sm:mt-12'
                    }`}
                  >
                    <p
                      className={`max-w-2xl text-[var(--muted-foreground)] leading-[1.8] line-clamp-1 ${TRANSITION} ${
                        collapsed ? 'text-[9px]' : 'text-[15px] sm:text-[16px]'
                      }`}
                    >
                      {subtitle}
                    </p>
                  </div>
                </RevealItem>
              )}
            </div>
          </div>
        </StaggerContainer>
      </div>

      {/* 调用方提供的折叠态胶囊侧栏等附加内容（可选） */}
      {children}
    </section>
  );
}
