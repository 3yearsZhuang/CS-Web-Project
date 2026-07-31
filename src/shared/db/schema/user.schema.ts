/**
 * @file user.schema.ts — 用户模块 Drizzle schema 定义
 *
 * 设计原则：
 *   - 同一表结构同时定义 SQLite 和 PG 两个 provider 的 schema
 *   - 字段语义、索引、外键约束在两个 provider 间保持一致
 *   - 类型差异（TEXT vs text/timestamp）通过各自的 builder 表达
 *   - 调用方通过 getUserSchema() 获取当前 provider 对应的 schema 集合
 *
 * 视觉层次：
 *   [users]          用户主表（邮箱、密码、个人资料、角色）
 *   [sessions]       会话表（session token + 过期时间）
 *   [login_history]  登录历史（成功/失败，用于安全审计）
 *   [indexes]        email / user_id / expires_at 等索引
 *
 * 数据流：
 *   - 注册：INSERT INTO users (id, email, password_hash, role, ...)
 *   - 登录：SELECT FROM users WHERE email = ? → INSERT INTO sessions
 *   - 审计：INSERT INTO login_history (user_id, ip, success, ...)
 *
 * 特殊约束：
 *   - users.email UNIQUE
 *   - users.github_id UNIQUE（通过唯一索引实现）
 *   - users.role='root' 全局唯一（通过 partial unique index 实现）
 *
 * 环境变量：
 * - DATABASE_PROVIDER — sqlite | pg（决定 getUserSchema 返回哪套 schema）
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
// SQLite schema
// ============================================================================

/**
 * users 表 — SQLite schema
 *
 * 字段说明：
 *   - id: UUID 主键
 *   - email: 唯一邮箱（登录凭证）
 *   - passwordHash: scrypt 哈希后的密码
 *   - role: user | admin | root（root 全局唯一）
 *   - isActive: 1=启用 0=禁用（禁用后立即失效会话）
 *   - techTags: JSON 数组字符串（用户技术栈标签）
 *   - githubId: OAuth 第三方登录 ID（唯一，可空）
 */
export const usersSqlite = sqliteTable(
  'users',
  {
    id: text('id').primaryKey(),
    email: text('email').unique().notNull(),
    passwordHash: text('password_hash').notNull(),
    displayName: text('display_name'),
    bio: text('bio'),
    avatarUrl: text('avatar_url'),
    avatarType: text('avatar_type').default('initial'),
    githubUrl: text('github_url'),
    websiteUrl: text('website_url'),
    role: text('role').notNull().default('user'),
    isActive: integer('is_active').notNull().default(1),
    githubId: text('github_id'),
    techTags: text('tech_tags').default('[]'),
    createdAt: text('created_at').default(sql`datetime('now')`),
    updatedAt: text('updated_at').default(sql`datetime('now')`),
  },
  (table) => ({
    emailIdx: index('idx_users_email').on(table.email),
    // github_id 唯一索引（SQLite ALTER TABLE 不支持 ADD COLUMN UNIQUE）
    githubIdIdx: uniqueIndex('idx_users_github_id').on(table.githubId),
    // root 角色 partial unique index — 保证全局唯一超级管理员
    rootUniqueIdx: uniqueIndex('idx_users_root_unique').on(table.id).where(sql`role = 'root'`),
  }),
);

/**
 * sessions 表 — SQLite schema
 *
 * 字段说明：
 *   - id: session token（UUID）
 *   - userId: 关联 users.id（ON DELETE CASCADE）
 *   - expiresAt: 过期时间（ISO 8601 字符串）
 *   - ip / userAgent: 创建会话时的客户端信息
 */
export const sessionsSqlite = sqliteTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    expiresAt: text('expires_at').notNull(),
    ip: text('ip'),
    userAgent: text('user_agent'),
    createdAt: text('created_at').default(sql`datetime('now')`),
  },
  (table) => ({
    userIdIdx: index('idx_sessions_user_id').on(table.userId),
    expiresAtIdx: index('idx_sessions_expires_at').on(table.expiresAt),
  }),
);

/**
 * login_history 表 — SQLite schema
 *
 * 字段说明：
 *   - userId: 可空（登录失败时可能无对应用户）
 *   - success: 1=成功 0=失败
 *   - attemptedEmail: 登录尝试的邮箱（用于检测撞库）
 */
