/**
 * @file 认证服务层 — barrel
 *
 * 统一 re-export 各子模块的公开 API，保持导入路径 '@/modules/auth/server' 向后兼容。
 *
 * 子模块职责（identity.ts 已拆分）：
 *   - password.ts           密码哈希原语（下沉至 @/shared/security/password）+ 历史复用检测
 *   - session.ts            Session 创建/校验/注销 + 2FA 预认证 token
 *   - login-history.ts      登录历史记录与查询
 *   - user-types.ts         SafeUser/UserRow/toSafeUser/isAdminRole（下沉至 @/shared/types）
 *   - identity.ts           核心身份操作（createUser / authenticateUser）+ 向后兼容 re-export
 *   - password-reset.ts     忘记密码申请-审批工作流
 *   - verification-code.ts  注册验证码生成与校验
 *   - oauth.ts              GitHub OAuth 登录
 *   - totp.ts               TOTP 双因素认证
 */
import 'server-only';

// ============= 密码哈希与历史 =============
export {
  hashPassword,
  verifyPassword,
  isPasswordInHistory,
  recordPasswordHistory,
} from './password';

// ============= Session 与 2FA 预认证 token =============
export {
  createSession,
  getSession,
  deleteSession,
  deleteSessionById,
  listUserSessions,
  create2FAToken,
  verify2FAToken,
} from './session';

// ============= 登录历史 =============
export {
  recordLoginHistory,
  getLoginHistory,
  type LoginHistoryEntry,
} from './login-history';

// ============= 用户类型与角色判定（下沉至 @/shared/types）=============
export {
  type SafeUser,
  type UserRow,
  toSafeUser,
  isAdminRole,
} from './user-types';

// ============= 核心身份操作 =============
export { createUser, authenticateUser, isEmailRegistered } from './identity';

// ============= auth/types re-export =============
export {
  type UserRole,
  type SessionData,
  type AdminRole,
  type AdminModule,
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
