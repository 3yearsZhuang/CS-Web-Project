/**
 * @file 管理员服务层 — 兼容层 re-export
 *
 * 原 src/server/admin.ts 已迁移到 src/modules/admin/server/index.ts。
 * 本文件保持向后兼容。
 */
export {
  requireAdmin,
  requireRoot,
  requirePasswordConfirmation,
  listUsers,
  getUserById,
  updateUserByAdmin,
  setUserActiveByAdmin,
  deleteUserByAdmin,
  resetUserPasswordDefault,
  resetUserPasswordCustom,
  logAdminAction,
  listAdminActions,
  deleteAdminAction,
  deleteAdminActionsBefore,
  type AdminUserUpdate,
  type ListUsersParams,
  type UserListResult,
  type AdminAction,
  type AuditContext,
} from '@/modules/admin/server';