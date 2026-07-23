/**
 * @file 加入我们页（/join）— 编辑式步骤叙事
 *
 * 设计参考：
 * - 明日方舟 ak.hypergryph.com 的工业终端质感（// 分隔、扫描线、影院级揭示）
 * - DeepSeek 的深邃感
 * - Trae.cn 的数字章节标记 [00]
 *
 * 设计原则：
 *   - 极简编辑式 — 数字章节标记 + 12 栏栅格 + 工业双斜杠
 *   - 步骤叙事 — 摒弃 emoji 图标，改用大号数字 + 元数据标记
 *   - 影院级动效 — StaggerContainer / RevealTitle / RevealItem 交错揭示
 *
 * 视觉层次：
 *   [01] — Join         →  Hero（准备好 开始 了吗？）
 *   ─────────────────────────────────────────
 *   [02] — Expectation  →  我们期待 怎样的你。（4 条长文式要求）
 *   [03] — Process      →  四步完成 报名。
 *                          01 注册 → 02 报名表 → 03 线上交流 → 04 正式加入
 *   [04] — Apply        →  CTA「注册并报名 →」「查看招新活动 →」
 *
 * 移动端兼容：
 *   - clamp 字号自适应（步骤数字最大 140px）
 *   - 12 栏栅格在小屏塌缩为单列（数字 / 标题 / 详情垂直堆叠）
 *   - CTA 在移动端垂直堆叠
 */
'use client';

import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import Link from 'next/link';

