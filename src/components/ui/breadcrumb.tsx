'use client';

/**
 * 面包屑组件 — shadcn/ui 风格 + 明日方舟风格交错揭示动画
 *
 * 设计参考：明日方舟 ak.hypergryph.com 的「逐项展开」入场
 *
 * 动画策略：
 *   - BreadcrumbList 作为 motion 容器，子项 stagger 0.05s, delay 0.2s
 *   - 每个 BreadcrumbItem 入场：opacity 0→1 + y 8→0 + filter blur(4px→0)
 *   - 分隔符 ChevronRight 额外旋转入场：rotate -90deg → 0
 *
 * 用法：
 *   <Breadcrumb>
 *     <BreadcrumbList>
 *       <BreadcrumbItem><BreadcrumbLink href="/">首页</BreadcrumbLink></BreadcrumbItem>
 *       <BreadcrumbSeparator />
 *       <BreadcrumbItem><BreadcrumbPage>关于</BreadcrumbPage></BreadcrumbItem>
 *     </BreadcrumbList>
 *   </Breadcrumb>
 */
import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { ChevronRight, MoreHorizontal } from 'lucide-react';
import { motion, type Variants } from 'motion/react';

import { cn } from '@/lib/utils';

/** 缓动 — 工业感慢出 */
const EASE = [0.16, 1, 0.3, 1] as const;

/** 容器变体 — 控制 stagger 时序 */
const listVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.2,
    },
  },
};

/** 子项变体 — opacity + y + blur */
const itemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 8,
    filter: 'blur(4px)',
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.5, ease: EASE },
  },
};

/** 分隔符变体 — opacity + 旋转入场 */
const separatorVariants: Variants = {
  hidden: {
    opacity: 0,
    rotate: -90,
    scale: 0.5,
  },
  visible: {
    opacity: 1,
    rotate: 0,
    scale: 1,
    transition: { duration: 0.4, ease: EASE },
  },
};

function Breadcrumb({ ...props }: React.ComponentProps<'nav'>) {
  return <nav aria-label="breadcrumb" data-slot="breadcrumb" {...props} />;
}

function BreadcrumbList({ className, ...props }: React.ComponentProps<'ol'>) {
  return (
    <motion.ol
      data-slot="breadcrumb-list"
      className={cn(
        'text-muted-foreground flex flex-wrap items-center gap-1.5 text-sm break-words sm:gap-2.5',
        className,
      )}
      variants={listVariants}
      initial="hidden"
      animate="visible"
      {...(props as React.ComponentProps<typeof motion.ol>)}
    />
  );
}

function BreadcrumbItem({ className, ...props }: React.ComponentProps<'li'>) {
  return (
    <motion.li
      data-slot="breadcrumb-item"
      className={cn('inline-flex items-center gap-1.5', className)}
      variants={itemVariants}
      {...(props as React.ComponentProps<typeof motion.li>)}
    />
  );
}

function BreadcrumbLink({
  asChild,
  className,
  ...props
}: React.ComponentProps<'a'> & {
  asChild?: boolean;
}) {
  const Comp = asChild ? Slot : 'a';

  return (
    <Comp
      data-slot="breadcrumb-link"
      className={cn('hover:text-foreground transition-colors', className)}
      {...props}
    />
  );
}

function BreadcrumbPage({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="breadcrumb-page"
      role="link"
      aria-disabled="true"
      aria-current="page"
      className={cn('text-foreground font-normal', className)}
      {...props}
    />
  );
}

function BreadcrumbSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<'li'>) {
  return (
    <motion.li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn('[&>svg]:size-3.5', className)}
      variants={separatorVariants}
      {...(props as React.ComponentProps<typeof motion.li>)}
    >
      {children ?? <ChevronRight />}
    </motion.li>
  );
}

function BreadcrumbEllipsis({
  className,
  ...props
}: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="breadcrumb-ellipsis"
      role="presentation"
      aria-hidden="true"
      className={cn('flex size-9 items-center justify-center', className)}
      {...props}
    >
      <MoreHorizontal className="size-4" />
      <span className="sr-only">More</span>
    </span>
  );
}

export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
};
