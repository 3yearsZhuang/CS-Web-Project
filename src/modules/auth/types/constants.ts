/**
 * @file 认证相关常量
 *
 * 所有常量定义下沉到 shared/config/auth-constants.ts，
 * 本文件仅 re-export 以保持向后兼容。
 */

export {
  AUTH_COOKIE_NAME,
  AUTH_COOKIE_MAX_AGE,
  OAUTH_2FA_COOKIE_NAME,
  OAUTH_2FA_COOKIE_MAX_AGE,
  EMAIL_REGEX,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  ALLOWED_ORIGINS,
  COOKIE_SECURE,
} from '@/shared/config/auth-constants';
