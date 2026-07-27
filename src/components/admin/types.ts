/**
 * @file 管理员面板共享类型与常量 — 从 src/app/admin/page.tsx 提取
 *
 * 设计原则：
 *   - 跨子面板共享的领域类型集中于此（SafeUser / AdminAction / EventItem 等）
 *   - 跨子面板共享的常量（PAGE_SIZE / LIMITS）集中于此
 *   - 面板内部专属类型（如 EditForm、各面板的 Modal 联合）保留在各自面板文件内
 */

import { USER_LIMITS } from '@/lib/shared/user-fields';
import { PASSWORD_MIN_LENGTH } from '@/lib/shared/auth-constants';
import type { EventItem, RegistrationField } from '@/lib/shared/event-types';

export type { EventItem };
export type RegistrationFieldDef = RegistrationField;

/* ============= 角色与用户 ============= */

export type UserRole = 'user' | 'admin' | 'root';

export interface SafeUser {
  id: string;
  email: string;
  displayName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  avatarType: string;
  githubUrl: string | null;
  websiteUrl: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserListResult {
  users: SafeUser[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/* ============= 密码重置申请 ============= */

/** 密码重置申请记录 */
export interface PasswordResetRequest {
  id: string;
  email: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_id: string | null;
  admin_note: string | null;
  created_at: string;
  resolved_at: string | null;
}

/* ============= 审计日志 ============= */

/** 审计日志项（与后端 AdminAction 一致） */
export interface AdminAction {
  id: string;
  adminId: string | null;
  adminEmail: string | null;
  adminDisplayName: string | null;
  action: string;
  targetUserId: string | null;
  targetEmail: string | null;
  targetDisplayName: string | null;
  details: string | null;
  createdAt: string;
}

/* ============= 活动 ============= */

/** 活动编辑表单 */
export interface EventForm {
  month: string;
  date: string;
  title: string;
  description: string;
  status: 'upcoming' | 'ongoing' | 'ended' | '';
  year: string;
  topicsStr: string;
  tagsStr: string;
  isPinned: boolean;
  capacity: number;
  contentMarkdown: string;
  registrationFields?: RegistrationFieldDef[];
}

/** 报名记录 */
export interface RegistrationRecord {
  id: string;
  userId: string;
  eventId: string;
  status: 'registered' | 'cancelled' | 'waitlisted';
  formData: Record<string, string> | null;
  registeredAt: string;
  cancelledAt: string | null;
  /** 报名者邮箱（JOIN 查询） */
  email?: string;
  /** 报名者显示名（JOIN 查询） */
  displayName?: string;
}

/** 年份分组 */
export interface YearGroup {
  year: string;
  events: EventItem[];
}

/* ============= 通知 ============= */

export type NotifType = 'system' | 'admin' | 'activity';

export interface NotifHistoryItem {
  title: string;
  content: string | null;
  type: NotifType;
  createdAt: string;
  recipientCount: number;
}

/* ============= 常量 ============= */

/** 表单字段长度限制（前后端共享 USER_LIMITS；密码长度沿用 auth-constants） */
export const LIMITS = {
  ...USER_LIMITS,
  PASSWORD_MIN: PASSWORD_MIN_LENGTH,
} as const;

/** 用户列表分页大小 */
export const PAGE_SIZE = 50;

/* ============= Tab 类型 ============= */

export type AdminTab =
  | 'roles'
  | 'users'
  | 'events'
  | 'notifications'
  | 'forum'
  | 'tools'
  | 'join'
  | 'logs';
