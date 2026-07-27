/**
 * @file 个人资料服务 — 兼容层 re-export
 *
 * 原 src/server/profile.ts 已迁移到 src/modules/user/server/profile.ts。
 * 本文件保持向后兼容。
 */
export {
  getProfile,
  updateProfile,
  setPresetAvatar,
  saveUploadedAvatar,
  readUploadedAvatar,
  type ProfileUpdate,
  type ActivityParticipation,
  AVATAR_LIMITS,
} from '@/modules/user/server';