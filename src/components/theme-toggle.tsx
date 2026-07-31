/**
 * @file 主题切换按钮 — 极简文字 toggle
 *
 * 设计原则：
 *   - 点击切换并保留在 localStorage（由 next-themes 管理）
 *   - mounted 前渲染占位 span，避免 hydration mismatch
 *
 * 视觉层次：
 *   - meta-mono 字体，muted-foreground 色，hover 变 primary
 *   - 图标 + 文字标签，桌面端标签 md:inline，移动端仅图标
 *   - 移动端：min-w/min-h 44px 触摸目标 + w-4 h-4 图标（符合 WCAG 2.5.5）
 *   - 抽屉模式（size='lg'）：大号 w-6 h-6 图标 + 始终显示文字标签
 *
 * 移动端兼容：
 *   - 顶部栏：min-w-[44px] min-h-[44px] 触摸目标，图标 w-4 h-4
 *   - 抽屉内：大号图标 w-6 h-6 + 文字标签，更易点击
 */
'use client';

import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

export interface ThemeToggleProps {
  /** 尺寸变体：'sm' 顶部栏（默认），'lg' 抽屉内大号 */
  size?: 'sm' | 'lg';
}

/** 明暗主题切换按钮 */
export function ThemeToggle({ size = 'sm' }: ThemeToggleProps) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // 防止 hydration mismatch — 仅在客户端渲染实际图标
  useEffect(() => {
    setMounted(true);
  }, []);

  const current = mounted ? resolvedTheme ?? theme : 'dark';
  const isDark = current === 'dark';

  // 尺寸配置 — sm 顶部栏紧凑 + 触摸目标；lg 抽屉内大号
  const isLarge = size === 'lg';
  const iconSize = isLarge ? 'w-6 h-6' : 'w-4 h-4';
  const placeholderSize = isLarge ? 'w-6 h-6' : 'w-4 h-4';
  // 移动端顶部栏：min 44x44 触摸目标；桌面端：自然 padding；抽屉内：大号 padding
  const containerCls = isLarge
    ? 'flex items-center gap-3 px-4 py-3 min-h-[44px] meta-mono text-[13px] text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors focus-amber'
    : 'group flex items-center justify-center gap-2 px-3 py-2 min-w-[44px] min-h-[44px] meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors focus-amber';
  // 抽屉内始终显示文字；顶部栏 <md 仅图标，md+ 显示文字
  const labelCls = isLarge ? 'inline' : 'hidden md:inline';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className={containerCls}
      aria-label={isDark ? '切换到浅色模式' : '切换到深色模式'}
      title={isDark ? '切换到浅色模式' : '切换到深色模式'}
    >
      {/* 仅在 mount 后渲染图标，避免 hydration mismatch */}
      {mounted ? (
        isDark ? (
          <Sun className={iconSize} strokeWidth={1.5} />
        ) : (
          <Moon className={iconSize} strokeWidth={1.5} />
        )
      ) : (
        <span className={`${placeholderSize} inline-block`} />
      )}
      <span className={labelCls}>{isDark ? 'LIGHT' : 'DARK'}</span>
    </button>
  );
}
