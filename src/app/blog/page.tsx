/**
 * @file 博客列表入口页（/blog）
 *
 * 设计原则：
 *   - 严格遵循 /forum /tools 的 Hero 折叠机制 — sticky + hero-acrylic + 800ms 缓动
 *   - 12 栏栅格 + section-marker [ 00 ] [ 01 ]
 *   - 胶囊侧边栏按分类筛选（全部 / frontend / backend / devops / algorithm / design / tutorial / essay）
 *   - 卡片网格，每篇文章一张卡片，含标题、摘要、作者、分类、发布时间、浏览数、点赞数
 *
 * 视觉层次：
 *   [ 00 ] — 技术博客 / Blog   →  Hero
 *   ─────────────────────────────────────────
 *   [ 01 ] — 文章列表          →  分类过滤 + 搜索 + 卡片网格
 */

'use client';

import Link from 'next/link';
import { Eye, Heart, Calendar, Search } from 'lucide-react';
import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import {
  FloatingCapsuleSidebar,
  type CapsuleTab,
} from '@/components/floating-capsule-sidebar';
import { PageHeaderBackground } from '@/components/page-header-background';
import { useCollapsingHero } from '@/lib/client/use-collapsing-hero';
import { useEffect, useMemo, useState } from 'react';

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  contentMarkdown: string;
  coverImage: string | null;
  category: string;
  tags: string[];
  status: string;
  authorId: string;
  authorName: string | null;
  seriesId: string | null;
  viewCount: number;
  likeCount: number;
  publishedAt: string | null;
  createdAt: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  general: '通用',
  frontend: '前端',
  backend: '后端',
  devops: '运维',
  algorithm: '算法',
  design: '设计',
  tutorial: '教程',
  essay: '随笔',
};

const CATEGORY_TABS: CapsuleTab[] = [
  { key: 'all', num: '01', label: '全部' },
  { key: 'frontend', num: '02', label: '前端' },
  { key: 'backend', num: '03', label: '后端' },
  { key: 'devops', num: '04', label: '运维' },
  { key: 'algorithm', num: '05', label: '算法' },
  { key: 'design', num: '06', label: '设计' },
  { key: 'tutorial', num: '07', label: '教程' },
  { key: 'essay', num: '08', label: '随笔' },
];

