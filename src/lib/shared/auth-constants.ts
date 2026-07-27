/**
 * @file 认证常量 — 兼容层 re-export
 *
 * 原 src/lib/shared/auth-constants.ts 已迁移到 src/modules/auth/types/constants.ts。
 * 本文件保持向后兼容。
 */
export {
  AUTH_COOKIE_NAME,
  AUTH_COOKIE_MAX_AGE,
  EMAIL_REGEX,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  ALLOWED_ORIGINS,
  COOKIE_SECURE,
} from '@/modules/auth/types/constants';