'use client';

/**
 * App Router 路由级 template — 包裹整个路由树
 *
 * 与 layout.tsx 不同，template.tsx 在每次导航时都会重新挂载，
 * 这是 Next.js App Router 提供的用于路由过渡效果的官方机制。
 *
 * PageTransition 内部使用 AnimatePresence + usePathname 实现：
 *   1. pathname 变化 → AnimatePresence 检测到旧子树的 key 改变
 *   2. 旧子树执行 exit 动画（黑色遮罩覆盖 + 内容上滑消失）
 *   3. 新子树挂载：遮罩层从底部向上擦除 + 内容 scale-blur 进入
 *
 * 模式：mode="wait" 确保退出动画完成后才挂载新页面。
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
