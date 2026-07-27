/**
 * @file 活动报名
 *
 * 用户报名 / 取消报名 / 查询报名记录，以及管理员对报名记录的手动管理。
 *
 * 拆分自 src/server/events.ts。共享类型与辅助函数（toEventItem / toEventRegistration /
 * EventItem / EventRegistration / EventRegistrationRow 等）从 ./crud 导入。
 */
import crypto from 'node:crypto';
import { getDb } from '../db';
import { logAdminAction } from '../admin';
import { autoArchivePastEvents } from './archive';
import {
  toEventItem,
  toEventRegistration,
  getRegisteredCount,
  type EventItem,
  type EventRegistration,
  type EventRegistrationRow,
  type EventRow,
} from './crud';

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
  autoArchivePastEvents(db);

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

  db.prepare(
    `UPDATE event_registrations SET status = ?, cancelled_at = CASE WHEN ? = 'cancelled' THEN datetime('now') ELSE NULL END WHERE id = ?`,
  ).run(status, status, registrationId);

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
