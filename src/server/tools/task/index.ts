/**
 * @file 协会任务系统服务层
 *
 * 提供任务发布、领取、完成确认与奖励结算。
 *
 * 安全设计：
 *   - 只有 task_publisher / admin / root 可以发布和管理任务
 *   - 任何登录用户可浏览已发布任务并认领
 *   - 认领有上限检查（max_claimants）
 *   - 完成确认后自动发放积分
 */

import { getDb } from '../../db';
import { logAdminAction } from '../../admin';
import { getUserPointsBalance, addPoints } from '../../points';

/** DB 任务行 */
interface TaskRow {
  id: string;
  title: string;
  description: string;
  content_markdown: string | null;
  category: string;
  tags: string;
  points: number;
  max_claimants: number;
  status: string;
  created_by: string;
  published_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
}

/** DB 认领行 */
interface ClaimRow {
  id: string;
  task_id: string;
  user_id: string;
  status: string;
  claim_note: string | null;
  completed_at: string | null;
  reviewed_by: string | null;
  review_note: string | null;
  created_at: string;
}

export type TaskStatus = 'draft' | 'published' | 'closed';
export type TaskCategory = 'general' | 'documentation' | 'event' | 'maintenance' | 'mentoring' | 'other';
export type ClaimStatus = 'claimed' | 'completed' | 'cancelled';

const VALID_STATUSES: TaskStatus[] = ['draft', 'published', 'closed'];
const VALID_CATEGORIES: TaskCategory[] = ['general', 'documentation', 'event', 'maintenance', 'mentoring', 'other'];

export interface TaskInput {
  title: string;
  description: string;
  contentMarkdown?: string;
  category?: TaskCategory;
  tags?: string[];
  points?: number;
  maxClaimants?: number;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  contentMarkdown: string | null;
  category: TaskCategory;
  tags: string[];
  points: number;
  maxClaimants: number;
  status: TaskStatus;
  createdBy: string;
  publishedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  claimCount: number;
}

export interface TaskClaim {
  id: string;
  taskId: string;
  userId: string;
  status: ClaimStatus;
  claimNote: string | null;
  completedAt: string | null;
  reviewedBy: string | null;
  reviewNote: string | null;
  createdAt: string;
  displayName?: string;
}

function toTask(row: TaskRow, claimCount: number): Task {
  let tags: string[] = [];
  try {
    tags = JSON.parse(row.tags) as string[];
  } catch { /* ignore */ }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    contentMarkdown: row.content_markdown,
    category: (row.category as TaskCategory) || 'general',
    tags,
    points: row.points,
    maxClaimants: row.max_claimants,
    status: row.status as TaskStatus,
    createdBy: row.created_by,
    publishedAt: row.published_at,
    closedAt: row.closed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    claimCount,
  };
}

function validateTaskInput(input: TaskInput): string | null {
  if (!input.title || input.title.trim().length === 0) return '任务标题不能为空';
  if (input.title.trim().length > 200) return '任务标题不能超过 200 字';
  if (!input.description || input.description.trim().length === 0) return '任务描述不能为空';
  if (input.category && !VALID_CATEGORIES.includes(input.category)) return `分类必须为 ${VALID_CATEGORIES.join(' / ')}`;
  if (input.points !== undefined && (input.points < 0 || input.points > 100)) return '积分奖励必须在 0-100 之间';
  if (input.maxClaimants !== undefined && (input.maxClaimants < 1 || input.maxClaimants > 50)) return '认领上限必须在 1-50 之间';
  return null;
}

