/**
 * @file schema 模块聚合 barrel 与初始化入口
 *
 * 集中导出各业务模块的 schema 初始化函数，并提供统一的 initSchema 编排入口。
 *
 * 拆分自 src/shared/db/schema.ts：原文件将所有 CREATE TABLE 与增量迁移堆叠在
 * 一个 db.exec 中，现按业务模块拆分到 schemas/ 下，由 initSchema 统一编排。
 *
 * 运行时边界：server-only（依赖 better-sqlite3）。
 *
 * 使用：
 *   import { initSchema } from '@/shared/db/schemas';
 *   // 或经 barrel：import { initSchema } from '@/shared/db';
 */
import type { Database as DB } from 'better-sqlite3';
import { seedEventsIfEmpty, seedForumCategoriesIfEmpty } from '../seeds';
import { cleanupExpiredData } from '../cleanup';

export { initUserSchema } from './user-schema';
export { initForumSchema } from './forum-schema';
export { initExamSchema } from './exam-schema';
export { initTaskSchema } from './task-schema';
export { initEventSchema } from './event-schema';
export { initBlogSchema } from './blog-schema';
export { initNotificationSchema } from './notification-schema';
export { initSystemSchema } from './system-schema';

import { initUserSchema } from './user-schema';
import { initForumSchema } from './forum-schema';
import { initExamSchema } from './exam-schema';
import { initTaskSchema } from './task-schema';
import { initEventSchema } from './event-schema';
import { initBlogSchema } from './blog-schema';
import { initNotificationSchema } from './notification-schema';
import { initSystemSchema } from './system-schema';

/**
 * 初始化 schema（幂等，使用 CREATE TABLE IF NOT EXISTS）
 *
 * 编排顺序：
 *   1. 各业务模块建表 + 模块内增量列迁移（user → system → event → forum → exam → task → blog → notification）
 *   2. 跨模块种子数据（events / forum_categories）
 *   3. 过期数据清理（验证码 + 超时重置申请）
 *
 * 注意：users 表必须最先初始化（其他模块的外键均引用 users）。
 */
export function initSchema(db: DB): void {
  // 1. 各业务模块 schema 初始化（建表 + 索引 + 模块内增量迁移）
  // users 必须最先：几乎所有模块的外键都引用 users(id)
  initUserSchema(db);
  // system 次之：admin_actions / verification_codes / password_reset_requests 等
  // 被 cleanupExpiredData 与审计逻辑依赖
  initSystemSchema(db);
  // event：events 表为 seedEventsIfEmpty 依赖
  initEventSchema(db);
  // forum：forum_categories 表为 seedForumCategoriesIfEmpty 依赖
  initForumSchema(db);
  // 其余模块无跨模块依赖，顺序无要求
  initExamSchema(db);
  initTaskSchema(db);
  initBlogSchema(db);
  initNotificationSchema(db);

  // 2. 跨模块种子数据（仅首次创建对应表时执行，幂等）
  // 迁移：将 /events 页面原有硬编码数据导入 DB（仅首次创建 events 表时执行）
  seedEventsIfEmpty(db);

  // 论坛模块：首次创建 forum_categories 表时插入 4 个默认版块
  seedForumCategoriesIfEmpty(db);

  // 3. 启动时清理过期数据（验证码 + 超时重置申请）
  cleanupExpiredData(db);
}
