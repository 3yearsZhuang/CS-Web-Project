/**
 * @file notification.schema.ts — 通知模块 Drizzle schema 定义
 *
 * 设计原则：
 *   - 同一表结构同时定义 SQLite 和 PG 两个 provider 的 schema
 *   - 字段语义、索引在两个 provider 间保持一致
 *
 * 视觉层次：
 *   [notifications]    站内通知（type: system | admin | activity）
 *   [announcements]    全站公告（Navbar 下方横幅展示）
 *
 * 数据流：
 *   - 触发通知：INSERT INTO notifications (user_id, type, title, content)
 *   - 已读标记：UPDATE notifications SET is_read = 1 WHERE id = ?
 *   - 公告：SELECT FROM announcements WHERE is_active = 1 AND (expires_at IS NULL OR expires_at > now)
 *
 * 字段说明：
 *   - announcements.level: info | warning | success | error（影响横幅颜色）
 *   - announcements.targetRoles: JSON 数组（NULL 表示所有人可见）
 *   - announcements.priority: 排序权重（数字越大越靠前）
 *
 * 环境变量：
 * - DATABASE_PROVIDER — sqlite | pg
 */
import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
import {
  pgTable,
  text as pgText,
  integer as pgInteger,
  timestamp,
  index as pgIndex,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// ============================================================================
// notifications — 站内通知表
// ============================================================================

export const notificationsSqlite = sqliteTable(
  'notifications',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    type: text('type').notNull(),
    title: text('title').notNull(),
    content: text('content'),
    isRead: integer('is_read').notNull().default(0),
    senderId: text('sender_id'),
    createdAt: text('created_at').default(sql`datetime('now')`),
  },
  (table) => ({
    userIdIdx: index('idx_notifications_user_id').on(table.userId),
    isReadIdx: index('idx_notifications_is_read').on(table.isRead),
  }),
);

export const notificationsPg = pgTable(
  'notifications',
  {
    id: pgText('id').primaryKey(),
    userId: pgText('user_id').notNull(),
    type: pgText('type').notNull(),
    title: pgText('title').notNull(),
    content: pgText('content'),
    isRead: pgInteger('is_read').notNull().default(0),
    senderId: pgText('sender_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    userIdIdx: pgIndex('idx_notifications_user_id').on(table.userId),
    isReadIdx: pgIndex('idx_notifications_is_read').on(table.isRead),
  }),
);

// ============================================================================
// announcements — 全站公告表
// ============================================================================

/**
 * announcements 表字段说明：
 *   - level: info | warning | success | error — 影响横幅颜色
 *   - isActive: 1=当前生效 0=已关闭
 *   - isDismissible: 1=允许用户关闭 0=强制展示
 *   - priority: 排序权重（数字越大越靠前）
 *   - expiresAt: 过期时间（NULL 表示永不过期）
 *   - targetRoles: JSON 数组 — 可见角色，NULL 表示所有人可见
 *   - createdBy: 创建管理员 ID（ON DELETE SET NULL）
 */
export const announcementsSqlite = sqliteTable(
  'announcements',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    content: text('content'),
    level: text('level').notNull().default('info'),
    isActive: integer('is_active').notNull().default(1),
    isDismissible: integer('is_dismissible').notNull().default(1),
    priority: integer('priority').notNull().default(0),
    expiresAt: text('expires_at'),
    targetRoles: text('target_roles'),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at').default(sql`datetime('now')`),
    updatedAt: text('updated_at').default(sql`datetime('now')`),
  },
  (table) => ({
    isActiveIdx: index('idx_announcements_is_active').on(table.isActive),
    priorityIdx: index('idx_announcements_priority').on(table.priority),
  }),
);

export const announcementsPg = pgTable(
  'announcements',
  {
    id: pgText('id').primaryKey(),
    title: pgText('title').notNull(),
    content: pgText('content'),
    level: pgText('level').notNull().default('info'),
    isActive: pgInteger('is_active').notNull().default(1),
    isDismissible: pgInteger('is_dismissible').notNull().default(1),
    priority: pgInteger('priority').notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    targetRoles: pgText('target_roles'),
    createdBy: pgText('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    isActiveIdx: pgIndex('idx_announcements_is_active').on(table.isActive),
    priorityIdx: pgIndex('idx_announcements_priority').on(table.priority),
  }),
);

// ============================================================================
// Provider 工厂
// ============================================================================

/** 通知模块 schema 联合类型 — 由 provider 决定具体实例 */
export interface NotificationSchemaSet {
  notifications: typeof notificationsSqlite | typeof notificationsPg;
  announcements: typeof announcementsSqlite | typeof announcementsPg;
}

/**
 * 获取当前 provider 对应的通知模块 schema 集合
 *
 * 调用方不需要关心是 SQLite 还是 PG，直接使用返回值的字段即可。
 */
export function getNotificationSchema(): NotificationSchemaSet {
  if (process.env.DATABASE_PROVIDER === 'pg') {
    return {
      notifications: notificationsPg,
      announcements: announcementsPg,
    };
  }
  return {
    notifications: notificationsSqlite,
    announcements: announcementsSqlite,
  };
}