/** 创建任务（draft 状态） */
export function createTask(adminId: string, input: TaskInput): Task {
  const err = validateTaskInput(input);
  if (err) {
    const e = new Error(err);
    e.name = 'VALIDATION_ERROR';
    throw e;
  }

  const db = getDb();
  const id = crypto.randomUUID();
  const tagsStr = input.tags?.length ? JSON.stringify(input.tags) : '[]';

  db.prepare(
    `INSERT INTO tasks (id, title, description, content_markdown, category, tags, points, max_claimants, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.title.trim(),
    input.description.trim(),
    input.contentMarkdown?.trim() || null,
    input.category || 'general',
    tagsStr,
    input.points ?? 10,
    input.maxClaimants ?? 1,
    adminId,
  );

  logAdminAction(adminId, 'task_create', null, { taskId: id, title: input.title.trim() });

  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as TaskRow;
  return toTask(row, 0);
}

/** 更新任务 */
export function updateTask(adminId: string, taskId: string, input: Partial<TaskInput>): Task {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as TaskRow | undefined;
  if (!existing) {
    const e = new Error('任务不存在');
    e.name = 'NOT_FOUND';
    throw e;
  }

  const merged: TaskInput = {
    title: input.title ?? existing.title,
    description: input.description ?? existing.description,
    contentMarkdown: input.contentMarkdown !== undefined ? input.contentMarkdown : existing.content_markdown ?? undefined,
    category: (input.category as TaskCategory | undefined) ?? (existing.category as TaskCategory),
    tags: input.tags ?? (() => { try { return JSON.parse(existing.tags); } catch { return []; } })(),
    points: input.points ?? existing.points,
    maxClaimants: input.maxClaimants ?? existing.max_claimants,
  };

  const err = validateTaskInput(merged);
  if (err) {
    const e = new Error(err);
    e.name = 'VALIDATION_ERROR';
    throw e;
  }

  const tagsStr = merged.tags?.length ? JSON.stringify(merged.tags) : '[]';

  db.prepare(
    `UPDATE tasks SET title = ?, description = ?, content_markdown = ?, category = ?, tags = ?, points = ?, max_claimants = ?, updated_at = datetime('now') WHERE id = ?`,
  ).run(
    merged.title.trim(),
    merged.description.trim(),
    merged.contentMarkdown?.trim() || null,
    merged.category || 'general',
    tagsStr,
    merged.points ?? 10,
    merged.maxClaimants ?? 1,
    taskId,
  );

  logAdminAction(adminId, 'task_update', null, { taskId });

  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as TaskRow;
  const claimCount = (db.prepare('SELECT COUNT(*) AS c FROM task_claims WHERE task_id = ? AND status != ?').get(taskId, 'cancelled') as { c: number }).c;
  return toTask(row, claimCount);
}

/** 发布任务（draft → published） */
export function publishTask(adminId: string, taskId: string): Task {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as TaskRow | undefined;
  if (!existing) {
    const e = new Error('任务不存在');
    e.name = 'NOT_FOUND';
    throw e;
  }
  if (existing.status !== 'draft') {
    const e = new Error('只能发布草稿状态的任务');
    e.name = 'INVALID_STATUS';
    throw e;
  }

  db.prepare(
    `UPDATE tasks SET status = 'published', published_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`,
  ).run(taskId);

  logAdminAction(adminId, 'task_publish', null, { taskId });

  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as TaskRow;
  return toTask(row, 0);
}

/** 关闭任务（published → closed） */
export function closeTask(adminId: string, taskId: string): Task {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as TaskRow | undefined;
  if (!existing) {
    const e = new Error('任务不存在');
    e.name = 'NOT_FOUND';
    throw e;
  }
  if (existing.status !== 'published') {
    const e = new Error('只能关闭已发布的任务');
    e.name = 'INVALID_STATUS';
    throw e;
  }

  db.prepare(
    `UPDATE tasks SET status = 'closed', closed_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`,
  ).run(taskId);

  logAdminAction(adminId, 'task_close', null, { taskId });

  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as TaskRow;
  const claimCount = (db.prepare('SELECT COUNT(*) AS c FROM task_claims WHERE task_id = ? AND status = ?').get(taskId, 'completed') as { c: number }).c;
  return toTask(row, claimCount);
}

/** 删除任务 */
export function deleteTask(adminId: string, taskId: string): void {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as TaskRow | undefined;
  if (!existing) {
    const e = new Error('任务不存在');
    e.name = 'NOT_FOUND';
    throw e;
  }

  logAdminAction(adminId, 'task_delete', null, { taskId, title: existing.title });
  db.prepare('DELETE FROM tasks WHERE id = ?').run(taskId);
}

/** 获取单个任务 */
export function getTaskById(taskId: string): Task | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as TaskRow | undefined;
  if (!row) return null;

  const claimCount = (db.prepare('SELECT COUNT(*) AS c FROM task_claims WHERE task_id = ? AND status != ?').get(taskId, 'cancelled') as { c: number }).c;
  return toTask(row, claimCount);
}

export interface TaskListOptions {
  status?: TaskStatus;
  category?: TaskCategory;
  page?: number;
  pageSize?: number;
}

/** 获取任务列表 */
export function listTasks(opts: TaskListOptions = {}): { tasks: Task[]; total: number } {
  const db = getDb();
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (opts.status) {
    conditions.push('status = ?');
    params.push(opts.status);
  }
  if (opts.category) {
    conditions.push('category = ?');
    params.push(opts.category);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const page = opts.page ?? 1;
  const pageSize = opts.pageSize ?? 20;
  const offset = (page - 1) * pageSize;

  const total = (db.prepare(`SELECT COUNT(*) AS c FROM tasks ${where}`).all(...params) as Array<{ c: number }>)[0].c;

  const rows = db.prepare(
    `SELECT * FROM tasks ${where} ORDER BY published_at DESC NULLS LAST, created_at DESC LIMIT ? OFFSET ?`,
  ).all(...params, pageSize, offset) as TaskRow[];

  const tasks = rows.map((row) => {
    const claimCount = (db.prepare('SELECT COUNT(*) AS c FROM task_claims WHERE task_id = ? AND status != ?').get(row.id, 'cancelled') as { c: number }).c;
    return toTask(row, claimCount);
  });

  return { tasks, total };
}

/** 认领任务 */
export function claimTask(userId: string, taskId: string, note?: string): TaskClaim {
  const db = getDb();

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as TaskRow | undefined;
  if (!task) {
    const e = new Error('任务不存在');
    e.name = 'NOT_FOUND';
    throw e;
  }
  if (task.status !== 'published') {
    const e = new Error('任务未开放认领');
    e.name = 'INVALID_STATUS';
    throw e;
  }

  const currentClaims = (db.prepare('SELECT COUNT(*) AS c FROM task_claims WHERE task_id = ? AND status != ?').get(taskId, 'cancelled') as { c: number }).c;
  if (currentClaims >= task.max_claimants) {
    const e = new Error('认领已达上限');
    e.name = 'CLAIM_LIMIT';
    throw e;
  }

  const existing = db.prepare('SELECT * FROM task_claims WHERE task_id = ? AND user_id = ?').get(taskId, userId) as ClaimRow | undefined;
  if (existing) {
    if (existing.status === 'cancelled') {
      db.prepare(
        `UPDATE task_claims SET status = 'claimed', claim_note = ?, created_at = datetime('now') WHERE id = ?`,
      ).run(note?.trim() || null, existing.id);
      const updated = db.prepare('SELECT * FROM task_claims WHERE id = ?').get(existing.id) as ClaimRow;
      return toClaim(updated);
    }
    const e = new Error('你已经认领过该任务');
    e.name = 'ALREADY_CLAIMED';
    throw e;
  }

  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO task_claims (id, task_id, user_id, claim_note) VALUES (?, ?, ?, ?)`,
  ).run(id, taskId, userId, note?.trim() || null);

  const row = db.prepare('SELECT * FROM task_claims WHERE id = ?').get(id) as ClaimRow;
  return toClaim(row);
}

