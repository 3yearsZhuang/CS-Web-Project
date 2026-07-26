/**
 * @file 论坛首页 /forum — 集成搜索 + 版块导航 + 最近主题流
 *
 * 设计原则：
 *   - 严格 12 栏栅格 — Hero / 搜索+版块 / 最近主题 三段式
 *   - StaggerContainer / RevealTitle / RevealItem 影院级揭示
 *   - section-marker [ NN ] 数字章节标记，与 /events /about 一致
 *   - 参考 HackerNews / V2EX 紧凑列表设计 — 一屏内展示更多信息密度
 *
 * 视觉层次：
 *   [ 00 ] — Forum         →  Hero（探讨技术的边界与可能）
 *   ─────────────────────────────────────────
 *   [ 01 ] — Latest        →  最近主题列表（默认 latest，可选 hot/top 排序）+ 搜索
 *   [ 02 ] — Discover      →  搜索框 + 版块快速导航（紧凑行内列表）
 *
 * 数据流：
 *   - GET /api/forum/categories  →  版块列表
 *   - GET /api/forum/topics?page=1&page_size=20&sort=latest  →  最近主题
 *   - GET /api/forum/topics?search=...&sort=...&page=...  →  搜索
 *
 * 移动端兼容：
 *   - clamp 字号自适应（Hero 最大 120px）
 *   - 搜索框在小屏单列
 *   - 版块导航移动端横向滚动
 *   - 主题列表项在小屏堆叠
 */

'use client';

import { useEffect, useState, useCallback, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import { FloatingCapsuleSidebar, type CapsuleTab } from '@/components/floating-capsule-sidebar';
import { PageHeaderBackground } from '@/components/page-header-background';
import { ForumTopicItem } from '@/components/forum/topic-item';
import { useCollapsingHero } from '@/lib/client/use-collapsing-hero';
import type { ForumCategory, ForumTopic, PaginatedTopics } from '@/lib/shared/forum-types';

interface CategoriesResponse {
  items: ForumCategory[];
}

type SortMode = 'latest' | 'hot' | 'top';

const PAGE_SIZE = 20;
const SEARCH_MIN_LEN = 2;
const SEARCH_MAX_LEN = 80;

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: 'latest', label: '最新' },
  { value: 'hot', label: '热门' },
  { value: 'top', label: '顶配' },
];

export default function ForumHomePage() {
  return (
    <Suspense
      fallback={
        <main className="relative pt-16 min-h-screen flex items-center justify-center">
          <div className="meta-mono text-[var(--muted-foreground)]">Loading...</div>
        </main>
      }
    >
      <ForumHomePageContent />
    </Suspense>
  );
}

function ForumHomePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialSearchQuery = searchParams.get('q') ?? '';
  const initialSort = (searchParams.get('sort') as SortMode) ?? 'latest';

  const { collapsed: heroCollapsed, capsuleVisible, onRevealComplete, onTitleClick } = useCollapsingHero();

  const [activeTab, setActiveTab] = useState('latest');

  const forumTabs: CapsuleTab[] = [
    { key: 'latest', num: '01', label: '最近 / Latest' },
    { key: 'discover', num: '02', label: '发现 / Discover' },
  ];

  const [categories, setCategories] = useState<ForumCategory[]>([]);
  const [topics, setTopics] = useState<ForumTopic[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortMode>(initialSort);
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  /** 同步 URL */
  const syncUrl = useCallback(
    (q: string, s: SortMode, p: number) => {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (s !== 'latest') params.set('sort', s);
      if (p > 1) params.set('page', String(p));
      const qs = params.toString();
      router.replace(`/forum${qs ? `?${qs}` : ''}`, { scroll: false });
    },
    [router],
  );

  /** 加载版块 */
  useEffect(() => {
    fetch('/api/forum/categories')
      .then(async (res) => {
        if (!res.ok) throw new Error('加载失败');
        const data = (await res.json()) as CategoriesResponse;
        setCategories(data.items ?? []);
      })
      .catch(() => { /* 版块加载失败不阻塞主题列表 */ });
  }, []);

  /** 加载主题（搜索或默认列表） */
  const loadTopics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      const q = searchQuery.trim();
      if (q.length >= SEARCH_MIN_LEN) {
        params.set('search', q);
        setHasSearched(true);
      } else {
        setHasSearched(false);
      }
      params.set('sort', sort);
      params.set('page', String(page));
      params.set('page_size', String(PAGE_SIZE));
      const res = await fetch(`/api/forum/topics?${params.toString()}`);
      if (!res.ok) throw new Error('加载失败');
      const data = (await res.json()) as PaginatedTopics;
      setTopics(data.items ?? []);
      setTotal(data.total ?? 0);
      setTotalPages(data.totalPages ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
      setTopics([]);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, sort, page]);

  useEffect(() => {
    void loadTopics();
    syncUrl(searchQuery, sort, page);
  }, [loadTopics, syncUrl, searchQuery, sort, page]);

  /** 搜索表单提交 */
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    void loadTopics();
  };

  /** 清空搜索 */
  const handleClearSearch = () => {
    setSearchQuery('');
    setPage(1);
    setSort('latest');
    searchInputRef.current?.focus();
  };

  /** 切换排序 */
  const handleSortChange = (s: SortMode) => {
    setSort(s);
    setPage(1);
  };

  /** 点击推荐标签 */
  const handleTagClick = (tag: string) => {
    setSearchQuery(tag);
    setPage(1);
    searchInputRef.current?.focus();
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

  const isInitialLoading = loading && categories.length === 0 && topics.length === 0;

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
        data-section-nav="00|Forum"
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
                    探讨 <span className="text-[var(--primary)]">技术</span>
                    <span
                      className={`transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        heroCollapsed
                          ? 'inline opacity-100 ml-1'
                          : 'block max-h-[1.5em] opacity-100'
                      } overflow-hidden`}
                    >
                      的边界与可能。
                    </span>
                    <span
                      className={`display-serif italic text-[var(--muted-foreground)] transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        heroCollapsed
                          ? 'text-[clamp(12px,1.6vw,18px)] ml-2 align-baseline'
                          : 'text-[clamp(14px,2vw,24px)] ml-3 align-baseline'
                      }`}
                    >
                      / Forum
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
                      多版块社区，从 Web 到算法，从开源到硬件。
                      <span className="serif-italic text-[var(--foreground)]">
                        在这里，每个问题都值得被认真回答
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

      {/* ============ Tab 合并区 ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-16 sm:py-24 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto w-full md:pl-[72px] lg:pl-[88px]">
          {/* 悬浮胶囊侧边栏（桌面端） + 移动端 Tab 条 */}
          <FloatingCapsuleSidebar
            visible={capsuleVisible}
            tabs={forumTabs}
            activeKey={activeTab}
            onTabChange={(key) => setActiveTab(key)}
          />

          {/* 内容区 */}
          <div>
            {/* Tab 01 — 最近主题 */}
            {activeTab === 'latest' && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10 sm:mb-16">
                  <div>
                    <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-4">
                      {hasSearched ? '搜索结果' : '最近主题'}
                      {hasSearched && (
                        <span className="text-[var(--primary)] ml-2">
                          「{searchQuery.trim()}」
                        </span>
                      )}
                    </h2>
                    <p className="meta-mono normal-case tracking-normal text-[var(--muted-foreground)] text-[13px]">
                      {hasSearched
                        ? loading
                          ? '// 搜索中...'
                          : error
                            ? `// ${error}`
                            : `// 找到 ${total} 条结果`
                        : '// 全站最新发布的主题'}
                    </p>
                  </div>
                  {/* 排序切换 + 发帖 CTA */}
                  <div className="flex items-center gap-3">
                    {/* 排序按钮组 */}
                    <div className="flex gap-0">
                      {SORT_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => handleSortChange(opt.value)}
                          className={`whitespace-nowrap px-4 py-2 text-[11px] font-mono uppercase tracking-wider border border-[var(--border)] transition-colors focus-amber ${
                            sort === opt.value
                              ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                              : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--primary)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <Link href="/forum/new" className="btn-primary-sm focus-amber whitespace-nowrap">
                      <span className="text-[14px] leading-none">+</span>
                      发帖
                    </Link>
                  </div>
                </div>

                {/* 结果列表 */}
                {!hasSearched && loading ? (
                  <div className="py-16 text-center meta-mono text-[var(--muted-foreground)]">
                    Loading...
                  </div>
                ) : hasSearched && loading ? (
                  <div className="py-16 text-center meta-mono text-[var(--muted-foreground)]">
                    Searching...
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
                ) : topics.length === 0 ? (
                  <div className="py-16 text-center">
                    <div className="meta-mono text-[var(--muted-foreground)] mb-6">
                      {hasSearched ? '// 没有找到匹配的主题' : '暂无主题，来发布第一条吧'}
                    </div>
                    {hasSearched ? (
                      <button
                        onClick={handleClearSearch}
                        className="meta-mono text-[var(--primary)] underline-grow"
                      >
                        清空搜索 ←
                      </button>
                    ) : (
                      <Link href="/forum/new" className="meta-mono text-[var(--primary)] underline-grow">
                        发起新主题 →
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="border-t border-[var(--border)]">
                    {topics.map((topic, idx) => (
                      <ForumTopicItem
                        key={topic.id}
                        topic={topic}
                        showCategory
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
            )}

            {/* Tab 02 — 发现（搜索 + 版块导航） */}
            {activeTab === 'discover' && (
              <div>
                <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-4">
                  搜索 <span className="text-[var(--primary)]">主题</span>
                  <span className="ark-divider ml-2">Search & Browse</span>
                </h2>
                <p className="meta-mono normal-case tracking-normal text-[var(--muted-foreground)] text-[13px] mb-10">
                  {'// 输入关键词检索标题与正文，或浏览版块快速导航'}
                </p>

                {/* 搜索表单 */}
                <form onSubmit={handleSearchSubmit} className="mb-12">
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
                        placeholder="输入关键词..."
                        aria-label="搜索关键词"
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
                  <div className="mt-2 meta-mono normal-case tracking-normal text-[var(--muted-foreground)] text-[11px]">
                    {searchQuery.length} / {SEARCH_MAX_LEN} chars
                  </div>
                </form>

                {/* 版块快速导航 — 紧凑列表 */}
                {categories.length > 0 && (
                  <div>
                    <div className="meta-mono text-[11px] mb-4">
                      {'// 版块快速导航 — '}
                      <span className="text-[var(--primary)] tabular-nums">{categories.length}</span>
                      {' Sections'}
                    </div>
                    <div className="border-t border-[var(--border)]">
                      {categories.map((cat, idx) => (
                        <Link
                          key={cat.id}
                          href={`/forum/${cat.slug}`}
                          className="flex items-center gap-4 sm:gap-6 py-3.5 sm:py-4 border-b border-[var(--border)] group focus-amber card-minimal px-2 sm:px-3 hover:bg-[var(--primary)]/[0.03] transition-colors"
                        >
                          {/* 编号 */}
                          <span className="section-marker flex-shrink-0 w-8 sm:w-10">
                            [{String(idx + 1).padStart(2, '0')}]
                          </span>
                          {/* 版块名 + 图标 */}
                          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                            {cat.icon && (
                              <span className="meta-mono text-[var(--muted-foreground)] text-[13px] flex-shrink-0">
                                {cat.icon}
                              </span>
                            )}
                            <span className="display-serif text-[clamp(16px,2.5vw,22px)] text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors truncate">
                              {cat.name}
                            </span>
                          </div>
                          {/* 描述 — 桌面端显示 */}
                          {cat.description && (
                            <span className="hidden lg:block meta-mono normal-case tracking-normal text-[12px] text-[var(--muted-foreground)] max-w-[280px] truncate flex-shrink">
                              {cat.description}
                            </span>
                          )}
                          {/* 统计 */}
                          <div className="flex items-center gap-3 sm:gap-5 flex-shrink-0">
                            <div className="flex items-baseline gap-1.5">
                              <span className="meta-mono text-[10px]">T</span>
                              <span className="font-mono text-[13px] text-[var(--foreground)] tabular-nums">
                                {cat.topicCount}
                              </span>
                            </div>
                            <div className="flex items-baseline gap-1.5">
                              <span className="meta-mono text-[10px]">P</span>
                              <span className="font-mono text-[13px] text-[var(--foreground)] tabular-nums">
                                {cat.postCount}
                              </span>
                            </div>
                            <span className="meta-mono text-[var(--muted-foreground)] opacity-0 group-hover:opacity-100 transition-opacity text-[10px] hidden sm:inline">
                              →
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* 推荐搜索标签 */}
                <div className="mt-8 flex flex-wrap gap-2">
                  {['Next.js', 'TypeScript', 'Tailwind CSS', 'Rust', '算法', '开源', 'AI'].map((tag) => (
                    <button
                      key={tag}
                      onClick={() => handleTagClick(tag)}
                      className="meta-mono text-[11px] px-3 py-1.5 border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-colors focus-amber"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
