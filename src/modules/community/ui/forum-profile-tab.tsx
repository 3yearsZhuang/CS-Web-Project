/**
 * @file 个人主页论坛 Tab — 我的主题 / 我的回复 / 我的收藏
 *
 * 设计原则：
 *   - 三段 sub-tab 切换：topics / replies / favorites
 *   - section-marker [ NN ] 数字章节标记
 *   - 我的主题 / 我的收藏 — 复用 ForumTopicItem
 *   - 我的回复 — 自定义行布局（回复摘要 + 所属主题链接）
 *   - 分页器 — 与全站统一的 meta-mono 风格
 *
 * 视觉层次：
 *   [ 01 ] Topics     →  我发布的主题列表
 *   [ 02 ] Replies    →  我发布的回复列表（含所属主题）
 *   [ 03 ] Favorites  →  我收藏的主题列表
 *
 * 数据流：
 *   - GET /api/community/community/forum/users/[id]/topics?page=&page_size=  →  我的主题
 *   - GET /api/community/community/forum/users/[id]/replies?page=&page_size= →  我的回复（含 topic 摘要）
 *   - GET /api/community/community/forum/favorites?page=&page_size=          →  我的收藏
 *
 * 移动端兼容：
 *   - sub-tab 在小屏横向滚动
 *   - 列表项在小屏堆叠
 *   - 分页器自适应
 */

'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { ForumTopicItem } from './forum-topic-item';
import { formatDateTime } from '@/shared/utils/utils';
import { SectionLoading } from '@/components';
import type {
  ForumTopic,
  ForumReplyDetail,
  PaginatedTopics,
  PaginatedReplies,
} from '@/modules/community/types';

const PAGE_SIZE = 10;

/** Sub-tab 类型 */
type ForumSubTab = 'topics' | 'replies' | 'favorites';

/** Sub-tab 配置 */
const SUB_TABS: { value: ForumSubTab; label: string; num: string }[] = [
  { value: 'topics', label: 'Topics', num: '01' },
  { value: 'replies', label: 'Replies', num: '02' },
  { value: 'favorites', label: 'Favorites', num: '03' },
];

interface ProfileForumTabProps {
  /** 当前登录用户 ID */
  userId: string;
}

