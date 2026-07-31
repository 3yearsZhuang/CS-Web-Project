/**
 * @file shared/types 统一导出
 *
 * 集中导出全局共享的类型定义与纯函数，消除各模块重复定义导致的值域分裂，
 * 并承载自 modules/auth 下沉的跨模块共享类型/函数（SafeUser / UserRow /
 * toSafeUser / isAdminRole），消除 admin/user → auth 的跨模块直接依赖。
 *
 * 使用：
 *   import type { User, UserRole, AdminRole, SafeUser, UserRow } from '@/shared/types';
 *   import { toSafeUser, isAdminRole } from '@/shared/types';
 */

export type { UserRole, AdminRole } from './role-types';
export { isAdminRole } from './role-types';
export type { User, SafeUser, UserRow } from './user-types';
export { toSafeUser } from './user-types';
export type { AuditContext } from './audit-types';
