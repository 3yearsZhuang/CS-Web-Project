/**
 * @file 全局共享 — 用户角色类型定义（单一来源）
 *
 * UserRole 与 AdminRole 在此统一定义，各模块通过 re-export 引用，
 * 避免重复定义导致值域分裂（历史问题：auth/types 3 角色 vs user/types 6 角色）。
 *
 * 角色清单：
 *   - user              普通用户
 *   - admin             标准管理员
 *   - root              超级管理员（唯一，仅 CLI 创建）
 *   - content_moderator 内容审核员（论坛模块）
 *   - exam_admin        考试管理员（考试模块）
 *   - task_publisher    任务发布员（任务模块）
 */

/** 用户角色（全量值域，与 DB users.role 列一致） */
export type UserRole =
  | 'user'
  | 'admin'
  | 'root'
  | 'content_moderator'
  | 'exam_admin'
  | 'task_publisher';

/** 所有管理员角色（不含普通用户） */
export type AdminRole =
  | 'admin'
  | 'root'
  | 'content_moderator'
  | 'exam_admin'
  | 'task_publisher';

/**
 * 判断角色是否为管理员或管理员等价角色
 *
 * 下沉自 modules/auth/types — 消除 admin/api/community/blog 等模块绕过 barrel
 * 直接 import @/modules/auth/server/identity 的跨层依赖。
 */
export function isAdminRole(role: string): boolean {
  return role === 'admin' || role === 'root' || role === 'content_moderator' || role === 'exam_admin' || role === 'task_publisher';
}
