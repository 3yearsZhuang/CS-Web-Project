/**
 * @file event.schema.ts — 活动模块 Drizzle schema 定义
 *
 * 设计原则：
 *   - 同一表结构同时定义 SQLite 和 PG 两个 provider 的 schema
 *   - 字段语义、索引、唯一约束在两个 provider 间保持一致
 *
 * 视觉层次：
 *   [activity_participations]  活动参与记录（历史表）
 *   [events]                   活动主表
 *   [event_registrations]      活动报名（user × event 多对多）
 *   [event_checkins]           活动签到
 *
 * 数据流：
 *   - 创建活动：INSERT INTO events (id, title, capacity, content_markdown, ...)
 *   - 报名：INSERT INTO event_registrations (user_id, event_id) UNIQUE 防重
 *   - 签到：INSERT INTO event_checkins (event_id, checkin_code) UNIQUE(registration_id)
 *
 * 特殊约束：
 *   - event_registrations UNIQUE(user_id, event_id)
 *   - event_checkins UNIQUE(registration_id)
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
// activity_participations — 活动参与记录（历史表）
// ============================================================================

export const activityParticipationsSqlite = sqliteTable(
  'activity_participations',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    activityTitle: text('activity_title').notNull(),
    activityDate: text('activity_date').notNull(),
    role: text('role'),
    createdAt: text('created_at').default(sql`datetime('now')`),
  },
  (table) => ({
    userIdIdx: index('idx_activity_participations_user_id').on(table.userId),
  }),
);

export const activityParticipationsPg = pgTable(
  'activity_participations',
  {
    id: pgText('id').primaryKey(),
    userId: pgText('user_id').notNull(),
    activityTitle: pgText('activity_title').notNull(),
    activityDate: pgText('activity_date').notNull(),
    role: pgText('role'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    userIdIdx: pgIndex('idx_activity_participations_user_id').on(table.userId),
  }),
);

// ============================================================================
// events — 活动主表
// ============================================================================

/**
 * events 表字段说明：
 *   - month/date/year/status: 冗余时间字段，用于活动列表筛选
 *   - topics/tags: JSON 数组字符串
 *   - capacity: 容量上限（0 表示不限）
 *   - isPinned: 1=置顶 0=普通
 *   - contentMarkdown: Markdown 详情
 *   - registrationFields: 报名表单字段定义（JSON）
 *   - createdBy: 创建管理员 ID（ON DELETE SET NULL）
 */
export const eventsSqlite = sqliteTable(
  'events',
  {
    id: text('id').primaryKey(),
    month: text('month'),
    date: text('date'),
    title: text('title').notNull(),
    description: text('description'),
    status: text('status'),
    year: text('year'),
    topics: text('topics'),
    tags: text('tags'),
    isPinned: integer('is_pinned').notNull().default(0),
    capacity: integer('capacity').notNull().default(0),
    contentMarkdown: text('content_markdown'),
    createdBy: text('created_by'),
    registrationFields: text('registration_fields'),
    createdAt: text('created_at').default(sql`datetime('now')`),
    updatedAt: text('updated_at').default(sql`datetime('now')`),
  },
  (table) => ({
    isPinnedIdx: index('idx_events_is_pinned').on(table.isPinned),
    statusIdx: index('idx_events_status').on(table.status),
    dateIdx: index('idx_events_date').on(table.date),
  }),
);

export const eventsPg = pgTable(
  'events',
  {
    id: pgText('id').primaryKey(),
    month: pgText('month'),
    date: pgText('date'),
    title: pgText('title').notNull(),
    description: pgText('description'),
    status: pgText('status'),
    year: pgText('year'),
    topics: pgText('topics'),
    tags: pgText('tags'),
    isPinned: pgInteger('is_pinned').notNull().default(0),
    capacity: pgInteger('capacity').notNull().default(0),
    contentMarkdown: pgText('content_markdown'),
    createdBy: pgText('created_by'),
    registrationFields: pgText('registration_fields'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    isPinnedIdx: pgIndex('idx_events_is_pinned').on(table.isPinned),
    statusIdx: pgIndex('idx_events_status').on(table.status),
    dateIdx: pgIndex('idx_events_date').on(table.date),
  }),
);

// ============================================================================
// event_registrations — 活动报名表
// ============================================================================

