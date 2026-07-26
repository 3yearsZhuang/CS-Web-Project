/**
 * @file 轻量数据库迁移系统
 *
 * 设计原则：
 *   - 不破坏现有 initSchema 机制，在其之上叠加版本化迁移
 *   - 每个迁移有唯一版本号 + 描述，幂等执行
 *   - 迁移记录存储在 _migrations 表中
 *   - 新迁移通过 MIGRATIONS 数组注册，runner 自动按序执行未应用的
 *
 * 使用方式：
 *   1. 在 MIGRATIONS 数组中添加新迁移
 *   2. 每个迁移提供 version（递增整数）、description、up(db) 函数
 *   3. runner 在 getDb() 初始化后自动调用
 */

import type { Database as DB } from 'better-sqlite3';

/** 迁移定义 */
interface Migration {
  version: number;
  description: string;
  up: (db: DB) => void;
}

/**
 * 迁移注册表 — 新迁移在此追加
 *
 * 版本号规则：
 *   - 递增整数，不复用、不跳过
 *   - 已发布的迁移不可修改（只能新增补偿迁移）
 */
const MIGRATIONS: Migration[] = [
  {
    version: 1,
    description: '初始化迁移记录表',
    up: (db: DB) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS _migrations (
          version INTEGER PRIMARY KEY,
          description TEXT NOT NULL,
          applied_at TEXT DEFAULT (datetime('now'))
        );
      `);
    },
  },
  // 后续迁移在此追加，例如：
  // {
  //   version: 2,
  //   description: '添加博客系统表',
  //   up: (db: DB) => { db.exec(`CREATE TABLE IF NOT EXISTS blog_posts (...)`); },
  // },
];

/** 执行所有未应用的迁移 */
export function runMigrations(db: DB): void {
  // 确保迁移记录表存在
  db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      version INTEGER PRIMARY KEY,
      description TEXT NOT NULL,
      applied_at TEXT DEFAULT (datetime('now'))
    );
  `);

  // 查询已应用的版本
  const applied = new Set(
    (db.prepare('SELECT version FROM _migrations').all() as Array<{ version: number }>).map(
      (r) => r.version,
    ),
  );

  // 按版本号顺序执行未应用的迁移
  for (const migration of MIGRATIONS) {
    if (applied.has(migration.version)) continue;

    const tx = db.transaction(() => {
      migration.up(db);
      db.prepare('INSERT INTO _migrations (version, description) VALUES (?, ?)').run(
        migration.version,
        migration.description,
      );
    });

    try {
      tx();
    } catch (err) {
      console.error(`[migration] v${migration.version} 失败: ${migration.description}`, err);
      throw err;
    }
  }
}

/** 获取已应用的迁移列表（供管理后台展示） */
export function getAppliedMigrations(db: DB): Array<{
  version: number;
  description: string;
  appliedAt: string;
}> {
  return (db
    .prepare('SELECT version, description, applied_at FROM _migrations ORDER BY version ASC')
    .all() as Array<{ version: number; description: string; applied_at: string }>).map((r) => ({
    version: r.version,
    description: r.description,
    appliedAt: r.applied_at,
  }));
}
