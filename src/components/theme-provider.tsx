/**
 * @file 主题 Provider — 基于 next-themes 的封装
 *
 * 非视觉组件，无需视觉层次/移动端兼容。
 *
 * - 默认深色主题（与原设计一致）
 * - 支持 system / light / dark
 * - 通过 .dark 类切换 globals.css 中的 CSS 变量
 * - 防闪烁脚本在 layout.tsx 中以 inline script 注入
 */
'use client';

import { ThemeProvider as NextThemesProvider } from 'next-themes';
import type { ThemeProviderProps } from 'next-themes';

/** 主题提供者 — 管理明暗主题切换，使用 next-themes */
export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}
