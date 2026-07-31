/**
 * @file src/shared/types/user-types.ts — 用户公开类型与转换函数
 *
 * User 接口是整个系统的核心类型，被 auth、user、admin 等模块共享。
 * 下沉到 shared/ 层以消除 modules/auth ↔ modules/user 的循环依赖。
 *
 * SafeUser / UserRow / toSafeUser 下沉自 modules/auth/types 与
 * modules/auth/server/identity，消除 admin/user 模块对 auth 模块的
 * 类型依赖（admin→auth、user→auth 的直接 import 已全部消除）。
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

/**
 * 公开用户对象（不含 password_hash）
 *
 * 已统一至 User 接口，此处仅保留别名以兼容现有引用。
 */
export type SafeUser = User;

/**
 * 数据库 users 行结构
 *
 * 下沉自 modules/auth/types — 多模块（admin/user/auth）均需读取 users 表行
 * 并通过 toSafeUser 转换为 SafeUser，统一类型定义避免重复。
 */
export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  avatar_type: string | null;
  github_url: string | null;
  website_url: string | null;
  tech_tags: string | null;
  role: string;
  is_active: number;
  created_at: string;
  updated_at: string;
}

/**
 * 将数据库行转换为安全用户对象（剔除 password_hash）
 *
 * 下沉自 modules/auth/server/identity — admin/users、user/profile、auth/oauth
 * 等多处调用，下沉后消除 admin/user 模块对 auth/server 的直接依赖。
 */
export function toSafeUser(row: UserRow): SafeUser {
  let techTags: string[] = [];
  if (typeof row.tech_tags === 'string' && row.tech_tags) {
    try {
      techTags = JSON.parse(row.tech_tags);
    } catch { /* 忽略解析错误，返回空数组 */ }
  }

  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name ?? null,
    bio: row.bio ?? null,
    avatarUrl: row.avatar_url ?? null,
    avatarType: row.avatar_type ?? 'initial',
    githubUrl: row.github_url ?? null,
    websiteUrl: row.website_url ?? null,
    techTags,
    role: (row.role === 'admin' || row.role === 'root' ? row.role : 'user') as UserRole,
    isActive: row.is_active !== 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
