/**
 * @file 主题详情 /forum/[category]/[topicId] — 正文 + 回复列表 + 回复编辑器（同页展示）
 *
 * 设计原则：
 *   - 严格 12 栏栅格 — Hero / 正文 + 操作 / 回复列表 / 回复编辑器四段式
 *   - section-marker [ NN ] 数字章节标记
 *   - 主回复使用 ForumReplyItem（左边缘 2px primary 竖条 + 楼中楼折叠）
 *   - 编辑器复用 MarkdownEditor + 工具栏 + 图片上传
 *   - 操作栏复用 ForumActions — 点赞 / 收藏 / 编辑 / 删除
 *   - 回复列表和回复编辑器在同一页上下展示，无 Tab 切换
 *
 * 视觉层次：
 *   [ 00 ] — Topic           →  Hero（标题 + 元信息 + 正文 + 操作栏）
 *   [ 01 ] — Replies         →  主回复列表（分页 + 楼中楼折叠）
 *   [ 02 ] — Your Reply      →  回复编辑器（MarkdownEditor + 发布按钮）
 *
 * 数据流：
 *   - GET /api/forum/topics/[id]                          →  主题详情
 *   - GET /api/forum/topics/[id]/replies?page=&page_size= →  主回复列表
 *   - GET /api/forum/replies/[id]/nested                  →  楼中楼
 *   - POST /api/forum/like                                →  切换点赞
 *   - POST /api/forum/favorite                            →  切换收藏
 *   - POST /api/forum/topics/[id]/replies                 →  创建回复
 *   - PUT /api/forum/topics/[id]                          →  编辑主题
 *   - DELETE /api/forum/topics/[id]                       →  删除主题
 *   - PUT /api/forum/replies/[id]                         →  编辑回复
 *   - DELETE /api/forum/replies/[id]                      →  删除回复
 *   - GET /api/auth/me                                    →  当前登录用户（鉴权用）
 *
 * 移动端兼容：
 *   - clamp 字号自适应（Hero 最大 56px）
 *   - 操作栏 flex-wrap 自动换行
 *   - 回复编辑器在小屏单栏（MarkdownEditor 已自适应）
 */

'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import { Avatar } from '@/components/avatar';
import { MarkdownRenderer } from '@/components/forum/markdown-renderer';
import { MarkdownEditor } from '@/components/forum/markdown-editor';
import { ForumReplyItem } from '@/components/forum/reply-item';
import { ForumActions } from '@/components/forum/forum-actions';
import { useCollapsingHero } from '@/lib/client/use-collapsing-hero';
import { formatDateTime } from '@/lib/utils';
import type {
  ForumTopicDetail,
  ForumReplyDetail,
  PaginatedReplies,
  NestedRepliesResult,
  CurrentUser,
} from '@/lib/shared/forum-types';

const REPLIES_PAGE_SIZE = 10;

interface CurrentUserResponse {
  user: {
    id: string;
    role: 'user' | 'admin';
  };
}

interface TopicResponse {
  topic: ForumTopicDetail;
}

