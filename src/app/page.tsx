/**
 * @file 首页（/）— 极简编辑式技术风格
 *
 *
 * 设计原则：
 *   - 极简 — 仅保留 Hero 区，去除所有次要 Section 与统计栏
 *   - 单屏沉浸 — 首屏即完整视觉表达，无滚动诱惑
 *   - 工业感 — 12 栏栅格 + 数字章节标记 + // 分隔
 *   - 影院级入场 — motion 交错揭示 + scale-blur-focus 焦点拉近
 *   - 莫比乌斯环作为背景视觉锚点（静止 + 鼠标靠近粒子散开）
 *
 * 视觉层次：
 *   [00] — Index  →  顶部章节标记（固定）
 *   ─────────────────────────────────────────
 *   A Community of Code, Curiosity & Craft  //  小标签
 *   探索 技术 / 的无限可能                    ←  大标题（影院级焦点拉近）
 *   副文案                                     ←  段落揭示
 *   [立即加入 →]  [了解更多 →]               ←  CTA 直角按钮
 *   ─────────────                            ←  琥珀色横向擦除细线
 *
 * 移动端兼容：
 *   - clamp 字号自适应（40px ~ 180px）
 *   - 莫比乌斯环按设备分级显示：<sm 280px, sm-md 480px, md-lg 600px, ≥lg 700px
 *   - 触摸交互触发粒子排斥
 *   - 栅格在小屏自动塌缩为单列
 *   - CTA 在移动端垂直堆叠
 */
'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { MobiusRing } from '@/components/MobiusRing';

/** 影院级缓动 — 工业感慢出 cubic-bezier(0.16, 1, 0.3, 1) */
const EASE = [0.16, 1, 0.3, 1] as const;

/** 交错入场容器 — 子项 stagger 0.08s, delay 0.15s */
const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.15,
    },
  },
} as const;

/** 通用子项入场 — opacity + y + 微弱 scale + blur */
const itemVariants = {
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
} as const;

/** 大标题专用 — 更慢、更大 scale blur，影院级焦点拉近 */
const heroTitleVariants = {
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
} as const;

