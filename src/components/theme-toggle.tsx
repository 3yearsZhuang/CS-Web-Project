/**
 * @file 主题切换按钮 — 极简文字 toggle
 *
 * 设计参考：编辑式元数据风格，无图标，使用文字标签 [LIGHT] / [DARK]
 *
 * 设计原则：
 *   - 点击切换并保留在 localStorage（由 next-themes 管理）
 *   - mounted 前渲染占位 span，避免 hydration mismatch
 *
 * 视觉层次：
 *   - meta-mono 字体，muted-foreground 色，hover 变 primary
 *   - 图标 + 文字标签，标签 hidden md:inline（小屏仅图标）
 *
 * 移动端兼容：
 *   - 文字标签在 <md 断点隐藏，仅保留图标
 */
'use client';

import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // 防止 hydration mismatch — 仅在客户端渲染实际图标
  useEffect(() => {
    setMounted(true);
  }, []);

  const current = mounted ? resolvedTheme ?? theme : 'dark';
  const isDark = current === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className="group flex items-center gap-2 px-3 py-2 meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors focus-amber"
      aria-label={isDark ? '切换到浅色模式' : '切换到深色模式'}
      title={isDark ? '切换到浅色模式' : '切换到深色模式'}
    >
      {/* 仅在 mount 后渲染图标，避免 hydration mismatch */}
      {mounted ? (
        isDark ? (
          <Sun className="w-3.5 h-3.5" strokeWidth={1.5} />
        ) : (
          <Moon className="w-3.5 h-3.5" strokeWidth={1.5} />
        )
      ) : (
        <span className="w-3.5 h-3.5 inline-block" />
      )}
      <span className="hidden md:inline">{isDark ? 'LIGHT' : 'DARK'}</span>
    </button>
  );
}
