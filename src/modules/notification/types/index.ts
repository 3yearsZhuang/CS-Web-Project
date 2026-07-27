/**
 * @file 通知模块 — 共享类型
 */

export type NotificationType = 'system' | 'admin' | 'activity';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  content: string | null;
  isRead: boolean;
  senderId: string | null;
  createdAt: string;
}

export interface PaginatedNotifications {
  notifications: Notification[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface BroadcastRecord {
  title: string;
  content: string | null;
  type: NotificationType;
  createdAt: string;
  recipientCount: number;
}