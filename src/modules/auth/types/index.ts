/**
 * @file 认证模块 — 共享类型
 */

/** 用户角色 */
export type UserRole = 'user' | 'admin' | 'root';

/** 所有管理员角色（含细粒度角色） */
export type AdminRole = 'admin' | 'root' | 'content_moderator' | 'exam_admin' | 'task_publisher';

/** 公开用户对象（不含 password_hash） */
export interface SafeUser {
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

/** 数据库 users 行结构 */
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

/** 登录历史记录 */
export interface LoginHistoryEntry {
  id: string;
  userId: string;
  ip: string | null;
  userAgent: string | null;
  success: boolean;
  createdAt: string;
}

/** 判断角色是否为管理员或管理员等价角色 */
export function isAdminRole(role: string): boolean {
  return role === 'admin' || role === 'root' || role === 'content_moderator' || role === 'exam_admin' || role === 'task_publisher';
}

/** 判断角色是否具有指定模块的管理权限 */
export function hasModulePermission(role: string, module: 'content' | 'exam' | 'task'): boolean {
  if (role === 'admin' || role === 'root') return true;
  if (module === 'content' && role === 'content_moderator') return true;
  if (module === 'exam' && role === 'exam_admin') return true;
  if (module === 'task' && role === 'task_publisher') return true;
  return false;
}
