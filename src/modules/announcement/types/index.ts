/**
 * @file 公告模块 — 共享类型
 */

export type AnnouncementLevel = 'info' | 'warning' | 'success' | 'error';

export interface Announcement {
  id: string;
  title: string;
  content: string | null;
  level: AnnouncementLevel;
  isActive: boolean;
  isDismissible: boolean;
  priority: number;
  expiresAt: string | null;
  targetRoles: string[] | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnnouncementInput {
  title: string;
  content?: string;
  level?: AnnouncementLevel;
  isDismissible?: boolean;
  priority?: number;
  expiresAt?: string | null;
  targetRoles?: string[] | null;
}

export interface PaginatedAnnouncements {
  items: Announcement[];
  total: number;
}