export default function JoinPage() {
  return (
    <main className="relative pt-16">
      {/* ============ Hero ============ */}
      <section data-section-nav="00|Join" className="relative px-4 sm:px-6 md:px-8 py-20 sm:py-32 min-h-[70vh] flex flex-col justify-center">
        <div className="max-w-[1600px] mx-auto w-full">
          <StaggerContainer>
            <div className="grid grid-cols-12 gap-0">
              <div className="col-span-12 md:col-span-2 mb-6 md:mb-0">
                <div className="section-marker">[ 00 ]</div>
                <div className="meta-mono mt-2">Join</div>
              </div>
              <div className="col-span-12 md:col-span-10">
                <RevealTitle>
                  <h1 className="display-serif text-[clamp(36px,9vw,120px)] text-[var(--foreground)] leading-[1.05] sm:leading-[0.95]">
                    准备好
                    <br />
                    <span className="text-[var(--primary)]">开始</span>
                    了吗？
                  </h1>
                </RevealTitle>
                <RevealItem>
                  <p className="mt-8 sm:mt-12 max-w-2xl text-[var(--muted-foreground)] text-[15px] sm:text-[16px] leading-[1.8]">
                    我们欢迎所有对技术怀有热情的同学。
                    <span className="serif-italic text-[var(--foreground)]">没有门槛，只有好奇心</span>
                    。下面是简单的四步流程。
                  </p>
                </RevealItem>
              </div>
            </div>
          </StaggerContainer>
        </div>
      </section>

      {/* ============ Section 01 — 我们期待什么 ============ */}
      <section data-section-nav="01|我们期待什么" className="px-4 sm:px-6 md:px-8 py-20 sm:py-32 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto">
          <div className="grid grid-cols-12 gap-0 mb-10 sm:mb-16">
            <div className="col-span-12 md:col-span-2 mb-4 md:mb-0">
              <div className="section-marker">[ 01 ]</div>
              <div className="meta-mono mt-2">Expectation</div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)]">
                我们期待<span className="text-[var(--primary)]"> 怎样的你</span>。
              </h2>
            </div>
          </div>

          {/* 长文式要求列表 — 替代卡片 */}
          <div className="border-t border-[var(--border)]">
            {REQUIREMENTS.map((req) => (
              <article
                key={req.num}
                className="grid grid-cols-12 gap-2 sm:gap-4 py-6 sm:py-8 border-b border-[var(--border)] card-minimal"
              >
                <div className="col-span-2 md:col-span-1">
                  <span className="meta-mono text-[var(--primary)]">{req.num}</span>
                </div>
                <div className="col-span-10 md:col-span-4">
                  <h3 className="text-[16px] sm:text-[18px] text-[var(--foreground)] tracking-tight">
                    {req.title}
                  </h3>
                </div>
                <div className="col-span-12 md:col-span-6">
                  <p className="text-[13px] sm:text-[14px] text-[var(--muted-foreground)] leading-[1.7]">
                    {req.desc}
                  </p>
                </div>
                <div className="col-span-12 md:col-span-1 text-right">
                  <span className="meta-mono text-[var(--muted-foreground)]">
                    {req.tag}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ============ Section 02 — 报名流程四步 ============ */}
      <section data-section-nav="02|报名流程" className="px-4 sm:px-6 md:px-8 py-20 sm:py-32 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto">
          <div className="grid grid-cols-12 gap-0 mb-10 sm:mb-16">
            <div className="col-span-12 md:col-span-2 mb-4 md:mb-0">
              <div className="section-marker">[ 02 ]</div>
              <div className="meta-mono mt-2">Process</div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)]">
                四步完成<span className="text-[var(--primary)]"> 报名</span>。
              </h2>
            </div>
          </div>

          {/* 步骤 — 大号数字纵向时间轴 */}
          <div className="border-t border-[var(--border)]">
            {STEPS.map((step) => (
              <article
                key={step.num}
                className="group grid grid-cols-12 gap-4 py-8 sm:py-12 border-b border-[var(--border)] card-minimal"
              >
                <div className="col-span-12 md:col-span-3">
                  <div className="display-serif text-[clamp(64px,12vw,140px)] text-[var(--muted-foreground)] group-hover:text-[var(--primary)] transition-colors leading-none">
                    {step.num}
                  </div>
                </div>
                <div className="col-span-12 md:col-span-4">
                  <span className="meta-mono text-[var(--primary)] mb-3 block">{step.duration}</span>
                  <h3 className="display-serif text-[clamp(22px,3vw,28px)] text-[var(--foreground)] mb-3">
                    {step.title}
                  </h3>
                  <p className="text-[14px] text-[var(--muted-foreground)] leading-[1.7] max-w-md">
                    {step.desc}
                  </p>
                </div>
                <div className="col-span-12 md:col-span-4 md:col-start-9 mt-4 md:mt-0">
                  <div className="meta-mono mb-4 text-[var(--muted-foreground)]">Details</div>
                  <ul className="space-y-2">
                    {step.details.map((d) => (
                      <li
                        key={d}
                        className="text-[13px] font-mono text-[var(--foreground)] border-b border-[var(--border)] py-2 flex items-center gap-3"
                      >
                        <span className="text-[var(--primary)]">·</span>
                        {d}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="hidden md:block md:col-span-1 text-right">
                  <span className="text-[var(--muted-foreground)] group-hover:text-[var(--primary)] group-hover:translate-x-1 inline-block transition-all">
                    →
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ============ CTA ============ */}
      <section data-section-nav="03|立即报名" className="px-4 sm:px-6 md:px-8 py-20 sm:py-32 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto">
          <div className="grid grid-cols-12 gap-0">
            <div className="col-span-12 md:col-span-2 mb-4 md:mb-0">
              <div className="section-marker">[ 03 ]</div>
              <div className="meta-mono mt-2">Apply</div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <h2 className="display-serif text-[clamp(36px,8vw,96px)] text-[var(--foreground)] leading-[1.05] sm:leading-[0.95]">
                现在
                <span className="text-[var(--primary)]"> 就开始</span>
                。
              </h2>
              <p className="mt-8 max-w-xl text-[var(--muted-foreground)] text-[14px] sm:text-[15px] leading-[1.8]">
                报名通道全年开放。注册账号后即可填写报名表，
                我们会在 3 个工作日内联系你。
              </p>
              <div className="mt-8 sm:mt-12 flex flex-col sm:flex-row gap-4">
                <Link
                  href="/login"
                  className="btn-glow inline-flex items-center justify-between sm:justify-start gap-4 px-6 sm:px-8 py-4 sm:py-5 bg-[var(--primary)] text-[var(--background)] text-[13px] sm:text-[14px] font-mono uppercase tracking-wider hover:bg-[#e0b585] transition-colors"
                >
                  <span>注册并报名</span>
                  <span>→</span>
                </Link>
                <Link
                  href="/events"
                  className="inline-flex items-center justify-between sm:justify-start gap-4 px-6 sm:px-8 py-4 sm:py-5 border border-[var(--border)] text-[var(--foreground)] text-[13px] sm:text-[14px] font-mono uppercase tracking-wider hover:border-[var(--primary)] hover:text-[var(--primary)] transition-all"
                >
                  <span>查看招新活动</span>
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

const REQUIREMENTS = [
  {
    num: '01',
    title: '对技术的真诚热情',
    desc: '不需要你已经是高手，但需要你真的喜欢写代码、研究原理、解决问题。',
    tag: 'Passion',
  },
  {
    num: '02',
    title: '主动学习与持续投入',
    desc: '协会不是培训班，我们期待你主动提出问题、寻找答案，并长期投入。',
    tag: 'Self-Driven',
  },
  {
    num: '03',
    title: '协作精神与开放心态',
    desc: '愿意与他人分享、合作、互相 review 代码，接受不同观点的碰撞。',
    tag: 'Collaborative',
  },
  {
    num: '04',
    title: '不限专业年级',
    desc: '无论你是计算机、电子、机械、设计、文科或理科，都欢迎加入。',
    tag: 'Inclusive',
  },
];

const STEPS = [
  {
    num: '01',
    title: '注册账号',
    duration: '5 min',
    desc: '在协会官网注册一个账号，验证邮箱后即可登录。',
    details: ['Email 验证', '设置密码', '完善基本信息'],
  },
  {
    num: '02',
    title: '填写报名表',
    duration: '15 min',
    desc: '填写简单的报名表，包括你的兴趣方向、技术背景与想加入的理由。',
    details: ['兴趣方向选择', '技术背景自评', '个人陈述'],
  },
  {
    num: '03',
    title: '线上交流',
    duration: '20 min',
    desc: '与各组负责人进行简短的线上交流，互相了解，看是否契合。',
    details: ['Zoom / 腾讯会议', '20 分钟一对一', '无技术考核'],
  },
  {
    num: '04',
    title: '正式加入',
    duration: '1 day',
    desc: '通过后即可加入协会，参与各组活动、项目与周会。',
    details: ['加入协会实验室', '认识组内伙伴'],
  },
];
