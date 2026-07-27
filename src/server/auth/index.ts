/**
 * @file 认证服务层 — 兼容层 re-export
 *
 * 原 src/server/auth/index.ts 已迁移到 src/modules/auth/server/index.ts。
 * 本文件保持向后兼容，所有 import '@/server/auth' 的路径无需修改。
 */
export {
  hashPassword,
  verifyPassword,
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
  createResetRequest,
  listResetRequests,
  approveResetRequest,
  rejectResetRequest,
  generateCode,
  verifyCode,
  generateOAuthState,
  getGitHubAuthUrl,
  verifyGitHubCallback,
  unlinkGitHub,
  type UserRole,
  type SafeUser,
  type SessionData,
  type UserRow,
  type LoginHistoryEntry,
  type ResetRequestStatus,
  type PasswordResetRequest,
} from '@/modules/auth/server';