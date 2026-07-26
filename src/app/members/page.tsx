/**
 * @file 成员名录 / 技术墙（/members）
 *
 * 设计原则：
 *   - 严格遵循设计规范：12 栏栅格 + Hero 折叠 + section-marker
 *   - 技术标签筛选：按方向快速过滤成员
 *   - 卡片展示：头像 + 姓名 + 标签 + GitHub + 简介
 *   - 无圆角、无阴影、极简卡片风格
 *
 * 视觉层次：
 *   [ 00 ] — 成员 / Members       →  Hero
 *   ─────────────────────────────────────────
 *   [ 01 ] — 技术墙               →  标签筛选 + 成员卡片网格
 *
 * 数据流：
 *   - GET /api/members?tag=xxx → { members: MemberItem[] }
 *   - GET /api/members?all=tags → { tags: string[] }
 *
 * 移动端兼容：
 *   - 卡片网格小屏 2 列 → md 3 列 → lg 4 列
 *   - 筛选标签可横向滚动
 */

'use client';

import Link from 'next/link';
import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import { PageHeaderBackground } from '@/components/page-header-background';
import { Avatar } from '@/components/avatar';
import { useCollapsingHero } from '@/lib/client/use-collapsing-hero';
import { useCallback, useEffect, useState } from 'react';

interface MemberItem {
  id: string;
  displayName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  avatarType: string;
  githubUrl: string | null;
  websiteUrl: string | null;
  techTags: string[];
  role: string;
  joinedAt: string;
}