/** 取消认领 */
export function cancelClaim(userId: string, claimId: string): void {
  const db = getDb();
  const claim = db.prepare('SELECT * FROM task_claims WHERE id = ? AND user_id = ?').get(claimId, userId) as ClaimRow | undefined;
  if (!claim) {
    const e = new Error('认领不存在');
    e.name = 'NOT_FOUND';
    throw e;
  }
  if (claim.status !== 'claimed') {
    const e = new Error('只能取消未完成的认领');
    e.name = 'INVALID_STATUS';
    throw e;
  }

  db.prepare("UPDATE task_claims SET status = 'cancelled' WHERE id = ?").run(claimId);
}

/** 管理员确认完成并发放积分 */
export function reviewClaim(adminId: string, claimId: string, approved: boolean, note?: string): TaskClaim {
  const db = getDb();
  const claim = db.prepare('SELECT * FROM task_claims WHERE id = ?').get(claimId) as ClaimRow | undefined;
  if (!claim) {
    const e = new Error('认领不存在');
    e.name = 'NOT_FOUND';
    throw e;
  }
  if (claim.status !== 'claimed') {
    const e = new Error('该认领已处理');
    e.name = 'INVALID_STATUS';
    throw e;
  }

  if (approved) {
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(claim.task_id) as TaskRow | undefined;
    const points = task?.points ?? 0;

    db.prepare(
      "UPDATE task_claims SET status = 'completed', completed_at = datetime('now'), reviewed_by = ?, review_note = ? WHERE id = ?",
    ).run(adminId, note?.trim() || null, claimId);

    if (points > 0) {
      addPoints(claim.user_id, points, 'task_reward', claim.task_id, `完成任务：${task?.title ?? '未知任务'}`);
    }

    logAdminAction(adminId, 'task_review_approve', claim.user_id, { claimId, taskId: claim.task_id, points });
  } else {
    db.prepare(
      "UPDATE task_claims SET status = 'cancelled', reviewed_by = ?, review_note = ? WHERE id = ?",
    ).run(adminId, note?.trim() || null, claimId);

    logAdminAction(adminId, 'task_review_reject', claim.user_id, { claimId, taskId: claim.task_id });
  }

  const updated = db.prepare('SELECT * FROM task_claims WHERE id = ?').get(claimId) as ClaimRow;
  return toClaim(updated);
}

