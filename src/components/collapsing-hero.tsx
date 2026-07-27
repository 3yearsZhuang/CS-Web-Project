'use client';

/**
 * @file CollapsingHero — 可复用的 Hero 折叠头部组件
 *
 * 设计原则：
 *   - 封装 17 个子页面复制的相同 Hero 折叠 JSX 结构
 *   - 内部调用 useCollapsingHero 管理折叠/展开态
 *   - 12 栏栅格 + section-marker [ ${section} ] + 可选返回链接
 *   - StaggerContainer 驱动字体浮现，完成后回调 hook 启动滚动监听
 *   - 折叠后 sticky + hero-acrylic + 800ms 缓动；点击标题平滑回顶展开
 *
 * 视觉层次：
 *   [底层] PageHeaderBackground  →  [中层] 渐变遮罩  →  [上层] 12 栏栅格内容
 *
 * 用法：
 *   <CollapsingHero
 *     pageKey="tools"
 *     section="00"
 *     title="工具集"
 *     en="Tools"
 *   >
 *     <RevealItem>...副文案...</RevealItem>
 *   </CollapsingHero>
 */
import { type ReactNode } from 'react';
import Link from 'next/link';
import { useCollapsingHero } from '@/lib/client/use-collapsing-hero';
import { StaggerContainer, RevealTitle } from '@/components/motion-primitives';
import { PageHeaderBackground } from '@/components/page-header-background';

interface CollapsingHeroProps {
  /** 页面标识，用于 PageHeaderBackground */
  pageKey: string;
  /** 章节编号，如 "00" */
  section: string;
  /** 中文标题 */
  title: string;
  /** 英文副标题（斜体显示） */
  en?: string;
  /** 返回链接（如 "/tools"），不传则不显示 */
  backHref?: string;
  /** 返回链接文本，默认 "← 返回" */
  backLabel?: string;
  /** 子内容（放在 RevealTitle 下方） */
  children?: ReactNode;
  /** 额外的 hero 子内容 */
  heroChildren?: ReactNode;
}

export function CollapsingHero({
  pageKey,
  section,
  title,
  en,
  backHref,
  backLabel = '← 返回',
  children,
  heroChildren,
}: CollapsingHeroProps) {
  const {
    collapsed: heroCollapsed,
    capsuleVisible,
    onRevealComplete,
    onTitleClick,
  } = useCollapsingHero();

  return (
    <section
      data-section-nav={`${section}|${title}`}
      className={`relative px-4 sm:px-6 md:px-8 flex flex-col justify-center overflow-hidden transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        heroCollapsed
          ? 'sticky top-16 z-30 py-3 sm:py-4 min-h-0 hero-acrylic'
          : 'py-20 sm:py-32 min-h-[50vh]'
      }`}
    >
      <div
        className={`transition-opacity duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          heroCollapsed ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <PageHeaderBackground pageKey={pageKey} />
      </div>
      <div className="relative z-10 max-w-[1600px] mx-auto w-full md:pl-[72px] lg:pl-[88px]">
        <StaggerContainer onComplete={onRevealComplete}>
          <div className={`grid grid-cols-12 gap-0 ${heroCollapsed ? 'items-center' : ''}`}>
            <div className={`col-span-12 md:col-span-2 ${heroCollapsed ? 'mb-0' : 'mb-6 md:mb-0'}`}>
              <div className="section-marker">[ {section} ]</div>
              {backHref && (
                <Link
                  href={backHref}
                  className="meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors inline-block mt-2 text-[11px]"
                >
                  {backLabel}
                </Link>
              )}
            </div>
            <div className="col-span-12 md:col-span-10">
              <RevealTitle>
                <h1
                  className={`display-serif text-[var(--foreground)] transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    heroCollapsed
                      ? 'cursor-pointer text-[clamp(22px,4vw,36px)] leading-[1.2]'
                      : 'text-[clamp(36px,9vw,120px)] leading-[1.05] sm:leading-[0.95]'
                  }`}
                  onClick={heroCollapsed ? onTitleClick : undefined}
                >
                  {title}
                  {en && (
                    <span
                      className={`display-serif italic text-[var(--muted-foreground)] transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        heroCollapsed
                          ? 'text-[clamp(12px,1.6vw,18px)] ml-2 align-baseline'
                          : 'text-[clamp(14px,2vw,24px)] ml-3 align-baseline'
                      }`}
                    >
                      / {en}
                    </span>
                  )}
                </h1>
              </RevealTitle>
              {children}
            </div>
          </div>
        </StaggerContainer>
        {heroChildren}
      </div>
    </section>
  );
}
