/**
 * @file 加入我们页（/join）— Tab 分模块展示
 *
 * 设计原则：
 *   - 极简编辑式 — 数字章节标记 + 12 栏栅格 + 工业双斜杠
 *   - Tab 分模块 — 左侧竖向导航 + 右侧内容区，与 /events 一致
 *   - 影院级动效 — StaggerContainer / RevealTitle / RevealItem 交错揭示
 *
 * 视觉层次：
 *   [00] — Join         →  Hero（准备好 开始 了吗？）
 *   ─────────────────────────────────────────
 *   [01] — Expectation  →  Tab：我们期待怎样的你（4 条长文式要求）
 *   [02] — Process      →  Tab：四步完成报名（大号数字时间轴）
 *   [03] — Apply        →  Tab：CTA「注册并报名 →」「查看招新活动 →」
 *
 * 移动端兼容：
 *   - clamp 字号自适应（步骤数字最大 140px）
 *   - 小屏 Tab 横向排列可滚动
 *   - 12 栏栅格在小屏塌缩为单列（数字 / 标题 / 详情垂直堆叠）
 *   - CTA 在移动端垂直堆叠
 */
'use client';

import { useState } from 'react';
import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import { PageHeaderBackground } from '@/components/page-header-background';
import Link from 'next/link';

type JoinTab = 'expectation' | 'process' | 'apply';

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

export default function JoinPage() {
  const [activeTab, setActiveTab] = useState<JoinTab>('expectation');

  return (
    <main className="relative pt-16">
      {/* ============ Hero ============ */}
      <section data-section-nav="00|Join" className="relative px-4 sm:px-6 md:px-8 py-20 sm:py-32 min-h-[70vh] flex flex-col justify-center overflow-hidden">
        <PageHeaderBackground pageKey="join" />
        <div className="relative z-10 max-w-[1600px] mx-auto w-full">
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

      {/* ============ Tab 合并区 ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-16 sm:py-24 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto w-full">
          <div className="grid grid-cols-12 gap-0">
            {/* 左侧 Tab 导航 */}
            <div className="col-span-12 md:col-span-2 mb-10 md:mb-0">
              <div className="flex md:flex-col gap-4 md:gap-5 overflow-x-auto md:overflow-visible">
                <button
                  type="button"
                  onClick={() => setActiveTab('expectation')}
                  className={`focus-amber text-left transition-opacity shrink-0 ${
                    activeTab === 'expectation' ? 'opacity-100' : 'opacity-40 hover:opacity-70'
                  }`}
                >
                  <div className="section-marker">[ 01 ]</div>
                  <div className="meta-mono mt-2">Expectation</div>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('process')}
                  className={`focus-amber text-left transition-opacity shrink-0 ${
                    activeTab === 'process' ? 'opacity-100' : 'opacity-40 hover:opacity-70'
                  }`}
                >
                  <div className="section-marker">[ 02 ]</div>
                  <div className="meta-mono mt-2">Process</div>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('apply')}
                  className={`focus-amber text-left transition-opacity shrink-0 ${
                    activeTab === 'apply' ? 'opacity-100' : 'opacity-40 hover:opacity-70'
                  }`}
                >
                  <div className="section-marker">[ 03 ]</div>
                  <div className="meta-mono mt-2">Apply</div>
                </button>
              </div>
            </div>

            {/* 右侧内容区 */}
            <div className="col-span-12 md:col-span-10">
              {/* Tab 01 — Expectation 我们期待什么 */}
              {activeTab === 'expectation' && (
                <div>
                  <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                    我们期待<span className="text-[var(--primary)]"> 怎样的你</span>。
                  </h2>

                  {/* 长文式要求列表 */}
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
              )}

              {/* Tab 02 — Process 报名流程四步（设计对齐 /events 的 timeline） */}
              {activeTab === 'process' && (
                <div>
                  <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                    四步完成<span className="text-[var(--primary)]"> 报名</span>。
                  </h2>

                  {/* 时间轴 — 左侧大号编号 + 中间时长 + 右侧详情 */}
                  <div className="border-t border-[var(--border)]">
                    {STEPS.map((step, idx) => (
                      <article
                        key={step.num}
                        className="group grid grid-cols-12 gap-4 py-8 sm:py-12 border-b border-[var(--border)] card-minimal"
                      >
                        {/* 大号编号 — 衬线展示 */}
                        <div className="col-span-12 md:col-span-3">
                          <div className="display-serif text-[clamp(40px,7vw,80px)] text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors leading-none mb-2">
                            {step.num}
                          </div>
                          <div className="meta-mono text-[var(--muted-foreground)]">
                            Step {idx + 1} / {STEPS.length}
                          </div>
                        </div>

                        {/* 时长 — 垂直分隔 */}
                        <div className="col-span-12 md:col-span-2 md:border-l md:border-r md:border-[var(--border)] md:pl-6 pb-4 md:pb-0 border-b md:border-b-0 border-[var(--border)]">
                          <div className="meta-mono mb-2">Duration</div>
                          <div className="text-[13px] font-mono text-[var(--primary)]">
                            {step.duration}
                          </div>
                        </div>

                        {/* 描述 + 详情 */}
                        <div className="col-span-12 md:col-span-6">
                          <h3 className="display-serif text-[clamp(22px,3vw,28px)] text-[var(--foreground)] mb-3">
                            {step.title}
                          </h3>
                          <p className="text-[14px] text-[var(--muted-foreground)] leading-[1.7] max-w-xl">
                            {step.desc}
                          </p>
                          {step.details.length > 0 && (
                            <div className="mt-4 flex flex-wrap gap-2">
                              {step.details.map((d) => (
                                <span key={d} className="tag-badge">
                                  {d}
                                </span>
                              ))}
                            </div>
                          )}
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
              )}

              {/* Tab 03 — Apply CTA */}
              {activeTab === 'apply' && (
                <div>
                  <h2 className="display-serif text-[clamp(36px,8vw,96px)] text-[var(--foreground)] leading-[1.05] sm:leading-[0.95] mb-10 sm:mb-16">
                    现在
                    <span className="text-[var(--primary)]"> 就开始</span>
                    。
                  </h2>
                  <div className="border-t border-[var(--border)] pt-10 sm:pt-16">
                    <p className="text-[14px] sm:text-[15px] text-[var(--muted-foreground)] leading-[1.8] max-w-xl mb-8">
                      报名通道全年开放。注册账号后即可填写报名表，
                      我们会在 3 个工作日内联系你。
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4">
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
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
