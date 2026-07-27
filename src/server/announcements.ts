/**
 * @file 公告模块 — 兼容层 re-export
 *
 * 代码已迁移至 src/modules/announcement/。
 * 此文件保持向后兼容，所有现有 import 路径继续工作。
 *
 * TODO(phase4): 迁移所有调用方到 @/modules/announcement/ 后删除此文件。
 */
export {
  getActiveAnnouncements,
  listAllAnnouncements,
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  toggleAnnouncementActive,
  type AnnouncementLevel,
  type Announcement,
  type AnnouncementInput,
  type PaginatedAnnouncements,
} from '@/modules/announcement/server';