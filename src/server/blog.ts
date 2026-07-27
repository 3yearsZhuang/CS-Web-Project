/**
 * @file 博客模块 — 兼容层 re-export
 *
 * 代码已迁移至 src/modules/blog/。
 * 此文件保持向后兼容，所有现有 import 路径继续工作。
 *
 * TODO(phase4): 迁移所有调用方到 @/modules/blog/ 后删除此文件。
 */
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
  createSeries,
  getSeriesById,
  listSeries,
  deleteSeries,
  incrementViewCount,
  toggleLike,
  hasLiked,
  extractTableOfContents,
  type BlogPostStatus,
  type BlogPostInput,
  type BlogPost,
  type BlogSeries,
  type BlogSeriesInput,
  type BlogListOptions,
} from '@/modules/blog/server';