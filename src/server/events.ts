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
import { notifyNewEventForAll } from './notifications';
import { computePagination, computeTotalPages } from '@/lib/shared/pagination';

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
  is_pinned: number;
  capacity: number;
  content_markdown: string | null;
  registration_fields: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

/** 自定义报名表单字段定义 */
export interface RegistrationField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox';
  required: boolean;
  options?: string[];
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
  isPinned: boolean;
  capacity: number;
  contentMarkdown: string | null;
  registrationFields: RegistrationField[];
  createdBy: string | null;
  registeredCount?: number;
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
  isPinned?: boolean;
  capacity?: number;
  contentMarkdown?: string | null;
  registrationFields?: RegistrationField[];
}

/** 活动报名状态 */
export type RegistrationStatus = 'registered' | 'cancelled' | 'waitlisted';

/** 活动报名记录（公开对象） */
export interface EventRegistration {
  id: string;
  userId: string;
  eventId: string;
  status: RegistrationStatus;
  formData: Record<string, string> | null;
  registeredAt: string;
  cancelledAt: string | null;
}

/** 数据库 event_registrations 行结构 */
interface EventRegistrationRow {
  id: string;
  user_id: string;
  event_id: string;
  status: string;
  form_data: string | null;
  registered_at: string;
  cancelled_at: string | null;
}

/** listEvents 分页结果 */
export interface PaginatedEvents {
  events: EventItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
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
  CONTENT_MAX: 10000,
} as const;

