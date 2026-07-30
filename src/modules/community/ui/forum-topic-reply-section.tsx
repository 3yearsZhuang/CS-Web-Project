/**
 * @file 帖子详情回复区 — 回复排序栏 + 回复列表 + 回复编辑器（同 section 上下展示）
 *
 * 设计原则：
 *   - 展示态组件，由调用方传入回复数据、用户信息与业务回调
 *   - 回复列表与编辑器在同一 section 内上下展示，无 Tab 切换
 *   - 右侧栏占位与正文区右侧栏对齐，保持 12 栏栅格一致
 *
 * 视觉层次：
 *   - [ 01 ] 回复列表：分页 + 楼中楼折叠
 *   - [ 02 ] 回复编辑器：MarkdownEditor + 发布按钮
 *   - 标题使用 display-serif clamp 字号，副标题 italic / Replies、/ Reply
 */
'use client';

import { TopicReplies } from '@/modules/community/ui/forum-topic-replies';
import { TopicReplyEditor } from '@/modules/community/ui/forum-topic-reply-editor';
import { ReplySortBar, type ReplySortMode } from '@/modules/community/ui/forum-reply-sort-bar';
import type {
  CurrentUser,
  ForumReplyDetail,
  NestedRepliesResult,
} from '@/modules/community/types';

interface TopicReplySectionProps {
  replies: ForumReplyDetail[];
  replyPage: number;
  replyTotalPages: number;
  currentUser: CurrentUser | null;
  isCurrentUserAdmin: boolean;
  isLoggedIn: boolean;
  replySort: ReplySortMode;
  replyContent: string;
  replyParentId: string | null;
  replyError: string | null;
  submittingReply: boolean;
  nestedRepliesLoader: (parentId: string) => Promise<NestedRepliesResult | null>;
  onSortChange: (mode: ReplySortMode) => void;
  onContentChange: (content: string) => void;
  onSubmit: () => Promise<void>;
  onCancel: () => void;
  onReplyLike: (targetType: 'topic' | 'reply', targetId: string) => Promise<void>;
  onReplyToParent: (parentReplyId: string) => void;
  onEditReply: (replyId: string, content: string) => void;
  onDeleteReply: (replyId: string) => Promise<void>;
  onSetReplyPage: (page: number) => void;
}

export function TopicReplySection({
  replies,
  replyPage,
  replyTotalPages,
  currentUser,
  isCurrentUserAdmin,
  isLoggedIn,
  replySort,
  replyContent,
  replyParentId,
  replyError,
  submittingReply,
  nestedRepliesLoader,
  onSortChange,
  onContentChange,
  onSubmit,
  onCancel,
  onReplyLike,
  onReplyToParent,
  onEditReply,
  onDeleteReply,
  onSetReplyPage,
}: TopicReplySectionProps) {
  return (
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
              <ReplySortBar sortMode={replySort} onChange={onSortChange} />
            </div>

            {/* [01] 回复列表 */}
            <TopicReplies
              replies={replies}
              replyPage={replyPage}
              replyTotalPages={replyTotalPages}
              currentUser={currentUser}
              isCurrentUserAdmin={isCurrentUserAdmin}
              isLoggedIn={isLoggedIn}
              nestedRepliesLoader={nestedRepliesLoader}
              onReplyLike={onReplyLike}
              onReplyToParent={onReplyToParent}
              onEditReply={onEditReply}
              onDeleteReply={onDeleteReply}
              onSetReplyPage={onSetReplyPage}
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
                onContentChange={onContentChange}
                onSubmit={onSubmit}
                onCancel={onCancel}
              />
            </div>
          </div>

          {/* 右侧栏占位 — 桌面端与正文区右侧栏对齐 */}
          <div className="hidden md:block w-[240px] lg:w-[280px] flex-shrink-0" aria-hidden />
        </div>
      </div>
    </section>
  );
}
