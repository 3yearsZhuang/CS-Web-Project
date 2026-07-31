/**
 * @file 认证模块 — 共享类型
 *
 * UserRole / AdminRole 已统一至 @/shared/types/role-types，此处 re-export 保持向后兼容。
 * SafeUser / UserRow / isAdminRole 已下沉至 @/shared/types，此处 re-export 保持向后兼容。
 */

import type { UserRole, AdminRole } from '@/shared/types/role-types';
export type { UserRole, AdminRole };

// SafeUser / UserRow / isAdminRole 下沉至 @/shared/types，此处 re-export 保持向后兼容。
// 消除 admin/user/community 等模块绕过 barrel 直接 import @/modules/auth/server/identity 的依赖。
// 同时 import 本地类型供 SessionData 等接口引用。
import type { SafeUser, UserRow } from '@/shared/types';
export type { SafeUser, UserRow };
export { isAdminRole } from '@/shared/types';

/** Session 关联用户信息 */
export interface SessionData {
  session: {
    id: string;
    userId: string;
    expiresAt: string;
    ip: string | null;
    userAgent: string | null;
    createdAt: string;
  };
  user: SafeUser;
}

/** 登录历史记录 */
export interface LoginHistoryEntry {
  id: string;
  userId: string;
  ip: string | null;
  userAgent: string | null;
  success: boolean;
  createdAt: string;
}

/**
 * 管理模块类型 — 与 PERMISSION_MODULES 的 key 对齐
 *
 * 每个模块对应一组 admin API 路由，细粒度角色仅能访问其被授权的模块。
 */
export type AdminModule =
  | 'forum' | 'exam' | 'task' | 'event' | 'blog'
  | 'resource' | 'notification' | 'join' | 'user'
  | 'audit' | 'role' | 'password';

/**
 * 细粒度角色 → 可访问模块映射
 *
 * content_moderator 仅可访问 forum 模块（与 BUILTIN_ROLES 默认权限一致）。
 * 其他模块（event/blog/resource 等）无对应细粒度角色，仅 admin/root 可访问。
 */
const ROLE_MODULE_MAP: Record<string, readonly AdminModule[]> = {
  content_moderator: ['forum'],
  exam_admin: ['exam'],
  task_publisher: ['task'],
};

/**
 * 判断角色是否具有指定模块的管理权限
 *
 * admin/root 全放行；细粒度角色按 ROLE_MODULE_MAP 校验。
 * 调用方在各 admin API 路由入口根据模块类型调用此函数。
 */
export function hasModulePermission(role: string, module: AdminModule): boolean {
  if (role === 'admin' || role === 'root') return true;
  const allowed = ROLE_MODULE_MAP[role];
  return allowed?.includes(module) ?? false;
}
