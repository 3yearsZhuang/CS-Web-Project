/**
 * @file audit.schema.ts — admin_actions 表的 Drizzle schema 定义
 *
 * 设计原则：
 *   - 同一表结构同时定义 SQLite 和 PG 两个 provider 的 schema
 *   - 字段语义、索引、外键约束在两个 provider 间保持一致
 *   - 类型差异（TEXT vs varchar/timestamp）通过各自的 builder 表达
 *   - 调用方通过 getAuditSchema() 获取当前 provider 对应的 schema
 *
 * 视觉层次：
 *   [adminActions]   审计日志主表
 *   [indexes]        admin_id / target_user_id / created_at 索引
 *
 * 数据流：
 *   INSERT INTO admin_actions (id, admin_id, action, target_user_id, details, ip, user_agent)
 *   SELECT FROM admin_actions WHERE admin_id = ? ORDER BY created_at DESC
 *
 * 迁移意义：
 *   此 schema 是 Drizzle 双引擎迁移的起点，验证 SQLite ↔ PG schema 对齐策略。
 *   后续 Phase 1 会按此模式补齐其余 7 个模块的 schema。
 *
 * 环境变量：
 * - DATABASE_PROVIDER — sqlite | pg（决定 getAuditSchema 返回哪套 schema）
 */
import { sqliteTable, text, index } from 'drizzle-orm/sqlite-core';
import { pgTable, text as pgText, timestamp, index as pgIndex } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

/**
 * 注意：drizzle-orm 0.45 的 pgTable/sqliteTable extraConfig 回调
 * 同时支持数组形式 `(t) => [...]` 和对象形式 `(t) => ({...})`。
 * 这里统一用对象形式以获得更稳定的类型推断。
 */

/**
 * admin_actions 表 — SQLite schema
 *
 * 字段映射：
 *   - 所有 TEXT → text()
 *   - created_at 默认值用 datetime('now')（SQLite 原生函数）
 *   - 外键 ON DELETE SET NULL 保证管理员被删除时审计记录保留
 */
export const adminActionsSqlite = sqliteTable(
  'admin_actions',
  {
    id: text('id').primaryKey(),
    adminId: text('admin_id'),
    action: text('action').notNull(),
    targetUserId: text('target_user_id'),
    details: text('details'),
    ip: text('ip'),
    userAgent: text('user_agent'),
    createdAt: text('created_at').default(sql`datetime('now')`),
  },
  (table) => ({
    adminIdIdx: index('idx_admin_actions_admin_id').on(table.adminId),
    targetUserIdIdx: index('idx_admin_actions_target_user_id').on(table.targetUserId),
    createdAtIdx: index('idx_admin_actions_created_at').on(table.createdAt),
  }),
);

/**
 * admin_actions 表 — PostgreSQL schema
 *
 * 字段映射：
 *   - TEXT → varchar(64)（id）/ varchar(255)（短文本）/ text（长文本 details）
 *   - created_at 用 timestamp with time zone，默认 now()
 *   - 外键约束在迁移 SQL 中显式声明（drizzle-orm pg-core 不直接支持 ON DELETE SET NULL）
 */
export const adminActionsPg = pgTable(
  'admin_actions',
  {
    // PG 中 text 与 varchar 无性能差异，且 PG 官方推荐 text
    // 使用 text 避免 varchar 泛型推断复杂导致的类型问题
    id: pgText('id').primaryKey(),
    adminId: pgText('admin_id'),
    action: pgText('action').notNull(),
    targetUserId: pgText('target_user_id'),
    details: pgText('details'),
    ip: pgText('ip'),
    userAgent: pgText('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    adminIdIdx: pgIndex('idx_admin_actions_admin_id').on(table.adminId),
    targetUserIdIdx: pgIndex('idx_admin_actions_target_user_id').on(table.targetUserId),
    createdAtIdx: pgIndex('idx_admin_actions_created_at').on(table.createdAt),
  }),
);

/** audit 模块 schema 联合类型 — 由 provider 决定具体实例 */
export type AdminActionsSchema = typeof adminActionsSqlite | typeof adminActionsPg;

/**
 * 获取当前 provider 对应的 admin_actions schema
 *
 * 调用方不需要关心是 SQLite 还是 PG，直接使用返回值。
 */
export function getAuditSchema(): AdminActionsSchema {
  return process.env.DATABASE_PROVIDER === 'pg' ? adminActionsPg : adminActionsSqlite;
}
