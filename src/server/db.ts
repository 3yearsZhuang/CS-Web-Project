/**
 * @file SQLite 数据库连接与 schema 初始化
 *
 * 使用 better-sqlite3 打开/创建本地 SQLite 数据库文件，启动时自动初始化 schema。
 * 通过单例模式导出 db 实例，供 auth.ts 与 API 路由使用。
 *
 * 环境变量：
 * - SQLITE_DB_PATH — SQLite 文件路径（可选，默认 data/app.db）
 */
import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';

export type DB = Database.Database;

/** 数据库文件路径，优先读取 SQLITE_DB_PATH 环境变量，默认项目根目录下 data/app.db */
const DB_PATH = process.env.SQLITE_DB_PATH || path.join(process.cwd(), 'data', 'app.db');

let dbInstance: DB | null = null;

/**
 * 初始化 schema（幂等，使用 CREATE TABLE IF NOT EXISTS）
 *
 * - users：用户表，存储邮箱、密码哈希与个人资料
 * - sessions：会话表，存储 session token 与过期时间
 * - activity_participations：活动参与记录
 * - admin_actions：管理员操作审计日志
 */
function initSchema(db: DB): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity_participations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      activity_title TEXT NOT NULL,
      activity_date TEXT NOT NULL,
      role TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS admin_actions (
      id TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL,
      action TEXT NOT NULL,
      target_user_id TEXT,
      details TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_activity_participations_user_id ON activity_participations(user_id);
    CREATE INDEX IF NOT EXISTS idx_admin_actions_admin_id ON admin_actions(admin_id);
    CREATE INDEX IF NOT EXISTS idx_admin_actions_target_user_id ON admin_actions(target_user_id);
  `);

  // 增量迁移：为已存在的 users 表添加个人资料列
  // SQLite 不支持 ADD COLUMN IF NOT EXISTS，需先查询现有列
  const existingCols = new Set(
    (db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>).map(
      (row) => row.name,
    ),
  );

  const newCols: Array<{ name: string; def: string }> = [
    { name: 'display_name', def: 'TEXT' },
    { name: 'bio', def: 'TEXT' },
    { name: 'avatar_url', def: 'TEXT' },
    { name: 'avatar_type', def: "TEXT DEFAULT 'initial'" }, // 'initial' | 'preset' | 'uploaded'
    { name: 'github_url', def: 'TEXT' },
    { name: 'website_url', def: 'TEXT' },
    // 身份与访问控制（identity-and-secrets）：
    //   - role：角色，'user'（默认）或 'admin'
    //   - is_active：账号是否启用，1=启用 0=禁用（软删除）
    { name: 'role', def: "TEXT NOT NULL DEFAULT 'user'" },
    { name: 'is_active', def: 'INTEGER NOT NULL DEFAULT 1' },
  ];

  for (const col of newCols) {
    if (!existingCols.has(col.name)) {
      db.exec(`ALTER TABLE users ADD COLUMN ${col.name} ${col.def};`);
    }
  }
}

/**
 * 获取 SQLite 数据库单例
 *
 * 首次调用时确保 data/ 目录存在，打开数据库文件，初始化 schema，
 * 启用 WAL 模式与外键约束。后续调用直接返回缓存实例。
 */
export function getDb(): DB {
  if (dbInstance) {
    return dbInstance;
  }

  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  initSchema(db);

  dbInstance = db;
  return db;
}
