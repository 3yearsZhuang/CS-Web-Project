/**
 * @file 帖子详情正文区 — 正文 / 编辑模式 + 操作栏 + 右侧栏
 *
 * 设计原则：
 *   - 展示态组件，由调用方传入 topic 数据与编辑开关
 *   - 编辑模式切换为 TopicEditForm，非编辑模式显示 MarkdownRenderer + ForumActions
 *   - 右侧栏复用 TopicSidebar（楼主信息 + 相关推荐 + 版块导航）
 *
 * 视觉层次：
 *   - 12 栏栅格：正文区 flex-1 + 右侧栏 240/280px
 *   - RevealItem 包裹正文与操作栏，统一进场动画
 *   - 右侧栏在 <md 时隐藏
 */
'use client';

import { RevealItem } from '@/components/effects/motion-primitives';
import { MarkdownRenderer } from '@/modules/community/ui/forum-markdown-renderer';
import { ForumActions } from '@/modules/community/ui/forum-actions';
import { TopicEditForm } from '@/modules/community/ui/forum-topic-edit-form';
import { TopicSidebar } from '@/modules/community/ui/forum-topic-sidebar';
import type { ForumTopic, ForumTopicDetail } from '@/modules/community/types';

interface TopicContentProps {
  topic: ForumTopicDetail;
  relatedTopics: ForumTopic[];
  editingTopic: boolean;
  isAuthor: boolean;
  isLoggedIn: boolean;
  isCurrentUserAdmin: boolean;
  onCancelEdit: () => void;
  onSavedEdit: (updated: ForumTopicDetail) => void;
  onStartEdit: () => Promise<void>;
  onTopicLike: () => Promise<void>;
  onTopicFavorite: () => Promise<void>;
  onDeleteTopic: () => Promise<void>;
}

export function TopicContent({
  topic,
  relatedTopics,
  editingTopic,
  isAuthor,
  isLoggedIn,
  isCurrentUserAdmin,
  onCancelEdit,
  onSavedEdit,
  onStartEdit,
  onTopicLike,
  onTopicFavorite,
  onDeleteTopic,
}: TopicContentProps) {
  return (
    <section className="px-4 sm:px-6 md:px-8 py-12 sm:py-16 border-b border-[var(--border)]">
      <div className="max-w-[1600px] mx-auto w-full">
        <div className="flex flex-col md:flex-row gap-0">
          <div className="w-full md:flex-1 md:pr-8 lg:pr-12">
            {editingTopic ? (
              <TopicEditForm topic={topic} onCancel={onCancelEdit} onSaved={onSavedEdit} />
            ) : (
              <RevealItem>
                <MarkdownRenderer content={topic.contentMarkdown} className="mb-8" />
              </RevealItem>
            )}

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
                  onLike={onTopicLike}
                  onFavorite={onTopicFavorite}
                  onEdit={onStartEdit}
                  onDelete={onDeleteTopic}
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
  );
}
