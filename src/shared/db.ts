/**
 * @file SQLite 数据库连接与 schema 初始化（入口模块）
 *
 * 使用 better-sqlite3 打开/创建本地 SQLite 数据库文件，启动时自动初始化 schema。
 * 通过单例模式导出 db 实例，供 modules 与 API 路由使用。
 *
 * 本文件只保留 getDb() 单例与 DB 类型导出；具体 schema / 种子 / 清理逻辑已拆分到：
 *   - db/schema.ts            initSchema / 增量迁移
 *   - db/seeds.ts             seedEventsIfEmpty / seedForumCategoriesIfEmpty
 *   - db/seed-events-data.ts  活动种子数据（约 460 行 Markdown）
 *   - db/cleanup.ts           cleanupExpiredData
 *
 * 环境变量：
 * - SQLITE_DB_PATH — SQLite 文件路径（可选，默认 data/app.db）
 */
import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';
import 'server-only';
import { runMigrations } from './db/migrations';
import { initSchema } from './db/schema';

// re-export 子模块的公开 API，保持 `import { ... } from '@/shared/db'` 不变
export { cleanupExpiredData } from './db/cleanup';
export { seedEventsIfEmpty, seedForumCategoriesIfEmpty } from './db/seeds';
export { initSchema } from './db/schema';

/** SQLite 数据库实例类型 */
export type DB = Database.Database;

/** 数据库文件路径，优先读取 SQLITE_DB_PATH 环境变量，默认项目根目录下 data/app.db */
const DB_PATH = process.env.SQLITE_DB_PATH || path.join(process.cwd(), 'data', 'app.db');

let dbInstance: DB | null = null;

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

  // 版本化迁移（在 initSchema 之后执行，不破坏现有逻辑）
  runMigrations(db);

  dbInstance = db;
  return db;
}
