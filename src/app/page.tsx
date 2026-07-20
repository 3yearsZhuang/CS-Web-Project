/**
 * @file 首页（/）— 编辑式技术极简 + 粒子莫比乌斯环
 *
 * 设计参考：
 * - DeepSeek 的「探索未至之境」深邃感
 * - Trae.cn 的数字章节标记 [00][01][02]
 * - 明日方舟 ak.hypergryph.com 的工业终端质感（// 分隔、扫描线、影院级揭示）
 * - logo 粉蓝渐变色调的粒子莫比乌斯环作为标志性视觉元素
 *
 * 摒弃套路：三发光球、居中布局、fade-up 序列、标题斜体
 * 核心元素：
 *   - 12 栏栅格背景发丝线
 *   - 数字章节标记 [00] + 工业双斜杠 // 分隔
 *   - Fraunces + Noto Serif SC 中英衬线大字（标题不使用斜体）
 *   - 非对称版式：标题左对齐 + 元数据右上
 *   - 粒子莫比乌斯环（静止 + 鼠标靠近粒子自动散开）
 *   - 单一琥珀金强调 + logo 粉蓝装饰
 *   - 影院级入场动画（motion 交错揭示 + scale-blur-focus）
 *
 * 移动端兼容：
 *   - clamp 字号自适应
 *   - 移动端莫比乌斯环居中显示在 Hero 上方（不遮挡文字）
 *   - 触摸交互触发排斥
 *   - 栅格在小屏自动塌缩为单列
 */
'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { MobiusRing } from '@/components/MobiusRing';

/** 影院级缓动 — 工业感慢出 */
const EASE = [0.16, 1, 0.3, 1] as const;

/** 交错入场动画容器 */
const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.15,
    },
  },
} as const;

/** 子元素入场 — opacity + y + 微弱 scale + blur */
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

