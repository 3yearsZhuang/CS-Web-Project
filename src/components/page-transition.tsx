'use client';

/**
 * @file 路由级页面切换动画 — 明日方舟风格全屏过渡
 *
 * 设计参考：https://ak.hypergryph.com/#world
 *
 * 设计原则：
 *   - 黑色遮罩层覆盖全屏，从底部向上 clip-path 擦除，营造「拉幕式」入场
 *   - 内容层进入：opacity + y + scale + blur；退出：快速上滑淡出
 *   - mode="wait" 确保退出动画完成后才挂载新页面
 *
 * 视觉层次：
 *   - 遮罩层 z-[60] pointer-events-none，不阻断交互
 *   - 缓动 cubic-bezier(0.16, 1, 0.3, 1) — 工业感慢出
 *
 * 移动端兼容：
 *   - 全屏遮罩 + clip-path 在所有断点行为一致，无差异化处理
 *
 * 时长：
 *   - 遮罩擦除 0.8s（慢出） / 内容进入 0.7s / 内容退出 0.25s（快速消失）
 */
import { motion, AnimatePresence, type Transition } from 'motion/react';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

const EASE = [0.16, 1, 0.3, 1] as const;
const EASE_OUT_QUART = [0.25, 1, 0.5, 1] as const;

const CURTAIN_TRANSITION: Transition = {
  duration: 0.8,
  ease: EASE,
};

const ENTER_TRANSITION: Transition = {
  duration: 0.7,
  ease: EASE,
};

const EXIT_TRANSITION: Transition = {
  duration: 0.25,
  ease: EASE_OUT_QUART,
};

/** 遮罩层变体 — 从底部 100% clip 到 0% */
const curtainVariants = {
  enter: {
    clipPath: 'inset(0 0 0 0)',
  },
  exit: {
    clipPath: 'inset(0 0 100% 0)',
    transition: CURTAIN_TRANSITION,
  },
};

/** 内容层变体 */
const contentVariants = {
  initial: {
    opacity: 0,
    y: 16,
    scale: 0.99,
    filter: 'blur(8px)',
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
    y: -12,
    scale: 1,
    filter: 'blur(4px)',
    transition: EXIT_TRANSITION,
  },
} as const;

interface PageTransitionProps {
  children: ReactNode;
}

/**
 * 路由切换动画容器 — 在 template.tsx 中包裹 children
 *
 * 每次路由变化时：
 *   1. 旧内容执行 exit（上滑 + blur + opacity 淡出，0.25s）
 *   2. 新页面挂载，黑色遮罩层覆盖全屏（瞬间）
 *   3. 遮罩层从底部向上 clip-path 擦除（0.8s 慢出）
 *   4. 同时新内容进入（opacity + y + scale + blur，0.7s）
 */
export function PageTransition({ children }: PageTransitionProps) {
  const pathname = usePathname();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        className="relative"
        variants={contentVariants}
        initial="initial"
        animate="enter"
        exit="exit"
        style={{ willChange: 'transform, opacity, filter' }}
      >
        {/* 明日方舟风格遮罩层 — 从底部向上擦除消失 */}
        <motion.div
          className="fixed inset-0 z-[60] pointer-events-none"
          style={{
            backgroundColor: 'var(--background)',
            willChange: 'clip-path',
          }}
          variants={curtainVariants}
          initial="enter"
          animate="exit"
        />
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
