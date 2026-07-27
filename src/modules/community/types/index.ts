/**
 * @file 社区聚合模块 — 共享类型
 *
 * 设计原则：
 *   - Feed Item 是 forum topics / blog posts / members 的统一展示层抽象
 *   - 保留原始类型字段（不裁剪），通过 kind 判别渲染分支
 *   - 聚合 API 返回 FeedItem[]，前端按 kind 选择对应组件渲染
 *
 * 类型边界：
 *   - ForumTopic / BlogPost / MemberItem 由各自模块定义，community 不复制
 *   - FeedItem 是判别联合（discriminated union），kind 字段区分来源
 */

import type { ForumTopic } from '@/modules/forum/types';
import type { BlogPost } from '@/modules/blog/types';
import type { MemberItem } from '@/modules/members/types';

/** Feed 项类型标识 */
export type FeedKind = 'topic' | 'post' | 'member';

/** 论坛主题 Feed 项 */
export interface FeedTopicItem {
  kind: 'topic';
  /** 排序时间戳（取 lastReplyAt ?? createdAt） */
  sortAt: string;
  data: ForumTopic;
}

/** 博客文章 Feed 项 */
export interface FeedPostItem {
  kind: 'post';
  /** 排序时间戳（取 publishedAt ?? createdAt） */
  sortAt: string;
  data: BlogPost;
}

/** 成员加入 Feed 项 */
export interface FeedMemberItem {
  kind: 'member';
  /** 排序时间戳（取 joinedAt） */
  sortAt: string;
  data: MemberItem;
}

/** 聚合 Feed 项 — 判别联合 */
export type FeedItem = FeedTopicItem | FeedPostItem | FeedMemberItem;

/** Feed 查询参数 */
export interface FeedQuery {
  /** 类型筛选：未指定 = 全部 */
  kind?: FeedKind;
  /** 标签筛选（跨类型匹配 tech_tags / tags / 版块） */
  tag?: string;
  /** 搜索关键词（跨类型匹配标题/摘要/正文） */
  search?: string;
  /** 页码（1-based） */
  page?: number;
  /** 每页条数 */
  pageSize?: number;
}

/** Feed 分页结果 */
export interface PaginatedFeed {
  items: FeedItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** 聚合标签（用于筛选器） */
export interface FeedTag {
  tag: string;
  /** 该标签下各类型的计数 */
  topicCount: number;
  postCount: number;
  memberCount: number;
}
