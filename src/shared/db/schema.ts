/**
 * @file Schema 初始化入口（向后兼容 re-export shim）
 *
 * 历史上本文件包含所有 CREATE TABLE / CREATE INDEX / 触发器与增量迁移逻辑（约 920 行）。
 * 现已按业务模块拆分到 `./schemas/` 子目录，由 `./schemas/index.ts` 的 initSchema
 * 统一编排各模块的 initXxxSchema 函数。
 *
 * 本文件仅做 re-export，保持 `import { initSchema } from '@/shared/db/schema'`
 * 与 `import { initSchema } from '@/shared/db'` 的向后兼容。
 *
 * 拆分后请优先直接从 `@/shared/db` 或 `@/shared/db/schemas` 导入。
 */
export {
  initSchema,
  initUserSchema,
  initForumSchema,
  initExamSchema,
  initTaskSchema,
  initEventSchema,
  initBlogSchema,
  initNotificationSchema,
  initSystemSchema,
} from './schemas/index';
