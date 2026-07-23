'use client';

/**
 * @file 通用动画原语 — 供子页面复用
 *
 * 设计参考：明日方舟 ak.hypergryph.com 的章节标题/段落交错揭示
 *
 * 设计原则：
 *   - 统一缓动 cubic-bezier(0.16, 1, 0.3, 1) — 工业感慢出
 *   - StaggerContainer 控制子项 stagger 时序（默认 0.08s 间隔，0.1s 起始延迟）
 *   - RevealItem 通用揭示（opacity + y + blur），RevealTitle 标题专用（更大 scale + blur）
 *
 * 视觉层次：
 *   - RevealTitle 比 RevealItem 更大 blur（12px vs 6px）与 scale（1.015 vs 1），营造影院级焦点拉近
 *
 * 移动端兼容：
 *   - 纯动画原语，无断点差异；duration/blur 通过 props 可自定义以适配不同场景
 *
 * 用法：
 *   <StaggerContainer>
 *     <RevealTitle>大标题</RevealTitle>
 *     <RevealItem>段落</RevealItem>
 *   </StaggerContainer>
 */
import { motion, type Variants } from 'motion/react';
import type { ReactNode, CSSProperties } from 'react';

const EASE = [0.16, 1, 0.3, 1] as const;

interface StaggerContainerProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** 自定义延迟 */
  delay?: number;
  /** 自定义 stagger */
  stagger?: number;
}

/** 交错容器 — 子项 stagger 0.08s, delay 0.1s */
export function StaggerContainer({
  children,
  className,
  style,
  delay = 0.1,
  stagger = 0.08,
}: StaggerContainerProps) {
  const variants: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: stagger,
        delayChildren: delay,
      },
    },
  };
  return (
    <motion.div
      className={className}
      style={style}
      variants={variants}
      initial="hidden"
      animate="visible"
    >
      {children}
    </motion.div>
  );
}

interface RevealItemProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** 自定义入场时长 */
  duration?: number;
  /** 自定义 y 偏移 */
  y?: number;
}

/** 通用揭示项 — opacity + y + blur */
export function RevealItem({
  children,
  className,
  style,
  duration = 0.7,
  y = 16,
}: RevealItemProps) {
  const variants: Variants = {
    hidden: {
      opacity: 0,
      y,
      filter: 'blur(6px)',
    },
    visible: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: { duration, ease: EASE },
    },
  };
  return (
    <motion.div className={className} style={style} variants={variants}>
      {children}
    </motion.div>
  );
}

interface RevealTitleProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** 自定义入场时长 */
  duration?: number;
}

/** 大标题专用 — 影院级焦点拉近（更大 scale + blur） */
export function RevealTitle({
  children,
  className,
  style,
  duration = 1.1,
}: RevealTitleProps) {
  const variants: Variants = {
    hidden: {
      opacity: 0,
      y: 20,
      scale: 1.015,
      filter: 'blur(12px)',
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      filter: 'blur(0px)',
      transition: { duration, ease: EASE },
    },
  };
  return (
    <motion.div className={className} style={style} variants={variants}>
      {children}
    </motion.div>
  );
}
