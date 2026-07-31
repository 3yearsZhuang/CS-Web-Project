/**
 * @file 认证服务层 — barrel
 *
 * 统一 re-export 各子模块的公开 API，保持导入路径 '@/modules/auth/server' 向后兼容。
 *
 * 子模块职责：
 *   - identity.ts          密码哈希、用户类型、createUser、authenticateUser、session 管理
 *   - password-reset.ts    忘记密码申请-审批工作流
 *   - verification-code.ts 注册验证码生成与校验
 *   - oauth.ts             GitHub OAuth 登录
 */
import 'server-only';

// ============= 身份认证核心 =============
export {
  hashPassword,
  verifyPassword,
  isPasswordInHistory,
  recordPasswordHistory,
  toSafeUser,
  createUser,
  authenticateUser,
  createSession,
  getSession,
  deleteSession,
  deleteSessionById,
  listUserSessions,
  getLoginHistory,
  create2FAToken,
  verify2FAToken,
  isAdminRole,
  type SafeUser,
  type UserRow,
  type LoginHistoryEntry,
} from './identity';

export {
  type UserRole,
  type SessionData,
  type AdminRole,
  hasModulePermission,
} from '../types';

// ============= 忘记密码 =============
export {
  createResetRequest,
  listResetRequests,
  approveResetRequest,
  rejectResetRequest,
  type ResetRequestStatus,
  type PasswordResetRequest,
} from './password-reset';

// ============= 注册验证码 =============
export { generateCode, verifyCode } from './verification-code';

// ============= GitHub OAuth =============
export {
  generateOAuthState,
  getGitHubAuthUrl,
  verifyGitHubCallback,
  unlinkGitHub,
} from './oauth';

// ============= TOTP 双因素认证 =============
export * from './totp';