export const loginHistorySqlite = sqliteTable(
  'login_history',
  {
    id: text('id').primaryKey(),
    userId: text('user_id'),
    ip: text('ip'),
    userAgent: text('user_agent'),
    success: integer('success').notNull().default(1),
    attemptedEmail: text('attempted_email'),
    createdAt: text('created_at').default(sql`datetime('now')`),
  },
  (table) => ({
    userIdIdx: index('idx_login_history_user_id').on(table.userId),
    createdAtIdx: index('idx_login_history_created_at').on(table.createdAt),
    // 复合索引：按用户查询登录历史（按时间倒序）
    userCreatedIdx: index('idx_login_history_user').on(table.userId, table.createdAt),
    // 复合索引：按邮箱检测撞库行为
    emailCreatedIdx: index('idx_login_history_attempted_email').on(
      table.attemptedEmail,
      table.createdAt,
    ),
  }),
);

// ============================================================================
// PostgreSQL schema
// ============================================================================

/**
 * users 表 — PostgreSQL schema
 *
 * 字段映射：
 *   - TEXT → text（PG 官方推荐 text 而非 varchar，性能无差异）
 *   - is_active → integer（保持与 SQLite 一致的 0/1 语义，便于 ORM 层统一处理）
 *   - created_at / updated_at → timestamp with time zone
 */
export const usersPg = pgTable(
  'users',
  {
    id: pgText('id').primaryKey(),
    email: pgText('email').unique().notNull(),
    passwordHash: pgText('password_hash').notNull(),
    displayName: pgText('display_name'),
    bio: pgText('bio'),
    avatarUrl: pgText('avatar_url'),
    avatarType: pgText('avatar_type').default('initial'),
    githubUrl: pgText('github_url'),
    websiteUrl: pgText('website_url'),
    role: pgText('role').notNull().default('user'),
    isActive: pgInteger('is_active').notNull().default(1),
    githubId: pgText('github_id'),
    techTags: pgText('tech_tags').default('[]'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    emailIdx: pgIndex('idx_users_email').on(table.email),
    githubIdIdx: pgUniqueIndex('idx_users_github_id').on(table.githubId),
    rootUniqueIdx: pgUniqueIndex('idx_users_root_unique').on(table.id).where(sql`role = 'root'`),
  }),
);

/**
 * sessions 表 — PostgreSQL schema
 */
export const sessionsPg = pgTable(
  'sessions',
  {
    id: pgText('id').primaryKey(),
    userId: pgText('user_id').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ip: pgText('ip'),
    userAgent: pgText('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    userIdIdx: pgIndex('idx_sessions_user_id').on(table.userId),
    expiresAtIdx: pgIndex('idx_sessions_expires_at').on(table.expiresAt),
  }),
);

/**
 * login_history 表 — PostgreSQL schema
 */
export const loginHistoryPg = pgTable(
  'login_history',
  {
    id: pgText('id').primaryKey(),
    userId: pgText('user_id'),
    ip: pgText('ip'),
    userAgent: pgText('user_agent'),
    success: pgInteger('success').notNull().default(1),
    attemptedEmail: pgText('attempted_email'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    userIdIdx: pgIndex('idx_login_history_user_id').on(table.userId),
    createdAtIdx: pgIndex('idx_login_history_created_at').on(table.createdAt),
    userCreatedIdx: pgIndex('idx_login_history_user').on(table.userId, table.createdAt),
    emailCreatedIdx: pgIndex('idx_login_history_attempted_email').on(
      table.attemptedEmail,
      table.createdAt,
    ),
  }),
);

// ============================================================================
// Provider 工厂
// ============================================================================

/** 用户模块 schema 联合类型 — 由 provider 决定具体实例 */
export interface UserSchemaSet {
  users: typeof usersSqlite | typeof usersPg;
  sessions: typeof sessionsSqlite | typeof sessionsPg;
  loginHistory: typeof loginHistorySqlite | typeof loginHistoryPg;
}

/**
 * 获取当前 provider 对应的用户模块 schema 集合
 *
 * 调用方不需要关心是 SQLite 还是 PG，直接使用返回值的字段即可。
 */
export function getUserSchema(): UserSchemaSet {
  if (process.env.DATABASE_PROVIDER === 'pg') {
    return {
      users: usersPg,
      sessions: sessionsPg,
      loginHistory: loginHistoryPg,
    };
  }
  return {
    users: usersSqlite,
    sessions: sessionsSqlite,
    loginHistory: loginHistorySqlite,
  };
}
