# 成员名录模块

## 职责
活跃成员列表查询，按技术标签筛选，标签聚合

## 数据表
- users（只读）

## 公开 API
- listMembers()
- listAllTechTags()
- MemberItem 类型

## 事件
- emit: 无
- subscribe: 无

## 依赖
- shared/db.ts — 数据库