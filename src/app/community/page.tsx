/**
 * @file 社区聚合首页 /community — 论坛 + 博客 + 成员统一 Feed
 *
 * 设计原则：
 *   - 复用论坛页面的 Hero + StaggerContainer + FloatingCapsuleSidebar 视觉语言
 *   - 用判别联合 FeedItem 统一渲染三种内容（topic / post / member）
 *   - 类型 Tab 切换 + 关键词搜索 + 标签筛选三维度过滤
 *
 * 视觉层次：
 *   [ 00 ] — Community    →  Hero（汇聚热爱技术的每一份声音）
 *   ─────────────────────────────────────────
 *   [ 01 ] — Feed          →  聚合信息流（默认全部，可按类型 Tab 筛选）
 *   [ 02 ] — Discover      →  搜索 + 标签云 + 统计
 *
 * 数据流：
 *   - GET /api/community/feed?kind=&tag=&search=&page=  →  聚合 Feed
 *   - GET /api/community/tags                              →  聚合标签
 *   - GET /api/community/feed?stats=1                      →  总览统计
 *
 * 移动端兼容：
 *   - clamp 字号自适应
 *   - Tab 在小屏单行横滚
 *   - Feed 卡片在小屏堆叠
 */

'use client';

import { useEffect, useState, useCallback, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import { FloatingCapsuleSidebar, type CapsuleTab } from '@/components/floating-capsule-sidebar';
import { PageHeaderBackground } from '@/components/page-header-background';
import { FeedItemCard } from '@/modules/community/ui/feed-item-card';
import { useCollapsingHero } from '@/shared/client/use-collapsing-hero';
import type {
  FeedItem,
  FeedKind,
  PaginatedFeed,
  FeedTag,
} from '@/modules/community/types';

interface FeedStats {
  topicCount: number;
  postCount: number;
  memberCount: number;
}

type TabKey = 'all' | FeedKind;

const PAGE_SIZE = 20;
const SEARCH_MIN_LEN = 2;
const SEARCH_MAX_LEN = 80;

const TAB_OPTIONS: { key: TabKey; num: string; label: string }[] = [
  { key: 'all', num: '01', label: '全部 / All' },
  { key: 'topic', num: '02', label: '论坛 / Forum' },
  { key: 'post', num: '03', label: '博客 / Blog' },
  { key: 'member', num: '04', label: '成员 / Members' },
];

const TAB_TO_KIND: Record<TabKey, FeedKind | undefined> = {
  all: undefined,
  topic: 'topic',
  post: 'post',
  member: 'member',
};

export default function CommunityPage() {
  return (
    <Suspense
      fallback={
        <main className="relative pt-16 min-h-screen flex items-center justify-center">
          <div className="meta-mono text-[var(--muted-foreground)]">Loading...</div>
        </main>
      }
    >
      <CommunityPageContent />
    </Suspense>
  );
}

function CommunityPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialSearchQuery = searchParams.get('q') ?? '';
  const initialTab = (searchParams.get('tab') as TabKey) ?? 'all';

  const { collapsed: heroCollapsed, capsuleVisible, onRevealComplete, onTitleClick } =
    useCollapsingHero();

  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);

  const communityTabs: CapsuleTab[] = TAB_OPTIONS.map((t) => ({
    key: t.key,
    num: t.num,
    label: t.label,
  }));

  const [items, setItems] = useState<FeedItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [tags, setTags] = useState<FeedTag[]>([]);
  const [stats, setStats] = useState<FeedStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  /** 同步 URL */
  const syncUrl = useCallback(
    (q: string, tab: TabKey, p: number, tag: string | null) => {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (tab !== 'all') params.set('tab', tab);
      if (p > 1) params.set('page', String(p));
      if (tag) params.set('tag', tag);
      const qs = params.toString();
      router.replace(`/community${qs ? `?${qs}` : ''}`, { scroll: false });
    },
    [router],
  );

  /** 加载聚合标签 */
  useEffect(() => {
    fetch('/api/community/tags')
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        setTags(data.tags ?? []);
      })
      .catch(() => {
        /* 标签加载失败不阻塞 Feed */
      });

    fetch('/api/community/feed?stats=1')
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as FeedStats;
        setStats(data);
      })
      .catch(() => {
        /* 统计加载失败不阻塞 */
      });
  }, []);

  /** 加载 Feed */
  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      const kind = TAB_TO_KIND[activeTab];
      if (kind) params.set('kind', kind);
      const q = searchQuery.trim();
      if (q.length >= SEARCH_MIN_LEN) params.set('search', q);
      if (selectedTag) params.set('tag', selectedTag);
      params.set('page', String(page));
      params.set('pageSize', String(PAGE_SIZE));

      const res = await fetch(`/api/community/feed?${params.toString()}`);
      if (!res.ok) throw new Error('加载失败');
      const data = (await res.json()) as PaginatedFeed;
      setItems(data.items ?? []);
      setTotal(data.total ?? 0);
      setTotalPages(data.totalPages ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchQuery, selectedTag, page]);

  useEffect(() => {
    void loadFeed();
    syncUrl(searchQuery, activeTab, page, selectedTag);
  }, [loadFeed, syncUrl, searchQuery, activeTab, page, selectedTag]);

  /** Tab 切换 */
  const handleTabChange = (key: string) => {
    setActiveTab(key as TabKey);
    setPage(1);
  };

  /** 搜索提交 */
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    void loadFeed();
  };

  /** 清空搜索 */
  const handleClearSearch = () => {
    setSearchQuery('');
    setSelectedTag(null);
    setPage(1);
    searchInputRef.current?.focus();
  };

  /** 点击标签 */
  const handleTagClick = (tag: string) => {
    setSelectedTag(tag === selectedTag ? null : tag);
    setPage(1);
  };

  /** 分页范围 */
  const pageNums = (() => {
    const max = totalPages;
    const cur = page;
    const range: number[] = [];
    const start = Math.max(1, Math.min(cur - 2, max - 4));
    const end = Math.min(max, start + 4);
    for (let i = start; i <= end; i++) range.push(i);
    return range;
  })();

  const hasSearch = searchQuery.trim().length >= SEARCH_MIN_LEN || !!selectedTag;
  const isInitialLoading = loading && items.length === 0;

  if (isInitialLoading) {
    return (
      <main className="relative pt-16 min-h-screen flex items-center justify-center">
        <div className="meta-mono text-[var(--muted-foreground)]">Loading...</div>
      </main>
    );
  }

  return (
    <main className="relative pt-16">
      {/* ============ [ 00 ] Hero ============ */}
      <section
        data-section-nav="00|Community"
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
          <PageHeaderBackground pageKey="forum" />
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
                    汇聚<span className="text-[var(--primary)]">技术</span>
                    <span
                      className={`transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        heroCollapsed
                          ? 'inline opacity-100 ml-1'
                          : 'block max-h-[1.5em] opacity-100'
                      } overflow-hidden`}
                    >
                      的每一份声音。
                    </span>
                    <span
                      className={`display-serif italic text-[var(--muted-foreground)] transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        heroCollapsed
                          ? 'text-[clamp(12px,1.6vw,18px)] ml-2 align-baseline'
                          : 'text-[clamp(14px,2vw,24px)] ml-3 align-baseline'
                      }`}
                    >
                      / Community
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
                      论坛主题、博客文章、社区成员，一站浏览。
                      <span className="serif-italic text-[var(--foreground)]">
                        让每个声音被听见，每篇文章被阅读，每位成员被看见
                      </span>
                      。
                    </p>
                  </div>
                </RevealItem>
              </div>
            </div>
          </StaggerContainer>
        </div>
      </section>

      {/* ============ Feed + Tab 合并区 ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-16 sm:py-24 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto w-full md:pl-[72px] lg:pl-[88px]">
          {/* 悬浮胶囊侧边栏 */}
          <FloatingCapsuleSidebar
            visible={capsuleVisible}
            tabs={communityTabs}
            activeKey={activeTab}
            onTabChange={handleTabChange}
          />

          {/* 内容区 */}
          <div>
            {/* 标题 + 统计 */}
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10 sm:mb-16">
              <div>
                <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-4">
                  {hasSearch ? '搜索结果' : '社区动态'}
                  {hasSearch && searchQuery.trim() && (
                    <span className="text-[var(--primary)] ml-2">「{searchQuery.trim()}」</span>
                  )}
                  {selectedTag && (
                    <span className="text-[var(--primary)] ml-2">#{selectedTag}</span>
                  )}
                </h2>
                <p className="meta-mono normal-case tracking-normal text-[var(--muted-foreground)] text-[13px]">
                  {hasSearch
                    ? loading
                      ? '// 搜索中...'
                      : error
                        ? `// ${error}`
                        : `// 找到 ${total} 条结果`
                    : stats
                      ? `// ${stats.topicCount} 主题 · ${stats.postCount} 文章 · ${stats.memberCount} 成员`
                      : '// 聚合论坛、博客、成员的最新动态'}
                </p>
              </div>
            </div>

            {/* 类型 Tab 按钮组（移动端横滚） */}
            <div className="flex gap-0 mb-8 overflow-x-auto sm:overflow-visible -mx-4 sm:mx-0 px-4 sm:px-0">
              {TAB_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => handleTabChange(opt.key)}
                  className={`whitespace-nowrap px-4 py-2 text-[11px] font-mono uppercase tracking-wider border border-[var(--border)] transition-colors focus-amber ${
                    activeTab === opt.key
                      ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                      : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--primary)]'
                  }`}
                >
                  <span className="opacity-60 mr-2">{opt.num}</span>
                  {opt.label.split(' / ')[0]}
                </button>
              ))}
            </div>

            {/* 搜索条 — 仅在 Tab=all 或切换 Tab 时显示 */}
            <form onSubmit={handleSearchSubmit} className="mb-8">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    maxLength={SEARCH_MAX_LEN}
                    placeholder="搜索主题 / 文章 / 成员..."
                    aria-label="搜索社区"
                    className="w-full px-4 py-4 bg-transparent border border-[var(--border)] text-[var(--foreground)] text-[16px] font-mono placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)] focus-amber transition-colors pr-12"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={handleClearSearch}
                      aria-label="清空搜索"
                      className="absolute right-3 top-1/2 -translate-y-1/2 meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors focus-amber w-6 h-6 flex items-center justify-center"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={loading || searchQuery.trim().length < SEARCH_MIN_LEN}
                  className="btn-primary focus-amber disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {loading ? 'Searching...' : 'Search →'}
                </button>
              </div>
              {searchQuery.length > 0 && (
                <div className="mt-2 meta-mono normal-case tracking-normal text-[var(--muted-foreground)] text-[11px]">
                  {searchQuery.length} / {SEARCH_MAX_LEN} chars
                </div>
              )}
            </form>

            {/* 标签筛选条 */}
            {tags.length > 0 && !selectedTag && (
              <div className="mb-8">
                <div className="meta-mono text-[11px] mb-3">
                  {'// 热门标签 — '}
                  <span className="text-[var(--primary)] tabular-nums">{tags.length}</span>
                  {' tags'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {tags.slice(0, 15).map((tag) => (
                    <button
                      key={tag.tag}
                      onClick={() => handleTagClick(tag.tag)}
                      className="meta-mono text-[11px] px-3 py-1.5 border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-colors focus-amber"
                    >
                      {tag.tag}
                      <span className="ml-1 opacity-50">
                        {tag.topicCount + tag.postCount + tag.memberCount}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedTag && (
              <div className="mb-8 flex items-center gap-3">
                <span className="meta-mono text-[11px] text-[var(--muted-foreground)]">
                  {'// 已选标签:'}
                </span>
                <button
                  onClick={() => handleTagClick(selectedTag)}
                  className="meta-mono text-[11px] px-3 py-1.5 border border-[var(--primary)] text-[var(--primary)] hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] transition-colors focus-amber"
                >
                  {selectedTag} ✕
                </button>
              </div>
            )}

            {/* Feed 列表 */}
            {loading ? (
              <div className="py-16 text-center meta-mono text-[var(--muted-foreground)]">
                {hasSearch ? 'Searching...' : 'Loading...'}
              </div>
            ) : error ? (
              <div className="py-16 text-center">
                <div className="meta-mono text-[var(--destructive)] mb-6">{error}</div>
                <button
                  onClick={() => window.location.reload()}
                  className="meta-mono text-[var(--primary)] underline-grow"
                >
                  重试
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="py-16 text-center">
                <div className="meta-mono text-[var(--muted-foreground)] mb-6">
                  {hasSearch ? '// 没有找到匹配的内容' : '// 社区暂无内容'}
                </div>
                {hasSearch && (
                  <button
                    onClick={handleClearSearch}
                    className="meta-mono text-[var(--primary)] underline-grow"
                  >
                    清空筛选 ←
                  </button>
                )}
              </div>
            ) : (
              <div className="border-t border-[var(--border)]">
                {items.map((item, idx) => (
                  <FeedItemCard
                    key={`${item.kind}-${item.data.id}`}
                    item={item}
                    index={(page - 1) * PAGE_SIZE + idx + 1}
                  />
                ))}
              </div>
            )}

            {/* 分页 */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 py-8 mt-4 border-t border-[var(--border)]">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="meta-mono px-3 py-1.5 border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-colors disabled:opacity-30 focus-amber"
                >
                  ←
                </button>
                {pageNums.map((n) => (
                  <button
                    key={n}
                    onClick={() => setPage(n)}
                    className={`font-mono text-[12px] px-3 py-1.5 border transition-colors focus-amber ${
                      page === n
                        ? 'border-[var(--primary)] text-[var(--primary)] bg-[var(--primary)]/5'
                        : 'border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:border-[var(--primary)]'
                    }`}
                  >
                    {String(n).padStart(2, '0')}
                  </button>
                ))}
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="meta-mono px-3 py-1.5 border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-colors disabled:opacity-30 focus-amber"
                >
                  →
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
