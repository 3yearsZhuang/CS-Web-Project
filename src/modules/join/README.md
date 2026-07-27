# 入社申请模块

## 职责
入社申请提交（公开，无需登录）、审批（管理员）、状态管理

## 数据表
- join_applications

## 公开 API
- submitJoinApplication()
- listJoinApplications()
- reviewJoinApplication()
- JoinApplication、JoinApplicationInput、JoinApplicationStatus 类型

## 事件
- emit: 无
- subscribe: 无

## 依赖
- shared/db.ts — 数据库
- modules/admin/server — logAdminAction（审计日志）