/** 截断回复内容用于预览 */
function truncateContent(content: string, maxLen = 140): string {
  const text = content.replace(/[#*`>\-!\[\]()]/g, '').replace(/\s+/g, ' ').trim();
  return text.length > maxLen ? `${text.slice(0, maxLen)}...` : text;
}

export function ProfileForumTab({ userId }: ProfileForumTabProps) {
  const [activeSubTab, setActiveSubTab] = useState<ForumSubTab>('topics');

  // 主题列表（topics / favorites 共用）
  const [topics, setTopics] = useState<ForumTopic[]>([]);
  // 回复列表
  const [replies, setReplies] = useState<ForumReplyDetail[]>([]);

  // 分页状态
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);

  // 加载状态
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** 加载数据 — 由 activeSubTab 与 page 触发 */
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let url: string;
      if (activeSubTab === 'topics') {
        url = `/api/community/community/forum/users/${userId}/topics?page=${page}&page_size=${PAGE_SIZE}`;
      } else if (activeSubTab === 'replies') {
        url = `/api/community/community/forum/users/${userId}/replies?page=${page}&page_size=${PAGE_SIZE}`;
      } else {
        url = `/api/community/community/forum/favorites?page=${page}&page_size=${PAGE_SIZE}`;
      }

      const res = await fetch(url);
      if (!res.ok) {
        throw new Error('加载失败');
      }

      if (activeSubTab === 'replies') {
        const data = (await res.json()) as PaginatedReplies;
        setReplies(data.items ?? []);
        setTopics([]);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 0);
      } else {
        const data = (await res.json()) as PaginatedTopics;
        setTopics(data.items ?? []);
        setReplies([]);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 0);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
      setTopics([]);
      setReplies([]);
      setTotal(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, [activeSubTab, page, userId]);

  // sub-tab 或 page 变化时重新加载
  useEffect(() => {
    void loadData();
  }, [loadData]);

  /** 切换 sub-tab — 重置分页 */
  const handleTabChange = (tab: ForumSubTab) => {
    if (tab === activeSubTab) return;
    setActiveSubTab(tab);
    setPage(1);
  };

  /** 当前页码范围（最多显示 5 个） */
  const pageNums = (() => {
    const max = totalPages;
    const cur = page;
    const range: number[] = [];
    const start = Math.max(1, Math.min(cur - 2, max - 4));
    const end = Math.min(max, start + 4);
    for (let i = start; i <= end; i++) range.push(i);
    return range;
  })();

  return (
    <div className="grid grid-cols-12 gap-0 border-t border-[var(--border)]">
      <div className="col-span-12 md:col-span-2 mb-6 md:mb-0 md:pr-6">
        {/* Sub-tab 导航 — 移动端横向滚动 */}
        <div className="flex md:flex-col gap-4 md:gap-5 overflow-x-auto md:overflow-visible -mx-4 px-4 md:mx-0 md:px-0">
          {SUB_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => handleTabChange(tab.value)}
              className={`focus-amber text-left transition-opacity shrink-0 ${
                activeSubTab === tab.value
                  ? 'opacity-100'
                  : 'opacity-40 hover:opacity-70'
              }`}
            >
              <div className="section-marker">[ {tab.num} ]</div>
              <div className="meta-mono mt-2">{tab.label}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="col-span-12 md:col-span-10">
        {/* 统计信息 */}
        <div className="flex items-baseline justify-between mb-6 pb-4 border-b border-[var(--border)]">
          <div className="meta-mono text-[var(--muted-foreground)]">
            {loading ? (
              <span>{'// 加载中...'}</span>
            ) : error ? (
              <span className="text-[var(--destructive)]">{'// '}{error}</span>
            ) : total === 0 ? (
              <span>
                {'// '}{activeSubTab === 'topics'
                  ? '暂无发布的主题'
                  : activeSubTab === 'replies'
                    ? '暂无发布的回复'
                    : '暂无收藏的主题'}
              </span>
            ) : (
              <span>
                {'// 共 '}<span className="text-[var(--foreground)] tabular-nums">
                  {total}
                </span>{' '}
                条{activeSubTab === 'topics' ? '主题' : activeSubTab === 'replies' ? '回复' : '收藏'}
              </span>
            )}
          </div>
          {activeSubTab === 'topics' && (
            <Link
              href="/community/forum/new"
              className="meta-mono text-[var(--primary)] underline-grow shrink-0 ml-4"
            >
              发新主题 →
            </Link>
          )}
          {activeSubTab === 'favorites' && (
            <Link
              href="/community"
              className="meta-mono text-[var(--primary)] underline-grow shrink-0 ml-4"
            >
              浏览版块 →
            </Link>
          )}
        </div>

        {/* 内容区 */}
        {loading ? (
          <SectionLoading label="Loading..." />
        ) : error ? (
          <div className="py-12 text-center meta-mono text-[var(--destructive)]">
            {error}
          </div>
        ) : activeSubTab === 'replies' ? (
          replies.length === 0 ? (
            <div className="py-12 text-center">
              <div className="meta-mono text-[var(--muted-foreground)] mb-4">
                [ No Record ]
              </div>
              <p className="text-[14px] text-[var(--muted-foreground)] mb-6">
                {activeSubTab === 'replies'
                  ? '你还没有发布过回复。'
                  : '暂无内容。'}
              </p>
              <Link
                href="/community"
                className="meta-mono text-[var(--primary)] underline-grow"
              >
                浏览论坛 →
              </Link>
            </div>
          ) : (
            <ul>
              {replies.map((reply, idx) => {
                const topicSlug = reply.topic?.category?.slug ?? '';
                const topicHref = topicSlug
                  ? `/community/forum/${topicSlug}/${reply.topicId}`
                  : `/community/forum`;
                return (
                  <li
                    key={reply.id}
                    className={`py-6 ${
                      idx < replies.length - 1
                        ? 'border-b border-[var(--border)]'
                        : ''
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-4 mb-3">
                      {/* 所属主题链接 */}
                      <Link
                        href={topicHref}
                        className="display-serif text-[16px] sm:text-[18px] text-[var(--foreground)] hover:text-[var(--primary)] transition-colors line-clamp-1 flex-1 min-w-0"
                      >
                        {reply.topic?.title ?? '（主题已删除）'}
                      </Link>
                      {/* 时间 */}
                      <span className="meta-mono normal-case tracking-normal text-[var(--muted-foreground)] text-[11px] shrink-0">
                        {formatDateTime(reply.createdAt)}
                      </span>
                    </div>
                    {/* 回复内容预览 */}
                    <Link
                      href={topicHref}
                      className="block text-[14px] text-[var(--muted-foreground)] leading-[1.7] hover:text-[var(--foreground)] transition-colors line-clamp-2"
                    >
                      {truncateContent(reply.contentMarkdown)}
                    </Link>
                    {/* 元信息 */}
                    <div className="flex items-center gap-3 mt-3 meta-mono text-[10px] text-[var(--muted-foreground)]">
                      {reply.topic?.category && (
                        <span className="text-[var(--primary)]">
                          {reply.topic.category.name}
                        </span>
                      )}
                      <span>·</span>
                      <span>♥ {reply.likeCount}</span>
                      {reply.parentReplyId && (
                        <>
                          <span>·</span>
                          <span>楼中楼</span>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        ) : topics.length === 0 ? (
          <div className="py-12 text-center">
            <div className="meta-mono text-[var(--muted-foreground)] mb-4">
              [ No Record ]
            </div>
            <p className="text-[14px] text-[var(--muted-foreground)] mb-6">
              {activeSubTab === 'topics'
                ? '你还没有发布过主题。'
                : '你还没有收藏过主题。'}
            </p>
            <Link
              href="/community"
              className="meta-mono text-[var(--primary)] underline-grow"
            >
              浏览论坛 →
            </Link>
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
    </div>
  );
}
