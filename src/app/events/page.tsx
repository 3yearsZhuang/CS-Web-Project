/**
 * @file 活动页（/events）— Tab 分模块展示
 *
 * 设计原则：
 *   - 极简编辑式 — 数字章节标记 + 12 栏栅格 + 工业双斜杠
 *   - Tab 分模块 — 左侧竖向导航 + 右侧内容区，与 /admin 一致
 *   - 影院级动效 — StaggerContainer / RevealTitle / RevealItem 交错揭示
 *
 * 视觉层次：
 *   [00] — Events           →  Hero（一年的节奏，由活动串联。）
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
import { FloatingCapsuleSidebar, type CapsuleTab } from '@/components/floating-capsule-sidebar';
import { PageHeaderBackground } from '@/components/page-header-background';
import { useCollapsingHero } from '@/lib/client/use-collapsing-hero';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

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

  // 悬浮胶囊侧边栏 Tab 配置
  const eventsTabs: CapsuleTab[] = [
    { key: 'timeline', num: '01', label: '时间线 / Timeline' },
    { key: 'archive', num: '02', label: '归档 / Archive' },
    { key: 'next', num: '03', label: '下一步 / Next' },
  ];

  // Hero 进入 1s 后自动收缩并悬浮于页首（动画期间锁定滚动）
  const { collapsed: heroCollapsed, capsuleVisible, onRevealComplete, onTitleClick } = useCollapsingHero();
  const [plans, setPlans] = useState<EventItem[]>([]);
  const [archives, setArchives] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | 'upcoming' | 'ongoing' | 'ended'>('');

  const debouncedSearch = useDebounce(searchInput, 300);

  const fetchEvents = useCallback(
    async (category: 'plan' | 'archive'): Promise<EventItem[]> => {
      const params = new URLSearchParams();
      params.set('category', category);
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (statusFilter) params.set('status', statusFilter);

      const res = await fetch(`/api/events?${params.toString()}`);
      if (!res.ok) throw new Error('加载失败');
      const data = await res.json();
      return data.events ?? [];
    },
    [debouncedSearch, statusFilter],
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
      {/* ============ Hero — 1s 后自动收缩悬浮（亚克力框） ============ */}
      <section
        data-section-nav="00|Events"
        className={`relative px-4 sm:px-6 md:px-8 flex flex-col justify-center overflow-hidden transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          heroCollapsed
            ? 'sticky top-16 z-30 py-3 sm:py-4 min-h-0 hero-acrylic'
            : 'py-20 sm:py-32 min-h-[60vh]'
        }`}
      >
        <div
          className={`transition-opacity duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
            heroCollapsed ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <PageHeaderBackground pageKey="events" />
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
                    一年的
                    <span className="text-[var(--primary)]">节奏</span>
                    ，
                    <span
                      className={`transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        heroCollapsed
                          ? 'inline opacity-100 ml-1'
                          : 'block max-h-[1.5em] opacity-100'
                      } overflow-hidden`}
                    >
                      由活动串联。
                    </span>
                    {/* 斜杠内联英文注释 — 标题同行 muted 色 */}
                    <span
                      className={`display-serif italic text-[var(--muted-foreground)] transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        heroCollapsed
                          ? 'text-[clamp(12px,1.6vw,18px)] ml-2 align-baseline'
                          : 'text-[clamp(14px,2vw,24px)] ml-3 align-baseline'
                      }`}
                    >
                      / Events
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
                      }`}
                    >
                      从招新到换届，从内部技术分享到对外黑客松，
                      <span className="serif-italic text-[var(--foreground)]">每个节点都有它的意义</span>
                      。
                    </p>
                  </div>
                </RevealItem>
              </div>
            </div>
          </StaggerContainer>
        </div>
      </section>

      {/* ============ Tab 合并区 ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-16 sm:py-24 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto w-full md:pl-[72px] lg:pl-[88px]">
          {/* 悬浮胶囊侧边栏（桌面端） + 移动端 Tab 条 */}
          <FloatingCapsuleSidebar
            visible={capsuleVisible}
            tabs={eventsTabs}
            activeKey={activeTab}
            onTabChange={(key) => setActiveTab(key as EventTab)}
          />

          {/* 内容区 */}
          <div>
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

                    {/* 时间轴 — A+B 混合：纵向铁路线 + 终端日志节点 */}
                  <div className="relative border-t border-[var(--border)]">
                    {/* 垂直铁路线 — 桌面端居中，移动端左侧 */}
                    <div className="absolute left-[19px] md:left-1/2 top-0 bottom-0 w-px bg-[var(--border)] md:-translate-x-px" aria-hidden="true" />

                    {loading ? (
                      <div className="py-12 text-center meta-mono text-[var(--muted-foreground)]">
                        Loading...
                      </div>
                    ) : plans.length === 0 ? (
                      <div className="py-12 text-center meta-mono text-[var(--muted-foreground)]">
                        暂无年度计划
                      </div>
                    ) : (
                      plans.map((event, idx) => {
                        const isLeft = idx % 2 === 0;
                        const statusLabel =
                          event.status === 'upcoming' ? 'UPCOMING' :
                          event.status === 'ongoing' ? 'ONGOING' :
                          event.status === 'ended' ? 'ENDED' : '—';
                        const statusColor =
                          event.status === 'upcoming' ? 'text-[var(--primary)]' :
                          event.status === 'ongoing' ? 'text-[var(--primary)]' :
                          'text-[var(--muted-foreground)]';
                        const statusDot =
                          event.status === 'upcoming' ? 'border-[var(--primary)] bg-transparent' :
                          event.status === 'ongoing' ? 'bg-[var(--primary)] border-[var(--primary)]' :
                          'bg-[var(--muted-foreground)]/30 border-[var(--muted-foreground)]/30';

                        return (
                          <div
                            key={event.id}
                            className={`relative flex items-start py-8 sm:py-10 group ${
                              isLeft ? 'md:flex-row' : 'md:flex-row-reverse'
                            } flex-row`}
                          >
                            {/* 圆点指示器 */}
                            <div className={`absolute left-[12px] md:left-1/2 top-[44px] md:-translate-x-1/2 z-10 w-[15px] h-[15px] rounded-full border-2 bg-[var(--background)] transition-all duration-300 group-hover:scale-125 group-hover:shadow-[0_0_0_4px_var(--primary)]/20 shrink-0 ${statusDot}`} aria-hidden="true" />

                            {/* 内容卡片 — 桌面端交替左右，移动端全右 */}
                            <div className={`w-full md:w-[calc(50%-32px)] ${isLeft ? 'md:pr-8 md:text-right' : 'md:pl-8'} pl-12 md:pl-0`}>
                              <Link href={`/events/${event.id}`} className="block card-minimal focus-amber group/link">
                                <article className="border border-[var(--border)] p-5 sm:p-6 hover:border-[var(--primary)] transition-colors">
                                  {/* 终端日志行 — 日期 + 状态 */}
                                  <div className={`meta-mono text-[11px] sm:text-[12px] mb-3 flex items-center gap-2 flex-wrap ${isLeft ? 'md:justify-end' : ''}`}>
                                    <span className="text-[var(--muted-foreground)]">
                                      {'//'} {event.date}
                                    </span>
                                    <span className={`font-mono uppercase tracking-wider px-2 py-0.5 border text-[10px] ${
                                      event.status === 'upcoming' ? 'border-[var(--primary)] text-[var(--primary)]' :
                                      event.status === 'ongoing' ? 'border-[var(--primary)] text-[var(--primary)] bg-[var(--primary)]/5' :
                                      'border-[var(--border)] text-[var(--muted-foreground)]'
                                    }`}>
                                      [{statusLabel}]
                                    </span>
                                  </div>

                                  {/* 标题 */}
                                  <h3 className="display-serif text-[clamp(20px,3vw,28px)] text-[var(--foreground)] mb-3 group-hover/link:text-[var(--primary)] transition-colors leading-[1.2]">
                                    {event.title}
                                  </h3>

                                  {/* 描述 */}
                                  <p className={`text-[14px] text-[var(--muted-foreground)] leading-[1.7] max-w-xl ${isLeft ? 'md:ml-auto' : ''}`}>
                                    {event.description}
                                  </p>

                                  {/* 标签 */}
                                  {event.topics.length > 0 && (
                                    <div className={`mt-4 flex flex-wrap gap-2 ${isLeft ? 'md:justify-end' : ''}`}>
                                      {event.topics.map((t) => (
                                        <span key={t} className="tag-badge">
                                          {t}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </article>
                              </Link>
                            </div>

                            {/* 占位 — 另一侧空白 */}
                            <div className="hidden md:block md:w-[calc(50%-32px)]" />
                          </div>
                        );
                      })
                    )}
                  </div>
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
                      href="/about"
                      className="btn-primary focus-amber"
                    >
                      <span>加入我们</span>
                      <span>→</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
        </div>
      </section>
    </main>
  );
}
