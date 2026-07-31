/**
 * @file HTTP 入口安全工具（聚合 re-export）
 *
 * 原先集中实现的入口点加固已按职责拆分为独立模块，此文件仅作聚合 re-export，
 * 保持 `@/shared/security/security` 导入路径向后兼容。
 *
 *   - http-helpers    Content-Type / body 解析校验、JSON 错误响应、zod 校验
 *   - origin-guard    Origin / Referer 白名单校验（防 Login CSRF）
 *   - rate-limiter    内存版 IP+key 速率限制（防暴力破解）
 *   - request-utils   客户端 IP 与 Cookie 提取
 *
 * 设计原则：所有控制服务端强制，不依赖客户端检查。攻击者完全控制客户端 JS，
 * 也无法绕过这些校验。
 */

// ---- HTTP 响应与请求体校验 ----
export {
  jsonError,
  parseJsonBody,
  validateBody,
  formatZodErrors,
  errorResponse,
} from './http-helpers';

// ---- Origin / Referer 白名单校验 ----
export { assertAllowedOrigin } from './origin-guard';

// ---- 速率限制 ----
export {
  RateLimiter,
  loginRateLimiter,
  registerRateLimiter,
  profileUpdateLimiter,
  avatarPresetLimiter,
  avatarUploadLimiter,
  adminActionsLimiter,
  sendCodeLimiter,
  forgotPasswordLimiter,
  authRateLimiter,
  forumPostLimiter,
  forumReplyLimiter,
  forumLikeLimiter,
  forumUploadLimiter,
  examSubmitLimiter,
  resourceSubmitLimiter,
  resourceUploadLimiter,
  joinApplicationLimiter,
  eventCheckinLimiter,
  twoFactorLimiter,
  twoFactorSetupLimiter,
} from './rate-limiter';

// ---- 请求工具 ----
export { getClientIp, getCookieValue } from './request-utils';
