/**
 * @file 回复项 — 主题详情页主回复 + 楼中楼折叠
 *
 * 设计原则：
 *   - 两层结构 — 主回复占满宽，楼中楼缩进 ml-6 + 浅色背景 bg-[var(--accent)]/30
 *   - 主回复左边缘 border-l-2 border-[var(--primary)] 强化层级
 *   - 楼中楼默认折叠（>3 条显示「展开 N 条回复」按钮）
 *   - 操作栏复用 ForumActions — 点赞 / 回复 / 编辑 / 删除
 *
 * 视觉层次：
 *   - 主回复：左侧 2px primary 竖条 + 头像 + 作者 + 时间 + 内容 + 操作
 *   - 楼中楼：缩进 + 浅色背景 + 直角边框 + 操作按钮
 *   - 折叠按钮 meta-mono 居中 + ark-divider 风格
 *
 * 移动端兼容：
 *   - 楼中楼缩进在小屏降为 ml-3，背景范围随之收窄
 *   - 操作栏 flex-wrap，按钮等宽
 *   - 字号 clamp(14px, 1.2vw, 15px)
 */

'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import { Avatar } from '@/components/avatar';
import { MarkdownRenderer } from './forum-markdown-renderer';
import { ForumActions } from './forum-actions';
import { formatDateTime } from '@/shared/utils/utils';
import { SectionLoading } from '@/components';
import type { ForumReplyDetail, NestedRepliesResult } from '@/modules/community/types';

interface ForumReplyItemProps {
  /** 主回复数据 */
  reply: ForumReplyDetail;
  /** 当前登录用户 ID（用于判断是否为作者） */
  currentUserId?: string;
  /** 是否为管理员 */
  isCurrentUserAdmin?: boolean;
  /** 是否已登录（控制操作按钮显隐） */
  isLoggedIn?: boolean;
  /** 回复楼中楼加载器 — 由父级传入以避免重复请求 */
  nestedRepliesLoader?: (parentId: string) => Promise<NestedRepliesResult | null>;
  /** 回复按钮回调 — 用于打开楼中楼编辑器 */
  onReply?: (parentReplyId: string) => void;
  /** 编辑回调 */
  onEdit?: (replyId: string, content: string) => void | Promise<void>;
  /** 删除回调 */
  onDelete?: (replyId: string) => Promise<void>;
  /** 主回复点赞回调 — 由父级管理状态（更新 replies 数组） */
  onLike?: (targetType: 'topic' | 'reply', targetId: string) => Promise<void>;
  /** 额外 className */
  className?: string;
}

/** 楼中楼初始展示数量，超过则折叠 */
const NESTED_PREVIEW_LIMIT = 3;