export const eventRegistrationsSqlite = sqliteTable(
  'event_registrations',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    eventId: text('event_id').notNull(),
    status: text('status').notNull().default('registered'),
    registeredAt: text('registered_at').default(sql`datetime('now')`),
    cancelledAt: text('cancelled_at'),
    formData: text('form_data'),
  },
  (table) => ({
    eventIdIdx: index('idx_event_registrations_event_id').on(table.eventId),
    userIdIdx: index('idx_event_registrations_user_id').on(table.userId),
    // UNIQUE(user_id, event_id) — 防止重复报名
    userEventUniqueIdx: uniqueIndex('idx_event_registrations_unique').on(
      table.userId,
      table.eventId,
    ),
  }),
);

export const eventRegistrationsPg = pgTable(
  'event_registrations',
  {
    id: pgText('id').primaryKey(),
    userId: pgText('user_id').notNull(),
    eventId: pgText('event_id').notNull(),
    status: pgText('status').notNull().default('registered'),
    registeredAt: timestamp('registered_at', { withTimezone: true }).defaultNow(),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    formData: pgText('form_data'),
  },
  (table) => ({
    eventIdIdx: pgIndex('idx_event_registrations_event_id').on(table.eventId),
    userIdIdx: pgIndex('idx_event_registrations_user_id').on(table.userId),
    userEventUniqueIdx: pgUniqueIndex('idx_event_registrations_unique').on(
      table.userId,
      table.eventId,
    ),
  }),
);

// ============================================================================
// event_checkins — 活动签到表
// ============================================================================

export const eventCheckinsSqlite = sqliteTable(
  'event_checkins',
  {
    id: text('id').primaryKey(),
    eventId: text('event_id').notNull(),
    registrationId: text('registration_id'),
    userId: text('user_id'),
    checkinCode: text('checkin_code').notNull(),
    checkedInAt: text('checked_in_at'),
    checkedInBy: text('checked_in_by'),
    createdAt: text('created_at').default(sql`datetime('now')`),
  },
  (table) => ({
    eventIdIdx: index('idx_event_checkins_event_id').on(table.eventId),
    checkinCodeIdx: index('idx_event_checkins_code').on(table.checkinCode),
    // UNIQUE(registration_id) — 一次报名只能签到一次
    registrationUniqueIdx: uniqueIndex('idx_event_checkins_registration').on(
      table.registrationId,
    ),
  }),
);

export const eventCheckinsPg = pgTable(
  'event_checkins',
  {
    id: pgText('id').primaryKey(),
    eventId: pgText('event_id').notNull(),
    registrationId: pgText('registration_id'),
    userId: pgText('user_id'),
    checkinCode: pgText('checkin_code').notNull(),
    checkedInAt: timestamp('checked_in_at', { withTimezone: true }),
    checkedInBy: pgText('checked_in_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    eventIdIdx: pgIndex('idx_event_checkins_event_id').on(table.eventId),
    checkinCodeIdx: pgIndex('idx_event_checkins_code').on(table.checkinCode),
    registrationUniqueIdx: pgUniqueIndex('idx_event_checkins_registration').on(
      table.registrationId,
    ),
  }),
);

// ============================================================================
// Provider 工厂
// ============================================================================

/** 活动模块 schema 联合类型 — 由 provider 决定具体实例 */
export interface EventSchemaSet {
  activityParticipations:
    | typeof activityParticipationsSqlite
    | typeof activityParticipationsPg;
  events: typeof eventsSqlite | typeof eventsPg;
  eventRegistrations: typeof eventRegistrationsSqlite | typeof eventRegistrationsPg;
  eventCheckins: typeof eventCheckinsSqlite | typeof eventCheckinsPg;
}

/**
 * 获取当前 provider 对应的活动模块 schema 集合
 *
 * 调用方不需要关心是 SQLite 还是 PG，直接使用返回值的字段即可。
 */
export function getEventSchema(): EventSchemaSet {
  if (process.env.DATABASE_PROVIDER === 'pg') {
    return {
      activityParticipations: activityParticipationsPg,
      events: eventsPg,
      eventRegistrations: eventRegistrationsPg,
      eventCheckins: eventCheckinsPg,
    };
  }
  return {
    activityParticipations: activityParticipationsSqlite,
    events: eventsSqlite,
    eventRegistrations: eventRegistrationsSqlite,
    eventCheckins: eventCheckinsSqlite,
  };
}
