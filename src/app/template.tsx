'use client';

/**
 * App Router 路由级 template — 包裹整个路由树
 *
 * 与 layout.tsx 不同，template.tsx 在每次导航时都会重新挂载，
 * 这是 Next.js App Router 提供的用于路由过渡效果的官方机制。
 *
 * 此处通过 AnimatePresence + PageTransition 实现：
 *   1. pathname 变化 → AnimatePresence 检测到旧子树的 key 改变
 *   2. 旧子树执行 exit 动画（opacity/scale/blur 退出）
 *   3. 新子树挂载并执行 enter 动画（opacity/scale/blur 进入）
 *
 * 模式：mode="wait" 确保退出动画完成后才挂载新页面，避免叠加卡顿。
 *
 * 参考：https://motion.dev/docs/animate-presence
 */
import { AnimatePresence } from 'motion/react';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { PageTransition } from '@/components/page-transition';

interface TemplateProps {
  children: ReactNode;
}

export default function Template({ children }: TemplateProps) {
  const pathname = usePathname();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <PageTransition key={pathname}>{children}</PageTransition>
    </AnimatePresence>
  );
}
