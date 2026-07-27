/**
 * @file 通知模块 — 兼容层 re-export
 *
 * 代码已迁移至 src/modules/notification/。
 * 此文件保持向后兼容，所有现有 import 路径继续工作。
 *
 * TODO(phase4): 迁移所有调用方到 @/modules/notification/ 后删除此文件。
 */
export {
  createNotification,
  createNotificationForAll,
  listNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  notifyWelcome,
  notifyEventRegistered,
  notifyEventCancelled,
  notifyNewEventForAll,
  listRecentBroadcasts,
  type NotificationType,
  type Notification,
  type PaginatedNotifications,
  type BroadcastRecord,
} from '@/modules/notification/server';