/** 首页组件 — 极简单屏 Hero */
export default function Home() {
  return (
    <main className="relative">
      {/* ============ 顶部数字章节标记 + 元数据（固定） ============ */}
      <div className="fixed top-16 left-0 right-0 z-10 pointer-events-none">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 py-4 flex justify-between items-center text-[var(--muted-foreground)]">
          <span className="section-marker">[ 00 ] — Index</span>
          {/* ark-divider 的 display:inline-flex 会覆盖 Tailwind hidden，用外层包裹控制显隐 */}
          <div className="hidden md:block">
            <span className="ark-divider">
              Computer Association / Est. 2017
            </span>
          </div>
        </div>
      </div>

      {/* ============ Hero 区 — 单屏沉浸 ============ */}
      <section className="relative min-h-screen flex flex-col justify-center px-4 sm:px-6 md:px-8 pt-28 sm:pt-32 pb-16 sm:pb-20 overflow-hidden">
        {/* 12 栏栅格背景发丝线 — 极淡背景纹理 */}
        <div
          className="absolute inset-0 opacity-50 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.025) 1px, transparent 1px)',
            backgroundSize: 'calc(100% / 12) 100%',
          }}
        />

        {/* 粒子莫比乌斯环 — 静态显示（无呼吸动画）
         * 不同设备差异化尺寸：
         *   - 小手机 (<sm)         : 70vw ≤ 280px   紧凑、不遮挡标题
         *   - 大手机/平板 (sm~md)  : 80vw ≤ 480px   适中显示
         *   - 桌面 (md~lg)         : 55vw ≤ 600px   右侧大尺寸
         *   - 大屏 (≥lg)           : 700px 固定     视觉占位
         *
         * 堆叠策略：父容器 z-auto（视觉下层，标题 z-10 可读），pointer-events-none 不拦截。
         * 点击穿透由下方主标题区 motion.div 的 pointer-events-none 配合实现，
         * 仅 CTA 按钮通过 pointer-events-auto 恢复可点击。MobiusRing 组件自身
         * pointer-events-auto 接收环上的点击事件。 */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          {/* 移动端：小尺寸紧凑显示在 Hero 上方偏上 */}
          <div
            className="sm:hidden absolute top-[8%] left-1/2 -translate-x-1/2"
            style={{ width: '75vw', height: '75vw', maxWidth: '320px', maxHeight: '320px' }}
          >
            <MobiusRing
              className="w-full h-full opacity-60"
              particleCount={800}
              radius={130}
              width={36}
              repelRadius={100}
              repelStrength={40}
            />
          </div>

          {/* 大手机/平板：中等尺寸 */}
          <div
            className="hidden sm:block md:hidden absolute top-[12%] left-1/2 -translate-x-1/2"
            style={{ width: '80vw', height: '80vw', maxWidth: '480px', maxHeight: '480px' }}
          >
            <MobiusRing
              className="w-full h-full opacity-65"
              particleCount={1400}
              radius={180}
              width={45}
              repelRadius={130}
              repelStrength={55}
            />
          </div>

          {/* 桌面端：中等大尺寸环，右侧显示 */}
          <div
            className="hidden md:block lg:hidden absolute top-1/2 right-[-8%] -translate-y-1/2"
            style={{ width: '55vw', height: '55vw', maxWidth: '600px', maxHeight: '600px' }}
          >
            <MobiusRing
              className="w-full h-full"
              particleCount={1600}
              radius={200}
              width={50}
              repelRadius={140}
              repelStrength={58}
            />
          </div>

          {/* 大屏（≥lg）：最大尺寸，作为标志性视觉元素 */}
          <div
            className="hidden lg:block absolute top-1/2 right-[-5%] xl:right-[0%] -translate-y-1/2"
            style={{ width: '700px', height: '700px' }}
          >
            <MobiusRing
              className="w-full h-full"
              particleCount={2000}
              radius={240}
              width={58}
              repelRadius={160}
              repelStrength={65}
            />
          </div>

          {/* 渐变遮罩 — 让环与背景融合
           * 桌面端：从左到右淡出（与文字区融合）
           * 移动端：顶部底部淡出（避免与文字冲突）
           * pointer-events-none 确保不阻挡莫比乌斯环点击
           */}
          <div
            className="hidden md:block absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(to right, var(--background) 0%, var(--background) 30%, transparent 70%)',
            }}
          />
          <div
            className="md:hidden absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(to bottom, transparent 0%, var(--background) 60%, var(--background) 100%)',
            }}
          />
        </div>

        {/* 顶部右对齐元数据 — 季节 + 招新状态
         * pointer-events-none: 纯展示元素，不拦截莫比乌斯环点击 */}
        <motion.div
          className="absolute top-28 sm:top-32 right-4 sm:right-6 md:right-8 hidden sm:block z-10 pointer-events-none"
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.6 }}
        >
          <div className="meta-mono mb-2">2026 / Autumn</div>
          <div className="meta-mono text-[var(--primary)] flex items-center gap-2">
            <span className="ark-status-dot" />
            <span>Recruiting</span>
          </div>
        </motion.div>

        {/* 主标题区 — 交错入场
         * pointer-events-none: 让点击穿透到下层莫比乌斯环（z-auto），使环可点击
         * CTA 按钮单独 pointer-events-auto 恢复可点击 */}
        <motion.div
          className="relative max-w-[1600px] mx-auto w-full z-10 pointer-events-none"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <div className="grid grid-cols-12 gap-0">
            {/* 左侧标题 — 移动端占 12 栏，桌面端占 9 栏 */}
            <div className="col-span-12 md:col-span-9">
              {/* 小标签 — 工业感 // 分隔 */}
              <motion.div
                className="ark-divider mb-6 sm:mb-8 md:mb-10"
                variants={itemVariants}
              >
                A Community of Code, Curiosity &amp; Craft
              </motion.div>

              {/* 大标题 — 影院级 scale-blur-focus 入场 */}
              <motion.h1
                className="ark-corner-bracket inline-block display-serif text-[clamp(38px,10vw,180px)] text-[var(--foreground)] mb-0 leading-[1.05] tracking-tight"
                variants={heroTitleVariants}
              >
                探索<span className="text-[var(--primary)]">技术</span>
                <br />
                的无限可能
              </motion.h1>

              {/* 副文案 + CTA — 更大间距，层次分明 */}
              <div className="mt-8 sm:mt-12 md:mt-16 grid grid-cols-12 gap-6 sm:gap-8 items-start">
                <motion.div
                  className="col-span-12 md:col-span-6"
                  variants={itemVariants}
                >
                  <p className="text-[var(--muted-foreground)] text-[clamp(14px,1.2vw,17px)] leading-[1.8] max-w-xl">
                    我们是校园中最纯粹的技术社区。在这里，代码不只是工具，
                    <span className="text-[var(--foreground)] font-medium">
                      {' '}
                      而是表达创意、解决问题、连接未来的语言。
                    </span>
                  </p>
                </motion.div>

                {/* CTA — 直角按钮，移动端水平排列
                 * pointer-events-auto: 父级 motion.div 是 pointer-events-none 让点击穿透到环，
                 *                       按钮需要单独恢复可点击 */}
                <motion.div
                  className="col-span-12 md:col-span-6 flex flex-row md:flex-col gap-3"
                  variants={itemVariants}
                >
                  <Link
                    href="/login"
                    className="btn-glow pointer-events-auto inline-flex items-center justify-between px-6 sm:px-8 py-3.5 sm:py-4 bg-[var(--primary)] text-[var(--primary-foreground)] text-[12px] sm:text-[13px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity flex-1 md:flex-none md:max-w-[260px]"
                  >
                    <span>立即加入</span>
                    <span>→</span>
                  </Link>
                  <Link
                    href="/about"
                    className="pointer-events-auto inline-flex items-center justify-between px-6 sm:px-8 py-3.5 sm:py-4 border border-[var(--border)] text-[var(--foreground)] text-[12px] sm:text-[13px] font-mono uppercase tracking-wider hover:border-[var(--primary)] hover:text-[var(--primary)] transition-all flex-1 md:flex-none md:max-w-[260px]"
                  >
                    <span>了解更多</span>
                    <span>→</span>
                  </Link>
                </motion.div>
              </div>
            </div>

            {/* 右侧占位 — 桌面端 3 栏留白（莫比乌斯环可见区域） */}
            <div className="hidden md:block md:col-span-3" />
          </div>

          {/* 单条琥珀色细线 — 工业感横向擦除 */}
          <motion.div
            className="mt-12 sm:mt-16 md:mt-24 h-[1px] bg-[var(--primary)] origin-left"
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 1.2, ease: EASE, delay: 1 }}
            style={{ width: '40%' }}
          />
        </motion.div>
      </section>
    </main>
  );
}