function formatJoinDate(iso: string): string {
  const d = new Date(iso + 'Z');
  if (isNaN(d.getTime())) return '—';
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function MembersPage() {
  const { collapsed: heroCollapsed, capsuleVisible, onRevealComplete, onTitleClick } = useCollapsingHero();

  const [members, setMembers] = useState<MemberItem[]>([]);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [selectedTag, setSelectedTag] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMembers = useCallback(async (tag?: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (tag) params.set('tag', tag);
      const res = await fetch(`/api/members?${params.toString()}`);
      if (!res.ok) throw new Error('加载失败');
      const data = await res.json();
      setMembers(data.members || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchTags = useCallback(async () => {
    try {
      const res = await fetch('/api/members?all=tags');
      if (!res.ok) return;
      const data = await res.json();
      setAllTags(data.tags || []);
    } catch {
      // 标签加载失败不阻塞页面
    }
  }, []);

  useEffect(() => {
    fetchMembers(selectedTag);
  }, [fetchMembers, selectedTag]);

  useEffect(() => {
    fetchTags();
  }, [fetchTags]);

  if (loading && members.length === 0) {
    return (
      <main className="relative pt-16 min-h-screen flex items-center justify-center">
        <div className="meta-mono text-[var(--muted-foreground)]">Loading...</div>
      </main>
    );
  }

  if (error && members.length === 0) {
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
      <section
        data-section-nav="00|Members"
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
          <PageHeaderBackground pageKey="members" />
        </div>
        <div className="relative z-10 max-w-[1600px] mx-auto w-full">
          <StaggerContainer onComplete={onRevealComplete}>
            <div className="grid grid-cols-12 gap-0">
              <div className={`col-span-12 md:col-span-2 ${heroCollapsed ? 'mb-0' : 'mb-6 md:mb-0'}`}>
                <div className="section-marker">[ 00 ]</div>
              </div>
              <div className="col-span-12 md:col-span-10">
                <RevealTitle>
                  <h1
                    className={`display-serif text-[var(--foreground)] transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      heroCollapsed
                        ? 'cursor-pointer text-[clamp(22px,4vw,36px)] leading-[1.2]'
                        : 'text-[clamp(36px,7vw,88px)] leading-[1.05] sm:leading-[0.95]'
                    }`}
                    onClick={heroCollapsed ? onTitleClick : undefined}
                  >
                    技术
                    <span className="text-[var(--primary)]">墙</span>
                    <span
                      className={`display-serif italic text-[var(--muted-foreground)] transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        heroCollapsed
                          ? 'text-[clamp(12px,1.6vw,18px)] ml-2 align-baseline'
                          : 'text-[clamp(14px,2vw,24px)] ml-3 align-baseline'
                      }`}
                    >
                      / Members
                    </span>
                  </h1>
                </RevealTitle>
                <RevealItem>
                  <div
                    className={`overflow-hidden transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      heroCollapsed ? 'max-h-[14px] opacity-30 mt-1' : 'max-h-[200px] opacity-100 mt-6 sm:mt-10'
                    }`}
                  >
                    <p
                      className={`max-w-2xl text-[var(--muted-foreground)] leading-[1.8] line-clamp-1 transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        heroCollapsed ? 'text-[9px]' : 'text-[15px] sm:text-[16px]'
                      }`}
                    >
                      按技术方向寻找同好，连接每一个
                      <span className="serif-italic text-[var(--foreground)]">有趣的灵魂</span>
                      。
                    </p>
                  </div>
                </RevealItem>
              </div>
            </div>
          </StaggerContainer>
        </div>
      </section>

      {/* ============ 成员列表 ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-16 sm:py-24 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto w-full">
          <div className="grid grid-cols-12 gap-0 mb-10 sm:mb-16">
            <div className="col-span-12 md:col-span-2">
              <div className="section-marker">[ 01 ]</div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] leading-[1.05]">
                技术
                <span className="text-[var(--primary)]">墙</span>
                <span className="text-[var(--muted-foreground)]"> / Tech Wall</span>
              </h2>
            </div>
          </div>

          {/* 标签筛选 */}
          {allTags.length > 0 && (
            <div className="mb-10">
              <div className="flex gap-0 overflow-x-auto pb-2 flex-wrap">
                <button
                  onClick={() => setSelectedTag('')}
                  className={`whitespace-nowrap px-4 py-2 text-[11px] font-mono uppercase tracking-wider border border-[var(--border)] transition-colors ${
                    selectedTag === ''
                      ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                      : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--primary)]'
                  }`}
                >
                  全部 ({members.length})
                </button>
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setSelectedTag(tag === selectedTag ? '' : tag)}
                    className={`whitespace-nowrap px-4 py-2 text-[11px] font-mono uppercase tracking-wider border border-[var(--border)] transition-colors ${
                      selectedTag === tag
                        ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                        : 'bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--primary)]'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 成员卡片网格 */}
          {loading ? (
            <div className="py-12 text-center meta-mono text-[var(--muted-foreground)]">
              Loading...
            </div>
          ) : members.length === 0 ? (
            <div className="py-12 text-center meta-mono text-[var(--muted-foreground)]">
              {selectedTag ? `暂无 "${selectedTag}" 方向的成员` : '暂无成员'}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {members.map((member) => (
                <Link
                  key={member.id}
                  href={`/users/${member.id}`}
                  className="card-minimal group block focus-amber"
                >
                  <article className="border border-[var(--border)] p-5 sm:p-6 hover:border-[var(--primary)] transition-colors h-full flex flex-col">
                    <div className="flex items-center gap-4 mb-4">
                      <Avatar
                        email={member.id}
                        displayName={member.displayName}
                        avatarUrl={member.avatarUrl}
                        avatarType={member.avatarType}
                        size={48}
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="display-serif text-[16px] sm:text-[18px] text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors truncate">
                          {member.displayName || '未命名用户'}
                        </h3>
                        <div className="meta-mono text-[10px] text-[var(--muted-foreground)] mt-0.5">
                          {formatJoinDate(member.joinedAt)}
                        </div>
                      </div>
                    </div>

                    {member.bio && (
                      <p className="text-[13px] text-[var(--muted-foreground)] leading-[1.6] line-clamp-2 mb-4">
                        {member.bio}
                      </p>
                    )}

                    <div className="mt-auto">
                      {member.techTags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {member.techTags.slice(0, 4).map((tag) => (
                            <span key={tag} className="tag-badge text-[10px]">
                              {tag}
                            </span>
                          ))}
                          {member.techTags.length > 4 && (
                            <span className="meta-mono text-[10px] text-[var(--muted-foreground)]">
                              +{member.techTags.length - 4}
                            </span>
                          )}
                        </div>
                      )}

                      {member.githubUrl && (
                        <div className="mt-3 meta-mono text-[10px] text-[var(--muted-foreground)] truncate">
                          {member.githubUrl.replace('https://github.com/', 'gh: ')}
                        </div>
                      )}
                    </div>
                  </article>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}