'use client';

/**
 * @file App Router 路由级 template — 包裹整个路由树
 *
 * 设计参考：Next.js App Router template 机制 + motion AnimatePresence
 *
 * 设计原则：
 *   - template.tsx 在每次导航时重新挂载（区别于 layout.tsx），是路由过渡效果的官方挂载点
 *   - PageTransition 用 AnimatePresence + usePathname 实现：pathname 变化触发旧子树 exit → 新子树挂载
 *   - mode="wait" 确保退出动画完成后才挂载新页面
 *
 * 视觉层次：
 *   - 过渡细节见 page-transition.tsx（遮罩擦除 + 内容 scale-blur 进入）
 *
 * 移动端兼容：
 *   - 纯包裹组件，无断点差异
 *
 * 参考：https://motion.dev/docs/animate-presence
 */
import type { ReactNode } from 'react';

import { PageTransition } from '@/components/page-transition';

interface TemplateProps {
  children: ReactNode;
}

export default function Template({ children }: TemplateProps) {
  return <PageTransition>{children}</PageTransition>;
}
