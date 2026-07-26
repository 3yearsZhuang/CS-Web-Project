'use client';

import { useState } from 'react';
import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import { FloatingCapsuleSidebar, type CapsuleTab } from '@/components/floating-capsule-sidebar';
import { PageHeaderBackground } from '@/components/page-header-background';
import { useCollapsingHero } from '@/lib/client/use-collapsing-hero';
import Link from 'next/link';

type AboutTab = 'belief' | 'directions' | 'expectation' | 'process' | 'join';

const BELIEFS = [
  {
    num: '01',
    title: '技术驱动 — 在实践中学习',
    desc: '我们不满足于纸上谈兵。从第一周开始，成员就会接触真实项目：Web 应用、算法竞赛、AI 模型训练、系统工具开发。每个项目都有明确的产出目标，学习在解决问题中发生，而不是在听完理论之后。',
    tag: 'Project-First',
  },
  {
    num: '02',
    title: '开放社区 — 技术属于每个人',
    desc: '不论你的专业、年级、性别或技术基础，只要你对技术怀有热情，这里就有你的位置。我们崇尚分享而非藏私、协作而非竞争、共同成长而非零和博弈。社区的边界由好奇心划定，而非背景。',
    tag: 'Inclusive',
  },
  {
    num: '03',
    title: '成果导向 — 让作品说话',
    desc: '成员在 ACM/ICPC 亚洲区域赛、蓝桥杯、CCF-CSP、各类黑客松中屡获佳绩；多个学生项目在校内外产生实际影响力，部分项目已开源并被社区采用。我们用作品证明自己。',
    tag: 'Outcome-Driven',
  },
];

const DIRECTIONS = [
  {
    num: '01',
    name: 'Web 开发',
    nameEn: 'Web Development',
    tag: 'Frontend & Backend',
    desc: '从静态页面到全栈应用，掌握现代 Web 开发完整链路：设计、构建、部署、运维。',
    stack: ['React / Next.js', 'Vue / Nuxt', 'Node.js / Bun', 'PostgreSQL / Supabase'],
  },
  {
    num: '02',
    name: '算法竞赛',
    nameEn: 'Competitive Programming',
    tag: 'ACM / ICPC',
    desc: '系统训练数据结构与算法，参与 ICPC、CCPC、蓝桥杯等高水平竞赛。',
    stack: ['C++ / Rust', '动态规划', '图论 / 数论', 'Codeforces / AtCoder'],
  },
  {
    num: '03',
    name: '人工智能',
    nameEn: 'AI & Machine Learning',
    tag: 'ML / Deep Learning',
    desc: '从经典机器学习到大模型微调，覆盖理论、工程与应用全栈。',
    stack: ['PyTorch / JAX', 'Transformers', '计算机视觉', 'NLP / RAG'],
  },
  {
    num: '04',
    name: '系统与安全',
    nameEn: 'Systems & Security',
    tag: 'OS / Security',
    desc: '深入操作系统内核，学习网络安全攻防，参与 CTF 竞赛。',
    stack: ['Linux 内核', 'Rust / C', 'Pwn / Reverse', 'CTF / 渗透测试'],
  },
  {
    num: '05',
    name: '开源贡献',
    nameEn: 'Open Source',
    tag: 'Community',
    desc: '学习开源协作流程，向知名项目提交 PR，建立个人技术影响力。',
    stack: ['Git / GitHub', '代码审查', 'License / 治理', 'CNCF / Apache'],
  },
  {
    num: '06',
    name: '创意编程',
    nameEn: 'Creative Coding',
    tag: 'Generative Art',
    desc: '用代码创造艺术：游戏开发、交互设计、生成艺术、WebGL 可视化。',
    stack: ['p5.js / Three.js', 'WebGL / Shader', 'Unity / Godot', '生成艺术'],
  },
];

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

