/**
 * @file task.schema.ts — 任务模块 Drizzle schema 定义
 *
 * 设计原则：
 *   - 同一表结构同时定义 SQLite 和 PG 两个 provider 的 schema
 *   - 字段语义、索引、唯一约束在两个 provider 间保持一致
 *
 * 视觉层次：
 *   [tasks]                协会任务表
 *   [task_claims]          任务认领记录（user × task 多对一）
 *   [points_transactions]  积分流水（balance_after 记录变更后余额）
 *
 * 数据流：
 *   - 发布任务：INSERT INTO tasks (title, description, points, max_claimants)
 *   - 认领：INSERT INTO task_claims (task_id, user_id) UNIQUE(task_id, user_id) 防重
 *   - 完成审核：UPDATE task_claims SET status = 'approved', reviewed_by = ?
 *   - 积分发放：INSERT INTO points_transactions (user_id, amount, balance_after)
 *
 * 特殊约束：
 *   - task_claims UNIQUE(task_id, user_id) — 防止重复认领
 *
 * 字段说明：
 *   - tasks.status: draft | published | closed
 *   - task_claims.status: claimed | completed | approved | rejected
 *   - points_transactions.balanceAfter: 变更后余额（便于审计）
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
// tasks — 协会任务表
// ============================================================================

/**
 * tasks 表字段说明：
 *   - category: 任务分类（默认 general）
 *   - tags: JSON 数组字符串
 *   - points: 任务奖励积分（默认 10）
 *   - maxClaimants: 最大认领人数（默认 1）
 *   - status: draft | published | closed
 *   - publishedAt / closedAt: 发布与关闭时间
 *   - createdBy: 创建管理员 ID（ON DELETE CASCADE）
 */
export const tasksSqlite = sqliteTable(
  'tasks',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    contentMarkdown: text('content_markdown'),
    category: text('category').notNull().default('general'),
    tags: text('tags').default('[]'),
    points: integer('points').notNull().default(10),
    maxClaimants: integer('max_claimants').notNull().default(1),
    status: text('status').notNull().default('draft'),
    createdBy: text('created_by').notNull(),
    publishedAt: text('published_at'),
    closedAt: text('closed_at'),
    createdAt: text('created_at').default(sql`datetime('now')`),
    updatedAt: text('updated_at').default(sql`datetime('now')`),
  },
  (table) => ({
    statusIdx: index('idx_tasks_status').on(table.status),
    categoryIdx: index('idx_tasks_category').on(table.category),
    createdByIdx: index('idx_tasks_created_by').on(table.createdBy),
  }),
);

export const tasksPg = pgTable(
  'tasks',
  {
    id: pgText('id').primaryKey(),
    title: pgText('title').notNull(),
    description: pgText('description').notNull(),
    contentMarkdown: pgText('content_markdown'),
    category: pgText('category').notNull().default('general'),
    tags: pgText('tags').default('[]'),
    points: pgInteger('points').notNull().default(10),
    maxClaimants: pgInteger('max_claimants').notNull().default(1),
    status: pgText('status').notNull().default('draft'),
    createdBy: pgText('created_by').notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    statusIdx: pgIndex('idx_tasks_status').on(table.status),
    categoryIdx: pgIndex('idx_tasks_category').on(table.category),
    createdByIdx: pgIndex('idx_tasks_created_by').on(table.createdBy),
  }),
);

// ============================================================================
// task_claims — 任务认领表
// ============================================================================

/**
 * task_claims 表字段说明：
 *   - status: claimed | completed | approved | rejected
 *   - claimNote: 认领备注（用户填写）
 *   - completedAt: 用户标记完成时间
 *   - reviewedBy: 审核管理员 ID（ON DELETE SET NULL）
 *   - reviewNote: 审核备注
 *   - UNIQUE(task_id, user_id) — 防止重复认领
 */
