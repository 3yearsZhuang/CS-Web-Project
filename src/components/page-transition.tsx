'use client';

/**
 * 路由级页面切换动画
 *
 * 设计参考：明日方舟官网 ak.hypergryph.com
 *   - 进入：opacity 0→1 + y 12px→0 + 微弱 scale 0.995→1 + blur 6px→0
 *   - 退出：opacity 1→0 + y 0→-8px（轻微上滑）
 *   - 时长 0.6s，缓动 cubic-bezier(0.16, 1, 0.3, 1) — 工业感慢出
 *
 * 通过 App Router 的 template.tsx 包裹整个路由树，template 在每次导航时重新挂载，
 * 触发 AnimatePresence 的 exit 进入动画。
 *
 * 注意：template.tsx 仅在客户端路由切换时重新挂载，首次加载 SSR 时也会执行一次进入动画。
 */
import { motion, type Transition } from 'motion/react';
import type { ReactNode } from 'react';

const EASE = [0.16, 1, 0.3, 1] as const;

const ENTER_TRANSITION: Transition = {
  duration: 0.6,
  ease: EASE,
};

const EXIT_TRANSITION: Transition = {
  duration: 0.3,
  ease: EASE,
};

const MOTION_VARIANTS = {
  initial: {
    opacity: 0,
    y: 12,
    scale: 0.995,
    filter: 'blur(6px)',
  },
  enter: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: ENTER_TRANSITION,
  },
  exit: {
    opacity: 0,
    y: -8,
    scale: 1,
    filter: 'blur(4px)',
    transition: EXIT_TRANSITION,
  },
} as const;

interface PageTransitionProps {
  children: ReactNode;
}

/** 路由切换动画容器 — 在 template.tsx 中包裹 children */
export function PageTransition({ children }: PageTransitionProps) {
  return (
    <motion.div
      variants={MOTION_VARIANTS}
      initial="initial"
      animate="enter"
      exit="exit"
      // 关闭 will-change 长期占用，避免移动端卡顿
      style={{ willChange: 'transform, opacity, filter' }}
    >
      {children}
    </motion.div>
  );
}
