/**
 * @file 活动服务层 — 兼容层 re-export
 *
 * 代码已迁移至 src/modules/events/。
 * 此文件保持向后兼容，所有现有 import 路径继续工作。
 *
 * TODO(phase4): 迁移所有调用方到 @/modules/events/ 后删除此文件。
 */
export {
  type EventStatus,
  type EventRow,
  type RegistrationField,
  type EventItem,
  type EventInput,
  type RegistrationStatus,
  type EventRegistration,
  type EventRegistrationRow,
  type PaginatedEvents,
  type ListEventsFilters,
  LIMITS,
  toEventItem,
  toEventRegistration,
  validateInput,
  listEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  getRegisteredCount,
  batchUpdateEvents,
  getUserRegistration,
  getEventRegistrations,
  registerEvent,
  cancelEventRegistration,
  getUserRegisteredEvents,
  adminAddRegistration,
  adminUpdateRegistrationStatus,
  getEventRegistrationStats,
  autoArchivePastEvents,
} from '@/modules/events/server';