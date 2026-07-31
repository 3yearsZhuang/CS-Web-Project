/**
 * @file 社区模块 — 统一服务层 barrel
 *
 * 合并自原 forum / blog / members 三个模块的服务层，以及 community 自身的 Feed 聚合查询。
 *
 * 文件职责：
 *   ============= 论坛（原 forum/server） =============
 *   - forum-shared.ts       内部类型、DB 行类型、转换函数、IP HMAC、批量加载
 *   - forum-categories.ts   版块 CRUD（公开读 + 管理员写）
 *   - forum-topics.ts       主题 CRUD + 浏览计数去重
 *   - forum-replies.ts      回复 CRUD + 楼中楼
 *   - forum-reactions.ts    点赞 + 收藏
 *   - forum-moderation.ts   管理员审核（hide/restore/pin/feature/hardDelete）
 *   - forum-mentions.ts     @ 提及扫描与通知
 *   - forum-user-data.ts    用户主页论坛数据（topics + replies）
 *   - forum-uploads.ts      论坛图片上传/读取
 *
 *   ============= 博客（原 blog/server） =============
 *   - blog-posts.ts         文章 CRUD
 *   - blog-series.ts        系列 CRUD
 *   - blog-likes.ts         浏览计数 + 点赞
 *   - blog-utils.ts         slug 生成、tags 解析、行转换
 *
 *   ============= 成员（原 members/server） =============
 *   - members.ts            成员名录查询
 *
 *   ============= Feed 聚合（community 原有） =============
 *   - index.ts              getFeed / getFeedTags / getFeedStats（本文件）
 */

import 'server-only';

// ============= 类型与常量 =============
export {
  FORUM_LIMITS,
  SLUG_PATTERN,
  MENTION_PATTERN,
  VIEW_DEDUP_WINDOW_HOURS,
  hashIpForView,
  type ForumStatus,
  type LikeTargetType,
  type MentionSourceType,
  type ForumCategory,
  type ForumAuthorSummary,
  type ForumTopic,
  type ForumTopicDetail,
  type ForumReply,
  type ForumReplyDetail,
} from './forum-shared';

// ============= 论坛 — 版块 =============
export {
  listCategories,
  getCategoryBySlug,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  type CategoryInput,
} from './forum-categories';

// ============= 论坛 — 主题 =============
export {
  listTopics,
  getTopicById,
  createTopic,
  updateTopic,
  deleteTopic,
  recordTopicView,
  type ListTopicsFilters,
  type PaginatedTopics,
  type TopicInput,
} from './forum-topics';

// ============= 论坛 — 回复 =============
export {
  listReplies,
  listNestedReplies,
  createReply,
  updateReply,
  deleteReply,
  type ListRepliesFilters,
  type NestedRepliesResult,
  type ReplyInput,
} from './forum-replies';
export type { PaginatedReplies } from '../types';

// ============= 论坛 — 点赞与收藏 =============
export {
  toggleLike,
  toggleFavorite,
  listUserFavorites,
} from './forum-reactions';

// ============= 论坛 — 管理员审核 =============
export {
  hideTopic,
  restoreTopic,
  setTopicPinned,
  setTopicFeatured,
  hardDeleteTopic,
  hideReply,
  restoreReply,
  hardDeleteReply,
} from './forum-moderation';

// ============= 论坛 — @ 提及 =============
export { scanMentions } from './forum-mentions';

// ============= 论坛 — 用户主页论坛数据 =============
export { listUserTopics, listUserReplies } from './forum-user-data';

// ============= 论坛 — 图片上传 =============
export {
  FORUM_IMAGE_LIMITS,
  saveForumImage,
  readForumImage,
} from './forum-uploads';

// ============= 博客 — 文章 =============
export {
  createPost,
  updatePost,
  publishPost,
  archivePost,
  deletePost,
  getPostById,
  getPostBySlug,
  listPosts,
  getUserPosts,
} from './blog-posts';

// ============= 博客 — 系列 =============
export {
  createSeries,
  getSeriesById,
  listSeries,
  deleteSeries,
} from './blog-series';

// ============= 博客 — 点赞 =============
export {
  incrementViewCount,
  toggleLike as toggleBlogLike,
  hasLiked,
} from './blog-likes';

// ============= 博客 — 工具函数 =============
export {
  extractTableOfContents,
} from './blog-utils';

// ============= 博客类型 re-export =============
export type {
  BlogPostStatus,
  BlogPostInput,
  BlogPost,
  BlogSeries,
  BlogSeriesInput,
  BlogListOptions,
} from '../types';

// ============= 成员名录 =============
export {
  listMembers,
  listAllTechTags,
  type MemberItem,
} from './members';

// ============= Feed 聚合查询 =============
import { listTopics } from './forum-topics';
import { listPosts } from './blog-posts';
import { listMembers as _listMembers, listAllTechTags } from './members';
import type {
  FeedItem,
  FeedKind,
  FeedQuery,
  FeedTag,
  FeedTopicItem,
  FeedPostItem,
  FeedMemberItem,
  PaginatedFeed,
} from '../types';

/** 默认每页条数 — 兼顾信息密度与首屏性能 */
const DEFAULT_PAGE_SIZE = 20;
/** 最大每页条数 — 防止滥用 */
const MAX_PAGE_SIZE = 50;

