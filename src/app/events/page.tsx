/**
 * @file 活动页（/events）— 时间轴编辑式布局
 *
 * 设计参考：
 * - 明日方舟 ak.hypergryph.com 的工业终端质感（// 分隔、扫描线、影院级揭示）
 * - DeepSeek 的深邃感
 * - Trae.cn 的数字章节标记 [00]
 *
 * 设计原则：
 *   - 极简编辑式 — 数字章节标记 + 12 栏栅格 + 工业双斜杠
 *   - 时间轴叙事 — 左侧大号月份 + 中部状态 + 右侧事件详情
 *   - 影院级动效 — StaggerContainer / RevealTitle / RevealItem 交错揭示
 *
 * 视觉层次：
 *   [01] — Events           →  Hero（一年的 节奏，由活动串联。）
 *   ─────────────────────────────────────────
 *   [02] — Timeline / 2026  →  2026 年度计划（Sep 招新 → Dec 年终分享）
 *                              ○ Upcoming / ● Ongoing / — Ended
 *   [03] — Archive          →  往期回顾（2025 / 2024 卡片网格）
 *   [04] — Next             →  CTA「加入我们 →」（直角琥珀色按钮）
 *
 * 数据流：
 *   - GET /api/events?category=plan  →  年度计划
 *   - GET /api/events?category=archive →  往期回顾
 *
 * 移动端兼容：
 *   - clamp 字号自适应（月份最大 80px）
 *   - 12 栏栅格在小屏塌缩为单列（月份 / 状态 / 详情垂直堆叠）
 *   - Archive 卡片在小屏退化为单列
 */
'use client';

import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import Link from 'next/link';
import { useEffect, useState } from 'react';

