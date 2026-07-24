/**
 * @file 关于我们页（/about）— Tab 分模块展示
 *
 *
 * 设计原则：
 *   - 极简编辑式 — 数字章节标记 + 12 栏栅格 + 工业双斜杠
 *   - Tab 分模块 — 左侧竖向导航 + 右侧内容区，与 /events 一致
 *   - 影院级动效 — StaggerContainer / RevealTitle / RevealItem 交错揭示
 *
 * 视觉层次：
 *   [00] — About       →  Hero（一群 热爱 技术的人，聚在一起。）
 *   ─────────────────────────────────────────
 *   [01] — Belief      →  Tab：我们相信什么（Project-First / Inclusive / Outcome-Driven）
 *   [02] — Directions  →  Tab：六大方向（01-06 技术领域大号数字列表）
 *   [03] — Next        →  Tab：CTA「开始报名 →」
 *
 * 移动端兼容：
 *   - clamp 字号自适应
 *   - 小屏 Tab 横向排列可滚动
 *   - 12 栏栅格在小屏塌缩为单列
 *   - 方向列表的大号数字在小屏垂直堆叠
 */
'use client';

import { useState } from 'react';
import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import { PageHeaderBackground } from '@/components/page-header-background';
import Link from 'next/link';

type AboutTab = 'belief' | 'directions' | 'next';

/** 我们相信什么 — 三条信念（设计对齐 /join 的 expectation 结构） */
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

/** 六大技术方向数据（原 /directions 页面迁移） */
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
    stack: ['PyTorch / JAX', ' Transformers', '计算机视觉', 'NLP / RAG'],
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

export default function AboutPage() {
  const [activeTab, setActiveTab] = useState<AboutTab>('belief');

  return (
    <main className="relative pt-16">
      {/* ============ Hero ============ */}
      <section data-section-nav="00|About" className="relative px-4 sm:px-6 md:px-8 py-20 sm:py-32 min-h-[70vh] flex flex-col justify-center overflow-hidden">
        <PageHeaderBackground pageKey="about" />
        <div className="relative z-10 max-w-[1600px] mx-auto w-full">
          <StaggerContainer>
            <div className="grid grid-cols-12 gap-0">
              <div className="col-span-12 md:col-span-2 mb-6 md:mb-0">
                <div className="section-marker">[ 00 ]</div>
                <div className="meta-mono mt-2">About</div>
              </div>
              <div className="col-span-12 md:col-span-10">
                <RevealTitle>
                  <h1 className="display-serif text-[clamp(36px,9vw,120px)] text-[var(--foreground)] leading-[1.05] sm:leading-[0.95]">
                    一群
                    <span className="text-[var(--primary)]"> 热爱 </span>
                    技术的人，
                    <br />
                    聚在一起。
                  </h1>
                </RevealTitle>
                <RevealItem>
                  <p className="mt-8 sm:mt-12 max-w-2xl text-[var(--muted-foreground)] text-[15px] sm:text-[16px] leading-[1.8] animate-fade-up">
                    计算机协会成立于 2017 年，是校园中最纯粹的技术社区。我们相信，
                    <span className="serif-italic text-[var(--foreground)]">代码不只是工具</span>
                    ，更是表达创意、解决问题、连接未来的语言。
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
                  onClick={() => setActiveTab('belief')}
                  className={`focus-amber text-left transition-opacity shrink-0 ${
                    activeTab === 'belief' ? 'opacity-100' : 'opacity-40 hover:opacity-70'
                  }`}
                >
                  <div className="section-marker">[ 01 ]</div>
                  <div className="meta-mono mt-2">Belief</div>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('directions')}
                  className={`focus-amber text-left transition-opacity shrink-0 ${
                    activeTab === 'directions' ? 'opacity-100' : 'opacity-40 hover:opacity-70'
                  }`}
                >
                  <div className="section-marker">[ 02 ]</div>
                  <div className="meta-mono mt-2">Directions</div>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('next')}
                  className={`focus-amber text-left transition-opacity shrink-0 ${
                    activeTab === 'next' ? 'opacity-100' : 'opacity-40 hover:opacity-70'
                  }`}
                >
                  <div className="section-marker">[ 03 ]</div>
                  <div className="meta-mono mt-2">Next</div>
                </button>
              </div>
            </div>

            {/* 右侧内容区 */}
            <div className="col-span-12 md:col-span-10">
              {/* Tab 01 — Belief 我们相信什么（设计对齐 /join 的 expectation） */}
              {activeTab === 'belief' && (
                <div>
                  <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                    我们相信什么。
                  </h2>

                  {/* 长文式信念列表 — 4 列栅格（编号 / 标题 / 描述 / 标签） */}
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
                          <span className="meta-mono text-[var(--muted-foreground)]">
                            {b.tag}
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab 02 — Directions 六大方向（设计对齐 /events 的 timeline） */}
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

                  {/* 时间轴 — 左侧大号编号 + 中间标签 + 右侧详情 */}
                  <div className="border-t border-[var(--border)]">
                    {DIRECTIONS.map((d) => (
                      <article
                        key={d.num}
                        className="group grid grid-cols-12 gap-4 py-8 sm:py-12 border-b border-[var(--border)] card-minimal"
                      >
                        {/* 大号编号 — 衬线展示 */}
                        <div className="col-span-12 md:col-span-3">
                          <div className="display-serif text-[clamp(40px,7vw,80px)] text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors leading-none mb-2">
                            {d.num}
                          </div>
                          <div className="meta-mono text-[var(--muted-foreground)]">{d.nameEn}</div>
                        </div>

                        {/* 标签 — 垂直分隔 */}
                        <div className="col-span-12 md:col-span-2 md:border-l md:border-r md:border-[var(--border)] md:pl-6 pb-4 md:pb-0 border-b md:border-b-0 border-[var(--border)]">
                          <div className="meta-mono mb-2">Field</div>
                          <div className="text-[13px] font-mono text-[var(--primary)]">
                            {d.tag}
                          </div>
                        </div>

                        {/* 标题 + 描述 + 技术栈 */}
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

              {/* Tab 03 — Next CTA */}
              {activeTab === 'next' && (
                <div>
                  <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                    准备好
                    <span className="text-[var(--primary)]"> 加入</span>
                    了吗？
                  </h2>
                  <div className="border-t border-[var(--border)] pt-10 sm:pt-16">
                    <p className="text-[15px] sm:text-[16px] text-[var(--muted-foreground)] leading-[1.8] max-w-2xl mb-8">
                      如果你认同我们的理念，并且渴望在一个纯粹的技术社区中成长，
                      <span className="serif-italic text-[var(--foreground)]">那么你已经有资格加入了</span>
                      。
                    </p>
                    <Link
                      href="/join"
                      className="btn-glow inline-flex items-center gap-4 px-6 sm:px-8 py-4 sm:py-5 bg-[var(--primary)] text-[var(--background)] text-[13px] sm:text-[14px] font-mono uppercase tracking-wider hover:bg-[#e0b585] transition-colors"
                    >
                      <span>开始报名</span>
                      <span>→</span>
                    </Link>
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
