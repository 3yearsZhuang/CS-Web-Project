/**
 * @file 活动共享类型 — 从后端 CRUD 定义派生
 *
 * 设计原则：
 *   - 所有基础类型从 server/events/crud.ts 派生
 *   - 避免前后端各维护一份 EventItem 定义
 *   - 前端列表页可选择性使用 Partial 或 Pick 限制可见字段
 */

export type {
  EventStatus,
  EventItem,
  EventRow,
  RegistrationField,
} from '@/server/events/crud';
