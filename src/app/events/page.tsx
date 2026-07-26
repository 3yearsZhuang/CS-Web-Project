/**
 * @file 活动页（/events）— 统一时间轴
 *
 * 设计原则：
 *   - 极简编辑式 — 数字章节标记 + 工业双斜杠
 *   - 统一铁路线 — 年度计划 + 往期回顾融合为单条时间轴（ABD 融合方案）
 *   - 年份手风琴 — 每个年份可展开/折叠，展开后显示当年全部活动
 *   - 终端日志节点 — 左右交替排列，带状态标记
 *   - 影院级动效 — StaggerContainer / RevealTitle / RevealItem 交错揭示
 *
 * 视觉层次：
 *   [00] — Events           →  Hero（一年的节奏，由活动串联。）
 *   ─────────────────────────────────────────
 *   [01] — Timeline         →  统一时间轴（年份手风琴分组 + 铁路线终端日志节点）
 *   [02] — Next             →  CTA「加入我们 →」
 *
 * 数据流：
 *   - GET /api/events?search=&status=&year=  →  全部活动
 *   - 后端自动归档：status=ended 的 plan 自动移到 archive
 *
 * 移动端兼容：
 *   - clamp 字号自适应
 *   - 时间轴在小屏塌缩为单列
 *   - 筛选项小屏垂直堆叠
 */
'use client';

import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import { FloatingCapsuleSidebar, type CapsuleTab } from '@/components/floating-capsule-sidebar';
import { PageHeaderBackground } from '@/components/page-header-background';
import { useCollapsingHero } from '@/lib/client/use-collapsing-hero';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

type EventTab = 'timeline' | 'next';

/** 活动项（与后端 EventItem 一致） */
interface EventItem {
  id: string;
  month: string | null;
  date: string | null;
  title: string;
  description: string | null;
  status: 'upcoming' | 'ongoing' | 'ended' | null;
  year: string | null;
  topics: string[];
  tags: string[];
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

/** 按年份分组的结果 */
interface YearGroup {
  year: string;
  events: EventItem[];
}

/** 状态选项 */
const STATUS_OPTIONS: { value: '' | 'upcoming' | 'ongoing' | 'ended'; label: string }[] = [
  { value: '', label: '全部' },
  { value: 'upcoming', label: '即将开始' },
  { value: 'ongoing', label: '进行中' },
  { value: 'ended', label: '已结束' },
];

/** 从活动列表中提取所有唯一标签 */
function extractAllTags(events: EventItem[]): string[] {
  const tagSet = new Set<string>();
  for (const e of events) {
    for (const t of e.tags) tagSet.add(t);
    for (const t of e.topics) tagSet.add(t);
  }
  return Array.from(tagSet).sort();
}

/** 将活动列表按 year 降序分组 */
function groupByYear(events: EventItem[]): YearGroup[] {
  const map = new Map<string, EventItem[]>();
  for (const e of events) {
    const y = e.year || '未分类';
    if (!map.has(y)) map.set(y, []);
    map.get(y)!.push(e);
  }
  // 按年份降序排列
  const sorted = Array.from(map.entries()).sort(([a], [b]) => {
    if (a === '未分类') return -1;
    if (b === '未分类') return 1;
    return b.localeCompare(a);
  });
  return sorted.map(([year, events]) => ({ year, events }));
}

/** 判断活动日期是否已过 */
function isPastDate(dateStr: string | null): boolean {
  if (!dateStr) return false;
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return false;
    return d < new Date();
  } catch {
    return false;
  }
}

