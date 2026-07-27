# 通知模块

## 职责
站内通知创建、查询、标记已读；支持系统通知、管理员通知和活动通知三种类型

## 数据表
- notifications

## 公开 API
- createNotification()
- createNotificationForAll()
- listNotifications()
- markAsRead()
- markAllAsRead()
- getUnreadCount()
- notifyWelcome()
- notifyEventRegistered()
- notifyEventCancelled()
- notifyNewEventForAll()
- listRecentBroadcasts()
- Notification、NotificationType、PaginatedNotifications、BroadcastRecord 类型

## 事件
- emit: 无
- subscribe: 无

## 依赖
- shared/db.ts — 数据库
- lib/shared/pagination.ts — 分页工具
