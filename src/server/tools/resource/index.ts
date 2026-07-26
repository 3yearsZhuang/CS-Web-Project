/**
 * @file 学习资源站服务层
 *
 * 提供资源提交（含文件上传）、分类检索、审核管理（复用论坛审核状态机）。
 * 资源状态流转：draft → published（审核通过）/ hidden（审核拒绝）
 */

import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { getDb } from '@/server/db';
import { logAdminAction } from '@/server/admin';
import { computePagination } from '@/lib/shared/pagination';
import { TECH_TAGS } from '@/lib/shared/tech-tags';

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type ResourceType = 'article' | 'video' | 'course' | 'tool' | 'book' | 'other';

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  article: '文章',
  video: '视频',
  course: '课程',
  tool: '工具',
  book: '书籍',
  other: '其他',
};

export type ResourceStatus = 'draft' | 'published' | 'hidden';

export interface Resource {
  id: string;
  title: string;
  url: string;
  description: string | null;
  resource_type: ResourceType;
  tech_tags: string | null;
  file_url: string | null;
  status: ResourceStatus;
  submitted_by: string;
  reviewed_by: string | null;
  review_note: string | null;
  view_count: number;
  like_count: number;
  created_at: string;
  updated_at: string;
}

export interface ResourceWithAuthor extends Resource {
  author_display_name: string | null;
  author_avatar_url: string | null;
  author_tech_tags: string | null;
  reviewer_display_name: string | null;
}

export interface CreateResourceInput {
  title: string;
  url: string;
  description?: string;
  resourceType?: ResourceType;
  techTags?: string[];
  fileUrl?: string;
}

export interface UpdateResourceInput {
  title?: string;
  url?: string;
  description?: string;
  resourceType?: ResourceType;
  techTags?: string[];
}

export interface ReviewResourceInput {
  status: 'published' | 'hidden';
  note?: string;
}

export interface ResourceQueryInput {
  resourceType?: string;
  techTag?: string;
  status?: ResourceStatus;
  sort?: 'latest' | 'popular';
  page: number;
  pageSize: number;
}

export interface ResourceListResult {
  resources: ResourceWithAuthor[];
  total: number;
  page: number;
  totalPages: number;
  techTagCounts: Record<string, number>;
}

// ---------------------------------------------------------------------------
// CRUD
// ---------------------------------------------------------------------------