export const taskClaimsSqlite = sqliteTable(
  'task_claims',
  {
    id: text('id').primaryKey(),
    taskId: text('task_id').notNull(),
    userId: text('user_id').notNull(),
    status: text('status').notNull().default('claimed'),
    claimNote: text('claim_note'),
    completedAt: text('completed_at'),
    reviewedBy: text('reviewed_by'),
    reviewNote: text('review_note'),
    createdAt: text('created_at').default(sql`datetime('now')`),
  },
  (table) => ({
    taskIdIdx: index('idx_task_claims_task_id').on(table.taskId),
    userIdIdx: index('idx_task_claims_user_id').on(table.userId),
    statusIdx: index('idx_task_claims_status').on(table.status),
    // UNIQUE(task_id, user_id) — 防止重复认领
    taskUserUniqueIdx: uniqueIndex('idx_task_claims_unique').on(table.taskId, table.userId),
  }),
);

export const taskClaimsPg = pgTable(
  'task_claims',
  {
    id: pgText('id').primaryKey(),
    taskId: pgText('task_id').notNull(),
    userId: pgText('user_id').notNull(),
    status: pgText('status').notNull().default('claimed'),
    claimNote: pgText('claim_note'),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    reviewedBy: pgText('reviewed_by'),
    reviewNote: pgText('review_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    taskIdIdx: pgIndex('idx_task_claims_task_id').on(table.taskId),
    userIdIdx: pgIndex('idx_task_claims_user_id').on(table.userId),
    statusIdx: pgIndex('idx_task_claims_status').on(table.status),
    taskUserUniqueIdx: pgUniqueIndex('idx_task_claims_unique').on(table.taskId, table.userId),
  }),
);

// ============================================================================
// points_transactions — 积分流水表
// ============================================================================

/**
 * points_transactions 表字段说明：
 *   - amount: 积分变更量（正数=增加，负数=扣减）
 *   - reason: 变更原因（如 "完成任务：xxx"）
 *   - sourceType: 来源类型（system | task | event | manual）
 *   - sourceId: 来源 ID（如 task_id、event_id）
 *   - balanceAfter: 变更后余额（便于审计与对账）
 */
export const pointsTransactionsSqlite = sqliteTable(
  'points_transactions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    amount: integer('amount').notNull().default(0),
    reason: text('reason').notNull(),
    sourceType: text('source_type').notNull().default('system'),
    sourceId: text('source_id'),
    balanceAfter: integer('balance_after').notNull().default(0),
    createdAt: text('created_at').default(sql`datetime('now')`),
  },
  (table) => ({
    userIdIdx: index('idx_points_user').on(table.userId),
    createdAtIdx: index('idx_points_created').on(table.createdAt),
  }),
);

export const pointsTransactionsPg = pgTable(
  'points_transactions',
  {
    id: pgText('id').primaryKey(),
    userId: pgText('user_id').notNull(),
    amount: pgInteger('amount').notNull().default(0),
    reason: pgText('reason').notNull(),
    sourceType: pgText('source_type').notNull().default('system'),
    sourceId: pgText('source_id'),
    balanceAfter: pgInteger('balance_after').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    userIdIdx: pgIndex('idx_points_user').on(table.userId),
    createdAtIdx: pgIndex('idx_points_created').on(table.createdAt),
  }),
);

// ============================================================================
// Provider 工厂
// ============================================================================

/** 任务模块 schema 联合类型 — 由 provider 决定具体实例 */
export interface TaskSchemaSet {
  tasks: typeof tasksSqlite | typeof tasksPg;
  taskClaims: typeof taskClaimsSqlite | typeof taskClaimsPg;
  pointsTransactions: typeof pointsTransactionsSqlite | typeof pointsTransactionsPg;
}

/**
 * 获取当前 provider 对应的任务模块 schema 集合
 *
 * 调用方不需要关心是 SQLite 还是 PG，直接使用返回值的字段即可。
 */
export function getTaskSchema(): TaskSchemaSet {
  if (process.env.DATABASE_PROVIDER === 'pg') {
    return {
      tasks: tasksPg,
      taskClaims: taskClaimsPg,
      pointsTransactions: pointsTransactionsPg,
    };
  }
  return {
    tasks: tasksSqlite,
    taskClaims: taskClaimsSqlite,
    pointsTransactions: pointsTransactionsSqlite,
  };
}
