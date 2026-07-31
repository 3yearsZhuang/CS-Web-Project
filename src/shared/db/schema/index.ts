/**
 * @file Drizzle schema 聚合 barrel
 *
 * 集中导出所有模块的 Drizzle schema，供 drizzle-kit generate 与 Repository 使用。
 *
 * 拆分自现有 src/shared/db/schemas/（better-sqlite3 手写 DDL）：
 *   - schemas/ 保留，作为 SQLite fallback（initSchema 继续生效）
 *   - schema/（本目录）是 Drizzle 双引擎 schema，Phase 1 完成后接管建表
 *
 * 覆盖模块：
 *   - audit.schema.ts         admin_actions 表
 *   - user.schema.ts          users / sessions / login_history
 *   - system.schema.ts        verification_codes / password_reset_requests /
 *                             component_registry_* / resources / join_applications / settings
 *   - event.schema.ts         activity_participations / events / event_registrations / event_checkins
 *   - forum.schema.ts         forum_categories / forum_topics / forum_replies / forum_likes /
 *                             forum_favorites / forum_topic_views / forum_mentions
 *   - notification.schema.ts  notifications / announcements
 *   - exam.schema.ts          exams / exam_questions / exam_question_options / exam_attempts
 *   - task.schema.ts          tasks / task_claims / points_transactions
 *   - blog.schema.ts          blog_posts / blog_series / blog_likes
 *
 * Provider 工厂：
 *   - 每个 schema 模块都导出 getXxxSchema() 工厂函数
 *   - 工厂内部根据 process.env.DATABASE_PROVIDER 返回 SQLite 或 PG schema 实例
 *   - 调用方无需关心底层 provider
 */
export * from './audit.schema';
export * from './user.schema';
export * from './system.schema';
export * from './event.schema';
export * from './forum.schema';
export * from './notification.schema';
export * from './exam.schema';
export * from './task.schema';
export * from './blog.schema';
