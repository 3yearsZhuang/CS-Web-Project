/**
 * @file 博客服务层统一导出
 *
 * 合并 blog 子域各文件的公开 API：
 *   - posts    文章 CRUD
 *   - series   系列 CRUD
 *   - likes    浏览计数 + 点赞
 *   - utils    slug 生成、tags 解析、行转换
 */

// ============= 文章 =============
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
} from './posts';

// ============= 系列 =============
export {
  createSeries,
  getSeriesById,
  listSeries,
  deleteSeries,
} from './series';

// ============= 点赞 =============
export {
  incrementViewCount,
  toggleLike,
  hasLiked,
} from './likes';

// ============= 工具函数 =============
export {
  extractTableOfContents,
} from './utils';
