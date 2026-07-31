/**
 * @file shared/types 统一导出
 *
 * 集中导出全局共享的类型定义，消除各模块重复定义导致的值域分裂。
 *
 * 使用：
 *   import type { User, UserRole, AdminRole } from '@/shared/types';
 */

export type { UserRole, AdminRole } from './role-types';
export type { User } from './user-types';
export type { AuditContext } from './audit-types';
