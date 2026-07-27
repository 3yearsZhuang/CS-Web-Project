/**
 * @file 签到服务层 — 兼容层 re-export
 *
 * 代码已迁移至 src/modules/events/。
 * 此文件保持向后兼容，所有现有 import 路径继续工作。
 *
 * TODO(phase4): 迁移所有调用方到 @/modules/events/ 后删除此文件。
 */
export {
  type EventCheckin,
  type EventCheckinRow,
  type CheckinCode,
  generateCheckinCodes,
  getEventCheckins,
  checkinByCode,
  getCheckinStats,
} from '@/modules/events/server';