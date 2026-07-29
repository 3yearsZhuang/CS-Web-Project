/**
 * @file shared/db 子模块统一导出
 *
 * 集中导出数据库 schema 初始化、种子数据、迁移与清理工具。
 * 单例入口 getDb 仍在根级 db.ts，不在此 barrel 范围内。
 *
 * 运行时边界：server-only（依赖 better-sqlite3）。
 *
 * 使用：
 *   import { initSchema, runMigrations, cleanupExpiredData } from '@/shared/db';
 */

export { initSchema } from './schema';
export { seedEventsIfEmpty, seedForumCategoriesIfEmpty } from './seeds';
export { cleanupExpiredData } from './cleanup';
export { runMigrations, getAppliedMigrations } from './migrations';
export { COMPONENT_SEEDS } from './component-seeds';
export type { ComponentSeed } from './component-seeds';
export { SEED_EVENT_PLANS, SEED_EVENT_ARCHIVES } from './seed-events-data';
