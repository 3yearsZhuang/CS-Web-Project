/**
 * @file 活动页（/events）— Tab 分模块展示
 *
 * 设计原则：
 *   - 极简编辑式 — 数字章节标记 + 12 栏栅格 + 工业双斜杠
 *   - Tab 分模块 — 左侧竖向导航 + 右侧内容区，与 /admin 一致
 *   - 影院级动效 — StaggerContainer / RevealTitle / RevealItem 交错揭示
 *
 * 视觉层次：
 *   [00] — Events           →  Hero（一年的 节奏，由活动串联。）
 *   ─────────────────────────────────────────
 *   [01] — Timeline         →  Tab：年度计划时间轴（筛选 + 时间轴列表）
 *   [02] — Archive          →  Tab：往期回顾（卡片网格）
 *   [03] — Next             →  Tab：CTA「加入我们 →」
 *
 * 数据流：
 *   - GET /api/events?category=plan&status=&search=&tag=  →  年度计划
 *   - GET /api/events?category=archive&status=&search=&tag= →  往期回顾
 *   - 后端返回格式：{ events, total, page, pageSize, totalPages }
 *     （旧 API 仅传 category 时返回 { events } 兼容格式）
 *
 * 移动端兼容：
 *   - clamp 字号自适应（月份最大 80px）
 *   - 小屏 Tab 横向排列可滚动
 *   - 时间轴在小屏塌缩为单列（月份 / 状态 / 详情垂直堆叠）
 *   - Archive 卡片在小屏退化为单列
 *   - 筛选项小屏垂直堆叠，搜索框全宽，状态按钮可横向滚动
 */
'use client';

import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import { PageHeaderBackground } from '@/components/page-header-background';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';

type EventTab = 'timeline' | 'archive' | 'next';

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

/** 状态选项 */
const STATUS_OPTIONS: { value: '' | 'upcoming' | 'ongoing' | 'ended'; label: string }[] = [
  { value: '', label: '全部' },
  { value: 'upcoming', label: '即将开始' },
  { value: 'ongoing', label: '进行中' },
  { value: 'ended', label: '已结束' },
];

/** 从活动列表中收集所有唯一标签 */
function collectAllTags(events: EventItem[]): string[] {
  const tagSet = new Set<string>();
  events.forEach((e) => {
    e.tags.forEach((t) => tagSet.add(t));
  });
  return Array.from(tagSet).sort();
}

/** 防抖 hook */
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}

