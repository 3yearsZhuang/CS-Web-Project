/**
 * @file 活动服务层
 *
 * 提供「年度计划」(plan) 和「往期回顾」(archive) 的 CRUD 操作。
 *
 * 安全设计：
 *   - 公开读取：任何访客可查看（GET /api/events）
 *   - 写操作：仅管理员（通过 requireAdmin 守卫在路由层校验）
 *   - 输入校验：title 必填、长度限制、category 白名单
 *   - 审计：所有写操作记录到 admin_actions
 */
import crypto from 'node:crypto';
import { getDb } from './db';
import { logAdminAction } from './admin';

/** 活动类别 */
export type EventCategory = 'plan' | 'archive';

/** 活动状态（仅 plan 使用） */
export type EventStatus = 'upcoming' | 'ongoing' | 'ended';

/** 数据库 events 行结构 */
interface EventRow {
  id: string;
  category: string;
  month: string | null;
  date: string | null;
  title: string;
  description: string | null;
  status: string | null;
  year: string | null;
  topics: string | null;
  tags: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/** 公开活动对象（前端使用） */
export interface EventItem {
  id: string;
  category: EventCategory;
  month: string | null;
  date: string | null;
  title: string;
  description: string | null;
  status: EventStatus | null;
  year: string | null;
  topics: string[];
  tags: string[];
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

/** 创建/更新活动的输入 */
export interface EventInput {
  category: EventCategory;
  month?: string | null;
  date?: string | null;
  title: string;
  description?: string | null;
  status?: EventStatus | null;
  year?: string | null;
  topics?: string[];
  tags?: string[];
  sortOrder?: number;
}

/** 字段长度限制 */
const LIMITS = {
  MONTH_MAX: 8,
  DATE_MAX: 32,
  TITLE_MAX: 120,
  DESC_MAX: 500,
  YEAR_MAX: 8,
  TAG_MAX: 40,
  TAGS_MAX: 10,
} as const;

/** 将 DB 行转换为公开对象 */
function toEventItem(row: EventRow): EventItem {
  let topics: string[] = [];
  let tags: string[] = [];
  try {
    if (row.topics) topics = JSON.parse(row.topics) as string[];
  } catch {
    // 忽略 JSON 解析失败
  }
  try {
    if (row.tags) tags = JSON.parse(row.tags) as string[];
  } catch {
    // 忽略 JSON 解析失败
  }
  return {
    id: row.id,
    category: row.category === 'archive' ? 'archive' : 'plan',
    month: row.month ?? null,
    date: row.date ?? null,
    title: row.title,
    description: row.description ?? null,
    status: (['upcoming', 'ongoing', 'ended'].includes(row.status ?? '')
      ? row.status
      : null) as EventStatus | null,
    year: row.year ?? null,
    topics,
    tags,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** 校验输入字段，返回错误消息或 null */
function validateInput(input: EventInput): string | null {
  if (input.category !== 'plan' && input.category !== 'archive') {
    return '类别必须为 plan 或 archive';
  }
  if (!input.title || !input.title.trim()) {
    return '标题不能为空';
  }
  if (input.title.length > LIMITS.TITLE_MAX) {
    return `标题不能超过 ${LIMITS.TITLE_MAX} 字符`;
  }
  if (input.description && input.description.length > LIMITS.DESC_MAX) {
    return `描述不能超过 ${LIMITS.DESC_MAX} 字符`;
  }
  if (input.month && input.month.length > LIMITS.MONTH_MAX) {
    return `月份不能超过 ${LIMITS.MONTH_MAX} 字符`;
  }
  if (input.date && input.date.length > LIMITS.DATE_MAX) {
    return `日期不能超过 ${LIMITS.DATE_MAX} 字符`;
  }
  if (input.year && input.year.length > LIMITS.YEAR_MAX) {
    return `年份不能超过 ${LIMITS.YEAR_MAX} 字符`;
  }
  if (input.status && !['upcoming', 'ongoing', 'ended'].includes(input.status)) {
    return '状态必须为 upcoming / ongoing / ended';
  }
  const tagsArr = input.tags ?? [];
  if (tagsArr.length > LIMITS.TAGS_MAX) {
    return `标签数量不能超过 ${LIMITS.TAGS_MAX}`;
  }
  if (tagsArr.some((t) => t.length > LIMITS.TAG_MAX)) {
    return `单个标签不能超过 ${LIMITS.TAG_MAX} 字符`;
  }
  const topicsArr = input.topics ?? [];
  if (topicsArr.length > LIMITS.TAGS_MAX) {
    return `主题数量不能超过 ${LIMITS.TAGS_MAX}`;
  }
  if (topicsArr.some((t) => t.length > LIMITS.TAG_MAX)) {
    return `单个主题不能超过 ${LIMITS.TAG_MAX} 字符`;
  }
  return null;
}

/**
 * 查询活动列表（公开，按 category 过滤）
 *
 * 按 sort_order 升序排列。
 */
export function listEvents(category?: EventCategory): EventItem[] {
  const db = getDb();
  const rows = category
    ? db
        .prepare('SELECT * FROM events WHERE category = ? ORDER BY sort_order ASC')
        .all(category) as EventRow[]
    : db
        .prepare('SELECT * FROM events ORDER BY category ASC, sort_order ASC')
        .all() as EventRow[];
  return rows.map(toEventItem);
}

/**
 * 查询单个活动（公开）
 */
export function getEventById(id: string): EventItem | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(id) as
    | EventRow
    | undefined;
  return row ? toEventItem(row) : null;
}

/**
 * 创建活动（管理员）
 *
 * @param adminId 管理员 ID（用于审计）
 * @param input 活动数据
 * @returns 创建后的活动对象
 * @throws Error('VALIDATION_ERROR')
 */
export function createEvent(adminId: string, input: EventInput): EventItem {
  const validationErr = validateInput(input);
  if (validationErr) {
    const err = new Error(validationErr);
    err.name = 'VALIDATION_ERROR';
    throw err;
  }

  const db = getDb();
  const id = crypto.randomUUID();
  const topicsStr = input.topics?.length ? JSON.stringify(input.topics) : null;
  const tagsStr = input.tags?.length ? JSON.stringify(input.tags) : null;

  db.prepare(
    `INSERT INTO events (id, category, month, date, title, description, status, year, topics, tags, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.category,
    input.month ?? null,
    input.date ?? null,
    input.title.trim(),
    input.description ?? null,
    input.status ?? null,
    input.year ?? null,
    topicsStr,
    tagsStr,
    input.sortOrder ?? 0,
  );

  logAdminAction(adminId, 'create_event', null, {
    eventId: id,
    category: input.category,
    title: input.title,
  });

  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow;
  return toEventItem(row);
}

/**
 * 更新活动（管理员）
 *
 * @throws Error('NOT_FOUND' | 'VALIDATION_ERROR')
 */
export function updateEvent(
  adminId: string,
  eventId: string,
  input: Partial<EventInput>,
): EventItem {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId) as
    | EventRow
    | undefined;
  if (!existing) {
    const err = new Error('活动不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }

  // 构造完整输入用于校验
  const merged: EventInput = {
    category: existing.category as EventCategory,
    month: input.month !== undefined ? input.month : existing.month,
    date: input.date !== undefined ? input.date : existing.date,
    title: input.title !== undefined ? input.title : existing.title,
    description:
      input.description !== undefined ? input.description : existing.description,
    status:
      input.status !== undefined
        ? input.status
        : (existing.status as EventStatus | null),
    year: input.year !== undefined ? input.year : existing.year,
    topics: input.topics !== undefined ? input.topics : undefined,
    tags: input.tags !== undefined ? input.tags : undefined,
    sortOrder: input.sortOrder !== undefined ? input.sortOrder : existing.sort_order,
  };
  // topics/tags 若未传入则沿用原值
  if (input.topics === undefined && existing.topics) {
    try {
      merged.topics = JSON.parse(existing.topics) as string[];
    } catch {
      merged.topics = [];
    }
  }
  if (input.tags === undefined && existing.tags) {
    try {
      merged.tags = JSON.parse(existing.tags) as string[];
    } catch {
      merged.tags = [];
    }
  }

  const validationErr = validateInput(merged);
  if (validationErr) {
    const err = new Error(validationErr);
    err.name = 'VALIDATION_ERROR';
    throw err;
  }

  const topicsStr = merged.topics?.length ? JSON.stringify(merged.topics) : null;
  const tagsStr = merged.tags?.length ? JSON.stringify(merged.tags) : null;

  db.prepare(
    `UPDATE events
     SET month = ?, date = ?, title = ?, description = ?, status = ?, year = ?,
         topics = ?, tags = ?, sort_order = ?, updated_at = datetime('now')
     WHERE id = ?`,
  ).run(
    merged.month ?? null,
    merged.date ?? null,
    merged.title.trim(),
    merged.description ?? null,
    merged.status ?? null,
    merged.year ?? null,
    topicsStr,
    tagsStr,
    merged.sortOrder ?? 0,
    eventId,
  );

  logAdminAction(adminId, 'update_event', null, { eventId, changes: input });

  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId) as EventRow;
  return toEventItem(row);
}

/**
 * 删除活动（管理员）
 *
 * @throws Error('NOT_FOUND')
 */
export function deleteEvent(adminId: string, eventId: string): void {
  const db = getDb();
  const existing = db.prepare('SELECT id, title, category FROM events WHERE id = ?').get(eventId) as
    | { id: string; title: string; category: string }
    | undefined;
  if (!existing) {
    const err = new Error('活动不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }

  db.prepare('DELETE FROM events WHERE id = ?').run(eventId);

  logAdminAction(adminId, 'delete_event', null, {
    eventId,
    title: existing.title,
    category: existing.category,
  });
}

export { LIMITS as EVENT_LIMITS };