/** 论坛主题 → Feed 项 */
function toTopicFeed(topic: ReturnType<typeof listTopics>['items'][number]): FeedTopicItem {
  return {
    kind: 'topic',
    sortAt: topic.lastReplyAt ?? topic.createdAt,
    data: topic,
  };
}

/** 博客文章 → Feed 项 */
function toPostFeed(post: ReturnType<typeof listPosts>['posts'][number]): FeedPostItem {
  return {
    kind: 'post',
    sortAt: post.publishedAt ?? post.createdAt,
    data: post,
  };
}

/** 成员 → Feed 项 */
function toMemberFeed(member: ReturnType<typeof _listMembers>[number]): FeedMemberItem {
  return {
    kind: 'member',
    sortAt: member.joinedAt,
    data: member,
  };
}

/** 标签匹配：检查 Feed 项是否包含指定标签 */
function itemMatchesTag(item: FeedItem, tag: string): boolean {
  const t = tag.toLowerCase();
  switch (item.kind) {
    case 'topic':
      return (
        (item.data.category?.name?.toLowerCase().includes(t) ?? false) ||
        item.data.title.toLowerCase().includes(t)
      );
    case 'post':
      return (
        item.data.tags.some((tag) => tag.toLowerCase().includes(t)) ||
        item.data.category.toLowerCase().includes(t)
      );
    case 'member':
      return item.data.techTags.some((tag) => tag.toLowerCase().includes(t));
  }
}

/** 关键词匹配：检查 Feed 项标题/摘要是否包含关键词 */
function itemMatchesSearch(item: FeedItem, search: string): boolean {
  const q = search.toLowerCase().trim();
  if (!q) return true;
  switch (item.kind) {
    case 'topic':
      return (
        item.data.title.toLowerCase().includes(q) ||
        item.data.contentMarkdown.toLowerCase().includes(q)
      );
    case 'post':
      return (
        item.data.title.toLowerCase().includes(q) ||
        (item.data.excerpt?.toLowerCase().includes(q) ?? false)
      );
    case 'member':
      return (
        (item.data.displayName?.toLowerCase().includes(q) ?? false) ||
        (item.data.bio?.toLowerCase().includes(q) ?? false)
      );
  }
}

/**
 * 获取聚合 Feed
 *
 * 并行查询三源 → 合并 → 过滤 → 排序 → 分页
 */
export function getFeed(query: FeedQuery = {}): PaginatedFeed {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, query.pageSize ?? DEFAULT_PAGE_SIZE),
  );

  const topics = query.kind && query.kind !== 'topic' ? [] : listTopics({ pageSize: 100 }).items;
  const posts =
    query.kind && query.kind !== 'post'
      ? []
      : listPosts({ status: 'published', pageSize: 100 }).posts;
  // "全部" tab 排除成员（excludeMembers=true），仅成员 tab 显示成员
  const members =
    query.kind && query.kind !== 'member' ? [] : query.excludeMembers ? [] : _listMembers();

  const items: FeedItem[] = [
    ...topics.map(toTopicFeed),
    ...posts.map(toPostFeed),
    ...members.map(toMemberFeed),
  ];

  const filtered = items.filter((item) => {
    if (query.tag && !itemMatchesTag(item, query.tag)) return false;
    if (query.search && !itemMatchesSearch(item, query.search)) return false;
    return true;
  });

  filtered.sort((a, b) => b.sortAt.localeCompare(a.sortAt));

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;
  const pageItems = filtered.slice(start, start + pageSize);

  return {
    items: pageItems,
    total,
    page,
    pageSize,
    totalPages,
  };
}

/**
 * 获取聚合标签列表
 *
 * 合并三源的标签：论坛版块名、博客分类、成员 techTags
 */
export function getFeedTags(): FeedTag[] {
  const tagMap = new Map<string, { topicCount: number; postCount: number; memberCount: number }>();

  const topics = listTopics({ pageSize: 200 }).items;
  for (const topic of topics) {
    const catName = topic.category?.name;
    if (!catName) continue;
    const entry = tagMap.get(catName) ?? { topicCount: 0, postCount: 0, memberCount: 0 };
    entry.topicCount++;
    tagMap.set(catName, entry);
  }

  const posts = listPosts({ status: 'published', pageSize: 200 }).posts;
  for (const post of posts) {
    for (const tag of post.tags) {
      const entry = tagMap.get(tag) ?? { topicCount: 0, postCount: 0, memberCount: 0 };
      entry.postCount++;
      tagMap.set(tag, entry);
    }
    const catEntry = tagMap.get(post.category) ?? { topicCount: 0, postCount: 0, memberCount: 0 };
    catEntry.postCount++;
    tagMap.set(post.category, catEntry);
  }

  const memberTags = listAllTechTags();
  for (const tag of memberTags) {
    const entry = tagMap.get(tag) ?? { topicCount: 0, postCount: 0, memberCount: 0 };
    entry.memberCount = 1;
    tagMap.set(tag, entry);
  }

  return Array.from(tagMap.entries())
    .map(([tag, counts]) => ({ tag, ...counts }))
    .sort((a, b) => b.topicCount + b.postCount + b.memberCount - (a.topicCount + a.postCount + a.memberCount));
}

/**
 * 获取 Feed 总览统计
 */
export function getFeedStats(): {
  topicCount: number;
  postCount: number;
  memberCount: number;
} {
  return {
    topicCount: listTopics({ pageSize: 1 }).total,
    postCount: listPosts({ status: 'published', pageSize: 1 }).total,
    memberCount: _listMembers().length,
  };
}