export default function EventsPage() {
  const [activeTab, setActiveTab] = useState<EventTab>('timeline');
  const [plans, setPlans] = useState<EventItem[]>([]);
  const [archives, setArchives] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | 'upcoming' | 'ongoing' | 'ended'>('');
  const [selectedTag, setSelectedTag] = useState<string>('');

  const debouncedSearch = useDebounce(searchInput, 300);

  const allTags = useMemo(() => {
    return collectAllTags([...plans, ...archives]);
  }, [plans, archives]);

  const fetchEvents = useCallback(
    async (category: 'plan' | 'archive'): Promise<EventItem[]> => {
      const params = new URLSearchParams();
      params.set('category', category);
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (statusFilter) params.set('status', statusFilter);
      if (selectedTag) params.set('tag', selectedTag);

      const res = await fetch(`/api/events?${params.toString()}`);
      if (!res.ok) throw new Error('加载失败');
      const data = await res.json();
      return data.events ?? [];
    },
    [debouncedSearch, statusFilter, selectedTag],
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([fetchEvents('plan'), fetchEvents('archive')])
      .then(([planData, archiveData]) => {
        if (cancelled) return;
        setPlans(planData);
        setArchives(archiveData);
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
  }, [fetchEvents]);

  const handleTagClick = (tag: string) => {
    setSelectedTag((prev) => (prev === tag ? '' : tag));
  };

  if (loading && plans.length === 0 && archives.length === 0) {
    return (
      <main className="relative pt-16 min-h-screen flex items-center justify-center">
        <div className="meta-mono text-[var(--muted-foreground)]">Loading...</div>
      </main>
    );
  }

  if (error && plans.length === 0 && archives.length === 0) {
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
      <section data-section-nav="00|Events" className="relative px-4 sm:px-6 md:px-8 py-20 sm:py-32 min-h-[60vh] flex flex-col justify-center overflow-hidden">
        <PageHeaderBackground pageKey="events" />
        <div className="relative z-10 max-w-[1600px] mx-auto w-full">
          <StaggerContainer>
            <div className="grid grid-cols-12 gap-0">
              <div className="col-span-12 md:col-span-2 mb-6 md:mb-0">
                <div className="section-marker">[ 00 ]</div>
                <div className="meta-mono mt-2">Events</div>
              </div>
              <div className="col-span-12 md:col-span-10">
                <RevealTitle>
                  <h1 className="display-serif text-[clamp(36px,9vw,120px)] text-[var(--foreground)] leading-[1.05] sm:leading-[0.95]">
                    一年的
                    <span className="text-[var(--primary)]">节奏</span>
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

      {/* ============ Tab 合并区 ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-16 sm:py-24 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto w-full">
          <div className="grid grid-cols-12 gap-0">
            {/* 左侧 Tab 导航 */}
            <div className="col-span-12 md:col-span-2 mb-10 md:mb-0">
              <div className="flex md:flex-col gap-4 md:gap-5 overflow-x-auto md:overflow-visible">
                <button
                  type="button"
                  onClick={() => setActiveTab('timeline')}
                  className={`focus-amber text-left transition-opacity shrink-0 ${
                    activeTab === 'timeline' ? 'opacity-100' : 'opacity-40 hover:opacity-70'
                  }`}
                >
                  <div className="section-marker">[ 01 ]</div>
                  <div className="meta-mono mt-2">Timeline</div>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('archive')}
                  className={`focus-amber text-left transition-opacity shrink-0 ${
                    activeTab === 'archive' ? 'opacity-100' : 'opacity-40 hover:opacity-70'
                  }`}
                >
                  <div className="section-marker">[ 02 ]</div>
                  <div className="meta-mono mt-2">Archive</div>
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
              {/* Tab 01 — Timeline 年度计划 */}
              {activeTab === 'timeline' && (
                <div>
                  <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                    年度 <span className="text-[var(--primary)]">计划</span>
                  </h2>

                  {/* 筛选区域 */}
                  <div className="border-t border-b border-[var(--border)] py-6 sm:py-8 mb-0">
                    <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
                      {/* 搜索框 */}
                      <div className="flex-1 w-full">
                        <div className="meta-mono mb-2">Search</div>
                        <input
                          type="text"
                          value={searchInput}
                          onChange={(e) => setSearchInput(e.target.value)}
                          placeholder="搜索活动..."
                          className="w-full bg-transparent border border-[var(--border)] px-4 py-2.5 text-[13px] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)] font-mono transition-colors"
                        />
                      </div>

                      {/* 状态筛选 */}
                      <div className="flex-shrink-0">
                        <div className="meta-mono mb-2">Status</div>
                        <div className="flex gap-0 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
                          {STATUS_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              onClick={() => setStatusFilter(opt.value)}
                              className={`whitespace-nowrap px-4 py-2.5 text-[11px] font-mono uppercase tracking-wider border border-[var(--border)] transition-colors ${
                                statusFilter === opt.value
                                  ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                                  : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--primary)]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* 标签筛选 */}
                    {allTags.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-[var(--border)]">
                        <div className="meta-mono mb-3">Tags</div>
                        <div className="flex flex-wrap gap-2">
                          {allTags.map((tag) => (
                            <button
                              key={tag}
                              onClick={() => handleTagClick(tag)}
                              className={`tag-badge cursor-pointer transition-colors ${
                                selectedTag === tag
                                  ? 'border-[var(--primary)] text-[var(--primary)]'
                                  : 'hover:border-[var(--primary)] hover:text-[var(--foreground)]'
                              }`}
                            >
                              {tag}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 时间轴 — 左侧大号月份 + 右侧事件详情 */}
                  <div className="border-t border-[var(--border)]">
                    {loading ? (
                      <div className="py-12 text-center meta-mono text-[var(--muted-foreground)]">
                        Loading...
                      </div>
                    ) : plans.length === 0 ? (
                      <div className="py-12 text-center meta-mono text-[var(--muted-foreground)]">
                        暂无年度计划
                      </div>
                    ) : (
                      plans.map((event) => (
                        <Link
                          key={event.id}
                          href={`/events/${event.id}`}
                          className="block group cursor-pointer"
                        >
                          <article className="grid grid-cols-12 gap-4 py-8 sm:py-12 border-b border-[var(--border)] card-minimal">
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
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Tab 02 — Archive 往期回顾 */}
              {activeTab === 'archive' && (
                <div>
                  <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                    往期 <span className="text-[var(--primary)]">回顾</span>
                  </h2>

                  <div className="grid grid-cols-12 gap-0 border-t border-[var(--border)]">
                    {loading ? (
                      <div className="col-span-12 py-12 text-center meta-mono text-[var(--muted-foreground)]">
                        Loading...
                      </div>
                    ) : archives.length === 0 ? (
                      <div className="col-span-12 py-12 text-center meta-mono text-[var(--muted-foreground)]">
                        暂无往期回顾
                      </div>
                    ) : (
                      archives.map((a) => (
                        <Link
                          key={a.id}
                          href={`/events/${a.id}`}
                          className="col-span-12 md:col-span-6 block group cursor-pointer"
                        >
                          <article className="p-6 sm:p-8 md:p-12 border-b md:border-b-0 md:[&:nth-child(odd)]:border-r border-[var(--border)] card-minimal h-full">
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
                            <div className="mt-6 meta-mono text-[var(--primary)] opacity-0 group-hover:opacity-100 transition-opacity">
                              查看详情 →
                            </div>
                          </article>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Tab 03 — Next CTA */}
              {activeTab === 'next' && (
                <div>
                  <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                    想要
                    <span className="text-[var(--primary)]"> 参与</span>
                    ？
                  </h2>
                  <div className="border-t border-[var(--border)] pt-10 sm:pt-16">
                    <p className="text-[15px] sm:text-[16px] text-[var(--muted-foreground)] leading-[1.8] max-w-2xl mb-8">
                      我们欢迎每一位对技术充满热情的同学加入。无论你是编程新手还是资深开发者，
                      在这里都能找到属于你的位置。
                    </p>
                    <Link
                      href="/join"
                      className="btn-glow inline-flex items-center gap-4 px-6 sm:px-8 py-4 sm:py-5 bg-[var(--primary)] text-[var(--background)] text-[13px] sm:text-[14px] font-mono uppercase tracking-wider hover:bg-[#e0b585] transition-colors"
                    >
                      <span>加入我们</span>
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