/** 获取用户认领列表 */
export function getUserClaims(userId: string): TaskClaim[] {
  const db = getDb();
  const rows = db.prepare(
    `SELECT tc.*, u.display_name
     FROM task_claims tc
     LEFT JOIN users u ON tc.reviewed_by = u.id
     WHERE tc.user_id = ?
     ORDER BY tc.created_at DESC`,
  ).all(userId) as Array<ClaimRow & { display_name: string | null }>;

  return rows.map((r) => toClaim(r));
}

/** 获取任务的认领列表 */
export function getTaskClaims(taskId: string): TaskClaim[] {
  const db = getDb();
  const rows = db.prepare(
    `SELECT tc.*, u.display_name
     FROM task_claims tc
     LEFT JOIN users u ON tc.user_id = u.id
     WHERE tc.task_id = ?
     ORDER BY tc.created_at DESC`,
  ).all(taskId) as Array<ClaimRow & { display_name: string | null }>;

  return rows.map((r) => toClaim(r));
}

/** 获取所有待审核认领 */
export function listPendingClaims(): TaskClaim[] {
  const db = getDb();
  const rows = db.prepare(
    `SELECT tc.*, u.display_name
     FROM task_claims tc
     LEFT JOIN users u ON tc.user_id = u.id
     WHERE tc.status = 'claimed'
     ORDER BY tc.created_at ASC`,
  ).all() as Array<ClaimRow & { display_name: string | null }>;

  return rows.map((r) => toClaim(r));
}

function toClaim(row: ClaimRow & { display_name?: string | null }): TaskClaim {
  return {
    id: row.id,
    taskId: row.task_id,
    userId: row.user_id,
    status: row.status as ClaimStatus,
    claimNote: row.claim_note,
    completedAt: row.completed_at,
    reviewedBy: row.reviewed_by,
    reviewNote: row.review_note,
    createdAt: row.created_at,
    displayName: row.display_name ?? undefined,
  };
}