export default function TopicDetailPage() {
  const params = useParams<{ category: string; topicId: string }>();
  const router = useRouter();
  const topicId = params?.topicId ?? '';
  const categorySlug = params?.category ?? '';

  // Hero 进入 1s 后自动收缩并悬浮于页首（动画期间锁定滚动）
  const { collapsed: heroCollapsed, capsuleVisible, onRevealComplete, onTitleClick } = useCollapsingHero();

  const [topic, setTopic] = useState<ForumTopicDetail | null>(null);
  const [replies, setReplies] = useState<ForumReplyDetail[]>([]);
  const [replyPage, setReplyPage] = useState(1);
  const [replyTotalPages, setReplyTotalPages] = useState(0);
  const [replyTotal, setReplyTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);

  // 回复编辑器
  const [replyContent, setReplyContent] = useState('');
  const [replyParentId, setReplyParentId] = useState<string | null>(null);
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const replyEditorRef = useRef<HTMLDivElement>(null);

  // 主题编辑
  const [editingTopic, setEditingTopic] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [savingTopic, setSavingTopic] = useState(false);
  const [topicEditError, setTopicEditError] = useState<string | null>(null);

  /** 加载当前用户（可选，未登录也允许浏览） */
  useEffect(() => {
    fetch('/api/auth/me')
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as CurrentUserResponse;
        return data.user;
      })
      .then((u) => {
        if (u) setCurrentUser({ id: u.id, role: u.role });
      })
      .catch(() => {
        // 静默失败 — 未登录用户仍可浏览
      });
  }, []);

  /** 加载主题详情 */
  const loadTopic = useCallback(async () => {
    try {
      const res = await fetch(`/api/forum/topics/${topicId}`);
      if (!res.ok) {
        if (res.status === 404) throw new Error('主题不存在或已删除');
        throw new Error('加载失败');
      }
      const data = (await res.json()) as TopicResponse;
      setTopic(data.topic);
      setEditTitle(data.topic.title);
      setEditContent(data.topic.contentMarkdown);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    }
  }, [topicId]);

  /** 加载主回复列表 */
  const loadReplies = useCallback(async () => {
    try {
      const url = `/api/forum/topics/${topicId}/replies?page=${replyPage}&page_size=${REPLIES_PAGE_SIZE}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('加载回复失败');
      const data = (await res.json()) as PaginatedReplies;
      setReplies(data.items ?? []);
      setReplyTotalPages(data.totalPages ?? 0);
      setReplyTotal(data.total ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载回复失败');
    }
  }, [topicId, replyPage]);

  /** 初次加载 */
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([loadTopic(), loadReplies()])
      .catch(() => {
        if (cancelled) return;
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 首次加载依赖 topicId 即可
  }, [topicId]);

  /** 楼中楼加载器 — 传给 ForumReplyItem */
  const nestedRepliesLoader = useCallback(
    async (parentId: string): Promise<NestedRepliesResult | null> => {
      try {
        const res = await fetch(`/api/forum/replies/${parentId}/nested`);
        if (!res.ok) return null;
        return (await res.json()) as NestedRepliesResult;
      } catch {
        return null;
      }
    },
    [],
  );

  /** 切换主题点赞（乐观更新） */
  const handleTopicLike = async () => {
    if (!topic) return;
    const wasLiked = topic.isLikedByMe;
    // 乐观更新
    setTopic({
      ...topic,
      isLikedByMe: !wasLiked,
      likeCount: topic.likeCount + (wasLiked ? -1 : 1),
    });
    try {
      const res = await fetch('/api/forum/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetType: 'topic', targetId: topic.id }),
      });
      if (!res.ok) throw new Error('操作失败');
      const data = (await res.json()) as { liked: boolean; likeCount: number };
      setTopic({
        ...topic,
        isLikedByMe: data.liked,
        likeCount: data.likeCount,
      });
    } catch {
      // 回滚
      setTopic({
        ...topic,
        isLikedByMe: wasLiked,
        likeCount: topic.likeCount,
      });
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
      const res = await fetch('/api/forum/favorite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topicId: topic.id }),
      });
      if (!res.ok) throw new Error('操作失败');
      const data = (await res.json()) as { favorited: boolean; favoriteCount: number };
      setTopic({
        ...topic,
        isFavoritedByMe: data.favorited,
        favoriteCount: data.favoriteCount,
      });
    } catch {
      setTopic({
        ...topic,
        isFavoritedByMe: wasFav,
        favoriteCount: topic.favoriteCount,
      });
    }
  };

  /** 切换回复点赞 */
  const handleReplyLike = async (targetType: 'topic' | 'reply', targetId: string) => {
    // 找到对应回复并乐观更新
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
      const res = await fetch('/api/forum/like', {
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

  /** 保存主题编辑 */
  const handleSaveTopicEdit = async () => {
    if (!topic) return;
    setSavingTopic(true);
    setTopicEditError(null);
    try {
      const res = await fetch(`/api/forum/topics/${topic.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle,
          contentMarkdown: editContent,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? '保存失败');
      }
      const data = (await res.json()) as { topic: ForumTopicDetail };
      setTopic(data.topic);
      setEditingTopic(false);
    } catch (err) {
      setTopicEditError(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSavingTopic(false);
    }
  };

  /** 删除主题 */
  const handleDeleteTopic = async () => {
    if (!topic) return;
    try {
      const res = await fetch(`/api/forum/topics/${topic.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? '删除失败');
      }
      // 跳回版块页
      router.push(`/forum/${categorySlug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败');
    }
  };

  /** 编辑回复（打开编辑器并聚焦） */
  const handleEditReply = async (replyId: string, content: string) => {
    setReplyParentId(null);
    setReplyContent(content);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('forum_editing_reply_id', replyId);
    }
  };

  /** 删除回复 */
  const handleDeleteReply = async (replyId: string) => {
    try {
      const res = await fetch(`/api/forum/replies/${replyId}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? '删除失败');
      }
      await loadReplies();
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败');
    }
  };

  /** 提交回复 */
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
        // 编辑已有回复
        const res = await fetch(`/api/forum/replies/${editingReplyId}`, {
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
        // 新建回复
        const res = await fetch(`/api/forum/topics/${topic.id}/replies`, {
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

  if (loading && !topic) {
    return (
      <main className="relative pt-16 min-h-screen flex items-center justify-center">
        <div className="meta-mono text-[var(--muted-foreground)]">Loading...</div>
      </main>
    );
  }

  if (error && !topic) {
    return (
      <main className="relative pt-16 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="meta-mono text-[var(--destructive)] mb-4">{error}</div>
          <Link
            href={`/forum/${categorySlug}`}
            className="meta-mono text-[var(--primary)] underline-grow"
          >
            ← 返回版块
          </Link>
        </div>
      </main>
    );
  }

  if (!topic) return null;

  const isAuthor =
    !!currentUser && currentUser.id === topic.authorId;
  const isCurrentUserAdmin = !!currentUser && currentUser.role === 'admin';
  const isLoggedIn = !!currentUser;

  return (
    <main className="relative pt-16">
      {/* ============ [ 00 ] Topic Hero — 1s 后自动收缩悬浮（仅标题/元信息） ============ */}
      <section
        data-section-nav="00|Topic"
        className={`relative px-4 sm:px-6 md:px-8 overflow-hidden transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          heroCollapsed
            ? 'sticky top-16 z-30 py-3 sm:py-4 hero-acrylic'
            : 'py-16 sm:py-24 border-b border-[var(--border)]'
        }`}
      >
        <div className="max-w-[1600px] mx-auto w-full">
          <StaggerContainer onComplete={onRevealComplete}>
            <div className={`grid grid-cols-12 gap-0 ${heroCollapsed ? 'items-center' : ''}`}>
              <div className={`col-span-12 md:col-span-2 ${heroCollapsed ? 'mb-0' : 'mb-6 md:mb-0'}`}>
                <div className="section-marker">[ 00 ]</div>
                {/* 返回按键 — 设计在 [ 00 ] 下方 */}
                <Link
                  href={`/forum/${categorySlug}`}
                  className="meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors inline-block mt-2 text-[11px]"
                >
                  ← 返回
                </Link>
              </div>
              <div className="col-span-12 md:col-span-10">
                {/* 面包屑 — 折叠时隐藏 */}
                <div
                  className={`overflow-hidden transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    heroCollapsed ? 'max-h-0 opacity-0' : 'max-h-[100px] opacity-100'
                  }`}
                >
                  <RevealItem>
                    <div className="flex items-center gap-2 mb-6 meta-mono text-[var(--muted-foreground)]">
                      <Link href="/forum" className="hover:text-[var(--primary)] transition-colors">
                        Forum
                      </Link>
                      <span>/</span>
                      <Link
                        href={`/forum/${categorySlug}`}
                        className="hover:text-[var(--primary)] transition-colors"
                      >
                        {topic.category?.name ?? categorySlug}
                      </Link>
                    </div>
                  </RevealItem>
                </div>

                {/* 状态标记 — 折叠时隐藏 */}
                <div
                  className={`overflow-hidden transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    heroCollapsed ? 'max-h-0 opacity-0' : 'max-h-[100px] opacity-100'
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

                {/* 标题 — 折叠时压缩字号 */}
                <RevealTitle>
                  <h1
                    className={`display-serif text-[var(--foreground)] transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      heroCollapsed
                        ? 'cursor-pointer text-[clamp(22px,4vw,36px)] leading-[1.2] mb-0'
                        : 'text-[clamp(28px,5vw,56px)] leading-[1.1] mb-6'
                    }`}
                    onClick={heroCollapsed ? onTitleClick : undefined}
                  >
                    {topic.title}
                    {/* 斜杠内联英文注释 — 标题同行 muted 色 */}
                    <span
                      className={`display-serif italic text-[var(--muted-foreground)] transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        heroCollapsed
                          ? 'text-[clamp(12px,1.6vw,18px)] ml-2 align-baseline'
                          : 'text-[clamp(14px,2vw,24px)] ml-3 align-baseline'
                      }`}
                    >
                      / Topic
                    </span>
                  </h1>
                </RevealTitle>

                {/* 元信息 — 折叠时隐藏 */}
                <div
                  className={`overflow-hidden transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    heroCollapsed ? 'max-h-0 opacity-0' : 'max-h-[200px] opacity-100'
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
              </div>
            </div>
          </StaggerContainer>
        </div>
      </section>

      {/* ============ [ 00 ] Topic Content（Hero 延续 — 正文 + 操作栏，正常流动） ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-12 sm:py-16 border-b border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto w-full">
          <div className="grid grid-cols-12 gap-0">
            <div className="hidden md:block md:col-span-2" aria-hidden />
            <div className="col-span-12 md:col-span-10">
              {/* 正文 / 编辑模式 */}
              {editingTopic ? (
                <RevealItem>
                  <div className="space-y-4">
                    <div>
                      <div className="meta-mono mb-2">Title</div>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        maxLength={120}
                        className="w-full px-4 py-3 bg-transparent border border-[var(--border)] text-[var(--foreground)] text-[16px] focus:outline-none focus:border-[var(--primary)] focus-amber transition-colors"
                      />
                    </div>
                    <div>
                      <div className="meta-mono mb-2">Content</div>
                      <MarkdownEditor
                        value={editContent}
                        onChange={setEditContent}
                        minHeight={300}
                      />
                    </div>
                    {topicEditError && (
                      <div className="meta-mono text-[var(--destructive)]">
                        {topicEditError}
                      </div>
                    )}
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={handleSaveTopicEdit}
                        disabled={savingTopic}
                        className="btn-primary-sm focus-amber"
                      >
                        {savingTopic ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTopic(false);
                          setEditTitle(topic.title);
                          setEditContent(topic.contentMarkdown);
                          setTopicEditError(null);
                        }}
                        disabled={savingTopic}
                        className="btn-outline-sm focus-amber"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </RevealItem>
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
          </div>
        </div>
      </section>

      {/* ============ [ 01 ] 回复列表 + 回复编辑器 ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-16 sm:py-24 border-b border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto w-full">
          <div className="grid grid-cols-12 gap-0">
            <div className="hidden md:block md:col-span-2" aria-hidden />
            <div className="col-span-12 md:col-span-10">
              {/* [01] 回复列表 */}
              <div>
                <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                  回复 <span className="text-[var(--primary)]">列表</span>
                  <span className="display-serif italic text-[var(--muted-foreground)] text-[clamp(14px,2vw,24px)] ml-3 align-baseline">
                    / Replies
                  </span>
                </h2>

                {replies.length === 0 ? (
                  <div className="py-12 text-center meta-mono text-[var(--muted-foreground)] border-t border-[var(--border)]">
                    暂无回复，来发表第一条吧
                  </div>
                ) : (
                  <div className="border-t border-[var(--border)]">
                    {replies.map((reply) => (
                      <ForumReplyItem
                        key={reply.id}
                        reply={reply}
                        currentUserId={currentUser?.id}
                        isCurrentUserAdmin={isCurrentUserAdmin}
                        isLoggedIn={isLoggedIn}
                        nestedRepliesLoader={nestedRepliesLoader}
                        onLike={handleReplyLike}
                        onReply={handleReplyToParent}
                        onEdit={handleEditReply}
                        onDelete={handleDeleteReply}
                      />
                    ))}
                  </div>
                )}

                {/* 分页 */}
                {replyTotalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 py-8 mt-8 border-t border-[var(--border)]">
                    <button
                      onClick={() => setReplyPage((p) => Math.max(1, p - 1))}
                      disabled={replyPage <= 1}
                      className="meta-mono px-3 py-1.5 border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-colors disabled:opacity-30 focus-amber"
                    >
                      ←
                    </button>
                    <span className="meta-mono text-[var(--muted-foreground)]">
                      {String(replyPage).padStart(2, '0')} / {String(replyTotalPages).padStart(2, '0')}
                    </span>
                    <button
                      onClick={() => setReplyPage((p) => Math.min(replyTotalPages, p + 1))}
                      disabled={replyPage >= replyTotalPages}
                      className="meta-mono px-3 py-1.5 border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-colors disabled:opacity-30 focus-amber"
                    >
                      →
                    </button>
                  </div>
                )}
              </div>

              {/* [02] 回复编辑器 */}
              <div ref={replyEditorRef} className="mt-20">
                <h2 className="display-serif text-[clamp(28px,5vw,56px)] text-[var(--foreground)] mb-10 sm:mb-16">
                  你的 <span className="text-[var(--primary)]">回复</span>
                  <span className="display-serif italic text-[var(--muted-foreground)] text-[clamp(14px,2vw,24px)] ml-3 align-baseline">
                    / Reply
                  </span>
                </h2>

                {isLoggedIn ? (
                  <div className="border-t border-[var(--border)] pt-8">
                    {replyParentId && (
                      <div className="mb-3 meta-mono text-[var(--primary)]">
                        {'// 回复楼中楼 (parent: '}{replyParentId.slice(0, 8)}{'...)'}
                        <button
                          onClick={handleCancelReply}
                          className="ml-3 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                        >
                          取消
                        </button>
                      </div>
                    )}
                    <MarkdownEditor
                      value={replyContent}
                      onChange={setReplyContent}
                      placeholder="在此输入你的回复... (支持 Markdown)"
                      minHeight={200}
                    />
                    {replyError && (
                      <div className="mt-3 meta-mono text-[var(--destructive)]">
                        {replyError}
                      </div>
                    )}
                    <div className="flex gap-3 mt-4">
                      <button
                        type="button"
                        onClick={handleSubmitReply}
                        disabled={submittingReply || !replyContent.trim()}
                        className="btn-primary focus-amber disabled:opacity-50"
                      >
                        {submittingReply ? 'Posting...' : '发布回复'}
                      </button>
                      {replyContent && (
                        <button
                          type="button"
                          onClick={handleCancelReply}
                          disabled={submittingReply}
                          className="btn-outline focus-amber"
                        >
                          清空
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="border border-[var(--border)] p-8 sm:p-12 text-center">
                    <p className="meta-mono text-[var(--muted-foreground)] mb-6">
                      {'// 登录后才能参与讨论'}
                    </p>
                    <Link
                      href="/login"
                      className="btn-primary focus-amber"
                    >
                      立即登录 →
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