function formatDate(iso: string | null): string {
  if (!iso) return '未发布';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '未发布';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function BlogPage() {
  const {
    collapsed: heroCollapsed,
    capsuleVisible,
    onRevealComplete,
    onTitleClick,
  } = useCollapsingHero();

  const [activeTab, setActiveTab] = useState('all');
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // 拉取已发布文章（一次性，分类/搜索均在前端过滤）
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const url = new URL('/api/blog', window.location.origin);
    url.searchParams.set('pageSize', '50');
    fetch(url.toString())
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (cancelled) return;
        setPosts(Array.isArray(data.posts) ? (data.posts as BlogPost[]) : []);
        setTotal(typeof data.total === 'number' ? data.total : 0);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : '加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredPosts = useMemo(() => {
    let list = posts;
    if (activeTab !== 'all') {
      list = list.filter((p) => p.category === activeTab);
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((p) => {
        const title = (p.title || '').toLowerCase();
        const excerpt = (p.excerpt || '').toLowerCase();
        return title.includes(q) || excerpt.includes(q);
      });
    }
    return list;
  }, [posts, activeTab, searchQuery]);

  const activeLabel = useMemo(() => {
    const tab = CATEGORY_TABS.find((t) => t.key === activeTab);
    return tab ? tab.label : '全部';
  }, [activeTab]);

  return (
    <main className="relative pt-16">
      {/* ============ [ 00 ] Hero ============ */}
      <section
        data-section-nav="00|技术博客"
        className={`relative px-4 sm:px-6 md:px-8 flex flex-col justify-center overflow-hidden transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          heroCollapsed
            ? 'sticky top-16 z-30 py-3 sm:py-4 min-h-0 hero-acrylic'
            : 'py-20 sm:py-32 min-h-[50vh]'
        }`}
      >
        <div
          className={`transition-opacity duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
            heroCollapsed ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <PageHeaderBackground pageKey="blog" />
        </div>
        <div className="relative z-10 max-w-[1600px] mx-auto w-full">
          <StaggerContainer onComplete={onRevealComplete}>
            <div
              className={`grid grid-cols-12 gap-0 ${heroCollapsed ? 'items-center' : ''}`}
            >
              <div
                className={`col-span-12 md:col-span-2 ${
                  heroCollapsed ? 'mb-0' : 'mb-6 md:mb-0'
                }`}
              >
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
                    技术博客
                    <span
                      className={`display-serif italic text-[var(--muted-foreground)] transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        heroCollapsed
                          ? 'text-[clamp(12px,1.6vw,18px)] ml-2 align-baseline'
                          : 'text-[clamp(14px,2vw,24px)] ml-3 align-baseline'
                      }`}
                    >
                      / Blog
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
                      深度笔记 · 技术随笔 · 实践复盘
                      <span className="serif-italic text-[var(--foreground)]">
                        。把每一次思考，沉淀为可被复用的文字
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

      {/* ============ [ 01 ] 文章列表 ============ */}
      <section
        data-section-nav="01|文章列表"
        className="px-4 sm:px-6 md:px-8 py-16 sm:py-24 border-t border-[var(--border)]"
      >
        <div className="max-w-[1600px] mx-auto w-full md:pl-[72px] lg:pl-[88px]">
          <FloatingCapsuleSidebar
            visible={capsuleVisible}
            tabs={CATEGORY_TABS}
            activeKey={activeTab}
            onTabChange={setActiveTab}
          />

          <div>
            <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-4">
              {activeLabel}
            </h2>
            <p className="meta-mono normal-case tracking-normal text-[var(--muted-foreground)] text-[13px] mb-10 sm:mb-12">
              {`// 共 ${total} 篇文章 · 当前展示 ${filteredPosts.length} 篇`}
            </p>

            {/* 搜索框（可选） */}
            <div className="relative max-w-xl mb-10 sm:mb-12">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted-foreground)] pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                maxLength={60}
                placeholder="搜索文章标题或摘要..."
                aria-label="搜索文章"
                className="w-full pl-10 pr-4 py-3 bg-transparent border border-[var(--border)] text-[var(--foreground)] text-[14px] font-mono placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)] focus-amber transition-colors"
              />
            </div>

            {/* 列表状态 */}
            {loading ? (
              <div className="py-16 text-center meta-mono text-[var(--muted-foreground)]">
                Loading...
              </div>
            ) : error ? (
              <div className="py-16 text-center">
                <div className="meta-mono text-[var(--destructive)] mb-6">{error}</div>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="meta-mono text-[var(--primary)] underline-grow"
                >
                  重试
                </button>
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="py-16 text-center">
                <div className="meta-mono text-[var(--muted-foreground)] mb-6">
                  {searchQuery.trim() ? '// 没有找到匹配的文章' : '暂无文章'}
                </div>
                {searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="meta-mono text-[var(--primary)] underline-grow"
                  >
                    清空搜索 ←
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredPosts.map((post) => {
                  const categoryLabel =
                    CATEGORY_LABELS[post.category] || post.category || '未分类';
                  return (
                    <Link key={post.id} href={`/blog/${post.slug}`}>
                      <article className="group relative p-6 border border-[var(--border)] transition-colors hover:bg-[var(--primary)]/[0.02] cursor-pointer h-full flex flex-col">
                        <div className="flex items-center justify-between gap-3 mb-4">
                          <span className="meta-mono text-[10px] px-2 py-0.5 border border-[var(--border)] text-[var(--muted-foreground)] uppercase tracking-wider">
                            {categoryLabel}
                          </span>
                          <span className="inline-flex items-center gap-1 meta-mono text-[11px] text-[var(--muted-foreground)] shrink-0">
                            <Calendar className="w-3 h-3" />
                            {formatDate(post.publishedAt || post.createdAt)}
                          </span>
                        </div>

                        <h3 className="display-serif text-[18px] sm:text-[20px] text-[var(--foreground)] mb-2 leading-snug">
                          {post.title}
                        </h3>

                        {post.excerpt && (
                          <p className="text-[13px] sm:text-[14px] text-[var(--muted-foreground)] leading-[1.7] line-clamp-3 mb-4 flex-1">
                            {post.excerpt}
                          </p>
                        )}

                        <div className="flex items-center justify-between gap-3 mt-auto pt-4 border-t border-[var(--border)]">
                          <span className="meta-mono text-[11px] text-[var(--muted-foreground)] truncate">
                            {post.authorName || '匿名作者'}
                          </span>
                          <div className="flex items-center gap-4 meta-mono text-[11px] text-[var(--muted-foreground)] shrink-0">
                            <span className="inline-flex items-center gap-1">
                              <Eye className="w-3 h-3" />
                              {post.viewCount}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Heart className="w-3 h-3" />
                              {post.likeCount}
                            </span>
                          </div>
                        </div>
                      </article>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
