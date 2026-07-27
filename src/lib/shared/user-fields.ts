/**
 * @file 用户资料字段 — 兼容层 re-export
 *
 * 原 src/lib/shared/user-fields.ts 已迁移到 src/modules/user/types/index.ts。
 * 本文件保持向后兼容。
 */
export {
  type ProfileFields,
  USER_LIMITS,
  isValidHttpUrl,
  validateProfileFields,
} from '@/modules/user/types';