/** 首页组件 */
export default function Home() {
  return (
    <main className="relative">
      {/* ============ 顶部数字章节标记 + 元数据 ============ */}
      <div className="fixed top-16 left-0 right-0 z-10 pointer-events-none">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 py-4 flex justify-between items-center text-[var(--muted-foreground)]">
          <span className="section-marker">[ 00 ] — Index</span>
          <span className="ark-divider hidden md:inline-flex">
            Computer Association / Est. 2017
          </span>
        </div>
      </div>

      {/* ============ Hero 区 ============ */}
      <section className="relative min-h-screen flex flex-col justify-between px-4 sm:px-6 md:px-8 pt-28 sm:pt-32 pb-8 md:pb-12 overflow-hidden">
        {/* 12 栏栅格背景发丝线 */}
        <div
          className="absolute inset-0 opacity-50 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.025) 1px, transparent 1px)',
            backgroundSize: 'calc(100% / 12) 100%',
          }}
        />

        {/* 粒子莫比乌斯环
         * 桌面端：右侧偏上，配合文字左对齐
         * 移动端：居中显示在 Hero 上方（半透明叠加），不遮挡 CTA 按钮
         */}
        <motion.div
          className="absolute inset-0 pointer-events-none"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 2, ease: EASE, delay: 0.3 }}
        >
          {/* 移动端：环居中显示在 Hero 顶部 1/3 区域 */}
          <div
            className="md:hidden absolute top-[15%] left-1/2 -translate-x-1/2"
            style={{ width: '90vw', height: '90vw', maxWidth: '400px', maxHeight: '400px' }}
          >
            <MobiusRing
              className="w-full h-full opacity-60"
              particleCount={1000}
              radius={180}
              width={45}
              repelRadius={120}
              repelStrength={50}
            />
          </div>

          {/* 桌面端：环显示在右侧 */}
          <div
            className="hidden md:block absolute top-1/2 right-[-10%] lg:right-[-5%] -translate-y-1/2"
            style={{ width: 'min(60vw, 700px)', height: 'min(60vw, 700px)' }}
          >
            <MobiusRing
              className="w-full h-full"
              particleCount={1800}
              radius={220}
              width={55}
              repelRadius={150}
              repelStrength={60}
            />
          </div>

          {/* 渐变遮罩 — 让环与背景融合
           * 桌面端：从左到右淡出（与文字区融合）
           * 移动端：顶部底部淡出（避免与文字冲突）
           */}
          <div
            className="hidden md:block absolute inset-0"
            style={{
              background:
                'linear-gradient(to right, var(--background) 0%, var(--background) 30%, transparent 70%)',
            }}
          />
          <div
            className="md:hidden absolute inset-0"
            style={{
              background:
                'linear-gradient(to bottom, transparent 0%, var(--background) 60%, var(--background) 100%)',
            }}
          />
        </motion.div>

        {/* 顶部右对齐元数据 */}
        <motion.div
          className="absolute top-28 sm:top-32 right-4 sm:right-6 md:right-8 hidden sm:block z-10"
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

        {/* 主标题区 */}
        <motion.div
          className="relative max-w-[1600px] mx-auto w-full mt-8 sm:mt-24 md:mt-32 z-10"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <div className="grid grid-cols-12 gap-0">
            {/* 左侧标题 — 移动端占 12 栏，桌面端占 9 栏 */}
            <div className="col-span-12 md:col-span-9">
              {/* 小标签 — 工业感 // 分隔 */}
              <motion.div
                className="ark-divider mb-6 sm:mb-8"
                variants={itemVariants}
              >
                A Community of Code, Curiosity &amp; Craft
              </motion.div>

              {/* 大标题 — 影院级 scale-blur-focus 入场 */}
              <motion.h1
                className="ark-corner-bracket inline-block display-serif text-[clamp(40px,11vw,180px)] text-[var(--foreground)] mb-0"
                variants={heroTitleVariants}
              >
                探索<span className="text-[var(--primary)]"> 技术</span>
                <br />
                的无限可能
              </motion.h1>

              {/* 副文案 */}
              <div className="mt-8 sm:mt-12 grid grid-cols-12 gap-4 sm:gap-8 items-start">
                <motion.div
                  className="col-span-12 md:col-span-7"
                  variants={itemVariants}
                >
                  <p className="text-[var(--muted-foreground)] text-[clamp(14px,1.2vw,18px)] leading-[1.7] max-w-xl">
                    我们是校园中最纯粹的技术社区。在这里，代码不只是工具，
                    <span className="text-[var(--foreground)] font-medium">
                      {' '}
                      而是表达创意、解决问题、连接未来的语言。
                    </span>
                  </p>
                </motion.div>

                {/* CTA — 直角按钮 */}
                <motion.div
                  className="col-span-12 md:col-span-5 flex flex-col sm:flex-row md:flex-col gap-3"
                  variants={itemVariants}
                >
                  <Link
                    href="/login"
                    className="btn-glow inline-flex items-center justify-between px-5 sm:px-6 py-3 sm:py-4 bg-[var(--primary)] text-[var(--primary-foreground)] text-[12px] sm:text-[13px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity"
                  >
                    <span>立即加入</span>
                    <span>→</span>
                  </Link>
                  <Link
                    href="/about"
                    className="inline-flex items-center justify-between px-5 sm:px-6 py-3 sm:py-4 border border-[var(--border)] text-[var(--foreground)] text-[12px] sm:text-[13px] font-mono uppercase tracking-wider hover:border-[var(--primary)] hover:text-[var(--primary)] transition-all"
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
            className="mt-16 sm:mt-24 h-[1px] bg-[var(--primary)] origin-left"
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 1.2, ease: EASE, delay: 1 }}
            style={{ width: '40%' }}
          />
        </motion.div>

        {/* 底部元数据栏 */}
        <motion.div
          className="relative max-w-[1600px] mx-auto w-full mt-auto z-10"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: 1.4 }}
        >
          <div className="hairline mb-4 sm:mb-6" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-8 text-[var(--muted-foreground)]">
            <div>
              <div className="meta-mono mb-2">Members</div>
              <div className="display-serif text-2xl sm:text-3xl text-[var(--foreground)]">
                200+
              </div>
            </div>
            <div>
              <div className="meta-mono mb-2">Founded</div>
              <div className="display-serif text-2xl sm:text-3xl text-[var(--foreground)]">
                2017
              </div>
            </div>
            <div>
              <div className="meta-mono mb-2">Directions</div>
              <div className="display-serif text-2xl sm:text-3xl text-[var(--foreground)]">
                06
              </div>
            </div>
            <div>
              <div className="meta-mono mb-2">Location</div>
              <div className="display-serif text-2xl sm:text-3xl text-[var(--foreground)]">
                Campus
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ============ Section 01 — 关于速览 ============ */}
      <section className="relative px-4 sm:px-6 md:px-8 py-20 sm:py-32 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto">
          <div className="grid grid-cols-12 gap-0 mb-10 sm:mb-16">
            <div className="col-span-12 md:col-span-2 mb-4 md:mb-0">
              <div className="section-marker">[ 01 ]</div>
              <div className="meta-mono mt-2">About</div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <h2 className="display-serif text-[clamp(28px,6vw,72px)] text-[var(--foreground)]">
                一群对编程充满<span className="text-[var(--primary)]"> 热情 </span>的人，
                <br />
                聚在一起。
              </h2>
            </div>
          </div>

          {/* 三段编辑式叙事 */}
          <div className="grid grid-cols-12 gap-0 border-t border-[var(--border)]">
            {[
              {
                num: '01',
                title: '技术驱动',
                desc: '以实际项目为核心，在实践中掌握前沿技术栈，从 Web 开发到人工智能，从系统编程到开源贡献。',
                tag: 'Project-First',
              },
              {
                num: '02',
                title: '开放社区',
                desc: '不论专业年级，只要你对技术怀有热情，这里就有你的位置。我们崇尚分享、协作与共同成长。',
                tag: 'Inclusive',
              },
              {
                num: '03',
                title: '成果导向',
                desc: '成员在 ACM/ICPC、蓝桥杯、黑客松等竞赛中屡获佳绩，多个项目在校内外产生实际影响力。',
                tag: 'Outcome-Driven',
              },
            ].map((item) => (
              <div
                key={item.num}
                className="col-span-12 md:col-span-4 p-6 sm:p-8 border-b md:border-b-0 md:border-r border-[var(--border)] card-minimal"
              >
                <div className="flex items-baseline justify-between mb-6 sm:mb-8">
                  <span className="display-serif text-4xl sm:text-5xl text-[var(--primary)]">
                    {item.num}
                  </span>
                  <span className="meta-mono">{item.tag}</span>
                </div>
                <h3 className="text-[18px] sm:text-[20px] font-semibold mb-3 sm:mb-4 tracking-tight text-[var(--foreground)]">
                  {item.title}
                </h3>
                <p className="text-[13px] sm:text-[14px] text-[var(--muted-foreground)] leading-[1.7]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ Section 02 — 技术方向速览 ============ */}
      <section className="relative px-4 sm:px-6 md:px-8 py-20 sm:py-32 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto">
          <div className="grid grid-cols-12 gap-0 mb-10 sm:mb-16">
            <div className="col-span-12 md:col-span-2 mb-4 md:mb-0">
              <div className="section-marker">[ 02 ]</div>
              <div className="meta-mono mt-2">Directions</div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <h2 className="display-serif text-[clamp(28px,6vw,72px)] text-[var(--foreground)]">
                六大<span className="text-[var(--primary)]"> 方向</span>，
                <br />
                覆盖主流技术领域。
              </h2>
            </div>
          </div>

          {/* 数字列表 — 移动端简化为单行 */}
          <div className="border-t border-[var(--border)]">
            {[
              { num: '01', name: 'Web 开发', tag: 'Frontend & Backend', topics: 'React / Next.js / Node.js / RESTful API' },
              { num: '02', name: '算法竞赛', tag: 'ACM / ICPC', topics: '数据结构 / 动态规划 / 图论 / 数学建模' },
              { num: '03', name: '人工智能', tag: 'ML & Deep Learning', topics: '机器学习 / 深度学习 / NLP / 计算机视觉' },
              { num: '04', name: '系统与安全', tag: 'OS & Security', topics: '操作系统 / 网络安全 / 逆向 / CTF' },
              { num: '05', name: '开源贡献', tag: 'Open Source', topics: 'Git / 代码审查 / 社区协作 / 项目维护' },
              { num: '06', name: '创意编程', tag: 'Creative Coding', topics: '游戏开发 / 交互设计 / 生成艺术 / WebGL' },
            ].map((d) => (
              <Link
                key={d.num}
                href="/directions"
                className="group grid grid-cols-12 gap-2 sm:gap-4 p-4 sm:p-6 border-b border-[var(--border)] card-minimal"
              >
                <div className="col-span-2 md:col-span-1">
                  <span className="display-serif text-xl sm:text-2xl text-[var(--muted-foreground)] group-hover:text-[var(--primary)] transition-colors">
                    {d.num}
                  </span>
                </div>
                <div className="col-span-10 md:col-span-3">
                  <div className="text-[15px] sm:text-[18px] text-[var(--foreground)] tracking-tight">
                    {d.name}
                  </div>
                  <span className="md:hidden meta-mono mt-1 block">{d.tag}</span>
                </div>
                <div className="hidden md:block md:col-span-3">
                  <span className="meta-mono">{d.tag}</span>
                </div>
                <div className="col-span-12 md:col-span-4">
                  <span className="text-[12px] sm:text-[13px] text-[var(--muted-foreground)]">
                    {d.topics}
                  </span>
                </div>
                <div className="hidden md:block md:col-span-1 text-right">
                  <span className="text-[var(--muted-foreground)] group-hover:text-[var(--primary)] group-hover:translate-x-1 inline-block transition-all">
                    →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ============ Section 03 — 招新 CTA ============ */}
      <section className="relative px-4 sm:px-6 md:px-8 py-20 sm:py-32 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto">
          <div className="grid grid-cols-12 gap-0">
            <div className="col-span-12 md:col-span-2 mb-4 md:mb-0">
              <div className="section-marker">[ 03 ]</div>
              <div className="meta-mono mt-2">Join</div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <h2 className="display-serif text-[clamp(32px,8vw,96px)] text-[var(--foreground)] leading-[0.95]">
                准备好
                <br />
                <span className="text-[var(--primary)]">开始</span>
                了吗？
              </h2>
              <div className="mt-8 sm:mt-12 flex flex-col sm:flex-row gap-4">
                <Link
                  href="/join"
                  className="btn-glow inline-flex items-center gap-4 px-6 sm:px-8 py-4 sm:py-5 bg-[var(--primary)] text-[var(--primary-foreground)] text-[13px] sm:text-[14px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity justify-center sm:justify-start"
                >
                  <span>在线报名</span>
                  <span>→</span>
                </Link>
                <Link
                  href="/events"
                  className="inline-flex items-center gap-4 px-6 sm:px-8 py-4 sm:py-5 border border-[var(--border)] text-[var(--foreground)] text-[13px] sm:text-[14px] font-mono uppercase tracking-wider hover:border-[var(--primary)] hover:text-[var(--primary)] transition-all justify-center sm:justify-start"
                >
                  <span>查看活动</span>
                  <span>→</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
