/**
 * @file 数据库表结构定义（Drizzle ORM）
 *
 * 使用 Drizzle ORM 定义 PostgreSQL 表结构，供数据库迁移与类型推断使用。
 * 当前仅包含 health_check 表，用于验证数据库连接可用性。
 */
import { pgTable, serial, timestamp } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

/**
 * health_check 表 — 数据库连接健康检查
 *
 * 仅包含自增 id 与更新时间戳，用于验证 Supabase/Postgres 连接是否正常。
 */
export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});