/** 将 DB 行转换为公开对象 */
function toEventItem(row: EventRow): EventItem {
  let topics: string[] = [];
  let tags: string[] = [];
  let registrationFields: RegistrationField[] = [];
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
  try {
    if (row.registration_fields) registrationFields = JSON.parse(row.registration_fields) as RegistrationField[];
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
    isPinned: row.is_pinned === 1,
    capacity: row.capacity ?? 0,
    contentMarkdown: row.content_markdown ?? null,
    registrationFields,
    createdBy: row.created_by ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** 将报名 DB 行转换为公开对象 */
function toEventRegistration(row: EventRegistrationRow): EventRegistration {
  let formData: Record<string, string> | null = null;
  try {
    if (row.form_data) formData = JSON.parse(row.form_data) as Record<string, string>;
  } catch {
    // 忽略 JSON 解析失败
  }
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    status: (['registered', 'cancelled', 'waitlisted'].includes(row.status)
      ? row.status
      : 'registered') as RegistrationStatus,
    formData,
    registeredAt: row.registered_at,
    cancelledAt: row.cancelled_at ?? null,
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
  if (input.capacity !== undefined && input.capacity < 0) {
    return '活动容量不能为负数';
  }
  if (input.capacity !== undefined && !Number.isInteger(input.capacity)) {
    return '活动容量必须为整数';
  }
  if (input.contentMarkdown && input.contentMarkdown.length > LIMITS.CONTENT_MAX) {
    return `活动详情不能超过 ${LIMITS.CONTENT_MAX} 字符`;
  }
  const regFields = input.registrationFields ?? [];
  if (regFields.length > LIMITS.TAGS_MAX) {
    return `自定义报名字段数量不能超过 ${LIMITS.TAGS_MAX}`;
  }
  const fieldTypeSet = new Set(['text', 'textarea', 'select', 'checkbox']);
  for (const f of regFields) {
    if (!f.key || !f.key.trim()) return '自定义字段的 key 不能为空';
    if (f.key.length > LIMITS.TAG_MAX) return `自定义字段 key 不能超过 ${LIMITS.TAG_MAX} 字符`;
    if (!f.label || !f.label.trim()) return '自定义字段的 label 不能为空';
    if (f.label.length > LIMITS.TAG_MAX) return `自定义字段 label 不能超过 ${LIMITS.TAG_MAX} 字符`;
    if (!fieldTypeSet.has(f.type)) return `自定义字段类型无效：${f.type}`;
    if (f.key.startsWith('_')) return '自定义字段的 key 不能以下划线开头';
  }
  return null;
}

interface ListEventsFilters {
  category?: EventCategory;
  status?: EventStatus | null;
  search?: string;
  tag?: string;
  page?: number;
  pageSize?: number;
}

/**
 * 查询活动列表（公开）
 *
 * 支持按 category、status、搜索关键词、标签筛选。
 * 传入 page 或 pageSize 时返回分页结果，否则返回数组（保持向后兼容）。
 * 默认 pageSize 为 50，上限 200。
 *
 * 自动时间校验：将 date 字段已过的活动标记为 ended，已结束的 plan 自动归档到 archive。
 */
export function listEvents(filters?: ListEventsFilters): PaginatedEvents;
export function listEvents(category?: EventCategory): EventItem[];
export function listEvents(
  filtersOrCategory?: ListEventsFilters | EventCategory,
): EventItem[] | PaginatedEvents {
  const db = getDb();

  // 时间校验：将 date 已过且 status 不是 ended 的活动标记为 ended
  const now = new Date().toISOString();
  const timeChecked = db
    .prepare(
      `UPDATE events SET status = 'ended', updated_at = datetime('now')
       WHERE status != 'ended' AND date IS NOT NULL AND date != '' AND date < ?`,
    )
    .run(now);
  if (timeChecked.changes > 0) {
    console.log(`[Events] 时间校验：${timeChecked.changes} 个活动自动标记为已结束`);
  }

  // 自动归档：将 category=plan 且 status=ended 的活动移到 archive
  const autoArchived = db
    .prepare("UPDATE events SET category = 'archive' WHERE category = 'plan' AND status = 'ended'")
    .run();
  if (autoArchived.changes > 0) {
    console.log(`[Events] 自动归档了 ${autoArchived.changes} 个已结束的年度计划`);
  }

  let filters: ListEventsFilters = {};
  if (typeof filtersOrCategory === 'string') {
    filters.category = filtersOrCategory;
  } else if (filtersOrCategory) {
    filters = filtersOrCategory;
  }

  const hasPagination = filters.page !== undefined || filters.pageSize !== undefined;

  const whereClauses: string[] = [];
  const params: unknown[] = [];

  if (filters.category) {
    whereClauses.push('category = ?');
    params.push(filters.category);
  }
  if (filters.status) {
    whereClauses.push('status = ?');
    params.push(filters.status);
  }
  if (filters.search && filters.search.trim()) {
    whereClauses.push('(title LIKE ? OR description LIKE ?)');
    const searchTerm = `%${filters.search.trim()}%`;
    params.push(searchTerm, searchTerm);
  }
  if (filters.tag && filters.tag.trim()) {
    whereClauses.push('tags LIKE ?');
    params.push(`%"${filters.tag.trim()}"%`);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  if (!hasPagination) {
    const rows = db
      .prepare(
        `SELECT * FROM events ${whereSql} ORDER BY is_pinned DESC, date DESC`,
      )
      .all(...params) as EventRow[];
    return rows.map(toEventItem);
  }

  const { page, pageSize, offset } = computePagination({
    page: filters.page,
    pageSize: filters.pageSize,
    defaultPageSize: 50,
    maxPageSize: 200,
  });

  const totalRow = db
    .prepare(`SELECT COUNT(*) as count FROM events ${whereSql}`)
    .get(...params) as { count: number };
  const total = totalRow.count;
  const totalPages = computeTotalPages(total, pageSize);

  const rows = db
    .prepare(
      `SELECT * FROM events ${whereSql} ORDER BY is_pinned DESC, date DESC LIMIT ? OFFSET ?`,
    )
    .all(...params, pageSize, offset) as EventRow[];

  return {
    events: rows.map(toEventItem),
    total,
    page,
    pageSize,
    totalPages,
  };
}

/**
 * 根据 ID 查询单个活动
 *
 * 找不到时返回 null，可选择是否填充 registeredCount（详情页常用）。
 */
export function getEventById(
  eventId: string,
  options?: { withRegisteredCount?: boolean },
): EventItem | null {
  const db = getDb();

  // 时间校验该活动
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE events SET status = 'ended', updated_at = datetime('now')
     WHERE id = ? AND status != 'ended' AND date IS NOT NULL AND date != '' AND date < ?`,
  ).run(eventId, now);

  // 自动归档该活动（如果它是已结束的 plan）
  db.prepare(
    "UPDATE events SET category = 'archive' WHERE id = ? AND category = 'plan' AND status = 'ended'",
  ).run(eventId);

  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId) as
    | EventRow
    | undefined;
  if (!row) return null;
  const event = toEventItem(row);
  if (options?.withRegisteredCount) {
    event.registeredCount = getRegisteredCount(eventId);
  }
  return event;
}

/**
 * 创建活动（管理员）— 校验失败抛 Error('VALIDATION_ERROR')
 *
 * adminId 用于审计日志和 created_by，input 为活动数据，返回创建后的活动对象。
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
  const registrationFieldsStr = input.registrationFields?.length ? JSON.stringify(input.registrationFields) : null;

  db.prepare(
    `INSERT INTO events (id, category, month, date, title, description, status, year, topics, tags, sort_order, is_pinned, capacity, content_markdown, registration_fields, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
    input.isPinned ? 1 : 0,
    input.capacity ?? 0,
    input.contentMarkdown ?? null,
    registrationFieldsStr,
    adminId,
  );

  logAdminAction(adminId, 'create_event', null, {
    eventId: id,
    category: input.category,
    title: input.title,
  });

  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow;
  const eventItem = toEventItem(row);

  // 同步站内通知：向所有活跃用户发送新活动通知
  // 失败不影响活动创建，仅记录日志
  try {
    notifyNewEventForAll(eventItem.title, eventItem.description, adminId);
  } catch (err) {
    console.error('[Events] 新活动通知发送失败:', err);
  }

  return eventItem;
}

/** 更新活动（管理员）— 校验失败抛 Error('NOT_FOUND' | 'VALIDATION_ERROR') */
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
    isPinned:
      input.isPinned !== undefined
        ? input.isPinned
        : existing.is_pinned === 1,
    capacity: input.capacity !== undefined ? input.capacity : existing.capacity,
    contentMarkdown:
      input.contentMarkdown !== undefined
        ? input.contentMarkdown
        : existing.content_markdown,
    registrationFields: input.registrationFields,
  };
  // topics/tags/registrationFields 若未传入则沿用原值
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
  if (input.registrationFields === undefined && existing.registration_fields) {
    try {
      merged.registrationFields = JSON.parse(existing.registration_fields) as RegistrationField[];
    } catch {
      merged.registrationFields = [];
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
  const registrationFieldsStr = merged.registrationFields?.length ? JSON.stringify(merged.registrationFields) : null;

  db.prepare(
    `UPDATE events
     SET month = ?, date = ?, title = ?, description = ?, status = ?, year = ?,
         topics = ?, tags = ?, sort_order = ?, is_pinned = ?, capacity = ?, content_markdown = ?,
         registration_fields = ?, updated_at = datetime('now')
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
    merged.isPinned ? 1 : 0,
    merged.capacity ?? 0,
    merged.contentMarkdown ?? null,
    registrationFieldsStr,
    eventId,
  );

  logAdminAction(adminId, 'update_event', null, { eventId, changes: input });

  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId) as EventRow;
  return toEventItem(row);
}

/** 删除活动（管理员）— 不存在时抛 Error('NOT_FOUND') */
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

/**
 * 获取活动已报名人数（status 为 registered 的记录数）
 */
export function getRegisteredCount(eventId: string): number {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT COUNT(*) as count FROM event_registrations WHERE event_id = ? AND status = 'registered'",
    )
    .get(eventId) as { count: number };
  return row.count;
}

/**
 * 查询用户在某活动中的报名记录
 *
 * 找不到时返回 null。
 */
export function getUserRegistration(
  userId: string,
  eventId: string,
): EventRegistration | null {
  const db = getDb();
  const row = db
    .prepare(
      'SELECT * FROM event_registrations WHERE user_id = ? AND event_id = ?',
    )
    .get(userId, eventId) as EventRegistrationRow | undefined;
  if (!row) return null;
  return toEventRegistration(row);
}

/**
 * 查询某活动的所有报名记录（管理员用）
 *
 * 按注册时间升序排列。
 */
export function getEventRegistrations(eventId: string): EventRegistration[] {
  const db = getDb();
  const rows = db
    .prepare(
      'SELECT * FROM event_registrations WHERE event_id = ? ORDER BY registered_at ASC',
    )
    .all(eventId) as EventRegistrationRow[];
  return rows.map(toEventRegistration);
}

/**
 * 用户报名活动
 *
 * 检查活动是否存在、用户是否已报名、活动是否已满。
 * 已取消的报名会重新激活。
 * formData 是可选的自定义表单数据（JSON 字符串）。
 * 抛错：NOT_FOUND、ALREADY_REGISTERED、FULL
 */
export function registerEvent(
  userId: string,
  eventId: string,
  formData?: Record<string, string>,
): { ok: boolean; registration?: EventRegistration; error?: string } {
  const db = getDb();

  const eventRow = db.prepare('SELECT capacity FROM events WHERE id = ?').get(eventId) as
    | { capacity: number }
    | undefined;
  if (!eventRow) {
    const err = new Error('活动不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }

  const formDataStr = formData && Object.keys(formData).length > 0 ? JSON.stringify(formData) : null;

  const existing = db
    .prepare(
      'SELECT * FROM event_registrations WHERE user_id = ? AND event_id = ?',
    )
    .get(userId, eventId) as EventRegistrationRow | undefined;

  if (existing) {
    if (existing.status === 'registered') {
      const err = new Error('已报名该活动');
      err.name = 'ALREADY_REGISTERED';
      throw err;
    }
    if (existing.status === 'cancelled') {
      if (eventRow.capacity > 0) {
        const registered = getRegisteredCount(eventId);
        if (registered >= eventRow.capacity) {
          const err = new Error('活动名额已满');
          err.name = 'FULL';
          throw err;
        }
      }
      db.prepare(
        "UPDATE event_registrations SET status = 'registered', form_data = ?, cancelled_at = NULL WHERE id = ?",
      ).run(formDataStr, existing.id);
      const updated = db
        .prepare('SELECT * FROM event_registrations WHERE id = ?')
        .get(existing.id) as EventRegistrationRow;
      return { ok: true, registration: toEventRegistration(updated) };
    }
  }

  if (eventRow.capacity > 0) {
    const registered = getRegisteredCount(eventId);
    if (registered >= eventRow.capacity) {
      const err = new Error('活动名额已满');
      err.name = 'FULL';
      throw err;
    }
  }

  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO event_registrations (id, user_id, event_id, status, form_data)
     VALUES (?, ?, ?, 'registered', ?)`,
  ).run(id, userId, eventId, formDataStr);

  const row = db
    .prepare('SELECT * FROM event_registrations WHERE id = ?')
    .get(id) as EventRegistrationRow;
  return { ok: true, registration: toEventRegistration(row) };
}

/**
 * 取消活动报名
 *
 * 将报名状态改为 cancelled 并设置 cancelled_at。
 * 抛错：NOT_FOUND、ALREADY_CANCELLED
 */
export function cancelEventRegistration(userId: string, eventId: string): void {
  const db = getDb();
  const existing = db
    .prepare(
      'SELECT * FROM event_registrations WHERE user_id = ? AND event_id = ?',
    )
    .get(userId, eventId) as EventRegistrationRow | undefined;

  if (!existing) {
    const err = new Error('报名记录不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }
  if (existing.status === 'cancelled') {
    const err = new Error('报名已取消');
    err.name = 'ALREADY_CANCELLED';
    throw err;
  }

  db.prepare(
    "UPDATE event_registrations SET status = 'cancelled', cancelled_at = datetime('now') WHERE id = ?",
  ).run(existing.id);
}

/**
 * 获取用户已报名且状态为 registered 的活动列表
 *
 * 按报名时间倒序排列。
 */
export function getUserRegisteredEvents(userId: string): EventItem[] {
  const db = getDb();

  // 时间校验
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE events SET status = 'ended', updated_at = datetime('now')
     WHERE status != 'ended' AND date IS NOT NULL AND date != '' AND date < ?`,
  ).run(now);

  // 自动归档
  db.prepare(
    "UPDATE events SET category = 'archive' WHERE category = 'plan' AND status = 'ended'",
  ).run();

  const rows = db
    .prepare(
      `SELECT e.* FROM events e
       INNER JOIN event_registrations r ON e.id = r.event_id
       WHERE r.user_id = ? AND r.status = 'registered'
       ORDER BY r.registered_at DESC`,
    )
    .all(userId) as EventRow[];
  return rows.map(toEventItem);
}

/**
 * 管理员手动添加报名者
 *
 * adminId 用于审计日志，userId 是被添加的用户，formData 为可选的自定义表单数据。
 * 抛错：NOT_FOUND、ALREADY_REGISTERED、FULL
 */
export function adminAddRegistration(
  adminId: string,
  userId: string,
  eventId: string,
  formData?: Record<string, string>,
): { ok: boolean; registration?: EventRegistration; error?: string } {
  const db = getDb();

  const eventRow = db.prepare('SELECT capacity, title FROM events WHERE id = ?').get(eventId) as
    | { capacity: number; title: string }
    | undefined;
  if (!eventRow) {
    const err = new Error('活动不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }

  const existing = db
    .prepare('SELECT * FROM event_registrations WHERE user_id = ? AND event_id = ?')
    .get(userId, eventId) as EventRegistrationRow | undefined;

  if (existing?.status === 'registered') {
    const err = new Error('该用户已报名此活动');
    err.name = 'ALREADY_REGISTERED';
    throw err;
  }

  if (eventRow.capacity > 0) {
    const registered = getRegisteredCount(eventId);
    if (registered >= eventRow.capacity) {
      const err = new Error('活动名额已满');
      err.name = 'FULL';
      throw err;
    }
  }

  const formDataStr = formData && Object.keys(formData).length > 0 ? JSON.stringify(formData) : null;
  const id = crypto.randomUUID();

  if (existing) {
    db.prepare(
      "UPDATE event_registrations SET status = 'registered', form_data = ?, cancelled_at = NULL WHERE id = ?",
    ).run(formDataStr, existing.id);
    const updated = db
      .prepare('SELECT * FROM event_registrations WHERE id = ?')
      .get(existing.id) as EventRegistrationRow;

    logAdminAction(adminId, 'admin_add_registration', userId, { eventId, eventTitle: eventRow.title });
    return { ok: true, registration: toEventRegistration(updated) };
  }

  db.prepare(
    `INSERT INTO event_registrations (id, user_id, event_id, status, form_data)
     VALUES (?, ?, ?, 'registered', ?)`,
  ).run(id, userId, eventId, formDataStr);

  const row = db
    .prepare('SELECT * FROM event_registrations WHERE id = ?')
    .get(id) as EventRegistrationRow;

  logAdminAction(adminId, 'admin_add_registration', userId, { eventId, eventTitle: eventRow.title });
  return { ok: true, registration: toEventRegistration(row) };
}

/**
 * 管理员手动移除报名者或更改报名状态
 *
 * status: 'cancelled' 取消报名，'waitlisted' 加入候补
 */
export function adminUpdateRegistrationStatus(
  adminId: string,
  registrationId: string,
  status: 'cancelled' | 'waitlisted' | 'registered',
): void {
  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM event_registrations WHERE id = ?')
    .get(registrationId) as EventRegistrationRow | undefined;

  if (!existing) {
    const err = new Error('报名记录不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }

  const cancelledAt = status === 'cancelled' ? "datetime('now')" : 'NULL';
  db.prepare(
    `UPDATE event_registrations SET status = ?, cancelled_at = ${cancelledAt} WHERE id = ?`,
  ).run(status, registrationId);

  logAdminAction(adminId, 'admin_update_registration', existing.user_id, {
    registrationId,
    eventId: existing.event_id,
    newStatus: status,
  });
}

/**
 * 获取活动报名统计
 *
 * 返回各状态人数和总数。
 */
export function getEventRegistrationStats(eventId: string): {
  total: number;
  registered: number;
  cancelled: number;
  waitlisted: number;
} {
  const db = getDb();
  const rows = db
    .prepare(
      'SELECT status, COUNT(*) as count FROM event_registrations WHERE event_id = ? GROUP BY status',
    )
    .all(eventId) as Array<{ status: string; count: number }>;

  const stats = { total: 0, registered: 0, cancelled: 0, waitlisted: 0 };
  for (const row of rows) {
    stats.total += row.count;
    if (row.status === 'registered') stats.registered = row.count;
    else if (row.status === 'cancelled') stats.cancelled = row.count;
    else if (row.status === 'waitlisted') stats.waitlisted = row.count;
  }
  return stats;
}

/**
 * 批量操作活动：修改状态或归档
 *
 * 接受活动 ID 数组和操作类型，返回成功/失败计数。
 */
export function batchUpdateEvents(
  adminId: string,
  eventIds: string[],
  operation: { status?: EventStatus | null; category?: EventCategory },
): { success: number; failed: number; errors: string[] } {
  const db = getDb();
  let success = 0;
  let failed = 0;
  const errors: string[] = [];

  const updates: string[] = [];
  const params: unknown[] = [];

  if (operation.status !== undefined) {
    updates.push('status = ?');
    params.push(operation.status);
  }
  if (operation.category !== undefined) {
    updates.push('category = ?');
    params.push(operation.category);
  }

  if (updates.length === 0) {
    return { success: 0, failed: eventIds.length, errors: ['未指定任何操作'] };
  }

  updates.push("updated_at = datetime('now')");

  for (const eventId of eventIds) {
    try {
      const existing = db.prepare('SELECT id FROM events WHERE id = ?').get(eventId);
      if (!existing) {
        failed++;
        errors.push(`${eventId}: 活动不存在`);
        continue;
      }

      db.prepare(
        `UPDATE events SET ${updates.join(', ')} WHERE id = ?`,
      ).run(...params, eventId);
      success++;
    } catch (err) {
      failed++;
      errors.push(`${eventId}: ${err instanceof Error ? err.message : '未知错误'}`);
    }
  }

  logAdminAction(adminId, 'batch_update_events', null, {
    eventIds,
    operation,
    success,
    failed,
  });

  return { success, failed, errors };
}
