/**
 * @file 关于我们页（/about）— 编辑式长文叙事
 *
 * 设计参考：
 * - 明日方舟 ak.hypergryph.com 的工业终端质感（// 分隔、扫描线、影院级揭示）
 * - DeepSeek 的深邃感
 * - Trae.cn 的数字章节标记 [00]
 *
 * 设计原则：
 *   - 极简编辑式 — 数字章节标记 + 12 栏栅格 + 工业双斜杠
 *   - 长文叙事 — 摒弃三列卡片网格，改用纵向段落 + 大号序号
 *   - 影院级动效 — StaggerContainer / RevealTitle / RevealItem 交错揭示
 *
 * 视觉层次：
 *   [01] — About     →  Hero（一群 热爱 技术的人，聚在一起。）
 *   ─────────────────────────────────────────
 *   [02] — Belief    →  我们相信什么。（Project-First / Inclusive / Outcome-Driven）
 *   [03] — Numbers   →  八年沉淀，数字为证（200+ / 50+ / 30+ / 8）
 *   [04] — Next      →  CTA「开始报名 →」（直角琥珀色按钮）
 *
 * 移动端兼容：
 *   - clamp 字号自适应
 *   - 12 栏栅格在小屏塌缩为单列（章节标记与正文垂直堆叠）
 *   - 数据栏在小屏退化为 2 列网格
 */
'use client';

import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import Link from 'next/link';

