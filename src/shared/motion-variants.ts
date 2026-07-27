/**
 * @file src/shared/motion-variants.ts — 项目级 Motion Variants 中央库
 *
 * 设计原则：
 *   - 统一所有页面 / 组件的 motion variants 定义，消除参数漂移
 *   - 全部使用 EASE = [0.16, 1, 0.3, 1] 缓动曲线
 *   - 与 motion-primitives.tsx 的 StaggerContainer / RevealItem / RevealTitle 协同
 *
 * 视觉层次：
 *   - heroTitle     影院级焦点拉近（scale 1.02 + blur 14px + y 24 + duration 1.4s）
 *   - heroSubtitle   大字号副标（y 20 + blur 12px + duration 1.1s）
 *   - item          通用揭示项（y 16 + blur 6px + duration 0.7-0.9s）
 *   - cta           CTA 按钮淡入（y 12 + duration 0.6s，无 blur 保持锐利）
 *   - listContainer  列表容器（stagger 0.08s, delay 0.15s）
 *
 * 用法：
 *   import { heroTitleVariants, listContainerVariants } from '@/shared/motion-variants';
 *   <motion.h1 variants={heroTitleVariants} initial="hidden" animate="visible">...</motion.h1>
 *   <motion.ul variants={listContainerVariants} initial="hidden" animate="visible">
 *     <motion.li variants={listItemVariants}>...</motion.li>
 *   </motion.ul>
 */
import type { Variants } from 'motion/react';
import { EASE } from '@/shared/ui-constants';

/** 首页 Hero 大标题 — 影院级焦点拉近
 *
 * 用于：首页 H1、社区 Hero H1 等关键大标题
 * 参数：scale 1.02 → 1, blur 14px → 0, y 24 → 0, duration 1.4s
 */
export const heroTitleVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 24,
    scale: 1.02,
    filter: 'blur(14px)',
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: { duration: 1.4, ease: EASE },
  },
};

/** Hero 副标题 — 比 heroTitle 略小
 *
 * 用于：Hero 副文案、章节大标题
 * 参数：y 20 + blur 12px + duration 1.1s（与 RevealTitle 默认对齐）
 */
export const heroSubtitleVariants: Variants = {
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

/** 通用列表 / 卡片揭示项
 *
 * 用于：列表项、卡片、段落等通用入场
 * 参数：y 16 + scale 0.99 + blur 6px + duration 0.9s
 */
export const listItemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 16,
    scale: 0.99,
    filter: 'blur(6px)',
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: { duration: 0.9, ease: EASE },
  },
};

/** CTA 按钮 — 短促淡入，无 blur 保持锐利
 *
 * 用于：CTA 按钮组、操作按钮
 * 参数：y 12 + duration 0.6s（无 blur，避免按钮文字模糊）
 */
export const ctaVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 12,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: EASE },
  },
};

/** 交错容器 — 列表 / 卡片组的父容器
 *
 * 用于：包裹 listItemVariants 子项
 * 参数：stagger 0.08s, delay 0.15s
 */
export const listContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.15,
    },
  },
};

/** 淡入淡出 — 最简变体
 *
 * 用于：纯透明度过渡场景（如遮罩、占位）
 * 参数：duration 0.4s
 */
export const fadeInVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.4, ease: EASE },
  },
};
