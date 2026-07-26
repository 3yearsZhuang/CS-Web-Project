/**
 * @file 论坛操作栏 — 点赞 / 收藏 / 编辑 / 删除 / 回复
 *
 * 设计原则：
 *   - 单一职责 — 仅负责操作按钮渲染与回调触发，不处理业务逻辑
 *   - 操作鉴权 — isAuthor / isCurrentUserAdmin 控制编辑/删除显隐
 *   - 乐观更新 — 点赞/收藏按钮由父级通过 props 控制 active 状态
 *   - 紧凑模式 compact — 楼中楼用更小尺寸
 *
 * 视觉层次：
 *   - meta-mono 11px + 直角边框 + 1px 发丝线
 *   - 激活态 primary 边框 + primary 文字
 *   - 危险操作（删除）hover 时变 destructive 色
 *   - 中间分割线分隔点赞与编辑操作
 *
 * 移动端兼容：
 *   - flex-wrap 自动换行
 *   - 按钮间距 gap-2 收紧
 *   - 文字按钮在小屏保持可点击（48px 高度足够）
 */

'use client';

import { useState } from 'react';

type TargetType = 'topic' | 'reply';

interface ForumActionsProps {
  /** 操作目标类型 */
  targetType: TargetType;
  /** 操作目标 ID */
  targetId: string;
  /** 点赞数 */
  likeCount: number;
  /** 当前用户是否已点赞 */
  isLikedByMe: boolean;
  /** 是否为作者（控制编辑/删除显隐） */
  isAuthor: boolean;
  /** 是否已登录 */
  isLoggedIn: boolean;
  /** 是否为管理员 */
  isCurrentUserAdmin?: boolean;
  /** 是否显示收藏按钮（仅主题用） */
  showFavorite?: boolean;
  /** 收藏数 */
  favoriteCount?: number;
  /** 当前用户是否已收藏 */
  isFavoritedByMe?: boolean;
  /** 紧凑模式（楼中楼用） */
  compact?: boolean;
  /** 点赞回调 */
  onLike?: (targetType: TargetType, targetId: string) => Promise<void>;
  /** 收藏回调 */
  onFavorite?: (topicId: string) => Promise<void>;
  /** 回复回调（仅回复项用） */
  onReply?: () => void;
  /** 编辑回调 */
  onEdit?: () => Promise<void>;
  /** 删除回调 */
  onDelete?: () => Promise<void>;
  /** 额外 className */
  className?: string;
}

export function ForumActions({
  targetType,
  targetId,
  likeCount,
  isLikedByMe,
  isAuthor,
  isLoggedIn,
  isCurrentUserAdmin = false,
  showFavorite = false,
  favoriteCount = 0,
  isFavoritedByMe = false,
  compact = false,
  onLike,
  onFavorite,
  onReply,
  onEdit,
  onDelete,
  className = '',
}: ForumActionsProps) {
  const [likeBusy, setLikeBusy] = useState(false);
  const [favBusy, setFavBusy] = useState(false);
  const [editBusy, setEditBusy] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const canEdit = isAuthor || isCurrentUserAdmin;

  /** 点赞 */
  const handleLike = async () => {
    if (!isLoggedIn || likeBusy) return;
    setLikeBusy(true);
    try {
      await onLike?.(targetType, targetId);
    } finally {
      setLikeBusy(false);
    }
  };

  /** 收藏 */
  const handleFavorite = async () => {
    if (!isLoggedIn || favBusy || targetType !== 'topic') return;
    setFavBusy(true);
    try {
      await onFavorite?.(targetId);
    } finally {
      setFavBusy(false);
    }
  };

  /** 编辑 */
  const handleEdit = async () => {
    if (!canEdit || editBusy) return;
    setEditBusy(true);
    try {
      await onEdit?.();
    } finally {
      setEditBusy(false);
    }
  };

  /** 删除 */
  const handleDelete = async () => {
    if (!canEdit || deleteBusy) return;
    if (!confirm('确认删除？此操作不可恢复。')) return;
    setDeleteBusy(true);
    try {
      await onDelete?.();
    } finally {
      setDeleteBusy(false);
    }
  };

  const btnCls = compact
    ? 'px-2 py-1 text-[10px] gap-1'
    : 'px-3 py-1.5 text-[11px] gap-1.5';

  return (
    <div
      className={`flex flex-wrap items-center gap-2 ${className}`}
      role="toolbar"
      aria-label="论坛内容操作"
    >
      {/* 点赞 */}
      <button
        type="button"
        onClick={handleLike}
        disabled={!isLoggedIn || likeBusy}
        aria-pressed={isLikedByMe}
        className={`btn-outline focus-amber flex items-center font-mono uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed ${btnCls} ${
          isLikedByMe
            ? 'border-[var(--primary)] !text-[var(--primary)] bg-[var(--primary)]/5'
            : ''
        }`}
        title={isLoggedIn ? (isLikedByMe ? '取消点赞' : '点赞') : '请先登录'}
      >
        <span aria-hidden="true">{isLikedByMe ? '♥' : '♡'}</span>
        <span className="tabular-nums">{likeCount}</span>
      </button>

      {/* 收藏（仅主题） */}
      {showFavorite && targetType === 'topic' && (
        <button
          type="button"
          onClick={handleFavorite}
          disabled={!isLoggedIn || favBusy}
          aria-pressed={isFavoritedByMe}
          className={`btn-outline focus-amber flex items-center font-mono uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed ${btnCls} ${
            isFavoritedByMe
              ? 'border-[var(--primary)] !text-[var(--primary)] bg-[var(--primary)]/5'
              : ''
          }`}
          title={isLoggedIn ? (isFavoritedByMe ? '取消收藏' : '收藏') : '请先登录'}
        >
          <span aria-hidden="true">{isFavoritedByMe ? '★' : '☆'}</span>
          <span className="tabular-nums">{favoriteCount}</span>
        </button>
      )}

      {/* 分隔发丝线 */}
      {(onReply || canEdit) && (
        <span className="h-3 w-px bg-[var(--border)]" aria-hidden="true" />
      )}

      {/* 回复（仅回复项） */}
      {onReply && (
        <button
          type="button"
          onClick={onReply}
          disabled={!isLoggedIn}
          className={`btn-outline focus-amber flex items-center font-mono uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed ${btnCls}`}
          title={isLoggedIn ? '回复' : '请先登录'}
        >
          Reply
        </button>
      )}

      {/* 编辑（作者或管理员） */}
      {canEdit && onEdit && (
        <button
          type="button"
          onClick={handleEdit}
          disabled={editBusy}
          className={`btn-outline focus-amber flex items-center font-mono uppercase tracking-wider disabled:opacity-50 ${btnCls}`}
          title="编辑"
        >
          {editBusy ? '...' : 'Edit'}
        </button>
      )}

      {/* 删除（作者或管理员） */}
      {canEdit && onDelete && (
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleteBusy}
          className={`btn-outline focus-amber flex items-center font-mono uppercase tracking-wider disabled:opacity-50 ${btnCls}`}
          title="删除"
        >
          {deleteBusy ? '...' : 'Del'}
        </button>
      )}
    </div>
  );
}
