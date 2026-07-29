/**
 * @file 主题详情 /community/forum/[category]/[topicId] — 正文 + 右侧栏 + 回复列表 + 回复编辑器（同页展示）
 *
 * 设计原则：
 *   - 严格 12 栏栅格 — Hero / 正文 + 右侧栏 / 回复列表 / 回复编辑器四段式
 *   - section-marker [ NN ] 数字章节标记
 *   - 主回复使用 ForumReplyItem（左边缘 2px primary 竖条 + 楼中楼折叠）
 *   - 编辑器复用 MarkdownEditor + 工具栏 + 图片上传
 *   - 操作栏复用 ForumActions — 点赞 / 收藏 / 编辑 / 删除
 *   - 右侧栏：楼主信息 + 相关推荐 + 版块导航
 *   - 回复排序：最新 / 最早 / 最热
 *   - 回复列表和回复编辑器在同一页上下展示，无 Tab 切换
 *
 * 视觉层次：
 *   [ 00 ] — Topic           →  Hero（标题 + 元信息 + 正文 + 操作栏）
 *   [ 01 ] — Replies         →  主回复列表（分页 + 楼中楼折叠）+ 排序
 *   [ 02 ] — Your Reply      →  回复编辑器（MarkdownEditor + 发布按钮）
 *
 * 数据流：
 *   - 数据加载逻辑封装在 useTopicDetail hook 中
 *   - 主题编辑 → TopicEditForm 子组件
 *   - 回复列表 → TopicReplies 子组件
 *   - 回复编辑器 → TopicReplyEditor 子组件
 *   - 右侧栏 → TopicSidebar 子组件
 *   - 页面容器仅负责编排与业务回调（点赞/收藏/删除等）
 *
 * 移动端兼容：
 *   - clamp 字号自适应（Hero 最大 56px）
 *   - 操作栏 flex-wrap 自动换行
 *   - 右侧栏在 <md 时隐藏
 *   - 回复编辑器在小屏单栏（MarkdownEditor 已自适应）
 */

'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { RevealTitle, RevealItem } from '@/components/effects/motion-primitives';
import { CollapsingHero, type HeroState } from '@/components/layout/collapsing-hero';
import { Avatar } from '@/components/avatar';
import { MarkdownRenderer } from '@/modules/community/ui/forum-markdown-renderer';
import { SectionLoading } from '@/components';
import { ForumActions } from '@/modules/community/ui/forum-actions';
import { TopicEditForm } from '@/modules/community/ui/forum-topic-edit-form';
import { TopicReplies } from '@/modules/community/ui/forum-topic-replies';
import { TopicReplyEditor } from '@/modules/community/ui/forum-topic-reply-editor';
import { TopicSidebar } from '@/modules/community/ui/forum-topic-sidebar';
import { ReplySortBar, type ReplySortMode } from '@/modules/community/ui/forum-reply-sort-bar';
import { useCollapsingHero } from '@/shared/hooks/use-collapsing-hero';
import { useTopicDetail } from '@/shared/hooks/use-topic-detail';
import { formatDateTime } from '@/shared/utils/utils';
import type { ForumTopicDetail, ForumTopic } from '@/modules/community/types';