export default function AboutPage() {
  return (
    <main className="relative pt-16">
      {/* ============ Hero ============ */}
      <section className="relative px-4 sm:px-6 md:px-8 py-20 sm:py-32 min-h-[70vh] flex flex-col justify-center">
        <div className="max-w-[1600px] mx-auto w-full">
          <StaggerContainer>
            <div className="grid grid-cols-12 gap-0">
              <div className="col-span-12 md:col-span-2 mb-6 md:mb-0">
                <div className="section-marker">[ 01 ]</div>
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

      {/* ============ Section 02 — 我们相信什么 ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-20 sm:py-32 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto">
          <div className="grid grid-cols-12 gap-0 mb-10 sm:mb-16">
            <div className="col-span-12 md:col-span-2 mb-4 md:mb-0">
              <div className="section-marker">[ 02 ]</div>
              <div className="meta-mono mt-2">Belief</div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)]">
                我们相信什么。
              </h2>
            </div>
          </div>

          {/* 长文式叙事 — 替代卡片网格 */}
          <div className="grid grid-cols-12 gap-0 border-t border-[var(--border)]">
            <article className="col-span-12 md:col-span-8 md:col-start-3 p-6 sm:p-8 md:py-12 border-b border-[var(--border)]">
              <div className="flex items-baseline justify-between mb-6 sm:mb-8">
                <span className="display-serif text-4xl text-[var(--primary)]">01</span>
                <span className="meta-mono">Project-First</span>
              </div>
              <h3 className="display-serif text-[clamp(22px,3vw,28px)] text-[var(--foreground)] mb-6">
                技术驱动 — <span className="text-[var(--muted-foreground)]">在实践中学习</span>
              </h3>
              <p className="text-[14px] sm:text-[15px] text-[var(--muted-foreground)] leading-[1.85]">
                我们不满足于纸上谈兵。从第一周开始，成员就会接触真实项目：
                Web 应用、算法竞赛、AI 模型训练、系统工具开发。
                每个项目都有明确的产出目标，
                <span className="serif-italic text-[var(--foreground)]">学习在解决问题中发生</span>
                ，而不是在听完理论之后。
              </p>
            </article>

            <article className="col-span-12 md:col-span-8 md:col-start-3 p-6 sm:p-8 md:py-12 border-b border-[var(--border)]">
              <div className="flex items-baseline justify-between mb-6 sm:mb-8">
                <span className="display-serif text-4xl text-[var(--primary)]">02</span>
                <span className="meta-mono">Inclusive</span>
              </div>
              <h3 className="display-serif text-[clamp(22px,3vw,28px)] text-[var(--foreground)] mb-6">
                开放社区 — <span className="text-[var(--muted-foreground)]">技术属于每个人</span>
              </h3>
              <p className="text-[14px] sm:text-[15px] text-[var(--muted-foreground)] leading-[1.85]">
                不论你的专业、年级、性别或技术基础，
                只要你对技术怀有热情，这里就有你的位置。
                我们崇尚分享而非藏私、协作而非竞争、共同成长而非零和博弈。
                <span className="serif-italic text-[var(--foreground)]">社区的边界由好奇心划定，而非背景。</span>
              </p>
            </article>

            <article className="col-span-12 md:col-span-8 md:col-start-3 p-6 sm:p-8 md:py-12">
              <div className="flex items-baseline justify-between mb-6 sm:mb-8">
                <span className="display-serif text-4xl text-[var(--primary)]">03</span>
                <span className="meta-mono">Outcome-Driven</span>
              </div>
              <h3 className="display-serif text-[clamp(22px,3vw,28px)] text-[var(--foreground)] mb-6">
                成果导向 — <span className="text-[var(--muted-foreground)]">让作品说话</span>
              </h3>
              <p className="text-[14px] sm:text-[15px] text-[var(--muted-foreground)] leading-[1.85]">
                成员在 ACM/ICPC 亚洲区域赛、蓝桥杯、CCF-CSP、各类黑客松中
                屡获佳绩；多个学生项目在校内外产生实际影响力，
                部分项目已开源并被社区采用。
                <span className="serif-italic text-[var(--foreground)]">我们用作品证明自己。</span>
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* ============ Section 03 — 数据 ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-20 sm:py-32 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto">
          <div className="grid grid-cols-12 gap-0 mb-10 sm:mb-16">
            <div className="col-span-12 md:col-span-2 mb-4 md:mb-0">
              <div className="section-marker">[ 03 ]</div>
              <div className="meta-mono mt-2">Numbers</div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)]">
                八年沉淀，<span className="text-[var(--primary)]"> 数字为证</span>。
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-0 border-t border-[var(--border)]">
            {[
              { num: '200+', label: 'Active Members', sub: '现有成员' },
              { num: '50+', label: 'Projects Shipped', sub: '已发布项目' },
              { num: '30+', label: 'Awards Won', sub: '获奖记录' },
              { num: '8', label: 'Years Since 2017', sub: '成立年数' },
            ].map((stat, idx) => (
              <div
                key={stat.label}
                className={`p-6 sm:p-8 border-b md:border-b-0 ${idx < 3 ? 'md:border-r' : ''} ${idx % 2 === 0 ? 'border-r md:border-r' : ''} border-[var(--border)]`}
              >
                <div className="display-serif text-[clamp(32px,5vw,64px)] text-[var(--foreground)] mb-2">
                  {stat.num}
                </div>
                <div className="meta-mono text-[var(--primary)] mb-1">{stat.label}</div>
                <div className="text-[12px] text-[var(--muted-foreground)]">{stat.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ CTA ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-20 sm:py-32 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto">
          <div className="grid grid-cols-12 gap-0">
            <div className="col-span-12 md:col-span-2 mb-4 md:mb-0">
              <div className="section-marker">[ 04 ]</div>
              <div className="meta-mono mt-2">Next</div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)]">
                准备好
                <span className="text-[var(--primary)]"> 加入</span>
                了吗？
              </h2>
              <div className="mt-8">
                <Link
                  href="/join"
                  className="btn-glow inline-flex items-center gap-4 px-6 sm:px-8 py-4 sm:py-5 bg-[var(--primary)] text-[var(--background)] text-[13px] sm:text-[14px] font-mono uppercase tracking-wider hover:bg-[#e0b585] transition-colors"
                >
                  <span>开始报名</span>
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
