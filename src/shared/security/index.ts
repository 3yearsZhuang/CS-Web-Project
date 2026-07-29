/**
 * @file shared/security 统一导出
 *
 * 集中导出 HTTP 入口安全工具、输入校验 schema、权限点定义与审计日志。
 *
 * 运行时边界：server-only（含 NextResponse / crypto / DB 依赖）。
 *
 * 使用：
 *   import { assertAllowedOrigin, loginSchema, loginRateLimiter, logAdminAction } from '@/shared/security';
 */

// ---- HTTP 入口安全工具 ----
export {
  jsonError,
  validateBody,
  formatZodErrors,
  errorResponse,
  parseJsonBody,
  assertAllowedOrigin,
  RateLimiter,
  getClientIp,
  getCookieValue,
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
} from './security';

// ---- 输入校验 schema ----
export {
  emailSchema,
  passwordSchema,
  verificationCodeSchema,
  loginSchema,
  registerSchema,
  sendCodeSchema,
  forgotPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
  createTopicSchema,
  updateTopicSchema,
  createReplySchema,
  likeSchema,
  favoriteSchema,
  forumSearchSchema,
  createEventSchema,
  updateEventSchema,
  manageRegistrationSchema,
  updateRegistrationSchema,
  pinTopicSchema,
  featureTopicSchema,
  resetPasswordSchema,
  adminActionLogQuerySchema,
  hideTopicSchema,
  batchEventSchema,
  createCategorySchema,
  updateCategorySchema,
  adminUpdateUserSchema,
  broadcastNotificationSchema,
  eventRegistrationSchema,
  approveRejectResetSchema,
  deleteActionLogSchema,
  presetAvatarSchema,
  createExamSchema,
  updateExamSchema,
  addQuestionSchema,
  updateQuestionSchema,
  submitAnswerSchema,
  createAnnouncementSchema,
  updateAnnouncementSchema,
  createResourceSchema,
  updateResourceSchema,
  reviewResourceSchema,
  resourceQuerySchema,
  formatZodError,
} from './schemas';

// ---- 权限点定义与角色元数据 ----
export {
  PERMISSION_MODULES,
  ALL_PERMISSIONS,
  ALL_PERMISSION_KEYS,
  ROOT_ONLY_PERMISSIONS,
  isRootOnlyPermission,
  isValidPermissionKey,
  BUILTIN_ROLES,
  BUILTIN_ROLE_KEYS,
  isBuiltinRole,
  PROTECTED_ROLE_KEYS,
  isProtectedRole,
  BUILTIN_ADMIN_ROLE_KEYS,
} from './permissions';
export type {
  PermissionPoint,
  PermissionModule,
  RoleDefinition,
} from './permissions';

// ---- 管理员操作审计日志 ----
export { logAdminAction } from './audit';
export type { AuditContext } from './audit';

// ---- 反向代理头清理 ----
export { sanitizeProxyHeaders } from './proxy-headers';
