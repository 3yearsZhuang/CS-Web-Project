/**
 * @file 入社申请模块 — 兼容层 re-export
 *
 * 代码已迁移至 src/modules/join/。
 * TODO(phase4): 迁移所有调用方后删除此文件。
 */
export {
  submitJoinApplication,
  listJoinApplications,
  reviewJoinApplication,
  type JoinApplicationStatus,
  type JoinApplication,
  type JoinApplicationInput,
} from '@/modules/join/server';