# 公告模块

## 职责
全站公告 CRUD，按角色定向展示，激活/过期管理

## 数据表
- announcements

## 公开 API
- getActiveAnnouncements()
- listAllAnnouncements()
- getAnnouncementById()
- createAnnouncement()
- updateAnnouncement()
- deleteAnnouncement()
- toggleAnnouncementActive()
- Announcement、AnnouncementInput、AnnouncementLevel 类型

## 事件
- emit: 无
- subscribe: 无

## 依赖
- shared/db.ts — 数据库