/** 活动卡片组件 — 统一时间轴节点 */
function EventCard({ event, isLeft }: { event: EventItem; isLeft: boolean }) {
  const isArchived = event.status === 'ended';
  const statusLabel =
    isArchived ? 'ARCHIVED' :
    event.status === 'upcoming' ? 'UPCOMING' :
    event.status === 'ongoing' ? 'ONGOING' : '—';
  const statusDot =
    isArchived ? 'bg-[var(--muted-foreground)]/30 border-[var(--muted-foreground)]/30' :
    event.status === 'upcoming' ? 'border-[var(--primary)] bg-transparent' :
    event.status === 'ongoing' ? 'bg-[var(--primary)] border-[var(--primary)]' :
    'bg-[var(--muted-foreground)]/30 border-[var(--muted-foreground)]/30';

  return (
    <div
      className={`relative flex items-start py-6 sm:py-8 group ${
        isLeft ? 'md:flex-row' : 'md:flex-row-reverse'
      } flex-row`}
    >
      <div className={`absolute left-[12px] md:left-1/2 top-[34px] md:-translate-x-1/2 z-10 w-[15px] h-[15px] rounded-full border-2 bg-[var(--background)] transition-all duration-300 group-hover:scale-125 group-hover:shadow-[0_0_0_4px_var(--primary)]/20 shrink-0 ${statusDot}`} aria-hidden="true" />
      <div className={`w-full md:w-[calc(50%-32px)] ${isLeft ? 'md:pr-8 md:text-right' : 'md:pl-8'} pl-12 md:pl-0`}>
        <Link href={`/events/${event.id}`} className="block card-minimal focus-amber group/link">
          <article className={`border p-5 sm:p-6 transition-colors ${
            isArchived
              ? 'border-[var(--border)] opacity-70 hover:opacity-100 hover:border-[var(--primary)]/50'
              : 'border-[var(--border)] hover:border-[var(--primary)]'
          }`}>
            <div className={`meta-mono text-[11px] sm:text-[12px] mb-3 flex items-center gap-2 flex-wrap ${isLeft ? 'md:justify-end' : ''}`}>
              <span className="text-[var(--muted-foreground)]">
                {'//'} {event.date || event.month || event.year || '—'}
              </span>
              {event.isPinned && (
                <span className="font-mono uppercase tracking-wider px-2 py-0.5 border text-[10px] border-[var(--primary)] text-[var(--primary)] bg-[var(--primary)]/5">
                  [PINNED]
                </span>
              )}
              <span className={`font-mono uppercase tracking-wider px-2 py-0.5 border text-[10px] ${
                isArchived
                  ? 'border-[var(--border)] text-[var(--muted-foreground)]'
                  : event.status === 'upcoming'
                    ? 'border-[var(--primary)] text-[var(--primary)]'
                    : event.status === 'ongoing'
                      ? 'border-[var(--primary)] text-[var(--primary)] bg-[var(--primary)]/5'
                      : 'border-[var(--border)] text-[var(--muted-foreground)]'
              }`}>
                [{statusLabel}]
              </span>
            </div>
            <h3 className={`display-serif text-[clamp(18px,3vw,24px)] mb-3 group-hover/link:text-[var(--primary)] transition-colors leading-[1.2] ${
              isArchived ? 'text-[var(--muted-foreground)]' : 'text-[var(--foreground)]'
            }`}>
              {event.isPinned && (
                <span className="inline-block align-middle mr-2 text-[var(--primary)]" title="置顶">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block -mt-0.5">
                    <line x1="12" y1="17" x2="12" y2="22"/>
                    <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/>
                  </svg>
                </span>
              )}
              {event.title}
            </h3>
            <p className={`text-[13px] leading-[1.7] max-w-xl ${isLeft ? 'md:ml-auto' : ''} ${
              isArchived ? 'text-[var(--muted-foreground)]/70' : 'text-[var(--muted-foreground)]'
            }`}>
              {event.description}
            </p>
            {(event.topics.length > 0 || event.tags.length > 0) && (
              <div className={`mt-4 flex flex-wrap gap-2 ${isLeft ? 'md:justify-end' : ''}`}>
                {[...event.topics, ...event.tags].map((t) => (
                  <span key={t} className="tag-badge">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </article>
        </Link>
      </div>
      <div className="hidden md:block md:w-[calc(50%-32px)]" />
    </div>
  );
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

  // 悬浮胶囊侧边栏 Tab 配置（2 个 Tab：时间线 + 下一步）
  const eventsTabs: CapsuleTab[] = [
    { key: 'timeline', num: '01', label: '时间线 / Timeline' },
    { key: 'next', num: '02', label: '下一步 / Next' },
  ];

  // Hero 进入 1s 后自动收缩并悬浮于页首（动画期间锁定滚动）
  const { collapsed: heroCollapsed, capsuleVisible, onRevealComplete, onTitleClick } = useCollapsingHero();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | 'upcoming' | 'ongoing' | 'ended'>('');
  const [tagFilter, setTagFilter] = useState('');

  // 年份手风琴：展开的年份集合（默认全部展开）
  const [expandedYears, setExpandedYears] = useState<Set<string>>(new Set());

  const debouncedSearch = useDebounce(searchInput, 300);

  const fetchEvents = useCallback(async () => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (statusFilter) params.set('status', statusFilter);
    if (tagFilter) params.set('tag', tagFilter);

    const res = await fetch(`/api/events?${params.toString()}`);
    if (!res.ok) throw new Error('加载失败');
    const data = await res.json();
    return data.events ?? [];
  }, [debouncedSearch, statusFilter, tagFilter]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchEvents()
      .then((data) => {
        if (cancelled) return;
        setEvents(data);
        // 默认展开所有年份
        const years = new Set<string>(data.map((e: EventItem) => e.year || '未分类'));
        setExpandedYears(years);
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

  // 按年份分组，分离未分类活动
  const { uncategorized, yearGroups } = useMemo(() => {
    const allGroups = groupByYear(events);
    const uncategorizedEvents = allGroups.find((g) => g.year === '未分类')?.events ?? [];
    const categorizedGroups = allGroups.filter((g) => g.year !== '未分类');
    return { uncategorized: uncategorizedEvents, yearGroups: categorizedGroups };
  }, [events]);

  // 切换年份手风琴
  const toggleYear = (year: string) => {
    setExpandedYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });
  };

  if (loading && events.length === 0) {
    return (
      <main className="relative pt-16 min-h-screen flex items-center justify-center">
        <div className="meta-mono text-[var(--muted-foreground)]">Loading...</div>
      </main>
    );
  }

  if (error && events.length === 0) {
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
            {/* Tab 01 — 统一时间轴（年份手风琴 + 铁路线终端日志节点） */}
            {activeTab === 'timeline' && (
              <div>
                <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                  活动<span className="text-[var(--primary)]">时间轴</span>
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
                  {(() => {
                    const allTags = extractAllTags(events);
                    if (allTags.length === 0) return null;
                    return (
                      <div className="flex-shrink-0 w-full">
                        <div className="meta-mono mb-2">Tags</div>
                        <div className="flex gap-0 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0 flex-wrap">
                          <button
                            onClick={() => setTagFilter('')}
                            className={`whitespace-nowrap px-4 py-2.5 text-[11px] font-mono uppercase tracking-wider border border-[var(--border)] transition-colors ${
                              tagFilter === ''
                                ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                                : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--primary)]'
                            }`}
                          >
                            全部
                          </button>
                          {allTags.map((tag) => (
                            <button
                              key={tag}
                              onClick={() => setTagFilter(tag === tagFilter ? '' : tag)}
                              className={`whitespace-nowrap px-4 py-2.5 text-[11px] font-mono uppercase tracking-wider border border-[var(--border)] transition-colors ${
                                tagFilter === tag
                                  ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                                  : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--primary)]'
                              }`}
                            >
                              {tag}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* 年份手风琴时间轴 */}
                <div className="relative">
                  {/* 垂直铁路线 — 桌面端居中，移动端左侧 */}
                  <div className="absolute left-[19px] md:left-1/2 top-0 bottom-0 w-px bg-[var(--border)] md:-translate-x-px" aria-hidden="true" />

                  {loading ? (
                    <div className="py-12 text-center meta-mono text-[var(--muted-foreground)]">
                      Loading...
                    </div>
                  ) : uncategorized.length === 0 && yearGroups.length === 0 ? (
                    <div className="py-12 text-center meta-mono text-[var(--muted-foreground)]">
                      暂无活动
                    </div>
                  ) : (
                    <>
                      {/* 未分类活动 — 直接平铺在最上方，不包裹年份手风琴 */}
                      {uncategorized.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.4 }}
                        >
                          {uncategorized.map((event, idx) => (
                            <EventCard key={event.id} event={event} isLeft={idx % 2 === 0} />
                          ))}
                          {/* 未分类与年份组之间的分隔 */}
                          {yearGroups.length > 0 && (
                            <div className="relative py-4">
                              <div className="absolute left-[19px] md:left-1/2 md:-translate-x-px w-px h-full bg-[var(--border)]/30" aria-hidden="true" />
                            </div>
                          )}
                        </motion.div>
                      )}

                      {/* 年份手风琴分组 */}
                      {yearGroups.map((group) => {
                      const isExpanded = expandedYears.has(group.year);
                      const pastCount = group.events.filter((e) => e.status === 'ended' || isPastDate(e.date)).length;
                      const activeCount = group.events.length - pastCount;

                      return (
                        <div key={group.year}>
                          {/* 年份分割线 — 点击展开/折叠 */}
                          <button
                            type="button"
                            onClick={() => toggleYear(group.year)}
                            className="relative z-10 w-full flex items-center gap-4 py-6 group cursor-pointer focus-amber"
                          >
                            {/* 铁路线上的菱形节点 */}
                            <div className={`absolute left-[13px] md:left-1/2 md:-translate-x-1/2 w-[14px] h-[14px] border-2 rotate-45 transition-all duration-300 ${
                              isExpanded
                                ? 'bg-[var(--primary)] border-[var(--primary)] shadow-[0_0_12px_var(--primary)]/30'
                                : 'bg-[var(--background)] border-[var(--border)] group-hover:border-[var(--primary)]/50'
                            }`} aria-hidden="true" />

                            {/* 年份标题 */}
                            <div className="w-full md:w-[calc(50%-32px)] md:text-right md:pr-8 pl-12 md:pl-0">
                              <span className={`display-serif text-[clamp(24px,4vw,40px)] transition-colors duration-300 ${
                                isExpanded ? 'text-[var(--primary)]' : 'text-[var(--foreground)] group-hover:text-[var(--primary)]/70'
                              }`}>
                                {group.year}
                              </span>
                            </div>
                            {/* 统计信息 — 桌面端右侧 */}
                            <div className="hidden md:flex md:w-[calc(50%-32px)] md:pl-8 items-center gap-4">
                              <span className="meta-mono text-[11px] text-[var(--muted-foreground)]">
                                {group.events.length} 个活动
                              </span>
                              {activeCount > 0 && (
                                <span className="meta-mono text-[10px] text-[var(--primary)] px-2 py-0.5 border border-[var(--primary)]/30">
                                  {activeCount} active
                                </span>
                              )}
                              {pastCount > 0 && (
                                <span className="meta-mono text-[10px] text-[var(--muted-foreground)] px-2 py-0.5 border border-[var(--border)]">
                                  {pastCount} archived
                                </span>
                              )}
                              <span className={`meta-mono text-[10px] transition-transform duration-300 ${
                                isExpanded ? 'rotate-180' : ''
                              }`}>
                                ▼
                              </span>
                            </div>
                            {/* 移动端统计 */}
                            <div className="md:hidden flex items-center gap-2 pl-12">
                              <span className="meta-mono text-[10px] text-[var(--muted-foreground)]">
                                {group.events.length} 活动
                              </span>
                              <span className={`meta-mono text-[10px] transition-transform duration-300 ${
                                isExpanded ? 'rotate-180' : ''
                              }`}>
                                ▼
                              </span>
                            </div>
                          </button>

                          {/* 年份内活动列表 — 手风琴展开 */}
                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                                className="overflow-hidden"
                              >
                                {group.events.map((event, idx) => (
                                  <EventCard key={event.id} event={event} isLeft={idx % 2 === 0} />
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Tab 02 — Next CTA */}
            {activeTab === 'next' && (
              <div>
                <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                  想要
                  <span className="text-[var(--primary)]">参与</span>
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
