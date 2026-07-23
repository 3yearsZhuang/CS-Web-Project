import type { ReactNode } from 'react';

/**
 * @file App Router 路由级 template — 直通透传
 *
 * PageTransition 已移至 layout.tsx（持久化，不在导航时重挂载），
 * 避免路由切换时动画状态重置导致卡死。
 */
interface TemplateProps {
  children: ReactNode;
}

export default function Template({ children }: TemplateProps) {
  return <>{children}</>;
}