export default function AboutPage() {
  const [activeTab, setActiveTab] = useState<AboutTab>('belief');

  const aboutTabs: CapsuleTab[] = [
    { key: 'belief', num: '01', label: '信念 / Belief' },
    { key: 'directions', num: '02', label: '方向 / Directions' },
    { key: 'expectation', num: '03', label: '期望 / Expectation' },
    { key: 'process', num: '04', label: '流程 / Process' },
    { key: 'join', num: '05', label: '加入 / Join' },
  ];

  const { collapsed: heroCollapsed, capsuleVisible, onRevealComplete, onTitleClick } = useCollapsingHero();

  return (
    <main className="relative pt-16">
      {/* ============ Hero ============ */}
      <section
        data-section-nav="00|About"
        className={`relative px-4 sm:px-6 md:px-8 flex flex-col justify-center overflow-hidden transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          heroCollapsed
            ? 'sticky top-16 z-30 py-3 sm:py-4 min-h-0 hero-acrylic'
            : 'py-20 sm:py-32 min-h-[70vh]'
        }`}
      >
        <div
          className={`transition-opacity duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
            heroCollapsed ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <PageHeaderBackground pageKey="about" />
        </div>
        <div className="relative z-10 max-w-[1600px] mx-auto w-full">
          <StaggerContainer onComplete={onRevealComplete}>
            <div className={`grid grid-cols-12 gap-0 ${heroCollapsed ? 'items-center' : ''}`}>
              <div className={`col-span-12 md:col-span-2 ${heroCollapsed ? 'mb-0' : 'mb-6 md:mb-0'}`}>
                <div className="section-marker">[ 00 ]</div>
              </div>
              <div className="col-span-12 md:col-span-10">
                <RevealTitle>
                  <h1
                    className={`display-serif text-[var(--foreground)] transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      heroCollapsed
                        ? 'cursor-pointer text-[clamp(22px,4vw,36px)] leading-[1.2]'
                        : 'text-[clamp(36px,9vw,120px)] leading-[1.05] sm:leading-[0.95]'
                    }`}
                    onClick={heroCollapsed ? onTitleClick : undefined}
                  >
                    一群
                    <span className="text-[var(--primary)]"> 热爱 </span>
                    技术的人，
                    <span
                      className={`transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        heroCollapsed
                          ? 'inline opacity-100 ml-1'
                          : 'block max-h-[1.5em] opacity-100'
                      } overflow-hidden`}
                    >
                      聚在一起。
                    </span>
                    <span
                      className={`display-serif italic text-[var(--muted-foreground)] transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        heroCollapsed
                          ? 'text-[clamp(12px,1.6vw,18px)] ml-2 align-baseline'
                          : 'text-[clamp(14px,2vw,24px)] ml-3 align-baseline'
                      }`}
                    >
                      / About &amp; Join
                    </span>
                  </h1>
                </RevealTitle>
                <RevealItem>
                  <div
                    className={`overflow-hidden transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      heroCollapsed
                        ? 'max-h-[14px] opacity-30 mt-1'
                        : 'max-h-[200px] opacity-100 mt-8 sm:mt-12'
                    }`}
                  >
                    <p
                      className={`max-w-2xl text-[var(--muted-foreground)] leading-[1.8] line-clamp-1 transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        heroCollapsed ? 'text-[9px]' : 'text-[15px] sm:text-[16px]'
                      } animate-fade-up`}
                    >
                      计算机协会成立于 2017 年，是校园中最纯粹的技术社区。我们相信，
                      <span className="serif-italic text-[var(--foreground)]">代码不只是工具</span>
                      ，更是表达创意、解决问题、连接未来的语言。
                    </p>
                  </div>
                </RevealItem>
              </div>
            </div>
          </StaggerContainer>
        </div>
      </section>

      {/* ============ Tab 区 ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-16 sm:py-24 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto w-full md:pl-[72px] lg:pl-[88px]">
          {/* 悬浮胶囊侧边栏（桌面端） — Hero 折叠后淡入，展开时淡出 */}
          <FloatingCapsuleSidebar
            visible={capsuleVisible}
            tabs={aboutTabs}
            activeKey={activeTab}
            onTabChange={(key) => setActiveTab(key as AboutTab)}
          />

          <div>
            {activeTab === 'belief' && (
              <div>
                <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                  我们相信什么。
                </h2>
                  <div className="border-t border-[var(--border)]">
                    {BELIEFS.map((b) => (
                      <article
                        key={b.num}
                        className="grid grid-cols-12 gap-2 sm:gap-4 py-6 sm:py-8 border-b border-[var(--border)] card-minimal"
                      >
                        <div className="col-span-2 md:col-span-1">
                          <span className="meta-mono text-[var(--primary)]">{b.num}</span>
                        </div>
                        <div className="col-span-10 md:col-span-4">
                          <h3 className="text-[16px] sm:text-[18px] text-[var(--foreground)] tracking-tight">
                            {b.title}
                          </h3>
                        </div>
                        <div className="col-span-12 md:col-span-6">
                          <p className="text-[13px] sm:text-[14px] text-[var(--muted-foreground)] leading-[1.7]">
                            {b.desc}
                          </p>
                        </div>
                        <div className="col-span-12 md:col-span-1 text-right">
                          <span className="meta-mono text-[var(--muted-foreground)]">{b.tag}</span>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'directions' && (
                <div>
                  <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                    六大方向，
                    <br />
                    <span className="text-[var(--primary)]">覆盖</span>主流技术领域。
                  </h2>
                  <RevealItem>
                    <p className="mb-8 sm:mb-12 max-w-2xl text-[var(--muted-foreground)] text-[15px] sm:text-[16px] leading-[1.8]">
                      从 Web 到 AI，从算法到系统，每个方向都有专人带领、固定周会、
                      真实项目。成员可以
                      <span className="serif-italic text-[var(--foreground)]"> 同时参与多个方向</span>
                      ，探索自己的兴趣边界。
                    </p>
                  </RevealItem>
                  <div className="border-t border-[var(--border)]">
                    {DIRECTIONS.map((d) => (
                      <article
                        key={d.num}
                        className="group grid grid-cols-12 gap-4 py-8 sm:py-12 border-b border-[var(--border)] card-minimal"
                      >
                        <div className="col-span-12 md:col-span-3">
                          <div className="display-serif text-[clamp(40px,7vw,80px)] text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors leading-none mb-2">
                            {d.num}
                          </div>
                          <div className="meta-mono text-[var(--muted-foreground)]">{d.nameEn}</div>
                        </div>
                        <div className="col-span-12 md:col-span-2 md:border-l md:border-r md:border-[var(--border)] md:pl-6 pb-4 md:pb-0 border-b md:border-b-0 border-[var(--border)]">
                          <div className="meta-mono mb-2">Field</div>
                          <div className="text-[13px] font-mono text-[var(--primary)]">{d.tag}</div>
                        </div>
                        <div className="col-span-12 md:col-span-6">
                          <h3 className="display-serif text-[clamp(22px,3vw,28px)] text-[var(--foreground)] mb-3">
                            {d.name}
                          </h3>
                          <p className="text-[14px] text-[var(--muted-foreground)] leading-[1.7] max-w-xl">
                            {d.desc}
                          </p>
                          {d.stack.length > 0 && (
                            <div className="mt-4 flex flex-wrap gap-2">
                              {d.stack.map((s) => (
                                <span key={s} className="tag-badge">
                                  {s}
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

              {activeTab === 'expectation' && (
                <div>
                  <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                    我们期待<span className="text-[var(--primary)]"> 怎样的你</span>。
                  </h2>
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
                          <span className="meta-mono text-[var(--muted-foreground)]">{req.tag}</span>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'process' && (
                <div>
                  <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                    四步完成<span className="text-[var(--primary)]"> 报名</span>。
                  </h2>
                  <div className="border-t border-[var(--border)]">
                    {STEPS.map((step, idx) => (
                      <article
                        key={step.num}
                        className="group grid grid-cols-12 gap-4 py-8 sm:py-12 border-b border-[var(--border)] card-minimal"
                      >
                        <div className="col-span-12 md:col-span-3">
                          <div className="display-serif text-[clamp(40px,7vw,80px)] text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors leading-none mb-2">
                            {step.num}
                          </div>
                          <div className="meta-mono text-[var(--muted-foreground)]">
                            Step {idx + 1} / {STEPS.length}
                          </div>
                        </div>
                        <div className="col-span-12 md:col-span-2 md:border-l md:border-r md:border-[var(--border)] md:pl-6 pb-4 md:pb-0 border-b md:border-b-0 border-[var(--border)]">
                          <div className="meta-mono mb-2">Duration</div>
                          <div className="text-[13px] font-mono text-[var(--primary)]">
                            {step.duration}
                          </div>
                        </div>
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

              {activeTab === 'join' && (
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
                        className="btn-primary focus-amber"
                      >
                        <span>注册并报名</span>
                        <span>→</span>
                      </Link>
                      <Link
                        href="/events"
                        className="btn-outline focus-amber"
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
      </section>
    </main>
  );
}