export function ForumReplyItem({
  reply,
  currentUserId,
  isCurrentUserAdmin = false,
  isLoggedIn = false,
  nestedRepliesLoader,
  onReply,
  onEdit,
  onDelete,
  onLike,
  className = '',
}: ForumReplyItemProps) {
  const [nested, setNested] = useState<ForumReplyDetail[]>([]);
  const [nestedTotal, setNestedTotal] = useState(reply.replyCount);
  const [nestedLoading, setNestedLoading] = useState(false);
  const [nestedExpanded, setNestedExpanded] = useState(false);
  const [nestedError, setNestedError] = useState<string | null>(null);

  const isAuthor = !!currentUserId && currentUserId === reply.authorId;

  /** 加载楼中楼 */
  const loadNested = useCallback(async () => {
    if (!nestedRepliesLoader) return;
    setNestedLoading(true);
    setNestedError(null);
    try {
      const result = await nestedRepliesLoader(reply.id);
      if (result) {
        setNested(result.items);
        setNestedTotal(result.total);
        setNestedExpanded(true);
      }
    } catch {
      setNestedError('加载楼中楼失败');
    } finally {
      setNestedLoading(false);
    }
  }, [nestedRepliesLoader, reply.id]);

  /** 切换折叠 */
  const handleToggleNested = () => {
    if (nestedExpanded) {
      setNestedExpanded(false);
    } else if (nested.length > 0) {
      setNestedExpanded(true);
    } else {
      void loadNested();
    }
  };

  const visibleNested = nestedExpanded ? nested : nested.slice(0, NESTED_PREVIEW_LIMIT);
  const hiddenNestedCount = nestedTotal - visibleNested.length;

  /** 楼中楼点赞 — 本组件自行管理 nested 状态（父级只管主回复） */
  const handleNestedLike = async (
    targetType: 'topic' | 'reply',
    targetId: string,
  ) => {
    // 乐观更新本地 nested 状态
    setNested((prev) =>
      prev.map((r) => {
        if (r.id === targetId) {
          const wasLiked = r.isLikedByMe;
          return {
            ...r,
            isLikedByMe: !wasLiked,
            likeCount: r.likeCount + (wasLiked ? -1 : 1),
          };
        }
        return r;
      }),
    );
    try {
      const res = await fetch('/api/forum/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetType, targetId }),
      });
      if (!res.ok) throw new Error('操作失败');
      const data = (await res.json()) as { liked: boolean; likeCount: number };
      setNested((prev) =>
        prev.map((r) =>
          r.id === targetId
            ? { ...r, isLikedByMe: data.liked, likeCount: data.likeCount }
            : r,
        ),
      );
    } catch {
      // 回滚 — 重新加载楼中楼
      void loadNested();
    }
  };

  return (
    <article
      className={`relative border-l-2 border-[var(--primary)] pl-4 sm:pl-6 py-5 ${className}`}
    >
      {/* 头部 — 作者 + 时间 */}
      <header className="flex items-center gap-3 mb-4">
        <Link
          href={`/users/${reply.authorId}`}
          className="flex items-center gap-3 hover:opacity-80 transition-opacity"
        >
          <Avatar
            email={reply.author?.email ?? 'anonymous'}
            displayName={reply.author?.displayName}
            avatarUrl={reply.author?.avatarUrl}
            avatarType={reply.author?.avatarType}
            size={28}
          />
          <div className="flex flex-col gap-0.5">
            <span className="font-mono text-[13px] text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors">
              {reply.author?.displayName ?? '匿名'}
            </span>
            <span className="meta-mono normal-case tracking-normal text-[var(--muted-foreground)]">
              {formatDateTime(reply.createdAt)}
            </span>
          </div>
        </Link>
      </header>

      {/* 内容 */}
      <MarkdownRenderer
        content={reply.contentMarkdown}
        className="mb-4"
      />

      {/* 操作栏 */}
      <ForumActions
        targetType="reply"
        targetId={reply.id}
        likeCount={reply.likeCount}
        isLikedByMe={reply.isLikedByMe}
        isAuthor={isAuthor}
        isLoggedIn={isLoggedIn}
        isCurrentUserAdmin={isCurrentUserAdmin}
        onLike={onLike}
        onReply={() => onReply?.(reply.id)}
        onEdit={async () => onEdit?.(reply.id, reply.contentMarkdown)}
        onDelete={async () => onDelete?.(reply.id)}
      />

      {/* 楼中楼 */}
      {nestedTotal > 0 && (
        <div className="mt-5 ml-2 sm:ml-4 border-l border-[var(--border)] pl-4 sm:pl-5">
          {/* 折叠/展开按钮 */}
          <button
            type="button"
            onClick={handleToggleNested}
            disabled={nestedLoading}
            className="meta-mono text-[var(--primary)] hover:opacity-70 transition-opacity focus-amber disabled:opacity-50 py-2 min-h-[44px]"
          >
            {nestedLoading
              ? '加载中...'
              : nestedExpanded
                ? `// 收起楼中楼 (${nestedTotal})`
                : `// 展开楼中楼 (${nestedTotal})`}
          </button>

          {/* 楼中楼列表 */}
          {nestedExpanded && (
            <div className="mt-4 space-y-4">
              {nestedError && (
                <div className="meta-mono text-[var(--destructive)]">
                  {nestedError}
                  <button
                    type="button"
                    onClick={loadNested}
                    className="ml-3 underline hover:text-[var(--foreground)] transition-colors"
                  >
                    重试
                  </button>
                </div>
              )}
              {visibleNested.map((nr) => {
                const nestedIsAuthor =
                  !!currentUserId && currentUserId === nr.authorId;
                return (
                  <div
                    key={nr.id}
                    className="bg-[var(--accent)]/30 border border-[var(--border)] p-3 sm:p-4"
                  >
                    <header className="flex items-center gap-2 mb-3">
                      <Link
                        href={`/users/${nr.authorId}`}
                        className="flex items-center gap-2 hover:opacity-80 transition-opacity py-1 min-h-[44px]"
                      >
                        <Avatar
                          email={nr.author?.email ?? 'anonymous'}
                          displayName={nr.author?.displayName}
                          avatarUrl={nr.author?.avatarUrl}
                          avatarType={nr.author?.avatarType}
                          size={24}
                        />
                        <span className="font-mono text-[12px] text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors">
                          {nr.author?.displayName ?? '匿名'}
                        </span>
                      </Link>
                      <span className="meta-mono normal-case tracking-normal text-[var(--muted-foreground)]">
                        {formatDateTime(nr.createdAt)}
                      </span>
                    </header>
                    <MarkdownRenderer
                      content={nr.contentMarkdown}
                      className="text-[14px] mb-3"
                    />
                    <ForumActions
                      targetType="reply"
                      targetId={nr.id}
                      likeCount={nr.likeCount}
                      isLikedByMe={nr.isLikedByMe}
                      isAuthor={nestedIsAuthor}
                      isLoggedIn={isLoggedIn}
                      isCurrentUserAdmin={isCurrentUserAdmin}
                      compact
                      onLike={handleNestedLike}
                      onEdit={async () => onEdit?.(nr.id, nr.contentMarkdown)}
                      onDelete={async () => onDelete?.(nr.id)}
                    />
                  </div>
                );
              })}
              {hiddenNestedCount > 0 && (
                <button
                  type="button"
                  onClick={loadNested}
                  disabled={nestedLoading}
                  className="meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors focus-amber"
                >
                  {'// 加载更多 '}{hiddenNestedCount}{' 条'}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
