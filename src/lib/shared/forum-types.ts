/**
 * @file 论坛前端类型定义 — 从后端类型派生，避免重复定义
 *
 * 设计原则：
 *   - 所有基础类型从 server/forum/shared.ts 派生
 *   - 前端暴露的类型去掉了 hiddenBy/hiddenAt/hiddenReason 等内部字段
 *   - 供所有论坛页面与组件复用
 */

import type {
  ForumStatus,
  ForumCategory,
  ForumAuthorSummary,
  ForumTopic as BackendForumTopic,
  ForumTopicDetail as BackendForumTopicDetail,
  ForumReply as BackendForumReply,
  ForumReplyDetail as BackendForumReplyDetail,
} from '@/modules/forum/server';

export type { ForumStatus, ForumCategory, ForumAuthorSummary };

/** 主题作者邮箱（用于 Avatar 回退） — 后端返回 email，直接使用 */
export type ForumAuthorWithFallback = ForumAuthorSummary;

/** 版块摘要（主题列表用） */
export type ForumCategorySummary = Pick<ForumCategory, 'id' | 'slug' | 'name'>;

/** 主题列表项 — 去除内部字段 */
export type ForumTopic = Omit<BackendForumTopic, 'hiddenBy' | 'hiddenAt' | 'hiddenReason'>;

/** 主题详情（含当前用户的点赞/收藏状态） */
export type ForumTopicDetail = Omit<BackendForumTopicDetail, 'hiddenBy' | 'hiddenAt' | 'hiddenReason'>;

/** 回复 — 去除内部字段 */
export type ForumReply = Omit<BackendForumReply, 'hiddenBy' | 'hiddenAt' | 'hiddenReason'>;

/** 回复详情（含当前用户的点赞状态） */
export type ForumReplyDetail = BackendForumReplyDetail;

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