export function createResource(
  userId: string,
  input: CreateResourceInput,
): { ok: true; resource: Resource } | { ok: false; error: string } {
  const db = getDb();
  const id = crypto.randomUUID();

  const title = input.title.trim();
  const url = input.url.trim();
  const description = input.description?.trim() || null;
  const resourceType: ResourceType = input.resourceType || 'article';
  const techTags = input.techTags?.length ? JSON.stringify(input.techTags) : null;
  const fileUrl = input.fileUrl || null;

  if (!title || !url) {
    return { ok: false, error: '标题和链接不能为空' };
  }

  db.prepare(`
    INSERT INTO resources (id, title, url, description, resource_type, tech_tags, file_url, submitted_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, title, url, description, resourceType, techTags, fileUrl, userId);

  const resource = db.prepare('SELECT * FROM resources WHERE id = ?').get(id) as Resource;
  return { ok: true, resource };
}

export function updateResource(
  resourceId: string,
  userId: string,
  input: UpdateResourceInput,
): { ok: true; resource: Resource } | { ok: false; error: string } {
  const db = getDb();

  const existing = db.prepare('SELECT * FROM resources WHERE id = ?').get(resourceId) as Resource | undefined;
  if (!existing) {
    return { ok: false, error: '资源不存在' };
  }
  if (existing.submitted_by !== userId) {
    return { ok: false, error: '只能编辑自己提交的资源' };
  }

  const fields: string[] = [];
  const args: unknown[] = [];

  if (input.title !== undefined) {
    fields.push('title = ?');
    args.push(input.title.trim());
  }
  if (input.url !== undefined) {
    fields.push('url = ?');
    args.push(input.url.trim());
  }
  if (input.description !== undefined) {
    fields.push('description = ?');
    args.push(input.description.trim() || null);
  }
  if (input.resourceType !== undefined) {
    fields.push('resource_type = ?');
    args.push(input.resourceType);
  }
  if (input.techTags !== undefined) {
    fields.push('tech_tags = ?');
    args.push(input.techTags.length ? JSON.stringify(input.techTags) : null);
  }

  if (fields.length === 0) {
    return { ok: false, error: '没有需要更新的字段' };
  }

  fields.push('updated_at = datetime(\'now\')');
  fields.push('status = \'draft\'');
  args.push(resourceId);

  db.prepare(`UPDATE resources SET ${fields.join(', ')} WHERE id = ?`).run(...args);

  const updated = db.prepare('SELECT * FROM resources WHERE id = ?').get(resourceId) as Resource;
  return { ok: true, resource: updated };
}

export function deleteResource(
  resourceId: string,
  userId: string,
): { ok: true } | { ok: false; error: string } {
  const db = getDb();

  const existing = db.prepare('SELECT * FROM resources WHERE id = ?').get(resourceId) as Resource | undefined;
  if (!existing) {
    return { ok: false, error: '资源不存在' };
  }
  if (existing.submitted_by !== userId) {
    return { ok: false, error: '只能删除自己提交的资源' };
  }

  db.prepare('DELETE FROM resources WHERE id = ?').run(resourceId);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// 查询
// ---------------------------------------------------------------------------

function buildResourceQuery(input: ResourceQueryInput, userId?: string): {
  where: string;
  args: unknown[];
} {
  const conditions: string[] = [];
  const args: unknown[] = [];

  if (input.status) {
    conditions.push('r.status = ?');
    args.push(input.status);
  } else {
    conditions.push('r.status = \'published\'');
  }

  if (input.resourceType) {
    conditions.push('r.resource_type = ?');
    args.push(input.resourceType);
  }

  if (input.techTag) {
    conditions.push('EXISTS (SELECT 1 FROM json_each(r.tech_tags) WHERE value = ?)');
    args.push(input.techTag);
  }

  if (userId) {
    conditions.push('r.submitted_by = ?');
    args.push(userId);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return { where, args };
}

export function listResources(
  input: ResourceQueryInput,
  userId?: string,
): ResourceListResult {
  const db = getDb();
  const { page, pageSize } = computePagination({
    page: input.page,
    pageSize: input.pageSize,
    defaultPageSize: 20,
    maxPageSize: 50,
  });

  const { where, args } = buildResourceQuery(input, userId);

  const orderBy = input.sort === 'popular'
    ? 'r.like_count DESC, r.view_count DESC, r.created_at DESC'
    : 'r.created_at DESC';

  const totalRow = db.prepare(
    `SELECT COUNT(*) as count FROM resources r ${where}`,
  ).get(...args) as { count: number };
  const total = totalRow.count;

  const offset = (page - 1) * pageSize;
  const resources = db.prepare(`
    SELECT r.*,
      u.display_name AS author_display_name,
      u.avatar_url AS author_avatar_url,
      u.tech_tags AS author_tech_tags,
      ur.display_name AS reviewer_display_name
    FROM resources r
    LEFT JOIN users u ON r.submitted_by = u.id
    LEFT JOIN users ur ON r.reviewed_by = ur.id
    ${where}
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `).all(...args, pageSize, offset) as ResourceWithAuthor[];

  const techTagCounts: Record<string, number> = {};
  if (input.techTag) {
    const counts = db.prepare(`
      SELECT tech_tag, COUNT(*) as count FROM (
        SELECT json_each.value AS tech_tag
        FROM resources r, json_each(r.tech_tags)
        WHERE r.status = 'published'
      )
      WHERE tech_tag = ?
      GROUP BY tech_tag
    `).all(input.techTag) as Array<{ tech_tag: string; count: number }>;
    for (const c of counts) {
      techTagCounts[c.tech_tag] = c.count;
    }
  } else {
    const counts = db.prepare(`
      SELECT json_each.value AS tech_tag, COUNT(*) as count
      FROM resources r, json_each(r.tech_tags)
      WHERE r.status = 'published'
      GROUP BY tech_tag
    `).all() as Array<{ tech_tag: string; count: number }>;
    for (const c of counts) {
      techTagCounts[c.tech_tag] = c.count;
    }
  }

  const totalPages = Math.ceil(total / pageSize) || 1;

  return { resources, total, page, totalPages, techTagCounts };
}

export function getResourceById(resourceId: string): ResourceWithAuthor | null {
  const db = getDb();
  return db.prepare(`
    SELECT r.*,
      u.display_name AS author_display_name,
      u.avatar_url AS author_avatar_url,
      u.tech_tags AS author_tech_tags,
      ur.display_name AS reviewer_display_name
    FROM resources r
    LEFT JOIN users u ON r.submitted_by = u.id
    LEFT JOIN users ur ON r.reviewed_by = ur.id
    WHERE r.id = ?
  `).get(resourceId) as ResourceWithAuthor | undefined ?? null;
}

export function getUserResources(
  userId: string,
  status?: ResourceStatus,
): Resource[] {
  const db = getDb();
  if (status) {
    return db.prepare(
      'SELECT * FROM resources WHERE submitted_by = ? AND status = ? ORDER BY created_at DESC',
    ).all(userId, status) as Resource[];
  }
  return db.prepare(
    'SELECT * FROM resources WHERE submitted_by = ? ORDER BY created_at DESC',
  ).all(userId) as Resource[];
}

// ---------------------------------------------------------------------------
// 审核
// ---------------------------------------------------------------------------

export function reviewResource(
  resourceId: string,
  adminId: string,
  input: ReviewResourceInput,
  ip?: string,
  userAgent?: string,
): { ok: true; resource: Resource } | { ok: false; error: string } {
  const db = getDb();

  const existing = db.prepare('SELECT * FROM resources WHERE id = ?').get(resourceId) as Resource | undefined;
  if (!existing) {
    return { ok: false, error: '资源不存在' };
  }
  if (existing.status !== 'draft') {
    return { ok: false, error: '该资源已审核' };
  }

  const note = input.note?.trim() || null;

  db.prepare(`
    UPDATE resources
    SET status = ?, reviewed_by = ?, review_note = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(input.status, adminId, note, resourceId);

  logAdminAction(
    adminId,
    input.status === 'published' ? 'approve_resource' : 'hide_resource',
    existing.submitted_by,
    { resource_id: resourceId, title: existing.title, note },
    ip ?? null,
    userAgent ?? null,
  );

  const updated = db.prepare('SELECT * FROM resources WHERE id = ?').get(resourceId) as Resource;
  return { ok: true, resource: updated };
}

// ---------------------------------------------------------------------------
// 浏览计数
// ---------------------------------------------------------------------------

export function incrementResourceView(resourceId: string): void {
  const db = getDb();
  db.prepare(
    'UPDATE resources SET view_count = view_count + 1 WHERE id = ?',
  ).run(resourceId);
}

// ---------------------------------------------------------------------------
// 管理
// ---------------------------------------------------------------------------

export function listPendingResources(page = 1, pageSize = 20): {
  resources: ResourceWithAuthor[];
  total: number;
  totalPages: number;
} {
  const db = getDb();
  const offset = (page - 1) * pageSize;

  const total = (db.prepare(
    'SELECT COUNT(*) as count FROM resources WHERE status = \'draft\'',
  ).get() as { count: number }).count;

  const resources = db.prepare(`
    SELECT r.*,
      u.display_name AS author_display_name,
      u.avatar_url AS author_avatar_url,
      u.tech_tags AS author_tech_tags
    FROM resources r
    LEFT JOIN users u ON r.submitted_by = u.id
    WHERE r.status = 'draft'
    ORDER BY r.created_at ASC
    LIMIT ? OFFSET ?
  `).all(pageSize, offset) as ResourceWithAuthor[];

  return { resources, total, totalPages: Math.ceil(total / pageSize) || 1 };
}

// ---------------------------------------------------------------------------
// 文件上传
// ---------------------------------------------------------------------------

const RESOURCE_FILES_DIR = path.join(process.cwd(), 'data', 'resource-files');

const RESOURCE_ALLOWED_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.pdf': 'application/pdf',
  '.zip': 'application/zip',
};

