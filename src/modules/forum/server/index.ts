/**
 * @file 论坛模块 — barrel
 *
 * 统一 re-export 各子模块的公开 API。
 *
 * 子模块职责：
 *   - shared.ts       内部类型、DB 行类型、转换函数、IP HMAC、批量加载
 *   - categories.ts   版块 CRUD（公开读 + 管理员写）
 *   - topics.ts       主题 CRUD + 浏览计数去重
 *   - replies.ts      回复 CRUD + 楼中楼
 *   - reactions.ts    点赞 + 收藏
 *   - moderation.ts   管理员审核（hide/restore/pin/feature/hardDelete）
 *   - mentions.ts     @ 提及扫描与通知
 *   - user-data.ts    用户主页论坛数据（topics + replies）
 *   - uploads.ts      论坛图片上传/读取
 */

// ============= 类型与常量 =============
export {
  FORUM_LIMITS,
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
} from './shared';

// ============= 版块 =============
export {
  listCategories,
  getCategoryBySlug,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  type CategoryInput,
} from './categories';

// ============= 主题 =============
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
} from './topics';

// ============= 回复 =============
export {
  listReplies,
  listNestedReplies,
  createReply,
  updateReply,
  deleteReply,
  type ListRepliesFilters,
  type NestedRepliesResult,
  type ReplyInput,
} from './replies';
export type { PaginatedReplies } from '@/lib/shared/forum-types';

// ============= 点赞与收藏 =============
export {
  toggleLike,
  toggleFavorite,
  listUserFavorites,
} from './reactions';

// ============= 管理员审核 =============
export {
  hideTopic,
  restoreTopic,
  setTopicPinned,
  setTopicFeatured,
  hardDeleteTopic,
  hideReply,
  restoreReply,
  hardDeleteReply,
} from './moderation';

// ============= @ 提及 =============
export { scanMentions } from './mentions';

// ============= 用户主页论坛数据 =============
export { listUserTopics, listUserReplies } from './user-data';

// ============= 图片上传 =============
export {
  FORUM_IMAGE_LIMITS,
  saveForumImage,
  readForumImage,
} from './uploads';