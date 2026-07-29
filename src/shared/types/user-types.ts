/**
 * @file src/shared/user-types.ts — 用户公开类型定义
 *
 * User 接口是整个系统的核心类型，被 auth、user、admin 等模块共享。
 * 下沉到 shared/ 层以消除 modules/auth ↔ modules/user 的循环依赖。
 *
 * 依赖方向：
 *   shared/user-types ← modules/user/types（re-export）
 *   shared/user-types ← modules/auth/types（SafeUser = User 别名）
 */

import type { UserRole } from '@/shared/types/role-types';

/** 用户信息（与后端 SafeUser 一致） */
export interface User {
  id: string;
  email: string;
  displayName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  avatarType: string;
  githubUrl: string | null;
  websiteUrl: string | null;
  techTags: string[];
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