export function saveResourceFile(
  userId: string,
  fileBuffer: Buffer,
  ext: string,
): string {
  if (!fs.existsSync(RESOURCE_FILES_DIR)) {
    fs.mkdirSync(RESOURCE_FILES_DIR, { recursive: true });
  }

  const timestamp = Date.now();
  const randomSuffix = crypto.randomBytes(4).toString('hex');
  const filename = `${userId}-${timestamp}-${randomSuffix}${ext}`;
  const filePath = path.join(RESOURCE_FILES_DIR, filename);

  fs.writeFileSync(filePath, fileBuffer);

  return `/api/tools/resource/upload?filename=${filename}`;
}

export function readResourceFile(filename: string): {
  data: Buffer;
  mimeType: string;
} | null {
  if (!/^[a-f0-9-]{36}-\d+-[a-f0-9]{8}\.(jpg|jpeg|png|webp|gif|pdf|zip)$/i.test(filename)) {
    return null;
  }

  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return null;
  }

  const filePath = path.join(RESOURCE_FILES_DIR, filename);
  if (!fs.existsSync(filePath)) {
    return null;
  }

  const ext = path.extname(filename).toLowerCase();

  try {
    const data = fs.readFileSync(filePath);
    return { data, mimeType: RESOURCE_ALLOWED_EXT[ext] || 'application/octet-stream' };
  } catch {
    return null;
  }
}
