/**
 * @file 站内通知服务
 *
 * 提供站内通知的创建、查询、标记已读等功能。
 * 支持系统通知、管理员通知和活动通知三种类型。
 */
import crypto from 'node:crypto';
import { getDb } from './db';
import { computePagination, computeTotalPages } from '@/lib/shared/pagination';

/** 通知类型 */
export type NotificationType = 'system' | 'admin' | 'activity';

/** 数据库 notifications 行结构 */
interface NotificationRow {
  id: string;
  user_id: string;
  type: string;
  title: string;
  content: string | null;
  is_read: number;
  sender_id: string | null;
  created_at: string;
}

/** 公开通知对象（前端使用） */
export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  content: string | null;
  isRead: boolean;
  senderId: string | null;
  createdAt: string;
}

/** listNotifications 分页结果 */
export interface PaginatedNotifications {
  notifications: Notification[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** listNotifications 选项 */
interface ListNotificationsOptions {
  isRead?: boolean;
  type?: NotificationType;
  page?: number;
  pageSize?: number;
}

/**
 * 将 DB 行转换为公开对象
 */
function toNotification(row: NotificationRow): Notification {
  return {
    id: row.id,
    userId: row.user_id,
    type: (['system', 'admin', 'activity'].includes(row.type)
      ? row.type
      : 'system') as NotificationType,
    title: row.title,
    content: row.content ?? null,
    isRead: row.is_read === 1,
    senderId: row.sender_id ?? null,
    createdAt: row.created_at,
  };
}

/**
 * 创建单条通知
 *
 * 为指定用户创建一条通知，返回创建后的通知对象。
 * senderId 可选，用于标识发送者（如管理员 ID）。
 */
export function createNotification(
  userId: string,
  type: NotificationType,
  title: string,
  content?: string | null,
  senderId?: string | null,
): Notification {
  const db = getDb();
  const id = crypto.randomUUID();

  db.prepare(
    `INSERT INTO notifications (id, user_id, type, title, content, sender_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    userId,
    type,
    title,
    content ?? null,
    senderId ?? null,
  );

  const row = db.prepare('SELECT * FROM notifications WHERE id = ?').get(id) as NotificationRow;
  return toNotification(row);
}

/**
 * 给所有用户发通知（管理员群发）
 *
 * 遍历所有用户，为每个用户创建一条通知。
 * 返回成功创建的通知数量。
 */
export function createNotificationForAll(
  type: NotificationType,
  title: string,
  content?: string | null,
  senderId?: string | null,
): number {
  const db = getDb();

  const users = db.prepare('SELECT id FROM users WHERE is_active = 1').all() as Array<{ id: string }>;

  const insert = db.prepare(
    `INSERT INTO notifications (id, user_id, type, title, content, sender_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );

  let count = 0;
  const tx = db.transaction(() => {
    for (const user of users) {
      const id = crypto.randomUUID();
      insert.run(
        id,
        user.id,
        type,
        title,
        content ?? null,
        senderId ?? null,
      );
      count++;
    }
  });

  tx();
  return count;
}

/**
 * 列出某用户的通知
 *
 * 支持按已读状态筛选，支持分页。
 * 默认按创建时间倒序排列（最新的在前）。
 * 默认 pageSize 为 20，上限 100。
 */
export function listNotifications(
  userId: string,
  options?: ListNotificationsOptions,
): PaginatedNotifications {
  const db = getDb();

  const whereClauses: string[] = ['user_id = ?'];
  const params: unknown[] = [userId];

  if (options?.isRead !== undefined) {
    whereClauses.push('is_read = ?');
    params.push(options.isRead ? 1 : 0);
  }

  if (options?.type !== undefined) {
    whereClauses.push('type = ?');
    params.push(options.type);
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  const { page, pageSize, offset } = computePagination({
    page: options?.page,
    pageSize: options?.pageSize,
    defaultPageSize: 20,
    maxPageSize: 100,
  });

  const totalRow = db
    .prepare(`SELECT COUNT(*) as count FROM notifications ${whereSql}`)
    .get(...params) as { count: number };
  const total = totalRow.count;
  const totalPages = computeTotalPages(total, pageSize);

  const rows = db
    .prepare(
      `SELECT * FROM notifications ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    )
    .all(...params, pageSize, offset) as NotificationRow[];

  return {
    notifications: rows.map(toNotification),
    total,
    page,
    pageSize,
    totalPages,
  };
}

/**
 * 标记单条通知为已读
 *
 * 校验通知是否存在，以及是否属于指定用户。
 * 通知不存在时抛错 NOT_FOUND，不属于该用户时抛错 NOT_OWNER。
 */
export function markAsRead(userId: string, notificationId: string): void {
  const db = getDb();
  const row = db.prepare('SELECT * FROM notifications WHERE id = ?').get(notificationId) as
    | NotificationRow
    | undefined;

  if (!row) {
    const err = new Error('通知不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }

  if (row.user_id !== userId) {
    const err = new Error('无权操作此通知');
    err.name = 'NOT_OWNER';
    throw err;
  }

  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(notificationId);
}

/**
 * 标记某用户所有通知为已读
 *
 * 将该用户的所有未读通知标记为已读，返回已标记的数量。
 */
export function markAllAsRead(userId: string): number {
  const db = getDb();

  const result = db
    .prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0')
    .run(userId);

  return result.changes;
}

/**
 * 获取用户未读通知数量
 */
export function getUnreadCount(userId: string): number {
  const db = getDb();
  const row = db
    .prepare('SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0')
    .get(userId) as { count: number };
  return row.count;
}

/**
 * 注册成功通知
 *
 * 新用户注册成功后调用，发送系统欢迎通知。
 */
export function notifyWelcome(userId: string): void {
  createNotification(
    userId,
    'system',
    '欢迎加入',
    '欢迎加入我们的社区！在这里你可以参与各类活动，结识志同道合的伙伴。',
  );
}

/**
 * 活动报名成功通知
 *
 * 用户成功报名活动后调用，发送活动通知。
 */
export function notifyEventRegistered(userId: string, eventTitle: string): void {
  createNotification(
    userId,
    'activity',
    '活动报名成功',
    `你已成功报名「${eventTitle}」，我们期待你的参与！`,
  );
}

/**
 * 活动取消报名通知
 *
 * 用户取消活动报名后调用，发送活动通知。
 */
export function notifyEventCancelled(userId: string, eventTitle: string): void {
  createNotification(
    userId,
    'activity',
    '活动取消报名',
    `你已取消「${eventTitle}」的报名。如有疑问请联系管理员。`,
  );
}

/**
 * 新活动发布群发通知
 *
 * 管理员创建新活动后调用，向所有活跃用户发送活动通知。
 * 返回成功创建的通知数量。
 */
export function notifyNewEventForAll(
  eventTitle: string,
  eventDescription?: string | null,
  senderId?: string | null,
): number {
  const content = eventDescription
    ? `${eventDescription}\n\n点击通知或前往「活动」页面查看详情。`
    : '点击通知或前往「活动」页面查看详情。';
  return createNotificationForAll(
    'activity',
    `新活动发布：${eventTitle}`,
    content,
    senderId ?? null,
  );
}

/** 群发历史记录（管理员视角，去重后的单条记录） */
export interface BroadcastRecord {
  title: string;
  content: string | null;
  type: NotificationType;
  createdAt: string;
  /** 收件人数量（群发时为活跃用户数） */
  recipientCount: number;
}

/**
 * 查询最近的群发记录（管理员）
 *
 * 群发通知会为每个用户生成一条记录（sender_id 相同），
 * 这里按 title + content + type 去重，返回每次群发的代表记录及收件人数量。
 * 仅统计有 sender_id 的通知（即真正的群发，排除注册欢迎等单发通知）。
 */
export function listRecentBroadcasts(limit = 20): BroadcastRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT title,
              content,
              type,
              MAX(created_at) AS created_at,
              COUNT(*) AS cnt
         FROM notifications
        WHERE sender_id IS NOT NULL
        GROUP BY title, content, type
        ORDER BY MAX(created_at) DESC
        LIMIT ?`,
    )
    .all(Math.min(100, Math.max(1, limit))) as Array<{
    title: string;
    content: string | null;
    type: string;
    created_at: string;
    cnt: number;
  }>;

  return rows.map((r) => ({
    title: r.title,
    content: r.content ?? null,
    type: (['system', 'admin', 'activity'].includes(r.type)
      ? r.type
      : 'system') as NotificationType,
    createdAt: r.created_at,
    recipientCount: r.cnt,
  }));
}
