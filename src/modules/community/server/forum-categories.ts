/**
 * @file 论坛服务层 — 版块
 *
 * 公开读取（list/get）+ 管理员写入（create/update/delete）。
 * slug 冲突抛 'SLUG_EXISTS'。
 */
import crypto from 'node:crypto';
import { getDb } from '@/shared/db';
import { logAdminAction } from '@/shared/security/audit';
import {
  FORUM_LIMITS,
  SLUG_PATTERN,
  toCategory,
  type ForumCategory,
  type ForumCategoryRow,
} from './forum-shared';

/** 列出所有版块（按 sort_order 升序），含统计数 */
export function listCategories(): ForumCategory[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM forum_categories ORDER BY sort_order ASC, created_at ASC')
    .all() as ForumCategoryRow[];
  return rows.map(toCategory);
}

/** 按 slug 查询版块 */
export function getCategoryBySlug(slug: string): ForumCategory | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM forum_categories WHERE slug = ?')
    .get(slug) as ForumCategoryRow | undefined;
  return row ? toCategory(row) : null;
}

/** 按 ID 查询版块 */
export function getCategoryById(id: string): ForumCategory | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM forum_categories WHERE id = ?').get(id) as
    | ForumCategoryRow
    | undefined;
  return row ? toCategory(row) : null;
}

/** 创建版块的输入 */
export interface CategoryInput {
  slug: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  sortOrder?: number;
}

/** 校验版块输入 */
function validateCategoryInput(input: CategoryInput, isUpdate = false): void {
  if (!isUpdate || input.slug !== undefined) {
    if (!input.slug || !SLUG_PATTERN.test(input.slug)) {
      const err = new Error('slug 只能包含小写字母、数字和短横线，长度 1-32');
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
  }
  if (!isUpdate || input.name !== undefined) {
    if (!input.name || !input.name.trim()) {
      const err = new Error('版块名称不能为空');
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
    if (input.name.length > FORUM_LIMITS.CATEGORY_NAME_MAX) {
      const err = new Error(`版块名称不能超过 ${FORUM_LIMITS.CATEGORY_NAME_MAX} 字符`);
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
  }
  if (input.description !== undefined && input.description !== null) {
    if (input.description.length > FORUM_LIMITS.CATEGORY_DESC_MAX) {
      const err = new Error(`版块描述不能超过 ${FORUM_LIMITS.CATEGORY_DESC_MAX} 字符`);
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
  }
}

/** 创建版块（管理员）— slug 冲突抛 'SLUG_EXISTS' */
export function createCategory(adminId: string, input: CategoryInput): ForumCategory {
  validateCategoryInput(input);
  const db = getDb();

  const existing = db
    .prepare('SELECT id FROM forum_categories WHERE slug = ?')
    .get(input.slug);
  if (existing) {
    const err = new Error('slug 已存在');
    err.name = 'SLUG_EXISTS';
    throw err;
  }

  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO forum_categories (id, slug, name, description, icon, sort_order, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.slug,
    input.name.trim(),
    input.description ?? null,
    input.icon ?? null,
    input.sortOrder ?? 0,
    adminId,
  );

  logAdminAction(adminId, 'forum_create_category', null, {
    categoryId: id,
    slug: input.slug,
    name: input.name,
  });

  const row = db.prepare('SELECT * FROM forum_categories WHERE id = ?').get(id) as ForumCategoryRow;
  return toCategory(row);
}

/** 更新版块（管理员） */
export function updateCategory(
  adminId: string,
  categoryId: string,
  input: Partial<CategoryInput>,
): ForumCategory {
  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM forum_categories WHERE id = ?')
    .get(categoryId) as ForumCategoryRow | undefined;
  if (!existing) {
    const err = new Error('版块不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }

  const merged: CategoryInput = {
    slug: input.slug !== undefined ? input.slug : existing.slug,
    name: input.name !== undefined ? input.name : existing.name,
    description: input.description !== undefined ? input.description : existing.description,
    icon: input.icon !== undefined ? input.icon : existing.icon,
    sortOrder: input.sortOrder !== undefined ? input.sortOrder : existing.sort_order,
  };
  validateCategoryInput(merged, true);

  // slug 变更时检查冲突
  if (input.slug !== undefined && input.slug !== existing.slug) {
    const conflict = db
      .prepare('SELECT id FROM forum_categories WHERE slug = ? AND id != ?')
      .get(input.slug, categoryId);
    if (conflict) {
      const err = new Error('slug 已存在');
      err.name = 'SLUG_EXISTS';
      throw err;
    }
  }

  const sets: string[] = [];
  const values: unknown[] = [];
  if (input.slug !== undefined) {
    sets.push('slug = ?');
    values.push(input.slug);
  }
  if (input.name !== undefined) {
    sets.push('name = ?');
    values.push(input.name.trim());
  }
  if (input.description !== undefined) {
    sets.push('description = ?');
    values.push(input.description ?? null);
  }
  if (input.icon !== undefined) {
    sets.push('icon = ?');
    values.push(input.icon ?? null);
  }
  if (input.sortOrder !== undefined) {
    sets.push('sort_order = ?');
    values.push(input.sortOrder);
  }
  if (sets.length === 0) return toCategory(existing);

  sets.push("updated_at = datetime('now')");
  values.push(categoryId);
  db.prepare(`UPDATE forum_categories SET ${sets.join(', ')} WHERE id = ?`).run(...values);

  logAdminAction(adminId, 'forum_update_category', null, { categoryId, changes: input });

  const row = db
    .prepare('SELECT * FROM forum_categories WHERE id = ?')
    .get(categoryId) as ForumCategoryRow;
  return toCategory(row);
}

/** 删除版块（管理员）— 级联删除主题与回复（FK ON DELETE CASCADE） */
export function deleteCategory(adminId: string, categoryId: string): void {
  const db = getDb();
  const existing = db
    .prepare('SELECT id, slug, name FROM forum_categories WHERE id = ?')
    .get(categoryId) as { id: string; slug: string; name: string } | undefined;
  if (!existing) {
    const err = new Error('版块不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }

  db.prepare('DELETE FROM forum_categories WHERE id = ?').run(categoryId);

  logAdminAction(adminId, 'forum_delete_category', null, {
    categoryId,
    slug: existing.slug,
    name: existing.name,
  });
}