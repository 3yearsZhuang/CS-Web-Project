/**
 * @file 论坛前端类型定义 — 与后端 ForumTopic/ForumReply 等对齐
 *
 * 设计原则：
 *   - 仅导出前端渲染所需的字段（去掉 hiddenBy/hiddenAt/hiddenReason 等内部字段）
 *   - 与 src/server/forum.ts 中的公开对象类型保持一致
 *   - 供所有论坛页面与组件复用
 */

/** 主题/回复状态 */
export type ForumStatus = 'published' | 'hidden' | 'deleted';

/** 作者摘要 */
export interface ForumAuthorSummary {
  id: string;
  displayName: string | null;
  avatarUrl: string | null;
  avatarType: string;
}

/** 主题作者邮箱（用于 Avatar 回退） — 后端不返回 email，前端用 displayName 占位 */
export interface ForumAuthorWithFallback extends ForumAuthorSummary {
  /** 用于 Avatar 组件 email 字段回退（实际使用 displayName） */
  fallbackKey: string;
}

/** 版块摘要（主题列表用） */
export interface ForumCategorySummary {
  id: string;
  slug: string;
  name: string;
}

/** 版块完整对象 */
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

/** 主题列表项 */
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
  author: ForumAuthorSummary | null;
  category: ForumCategorySummary | null;
  createdAt: string;
  updatedAt: string;
}

/** 主题详情（含当前用户的点赞/收藏状态） */
export interface ForumTopicDetail extends ForumTopic {
  isLikedByMe: boolean;
  isFavoritedByMe: boolean;
}

/** 回复 */
export interface ForumReply {
  id: string;
  topicId: string;
  authorId: string;
  parentReplyId: string | null;
  contentMarkdown: string;
  status: ForumStatus;
  likeCount: number;
  replyCount: number;
  author: ForumAuthorSummary | null;
  createdAt: string;
  updatedAt: string;
}

/** 回复详情（含当前用户的点赞状态） */
export interface ForumReplyDetail extends ForumReply {
  isLikedByMe: boolean;
  /**
   * 所属主题摘要 — 仅 /api/forum/users/[id]/replies 返回（用于个人主页展示回复所属主题）。
   * 其他端点（如主题详情下的回复列表）不返回此字段。
   */
  topic?: {
    id: string;
    title: string;
    category: { slug: string; name: string } | null;
  } | null;
}

/** 分页结果 — 主题列表 */
export interface PaginatedTopics {
  items: ForumTopic[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** 分页结果 — 回复列表 */
export interface PaginatedReplies {
  items: ForumReplyDetail[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** 楼中楼列表结果 */
export interface NestedRepliesResult {
  items: ForumReplyDetail[];
  total: number;
}

/** 当前登录用户摘要（前端缓存） */
export interface CurrentUser {
  id: string;
  role: 'user' | 'admin';
}
