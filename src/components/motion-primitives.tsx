'use client';

/**
 * 通用动画原语 — 供子页面复用
 *
 * 设计参考：明日方舟 ak.hypergryph.com 的章节标题/段落交错揭示
 *
 * 提供：
 *   - <StaggerContainer>  交错容器，控制子项 stagger 时序
 *   - <RevealItem>        通用揭示项（opacity + y + blur）
 *   - <RevealTitle>       标题专用（更大 scale + blur，影院级焦点拉近）
 *   - <WipeLine>          横向擦除线（琥珀色细线）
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

/** 交错容器 — 子项 stagger 0.08s, delay 0.1s */
export const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

/** 通用揭示项 — opacity + y + blur */
export const revealItemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 16,
    filter: 'blur(6px)',
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.7, ease: EASE },
  },
};

/** 大标题专用 — 更大 scale blur 焦点拉近 */
export const revealTitleVariants: Variants = {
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
    transition: { duration: 1.1, ease: EASE },
  },
};

/** 横向擦除变体 — scaleX 0→1 */
export const wipeLineVariants: Variants = {
  hidden: {
    scaleX: 0,
    opacity: 0,
  },
  visible: {
    scaleX: 1,
    opacity: 1,
    transition: { duration: 1, ease: EASE },
  },
};

interface StaggerContainerProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** 自定义延迟 */
  delay?: number;
  /** 自定义 stagger */
  stagger?: number;
}

/** 交错容器 */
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

/** 通用揭示项 */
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

/** 大标题专用 — 影院级焦点拉近 */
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

interface WipeLineProps {
  className?: string;
  style?: CSSProperties;
  /** 自定义入场时长 */
  duration?: number;
}

/** 横向擦除线 — 用于琥珀色细线入场 */
export function WipeLine({
  className,
  style,
  duration = 1,
}: WipeLineProps) {
  const variants: Variants = {
    hidden: {
      scaleX: 0,
      opacity: 0,
    },
    visible: {
      scaleX: 1,
      opacity: 1,
      transition: { duration, ease: EASE },
    },
  };
  return (
    <motion.div
      className={className}
      style={{ ...style, transformOrigin: 'left' }}
      variants={variants}
    />
  );
}