export default function TopicDetailPage() {
  const params = useParams<{ category: string; topicId: string }>();
  const router = useRouter();
  const topicId = params?.topicId ?? '';
  const categorySlug = params?.category ?? '';

  // Hero 进入 1s 后自动收缩并悬浮于页首（动画期间锁定滚动）
  const { collapsed: heroCollapsed, onRevealComplete, onTitleClick } = useCollapsingHero();

  const hero: HeroState = {
    collapsed: heroCollapsed,
    capsuleVisible: false,
    onRevealComplete,
    onTitleClick,
  };

  // 数据加载（hook 聚合 topic + replies + currentUser）
  const {
    topic,
    setTopic,
    replies,
    setReplies,
    replyPage,
    setReplyPage,
    replyTotalPages,
    replyTotal,
    loading,
    error,
    setError,
    currentUser,
    loadReplies,
    nestedRepliesLoader,
  } = useTopicDetail(topicId);

  // 回复编辑器状态
  const [replyContent, setReplyContent] = useState('');
  const [replyParentId, setReplyParentId] = useState<string | null>(null);
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  // 主题编辑状态
  const [editingTopic, setEditingTopic] = useState(false);

  // 回复排序
  const [replySort, setReplySort] = useState<ReplySortMode>('newest');

  // 相关推荐（同版块热门帖子）
  const [relatedTopics, setRelatedTopics] = useState<ForumTopic[]>([]);

  // 加载相关推荐
  useEffect(() => {
    if (!topic?.category?.slug) return;
    let cancelled = false;
    const params = new URLSearchParams();
    params.set('category', topic.category.slug);
    params.set('sort', 'hot');
    params.set('page_size', '6');
    fetch(`/api/community/community/forum/topics?${params.toString()}`)
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as { items: ForumTopic[] };
        return data.items ?? [];
      })
      .then((items) => {
        if (cancelled || !items) return;
        // 排除当前帖子
        setRelatedTopics(items.filter((t) => t.id !== topic.id).slice(0, 5));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [topic?.category?.slug, topic?.id]);

  // 排序后的回复列表
  const sortedReplies = useMemo(() => {
    const sorted = [...replies];
    switch (replySort) {
      case 'newest':
        sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case 'oldest':
        sorted.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        break;
      case 'hottest':
        sorted.sort((a, b) => b.likeCount - a.likeCount);
        break;
    }
    return sorted;
  }, [replies, replySort]);

  // ===== 主题业务回调 =====

  /** 切换主题点赞（乐观更新） */
  const handleTopicLike = async () => {
    if (!topic) return;
    const wasLiked = topic.isLikedByMe;
    setTopic({
      ...topic,
      isLikedByMe: !wasLiked,
      likeCount: topic.likeCount + (wasLiked ? -1 : 1),
    });
    try {
      const res = await fetch('/api/community/community/forum/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetType: 'topic', targetId: topic.id }),
      });
      if (!res.ok) throw new Error('操作失败');
      const data = (await res.json()) as { liked: boolean; likeCount: number };
      setTopic({ ...topic, isLikedByMe: data.liked, likeCount: data.likeCount });
    } catch {
      setTopic({ ...topic, isLikedByMe: wasLiked, likeCount: topic.likeCount });
    }
  };

  /** 切换主题收藏 */
  const handleTopicFavorite = async () => {
    if (!topic) return;
    const wasFav = topic.isFavoritedByMe;
    setTopic({
      ...topic,
      isFavoritedByMe: !wasFav,
      favoriteCount: topic.favoriteCount + (wasFav ? -1 : 1),
    });
    try {
      const res = await fetch('/api/community/community/forum/favorite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topicId: topic.id }),
      });
      if (!res.ok) throw new Error('操作失败');
      const data = (await res.json()) as { favorited: boolean; favoriteCount: number };
      setTopic({ ...topic, isFavoritedByMe: data.favorited, favoriteCount: data.favoriteCount });
    } catch {
      setTopic({ ...topic, isFavoritedByMe: wasFav, favoriteCount: topic.favoriteCount });
    }
  };

  /** 删除主题 */
  const handleDeleteTopic = async () => {
    if (!topic) return;
    try {
      const res = await fetch(`/api/community/community/forum/topics/${topic.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? '删除失败');
      }
      router.push(`/community/forum/${categorySlug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败');
    }
  };

  // ===== 回复业务回调 =====

  /** 切换回复点赞 */
  const handleReplyLike = async (targetType: 'topic' | 'reply', targetId: string) => {
    setReplies((prev) =>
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
      const res = await fetch('/api/community/community/forum/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetType, targetId }),
      });
      if (!res.ok) throw new Error('操作失败');
      const data = (await res.json()) as { liked: boolean; likeCount: number };
      setReplies((prev) =>
        prev.map((r) =>
          r.id === targetId
            ? { ...r, isLikedByMe: data.liked, likeCount: data.likeCount }
            : r,
        ),
      );
    } catch {
      // 回滚由下一次 loadReplies 修正
    }
  };

  /** 编辑回复（打开编辑器并聚焦） */
  const handleEditReply = (_replyId: string, content: string) => {
    setReplyParentId(null);
    setReplyContent(content);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('forum_editing_reply_id', _replyId);
    }
  };

  /** 删除回复 */
  const handleDeleteReply = async (replyId: string) => {
    try {
      const res = await fetch(`/api/community/community/forum/replies/${replyId}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? '删除失败');
      }
      await loadReplies();
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败');
    }
  };

  /** 提交回复（新建或编辑） */
  const handleSubmitReply = async () => {
    if (!topic) return;
    if (!replyContent.trim()) {
      setReplyError('回复内容不能为空');
      return;
    }
    setSubmittingReply(true);
    setReplyError(null);

    const editingReplyId =
      typeof window !== 'undefined'
        ? sessionStorage.getItem('forum_editing_reply_id')
        : null;

    try {
      if (editingReplyId) {
        const res = await fetch(`/api/community/community/forum/replies/${editingReplyId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contentMarkdown: replyContent }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(data?.error ?? '编辑失败');
        }
        sessionStorage.removeItem('forum_editing_reply_id');
      } else {
        const res = await fetch(`/api/community/community/forum/topics/${topic.id}/replies`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contentMarkdown: replyContent,
            parentReplyId: replyParentId,
          }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(data?.error ?? '发布失败');
        }
      }
      setReplyContent('');
      setReplyParentId(null);
      await loadReplies();
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : '发布失败');
    } finally {
      setSubmittingReply(false);
    }
  };

  /** 取消回复编辑 */
  const handleCancelReply = () => {
    setReplyContent('');
    setReplyParentId(null);
    setReplyError(null);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('forum_editing_reply_id');
    }
  };

  /** 触发楼中楼回复（指定 parentReplyId） */
  const handleReplyToParent = (parentReplyId: string) => {
    setReplyParentId(parentReplyId);
    setReplyContent('');
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('forum_editing_reply_id');
    }
  };

  // ===== 渲染分支 =====

  if (loading && !topic) {
    return (
      <main className="relative pt-16 min-h-screen flex items-center justify-center">
        <SectionLoading label="Loading..." />
      </main>
    );
  }

  if (error && !topic) {
    return (
      <main className="relative pt-16 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="meta-mono text-[var(--destructive)] mb-4">{error}</div>
          <Link
            href={`/community/forum/${categorySlug}`}
            className="meta-mono text-[var(--primary)] underline-grow"
          >
            ← 返回版块
          </Link>
        </div>
      </main>
    );
  }

  if (!topic) return null;

  const isAuthor = !!currentUser && currentUser.id === topic.authorId;
  const isCurrentUserAdmin = !!currentUser && currentUser.role === 'admin';
  const isLoggedIn = !!currentUser;

  return (
    <main className="relative pt-16">
      {/* ============ [ 00 ] Topic Hero — 1s 后自动收缩悬浮（仅标题/元信息） ============ */}
      <CollapsingHero
        index="00"
        label="Topic"
        hero={hero}
        minHeight="50vh"
        sidebarBottom={
          <Link
            href={`/community/forum/${categorySlug}`}
            className="meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors inline-block mt-2 text-[11px]"
          >
            ← 返回
          </Link>
        }
      >
        <div
          className={`overflow-hidden transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
            hero.collapsed ? 'max-h-0 opacity-0' : 'max-h-[100px] opacity-100'
          }`}
        >
          <RevealItem>
            <div className="flex items-center gap-2 mb-6 meta-mono text-[var(--muted-foreground)]">
              <Link href="/community" className="hover:text-[var(--primary)] transition-colors">
                Forum
              </Link>
              <span>/</span>
              <Link
                href={`/community/forum/${categorySlug}`}
                className="hover:text-[var(--primary)] transition-colors"
              >
                {topic.category?.name ?? categorySlug}
              </Link>
            </div>
          </RevealItem>
        </div>

        <div
          className={`overflow-hidden transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
            hero.collapsed ? 'max-h-0 opacity-0' : 'max-h-[100px] opacity-100'
          }`}
        >
          {(topic.isPinned || topic.isFeatured) && (
            <RevealItem>
              <div className="flex gap-2 mb-4">
                {topic.isPinned && (
                  <span className="meta-mono text-[10px] px-2 py-0.5 border border-[var(--primary)] text-[var(--primary)]">
                    PIN
                  </span>
                )}
                {topic.isFeatured && (
                  <span className="meta-mono text-[10px] px-2 py-0.5 border border-[var(--primary)] text-[var(--primary)]">
                    FEAT
                  </span>
                )}
              </div>
            </RevealItem>
          )}
        </div>

        <RevealTitle>
          <h1
            className={`display-serif text-[var(--foreground)] transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
              hero.collapsed
                ? 'cursor-pointer text-[clamp(22px,4vw,36px)] leading-[1.2] mb-0'
                : 'text-[clamp(28px,5vw,56px)] leading-[1.1] mb-6'
            }`}
            onClick={hero.collapsed ? hero.onTitleClick : undefined}
          >
            {topic.title}
            <span
              className={`display-serif italic text-[var(--muted-foreground)] transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                hero.collapsed
                  ? 'text-[clamp(12px,1.6vw,18px)] ml-2 align-baseline'
                  : 'text-[clamp(14px,2vw,24px)] ml-3 align-baseline'
              }`}
            >
              / Topic
            </span>
          </h1>
        </RevealTitle>

        <div
          className={`overflow-hidden transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
            hero.collapsed ? 'max-h-0 opacity-0' : 'max-h-[200px] opacity-100'
          }`}
        >
          <RevealItem>
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-8">
              <Avatar
                email={topic.author?.displayName ?? 'anonymous'}
                displayName={topic.author?.displayName}
                avatarUrl={topic.author?.avatarUrl}
                avatarType={topic.author?.avatarType}
                size={28}
              />
              <span className="font-mono text-[13px] text-[var(--foreground)]">
                {topic.author?.displayName ?? '匿名'}
              </span>
              <span className="meta-mono">·</span>
              <span className="meta-mono normal-case tracking-normal text-[var(--muted-foreground)]">
                {formatDateTime(topic.createdAt)}
              </span>
              <span className="meta-mono">·</span>
              <span className="meta-mono normal-case tracking-normal text-[var(--muted-foreground)]">
                {topic.viewCount} views
              </span>
              <span className="meta-mono">·</span>
              <span className="meta-mono normal-case tracking-normal text-[var(--muted-foreground)]">
                {replyTotal} replies
              </span>
            </div>
          </RevealItem>
        </div>
      </CollapsingHero>

      {/* ============ [ 00 ] Topic Content（Hero 延续 — 正文 + 操作栏） ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-12 sm:py-16 border-b border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto w-full">
          <div className="flex flex-col md:flex-row gap-0">
            <div className="w-full md:flex-1 md:pr-8 lg:pr-12">
              {/* 正文 / 编辑模式 */}
              {editingTopic ? (
                <TopicEditForm
                  topic={topic}
                  onCancel={() => setEditingTopic(false)}
                  onSaved={(updated: ForumTopicDetail) => {
                    setTopic(updated);
                    setEditingTopic(false);
                  }}
                />
              ) : (
                <RevealItem>
                  <MarkdownRenderer content={topic.contentMarkdown} className="mb-8" />
                </RevealItem>
              )}

              {/* 操作栏 — 仅非编辑模式显示 */}
              {!editingTopic && (
                <RevealItem>
                  <ForumActions
                    targetType="topic"
                    targetId={topic.id}
                    likeCount={topic.likeCount}
                    isLikedByMe={topic.isLikedByMe}
                    isAuthor={isAuthor}
                    isLoggedIn={isLoggedIn}
                    isCurrentUserAdmin={isCurrentUserAdmin}
                    showFavorite
                    favoriteCount={topic.favoriteCount}
                    isFavoritedByMe={topic.isFavoritedByMe}
                    onLike={handleTopicLike}
                    onFavorite={handleTopicFavorite}
                    onEdit={async () => setEditingTopic(true)}
                    onDelete={handleDeleteTopic}
                  />
                </RevealItem>
              )}
            </div>

            {/* 右侧栏 — 桌面端显示 */}
            <div className="hidden md:block w-[240px] lg:w-[280px] flex-shrink-0 md:pl-4 md:border-l md:border-[var(--border)]">
              <TopicSidebar topic={topic} relatedTopics={relatedTopics} />
            </div>
          </div>
        </div>
      </section>

      {/* ============ [ 01 ] 回复列表 + [ 02 ] 回复编辑器 ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-16 sm:py-24 border-b border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto w-full">
          <div className="flex flex-col md:flex-row gap-0">
            <div className="w-full md:flex-1 md:pr-8 lg:pr-12">
              {/* 回复排序栏 */}
              <div className="flex items-center justify-between mb-8">
                <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)]">
                  回复 <span className="text-[var(--primary)]">列表</span>
                  <span className="display-serif italic text-[var(--muted-foreground)] text-[clamp(14px,2vw,24px)] ml-3 align-baseline">
                    / Replies
                  </span>
                </h2>
                <ReplySortBar sortMode={replySort} onChange={setReplySort} />
              </div>

              {/* [01] 回复列表 */}
              <TopicReplies
                replies={sortedReplies}
                replyPage={replyPage}
                replyTotalPages={replyTotalPages}
                currentUser={currentUser}
                isCurrentUserAdmin={isCurrentUserAdmin}
                isLoggedIn={isLoggedIn}
                nestedRepliesLoader={nestedRepliesLoader}
                onReplyLike={handleReplyLike}
                onReplyToParent={handleReplyToParent}
                onEditReply={handleEditReply}
                onDeleteReply={handleDeleteReply}
                onSetReplyPage={setReplyPage}
              />

              {/* [02] 回复编辑器 */}
              <div className="mt-20">
                <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                  你的 <span className="text-[var(--primary)]">回复</span>
                  <span className="display-serif italic text-[var(--muted-foreground)] text-[clamp(14px,2vw,24px)] ml-3 align-baseline">
                    / Reply
                  </span>
                </h2>

                <TopicReplyEditor
                  replyContent={replyContent}
                  replyParentId={replyParentId}
                  replyError={replyError}
                  submittingReply={submittingReply}
                  isLoggedIn={isLoggedIn}
                  onContentChange={setReplyContent}
                  onSubmit={handleSubmitReply}
                  onCancel={handleCancelReply}
                />
              </div>
            </div>

            {/* 右侧栏占位 — 桌面端与正文区右侧栏对齐 */}
            <div className="hidden md:block w-[240px] lg:w-[280px] flex-shrink-0" aria-hidden />
          </div>
        </div>
      </section>
    </main>
  );
}
