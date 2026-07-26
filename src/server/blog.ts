/**
 * @file 博客系统服务层
 *
 * 提供文章 CRUD、系列管理、点赞、浏览计数。
 *
 * 权限设计：
 *   - 任何登录用户可浏览已发布文章
 *   - 作者可创建/编辑自己的草稿
 *   - content_moderator / admin / root 可审核发布
 *   - 作者可删除自己的文章；管理员可删除任何文章
 */

import crypto from 'node:crypto';
import { getDb } from './db';

interface BlogPostRow {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content_markdown: string;
  cover_image: string | null;
  category: string;
  tags: string;
  status: string;
  author_id: string;
  series_id: string | null;
  series_order: number;
  view_count: number;
  like_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

interface BlogSeriesRow {
  id: string;
  title: string;
  description: string | null;
  slug: string;
  created_by: string;
  created_at: string;
}

export type BlogPostStatus = 'draft' | 'published' | 'archived';

export interface BlogPostInput {
  title: string;
  excerpt?: string;
  contentMarkdown: string;
  coverImage?: string;
  category?: string;
  tags?: string[];
  seriesId?: string;
  seriesOrder?: number;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  contentMarkdown: string;
  coverImage: string | null;
  category: string;
  tags: string[];
  status: BlogPostStatus;
  authorId: string;
  authorName: string | null;
  seriesId: string | null;
  seriesOrder: number;
  viewCount: number;
  likeCount: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BlogSeries {
  id: string;
  title: string;
  description: string | null;
  slug: string;
  createdBy: string;
  createdAt: string;
  postCount: number;
}

const VALID_CATEGORIES = ['general', 'frontend', 'backend', 'devops', 'algorithm', 'design', 'tutorial', 'essay'];
const VALID_STATUSES: BlogPostStatus[] = ['draft', 'published', 'archived'];

/** 生成 URL slug */
function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fa5\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  const suffix = crypto.randomUUID().slice(0, 8);
  return `${base || 'post'}-${suffix}`;
}

function toPost(row: BlogPostRow, authorName: string | null): BlogPost {
  let tags: string[] = [];
  try {
    tags = JSON.parse(row.tags) as string[];
  } catch { /* ignore */ }

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    contentMarkdown: row.content_markdown,
    coverImage: row.cover_image,
    category: row.category || 'general',
    tags,
    status: row.status as BlogPostStatus,
    authorId: row.author_id,
    authorName,
    seriesId: row.series_id,
    seriesOrder: row.series_order,
    viewCount: row.view_count,
    likeCount: row.like_count,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function validateInput(input: BlogPostInput): string | null {
  if (!input.title || input.title.trim().length === 0) return '标题不能为空';
  if (input.title.trim().length > 200) return '标题不能超过 200 字';
  if (!input.contentMarkdown || input.contentMarkdown.trim().length === 0) return '内容不能为空';
  if (input.category && !VALID_CATEGORIES.includes(input.category)) return `分类必须为 ${VALID_CATEGORIES.join(' / ')}`;
  return null;
}

/** 创建文章草稿 */
export function createPost(authorId: string, input: BlogPostInput): BlogPost {
  const err = validateInput(input);
  if (err) {
    const e = new Error(err);
    e.name = 'VALIDATION_ERROR';
    throw e;
  }

  const db = getDb();
  const id = crypto.randomUUID();
  const slug = generateSlug(input.title);
  const tagsStr = input.tags?.length ? JSON.stringify(input.tags) : '[]';

  db.prepare(
    `INSERT INTO blog_posts (id, title, slug, excerpt, content_markdown, cover_image, category, tags, author_id, series_id, series_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.title.trim(),
    slug,
    input.excerpt?.trim() || null,
    input.contentMarkdown,
    input.coverImage?.trim() || null,
    input.category || 'general',
    tagsStr,
    authorId,
    input.seriesId || null,
    input.seriesOrder ?? 0,
  );

  return getPostById(id)!;
}

/** 更新文章 */
export function updatePost(authorId: string, postId: string, input: Partial<BlogPostInput>, isAdmin: boolean): BlogPost {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(postId) as BlogPostRow | undefined;
  if (!existing) {
    const e = new Error('文章不存在');
    e.name = 'NOT_FOUND';
    throw e;
  }

  if (!isAdmin && existing.author_id !== authorId) {
    const e = new Error('无权编辑他人文章');
    e.name = 'FORBIDDEN';
    throw e;
  }

  const merged: BlogPostInput = {
    title: input.title ?? existing.title,
    excerpt: input.excerpt !== undefined ? input.excerpt : existing.excerpt ?? undefined,
    contentMarkdown: input.contentMarkdown ?? existing.content_markdown,
    coverImage: input.coverImage !== undefined ? input.coverImage : existing.cover_image ?? undefined,
    category: input.category ?? existing.category,
    tags: input.tags ?? (() => { try { return JSON.parse(existing.tags); } catch { return []; } })(),
    seriesId: input.seriesId !== undefined ? input.seriesId : existing.series_id ?? undefined,
    seriesOrder: input.seriesOrder ?? existing.series_order,
  };

  const err = validateInput(merged);
  if (err) {
    const e = new Error(err);
    e.name = 'VALIDATION_ERROR';
    throw e;
  }

  const tagsStr = merged.tags?.length ? JSON.stringify(merged.tags) : '[]';

  db.prepare(
    `UPDATE blog_posts SET title = ?, excerpt = ?, content_markdown = ?, cover_image = ?, category = ?, tags = ?, series_id = ?, series_order = ?, updated_at = datetime('now') WHERE id = ?`,
  ).run(
    merged.title.trim(),
    merged.excerpt?.trim() || null,
    merged.contentMarkdown,
    merged.coverImage?.trim() || null,
    merged.category || 'general',
    tagsStr,
    merged.seriesId || null,
    merged.seriesOrder ?? 0,
    postId,
  );

  return getPostById(postId)!;
}

/** 发布文章（draft → published） */
export function publishPost(adminId: string, postId: string): BlogPost {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(postId) as BlogPostRow | undefined;
  if (!existing) {
    const e = new Error('文章不存在');
    e.name = 'NOT_FOUND';
    throw e;
  }
  if (existing.status === 'published') {
    const e = new Error('文章已发布');
    e.name = 'INVALID_STATUS';
    throw e;
  }

  db.prepare(
    `UPDATE blog_posts SET status = 'published', published_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`,
  ).run(postId);

  return getPostById(postId)!;
}

/** 归档文章（published → archived） */
export function archivePost(adminId: string, postId: string): BlogPost {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(postId) as BlogPostRow | undefined;
  if (!existing) {
    const e = new Error('文章不存在');
    e.name = 'NOT_FOUND';
    throw e;
  }

  db.prepare(
    `UPDATE blog_posts SET status = 'archived', updated_at = datetime('now') WHERE id = ?`,
  ).run(postId);

  return getPostById(postId)!;
}

/** 删除文章 */
export function deletePost(userId: string, postId: string, isAdmin: boolean): void {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(postId) as BlogPostRow | undefined;
  if (!existing) {
    const e = new Error('文章不存在');
    e.name = 'NOT_FOUND';
    throw e;
  }

  if (!isAdmin && existing.author_id !== userId) {
    const e = new Error('无权删除他人文章');
    e.name = 'FORBIDDEN';
    throw e;
  }

  db.prepare('DELETE FROM blog_posts WHERE id = ?').run(postId);
}

/** 获取单篇文章（按 ID） */
export function getPostById(postId: string): BlogPost | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT bp.*, u.display_name
       FROM blog_posts bp
       LEFT JOIN users u ON bp.author_id = u.id
       WHERE bp.id = ?`,
    )
    .get(postId) as (BlogPostRow & { display_name: string | null }) | undefined;
  if (!row) return null;
  return toPost(row, row.display_name);
}

/** 获取单篇文章（按 slug） */
export function getPostBySlug(slug: string): BlogPost | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT bp.*, u.display_name
       FROM blog_posts bp
       LEFT JOIN users u ON bp.author_id = u.id
       WHERE bp.slug = ?`,
    )
    .get(slug) as (BlogPostRow & { display_name: string | null }) | undefined;
  if (!row) return null;
  return toPost(row, row.display_name);
}

export interface BlogListOptions {
  status?: BlogPostStatus;
  category?: string;
  authorId?: string;
  seriesId?: string;
  tag?: string;
  page?: number;
  pageSize?: number;
}

/** 获取文章列表 */
export function listPosts(opts: BlogListOptions = {}): { posts: BlogPost[]; total: number } {
  const db = getDb();
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (opts.status) {
    conditions.push('bp.status = ?');
    params.push(opts.status);
  }
  if (opts.category) {
    conditions.push('bp.category = ?');
    params.push(opts.category);
  }
  if (opts.authorId) {
    conditions.push('bp.author_id = ?');
    params.push(opts.authorId);
  }
  if (opts.seriesId) {
    conditions.push('bp.series_id = ?');
    params.push(opts.seriesId);
  }
  if (opts.tag) {
    conditions.push("bp.tags LIKE ?");
    params.push(`%"${opts.tag}"%`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const page = opts.page ?? 1;
  const pageSize = opts.pageSize ?? 20;
  const offset = (page - 1) * pageSize;

  const total = (db.prepare(`SELECT COUNT(*) AS c FROM blog_posts bp ${where}`).all(...params) as Array<{ c: number }>)[0].c;

  const rows = db
    .prepare(
      `SELECT bp.*, u.display_name
       FROM blog_posts bp
       LEFT JOIN users u ON bp.author_id = u.id
       ${where}
       ORDER BY bp.published_at DESC NULLS LAST, bp.created_at DESC
       LIMIT ? OFFSET ?`,
    )
    .all(...params, pageSize, offset) as Array<BlogPostRow & { display_name: string | null }>;

  return {
    posts: rows.map((r) => toPost(r, r.display_name)),
    total,
  };
}

/** 增加浏览计数 */
export function incrementViewCount(postId: string): void {
  const db = getDb();
  db.prepare('UPDATE blog_posts SET view_count = view_count + 1 WHERE id = ?').run(postId);
}

/** 点赞 / 取消点赞 */
export function toggleLike(postId: string, userId: string): { liked: boolean; likeCount: number } {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM blog_likes WHERE post_id = ? AND user_id = ?').get(postId, userId) as { id: string } | undefined;

  if (existing) {
    db.prepare('DELETE FROM blog_likes WHERE id = ?').run(existing.id);
    db.prepare('UPDATE blog_posts SET like_count = like_count - 1 WHERE id = ?').run(postId);
    const row = db.prepare('SELECT like_count FROM blog_posts WHERE id = ?').get(postId) as { like_count: number };
    return { liked: false, likeCount: row.like_count };
  }

  const id = crypto.randomUUID();
  db.prepare('INSERT INTO blog_likes (id, post_id, user_id) VALUES (?, ?, ?)').run(id, postId, userId);
  db.prepare('UPDATE blog_posts SET like_count = like_count + 1 WHERE id = ?').run(postId);
  const row = db.prepare('SELECT like_count FROM blog_posts WHERE id = ?').get(postId) as { like_count: number };
  return { liked: true, likeCount: row.like_count };
}

/** 检查用户是否已点赞 */
export function hasLiked(postId: string, userId: string): boolean {
  const db = getDb();
  return !!db.prepare('SELECT id FROM blog_likes WHERE post_id = ? AND user_id = ?').get(postId, userId);
}

/** 获取用户的文章列表 */
export function getUserPosts(userId: string): BlogPost[] {
  return listPosts({ authorId: userId, pageSize: 100 }).posts;
}

// ============ 系列管理 ============

export interface BlogSeriesInput {
  title: string;
  description?: string;
}

export function createSeries(userId: string, input: BlogSeriesInput): BlogSeries {
  if (!input.title?.trim()) {
    const e = new Error('系列标题不能为空');
    e.name = 'VALIDATION_ERROR';
    throw e;
  }

  const db = getDb();
  const id = crypto.randomUUID();
  const slug = generateSlug(input.title);

  db.prepare(
    'INSERT INTO blog_series (id, title, description, slug, created_by) VALUES (?, ?, ?, ?, ?)',
  ).run(id, input.title.trim(), input.description?.trim() || null, slug, userId);

  return getSeriesById(id)!;
}

export function getSeriesById(seriesId: string): BlogSeries | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM blog_series WHERE id = ?').get(seriesId) as BlogSeriesRow | undefined;
  if (!row) return null;

  const postCount = (db.prepare('SELECT COUNT(*) AS c FROM blog_posts WHERE series_id = ?').get(seriesId) as { c: number }).c;

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    slug: row.slug,
    createdBy: row.created_by,
    createdAt: row.created_at,
    postCount,
  };
}

export function listSeries(): BlogSeries[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM blog_series ORDER BY created_at DESC').all() as BlogSeriesRow[];

  return rows.map((row) => {
    const postCount = (db.prepare('SELECT COUNT(*) AS c FROM blog_posts WHERE series_id = ?').get(row.id) as { c: number }).c;
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      slug: row.slug,
      createdBy: row.created_by,
      createdAt: row.created_at,
      postCount,
    };
  });
}

export function deleteSeries(userId: string, seriesId: string, isAdmin: boolean): void {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM blog_series WHERE id = ?').get(seriesId) as BlogSeriesRow | undefined;
  if (!existing) {
    const e = new Error('系列不存在');
    e.name = 'NOT_FOUND';
    throw e;
  }
  if (!isAdmin && existing.created_by !== userId) {
    const e = new Error('无权删除他人系列');
    e.name = 'FORBIDDEN';
    throw e;
  }

  // 解除文章关联
  db.prepare('UPDATE blog_posts SET series_id = NULL WHERE series_id = ?').run(seriesId);
  db.prepare('DELETE FROM blog_series WHERE id = ?').run(seriesId);
}

/** 从 Markdown 提取目录（H2/H3） */
export function extractTableOfContents(markdown: string): Array<{ level: number; text: string; slug: string }> {
  const lines = markdown.split('\n');
  const toc: Array<{ level: number; text: string; slug: string }> = [];

  for (const line of lines) {
    const match = line.match(/^(#{2,3})\s+(.+)/);
    if (match) {
      const level = match[1].length;
      const text = match[2].replace(/[`*_~]/g, '').trim();
      const slug = text.toLowerCase().replace(/[^\w\u4e00-\u9fa5\s-]/g, '').replace(/\s+/g, '-').slice(0, 60);
      toc.push({ level, text, slug });
    }
  }

  return toc;
}
