/**
 * @file 社区模块 — 统一服务层 barrel
 *
 * 合并自原 forum / blog / members 三个模块的服务层，以及 community 自身的 Feed 聚合查询。
 * 采用与 tools/server 一致的嵌套子目录组织：
 *
 *   ============= 论坛（forum/） =============
 *   - shared.ts        内部类型、DB 行类型、转换函数、IP HMAC、批量加载
 *   - categories.ts    版块 CRUD（公开读 + 管理员写）
 *   - topics.ts        主题 CRUD + 浏览计数去重
 *   - replies.ts       回复 CRUD + 楼中楼
 *   - reactions.ts     点赞 + 收藏
 *   - moderation.ts    管理员审核（hide/restore/pin/feature/hardDelete）
 *   - mentions.ts      @ 提及扫描与通知
 *   - user-data.ts     用户主页论坛数据（topics + replies）
 *   - uploads.ts       论坛图片上传/读取
 *
 *   ============= 博客（blog/） =============
 *   - posts.ts         文章 CRUD
 *   - series.ts        系列 CRUD
 *   - likes.ts         浏览计数 + 点赞
 *   - utils.ts         slug 生成、tags 解析、行转换
 *
 *   ============= 成员（members/） =============
 *   - index.ts         成员名录查询
 *
 *   ============= Feed 聚合（community 原有） =============
 *   - feed.ts          getFeed / getFeedTags / getFeedStats
 */

import 'server-only';

// ============= 论坛 =============
export * from './forum';

// ============= 博客 =============
// 注意：blog 的 toggleLike 重命名为 toggleBlogLike，避免与 forum 的 toggleLike 冲突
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
} from './blog';
export {
  createSeries,
  getSeriesById,
  listSeries,
  deleteSeries,
} from './blog';
export {
  incrementViewCount,
  toggleLike as toggleBlogLike,
  hasLiked,
} from './blog';
export {
  extractTableOfContents,
} from './blog';

// ============= 成员名录 =============
export {
  listMembers,
  listAllTechTags,
  type MemberItem,
} from './members';

// ============= Feed 聚合查询 =============
export { getFeed, getFeedTags, getFeedStats } from './feed';

// ============= 类型 re-export =============
export type { PaginatedReplies } from '../types';
export type {
  BlogPostStatus,
  BlogPostInput,
  BlogPost,
  BlogSeries,
  BlogSeriesInput,
  BlogListOptions,
} from '../types';
