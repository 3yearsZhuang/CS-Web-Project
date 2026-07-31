/**
 * @file blog.schema.ts — 博客模块 Drizzle schema 定义
 *
 * 设计原则：
 *   - 同一表结构同时定义 SQLite 和 PG 两个 provider 的 schema
 *   - 字段语义、索引、唯一约束在两个 provider 间保持一致
 *
 * 视觉层次：
 *   [blog_posts]    博客文章（支持系列归档与 slug 唯一）
 *   [blog_series]   博客系列（一篇文章可归属一个系列）
 *   [blog_likes]    博客点赞（post × user 唯一）
 *
 * 数据流：
 *   - 发文：INSERT INTO blog_posts (title, slug, content_markdown, author_id, ...)
 *   - 系列归档：UPDATE blog_posts SET series_id = ?, series_order = ?
 *   - 点赞：INSERT INTO blog_likes (post_id, user_id) UNIQUE(post_id, user_id) 防重
 *
 * 特殊约束：
 *   - blog_posts.slug UNIQUE
 *   - blog_series.slug UNIQUE
 *   - blog_likes UNIQUE(post_id, user_id) — 防止重复点赞
 *
 * 字段说明：
 *   - blog_posts.status: draft | published | archived
 *   - blog_posts.tags: JSON 数组字符串
 *   - blog_posts.seriesOrder: 在系列中的排序（允许 NULL）
 *
 * 环境变量：
 * - DATABASE_PROVIDER — sqlite | pg
 */
import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import {
  pgTable,
  text as pgText,
  integer as pgInteger,
  timestamp,
  index as pgIndex,
  uniqueIndex as pgUniqueIndex,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// ============================================================================
// blog_posts — 博客文章表
// ============================================================================

/**
 * blog_posts 表字段说明：
 *   - slug: URL 友好标识（唯一）
 *   - excerpt: 文章摘要
 *   - contentMarkdown: Markdown 正文
 *   - coverImage: 封面图 URL
 *   - category: 文章分类（默认 general）
 *   - tags: JSON 数组字符串
 *   - status: draft | published | archived
 *   - authorId: 作者 ID（ON DELETE CASCADE）
 *   - seriesId: 所属系列 ID（ON DELETE SET NULL）
 *   - seriesOrder: 在系列中的排序
 *   - publishedAt: 发布时间（用于排序与过滤）
 */
export const blogPostsSqlite = sqliteTable(
  'blog_posts',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    slug: text('slug').unique().notNull(),
    excerpt: text('excerpt'),
    contentMarkdown: text('content_markdown').notNull(),
    coverImage: text('cover_image'),
    category: text('category').notNull().default('general'),
    tags: text('tags').default('[]'),
    status: text('status').notNull().default('draft'),
    authorId: text('author_id').notNull(),
    seriesId: text('series_id'),
    seriesOrder: integer('series_order').default(0),
    viewCount: integer('view_count').notNull().default(0),
    likeCount: integer('like_count').notNull().default(0),
    publishedAt: text('published_at'),
    createdAt: text('created_at').default(sql`datetime('now')`),
    updatedAt: text('updated_at').default(sql`datetime('now')`),
  },
  (table) => ({
    statusIdx: index('idx_blog_posts_status').on(table.status),
    categoryIdx: index('idx_blog_posts_category').on(table.category),
    authorIdx: index('idx_blog_posts_author').on(table.authorId),
    publishedIdx: index('idx_blog_posts_published').on(table.publishedAt),
  }),
);

export const blogPostsPg = pgTable(
  'blog_posts',
  {
    id: pgText('id').primaryKey(),
    title: pgText('title').notNull(),
    slug: pgText('slug').unique().notNull(),
    excerpt: pgText('excerpt'),
    contentMarkdown: pgText('content_markdown').notNull(),
    coverImage: pgText('cover_image'),
    category: pgText('category').notNull().default('general'),
    tags: pgText('tags').default('[]'),
    status: pgText('status').notNull().default('draft'),
    authorId: pgText('author_id').notNull(),
    seriesId: pgText('series_id'),
    seriesOrder: pgInteger('series_order').default(0),
    viewCount: pgInteger('view_count').notNull().default(0),
    likeCount: pgInteger('like_count').notNull().default(0),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    statusIdx: pgIndex('idx_blog_posts_status').on(table.status),
    categoryIdx: pgIndex('idx_blog_posts_category').on(table.category),
    authorIdx: pgIndex('idx_blog_posts_author').on(table.authorId),
    publishedIdx: pgIndex('idx_blog_posts_published').on(table.publishedAt),
  }),
);

// ============================================================================
// blog_series — 博客系列表
// ============================================================================

/**
 * blog_series 表字段说明：
 *   - slug: URL 友好标识（唯一）
 *   - description: 系列描述
 *   - createdBy: 创建用户 ID（ON DELETE CASCADE）
 */
export const blogSeriesSqlite = sqliteTable(
  'blog_series',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    description: text('description'),
    slug: text('slug').unique().notNull(),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at').default(sql`datetime('now')`),
  },
);

export const blogSeriesPg = pgTable(
  'blog_series',
  {
    id: pgText('id').primaryKey(),
    title: pgText('title').notNull(),
    description: pgText('description'),
    slug: pgText('slug').unique().notNull(),
    createdBy: pgText('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
);

// ============================================================================
// blog_likes — 博客点赞表
// ============================================================================

/**
 * blog_likes 表字段说明：
 *   - UNIQUE(post_id, user_id) — 防止重复点赞
 */
export const blogLikesSqlite = sqliteTable(
  'blog_likes',
  {
    id: text('id').primaryKey(),
    postId: text('post_id').notNull(),
    userId: text('user_id').notNull(),
    createdAt: text('created_at').default(sql`datetime('now')`),
  },
  (table) => ({
    postIdx: index('idx_blog_likes_post').on(table.postId),
    userIdx: index('idx_blog_likes_user').on(table.userId),
    // UNIQUE(post_id, user_id) — 防止重复点赞
    postUserUniqueIdx: uniqueIndex('idx_blog_likes_unique').on(table.postId, table.userId),
  }),
);

export const blogLikesPg = pgTable(
  'blog_likes',
  {
    id: pgText('id').primaryKey(),
    postId: pgText('post_id').notNull(),
    userId: pgText('user_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    postIdx: pgIndex('idx_blog_likes_post').on(table.postId),
    userIdx: pgIndex('idx_blog_likes_user').on(table.userId),
    postUserUniqueIdx: pgUniqueIndex('idx_blog_likes_unique').on(table.postId, table.userId),
  }),
);

// ============================================================================
// Provider 工厂
// ============================================================================

/** 博客模块 schema 联合类型 — 由 provider 决定具体实例 */
export interface BlogSchemaSet {
  blogPosts: typeof blogPostsSqlite | typeof blogPostsPg;
  blogSeries: typeof blogSeriesSqlite | typeof blogSeriesPg;
  blogLikes: typeof blogLikesSqlite | typeof blogLikesPg;
}

/**
 * 获取当前 provider 对应的博客模块 schema 集合
 *
 * 调用方不需要关心是 SQLite 还是 PG，直接使用返回值的字段即可。
 */
export function getBlogSchema(): BlogSchemaSet {
  if (process.env.DATABASE_PROVIDER === 'pg') {
    return {
      blogPosts: blogPostsPg,
      blogSeries: blogSeriesPg,
      blogLikes: blogLikesPg,
    };
  }
  return {
    blogPosts: blogPostsSqlite,
    blogSeries: blogSeriesSqlite,
    blogLikes: blogLikesSqlite,
  };
}