/** 活动项（与后端 EventItem 一致） */
interface EventItem {
  id: string;
  category: 'plan' | 'archive';
  month: string | null;
  date: string | null;
  title: string;
  description: string | null;
  status: 'upcoming' | 'ongoing' | 'ended' | null;
  year: string | null;
  topics: string[];
  tags: string[];
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export default function EventsPage() {
  const [plans, setPlans] = useState<EventItem[]>([]);
  const [archives, setArchives] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch('/api/events?category=plan').then((r) => r.json()),
      fetch('/api/events?category=archive').then((r) => r.json()),
    ])
      .then(([planData, archiveData]) => {
        if (cancelled) return;
        setPlans(planData.events ?? []);
        setArchives(archiveData.events ?? []);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError('加载失败，请稍后再试');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 加载中状态
  if (loading) {
    return (
      <main className="relative pt-16 min-h-screen flex items-center justify-center">
        <div className="meta-mono text-[var(--muted-foreground)]">Loading...</div>
      </main>
    );
  }

  // 错误状态
  if (error) {
    return (
      <main className="relative pt-16 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="meta-mono text-[var(--destructive)] mb-4">{error}</div>
          <button
            onClick={() => window.location.reload()}
            className="meta-mono text-[var(--primary)] underline-grow"
          >
            重试
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="relative pt-16">
      {/* ============ Hero ============ */}
      <section className="relative px-4 sm:px-6 md:px-8 py-20 sm:py-32 min-h-[60vh] flex flex-col justify-center">
        <div className="max-w-[1600px] mx-auto w-full">
          <StaggerContainer>
            <div className="grid grid-cols-12 gap-0">
              <div className="col-span-12 md:col-span-2 mb-6 md:mb-0">
                <div className="section-marker">[ 01 ]</div>
                <div className="meta-mono mt-2">Events</div>
              </div>
              <div className="col-span-12 md:col-span-10">
                <RevealTitle>
                  <h1 className="display-serif text-[clamp(36px,9vw,120px)] text-[var(--foreground)] leading-[1.05] sm:leading-[0.95]">
                    一年的
                    <span className="text-[var(--primary)]"> 节奏</span>
                    ，
                    <br />
                    由活动串联。
                  </h1>
                </RevealTitle>
                <RevealItem>
                  <p className="mt-8 sm:mt-12 max-w-2xl text-[var(--muted-foreground)] text-[15px] sm:text-[16px] leading-[1.8]">
                    从招新到换届，从内部技术分享到对外黑客松，
                    <span className="serif-italic text-[var(--foreground)]">每个节点都有它的意义</span>
                    。
                  </p>
                </RevealItem>
              </div>
            </div>
          </StaggerContainer>
        </div>
      </section>

      {/* ============ Section 02 — 时间轴 ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-20 sm:py-32 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto">
          <div className="grid grid-cols-12 gap-0 mb-10 sm:mb-16">
            <div className="col-span-12 md:col-span-2 mb-4 md:mb-0">
              <div className="section-marker">[ 02 ]</div>
              <div className="meta-mono mt-2">Timeline</div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)]">
                年度 <span className="text-[var(--primary)]">计划</span>
              </h2>
            </div>
          </div>

          {/* 时间轴 — 左侧大号月份 + 右侧事件详情 */}
          <div className="border-t border-[var(--border)]">
            {plans.length === 0 ? (
              <div className="py-12 text-center meta-mono text-[var(--muted-foreground)]">
                暂无年度计划
              </div>
            ) : (
              plans.map((event) => (
                <article
                  key={event.id}
                  className="group grid grid-cols-12 gap-4 py-8 sm:py-12 border-b border-[var(--border)] card-minimal"
                >
                  {/* 月份 — 大号衬线 */}
                  <div className="col-span-12 md:col-span-3">
                    <div className="display-serif text-[clamp(40px,7vw,80px)] text-[var(--foreground)] leading-none mb-2">
                      {event.month ?? '—'}
                    </div>
                    <div className="meta-mono text-[var(--muted-foreground)]">{event.date}</div>
                  </div>

                  {/* 状态 — 垂直分隔 */}
                  <div className="col-span-12 md:col-span-2 md:border-l md:border-r md:border-[var(--border)] md:pl-6 pb-4 md:pb-0 border-b md:border-b-0 border-[var(--border)]">
                    <div className="meta-mono mb-2">Status</div>
                    <div
                      className={`text-[13px] font-mono ${
                        event.status === 'upcoming'
                          ? 'text-[var(--primary)]'
                          : event.status === 'ongoing'
                            ? 'text-[var(--primary)]'
                            : 'text-[var(--muted-foreground)]'
                      }`}
                    >
                      {event.status === 'upcoming' && '○ Upcoming'}
                      {event.status === 'ongoing' && '● Ongoing'}
                      {event.status === 'ended' && '— Ended'}
                      {!event.status && '—'}
                    </div>
                  </div>

                  {/* 标题 + 描述 */}
                  <div className="col-span-12 md:col-span-6">
                    <h3 className="display-serif text-[clamp(22px,3vw,28px)] text-[var(--foreground)] mb-3">
                      {event.title}
                    </h3>
                    <p className="text-[14px] text-[var(--muted-foreground)] leading-[1.7] max-w-xl">
                      {event.description}
                    </p>
                    {event.topics.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {event.topics.map((t) => (
                          <span key={t} className="tag-badge">
                            {t}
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
              ))
            )}
          </div>
        </div>
      </section>

      {/* ============ Section 03 — 往期回顾 ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-20 sm:py-32 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto">
          <div className="grid grid-cols-12 gap-0 mb-10 sm:mb-16">
            <div className="col-span-12 md:col-span-2 mb-4 md:mb-0">
              <div className="section-marker">[ 03 ]</div>
              <div className="meta-mono mt-2">Archive</div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)]">
                往期 <span className="text-[var(--primary)]">回顾</span>
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-0 border-t border-[var(--border)]">
            {archives.length === 0 ? (
              <div className="col-span-12 py-12 text-center meta-mono text-[var(--muted-foreground)]">
                暂无往期回顾
              </div>
            ) : (
              archives.map((a) => (
                <article
                  key={a.id}
                  className="col-span-12 md:col-span-6 p-6 sm:p-8 md:p-12 border-b md:border-b-0 md:[&:nth-child(odd)]:border-r border-[var(--border)] card-minimal"
                >
                  <div className="meta-mono mb-4 text-[var(--muted-foreground)]">{a.year}</div>
                  <h3 className="display-serif text-[clamp(22px,3vw,28px)] text-[var(--foreground)] mb-4">
                    {a.title}
                  </h3>
                  <p className="text-[14px] text-[var(--muted-foreground)] leading-[1.7] mb-4">
                    {a.description}
                  </p>
                  {a.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {a.tags.map((t) => (
                        <span key={t} className="tag-badge">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))
            )}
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
                想要
                <span className="text-[var(--primary)]"> 参与</span>
                ？
              </h2>
              <div className="mt-8">
                <Link
                  href="/join"
                  className="btn-glow inline-flex items-center gap-4 px-6 sm:px-8 py-4 sm:py-5 bg-[var(--primary)] text-[var(--background)] text-[13px] sm:text-[14px] font-mono uppercase tracking-wider hover:bg-[#e0b585] transition-colors"
                >
                  <span>加入我们</span>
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
