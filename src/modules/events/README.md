# 活动模块

## 职责
活动 CRUD，报名管理，自动归档，签到管理

## 数据表
- events
- event_registrations
- event_checkins

## 公开 API
- listEvents()
- getEventById()
- createEvent()
- updateEvent()
- deleteEvent()
- getRegisteredCount()
- batchUpdateEvents()
- registerEvent()
- cancelEventRegistration()
- getUserRegistration()
- getEventRegistrations()
- getUserRegisteredEvents()
- adminAddRegistration()
- adminUpdateRegistrationStatus()
- getEventRegistrationStats()
- autoArchivePastEvents()
- generateCheckinCodes()
- getEventCheckins()
- checkinByCode()
- getCheckinStats()
- toEventItem()
- toEventRegistration()
- validateInput()
- LIMITS
- EventStatus、EventItem、EventInput、RegistrationField、EventRegistration、EventCheckin 等类型

## 事件
- emit: 无
- subscribe: 无

## 依赖
- server/db.ts — 数据库
- server/admin.ts — 审计日志
- server/notifications.ts — 新活动通知
- lib/shared/pagination.ts — 分页工具