/**
 * @file 论坛模块 — 公开类型与常量
 *
 * 从 shared.ts 中提取的对外公开类型，不暴露内部 DB 行类型（ForumCategoryRow、
 * ForumTopicRow、ForumReplyRow、UserSummaryRow）和转换函数。
 */

// ============= 类型定义 =============

/** 主题/回复状态 */
export type ForumStatus = 'published' | 'hidden' | 'deleted';

/** 点赞目标类型 */
export type LikeTargetType = 'topic' | 'reply';

/** @ 提及来源类型 */
export type MentionSourceType = 'topic' | 'reply';

/** 版块（公开对象） */
export interface ForumCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  sortOrder: number;
  topicCount: number;
  postCount: number;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/** 主题作者摘要（列表/详情均使用） */
export interface ForumAuthorSummary {
  id: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  avatarType: string;
}

/** 主题（公开对象） */
export interface ForumTopic {
  id: string;
  categoryId: string;
  authorId: string;
  title: string;
  contentMarkdown: string;
  status: ForumStatus;
  isPinned: boolean;
  isFeatured: boolean;
  viewCount: number;
  replyCount: number;
  likeCount: number;
  favoriteCount: number;
  lastReplyAt: string | null;
  lastReplyId: string | null;
  hiddenBy: string | null;
  hiddenAt: string | null;
  hiddenReason: string | null;
  author: ForumAuthorSummary | null;
  category: Pick<ForumCategory, 'id' | 'slug' | 'name'> | null;
  createdAt: string;
  updatedAt: string;
}

/** 主题详情（含当前用户的点赞/收藏状态） */
export interface ForumTopicDetail extends ForumTopic {
  isLikedByMe: boolean;
  isFavoritedByMe: boolean;
}

/** 回复（公开对象） */
export interface ForumReply {
  id: string;
  topicId: string;
  authorId: string;
  parentReplyId: string | null;
  contentMarkdown: string;
  status: ForumStatus;
  likeCount: number;
  replyCount: number;
  hiddenBy: string | null;
  hiddenAt: string | null;
  hiddenReason: string | null;
  author: ForumAuthorSummary | null;
  createdAt: string;
  updatedAt: string;
}

/** 回复详情（含当前用户的点赞状态） */
export interface ForumReplyDetail extends ForumReply {
  isLikedByMe: boolean;
  /**
   * 所属主题摘要 — 仅 listUserReplies 返回（用于个人主页展示回复所属主题）。
   * 其他端点（如主题详情下的回复列表）不返回此字段。
   */
  topic?: {
    id: string;
    title: string;
    category: { slug: string; name: string } | null;
  } | null;
}

// ============= 常量 =============

/** 字段长度限制（与 docs/forum-plan.md §6.2 一致） */
export const FORUM_LIMITS = {
  TITLE_MAX: 120,
  TOPIC_CONTENT_MAX: 20000,
  REPLY_CONTENT_MAX: 5000,
  CATEGORY_NAME_MAX: 32,
  CATEGORY_DESC_MAX: 200,
  CATEGORY_SLUG_MAX: 32,
  MENTIONS_MAX: 10,
  TOPICS_PAGE_SIZE: 50,
  REPLIES_PAGE_SIZE: 30,
} as const;

/** 版块 slug 正则：小写字母/数字/短横线，1-32 字符 */
export const SLUG_PATTERN = /^[a-z0-9-]{1,32}$/;

/** @ 提及正则：@后跟非空白字符，捕获用户名 */
export const MENTION_PATTERN = /@([^\s@<>]+)/g;

/** 浏览去重窗口：24 小时 */
export const VIEW_DEDUP_WINDOW_HOURS = 24;
