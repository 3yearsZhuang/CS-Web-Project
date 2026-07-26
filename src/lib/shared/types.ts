/**
 * @file 前端共享类型
 *
 * 与后端 SafeUser 对应的用户类型，供 Navbar、Profile、UserMenu 等组件使用。
 */

/** 用户角色 */
export type UserRole = 'user' | 'admin' | 'root' | 'content_moderator' | 'exam_admin' | 'task_publisher';

/** 用户信息（与后端 SafeUser 一致） */
export interface User {
  id: string;
  email: string;
  displayName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  avatarType: string; // 'initial' | 'preset' | 'uploaded'
  githubUrl: string | null;
  websiteUrl: string | null;
  techTags: string[];
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** 活动参与记录 */
export interface ActivityParticipation {
  id: string;
  activityTitle: string;
  activityDate: string;
  role: string | null;
  createdAt: string;
}
