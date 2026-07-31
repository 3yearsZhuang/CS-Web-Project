/**
 * @file 论坛服务层统一导出
 *
 * 合并 forum 子域各文件的公开 API：
 *   - shared        内部类型、DB 行类型、转换函数、IP HMAC、批量加载
 *   - categories    版块 CRUD（公开读 + 管理员写）
 *   - topics        主题 CRUD + 浏览计数去重
 *   - replies       回复 CRUD + 楼中楼
 *   - reactions     点赞 + 收藏
 *   - moderation    管理员审核（hide/restore/pin/feature/hardDelete）
 *   - mentions      @ 提及扫描与通知
 *   - uploads       论坛图片上传/读取
 *   - user-data     用户主页论坛数据（topics + replies）
 */

// ============= 共享基础 =============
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
