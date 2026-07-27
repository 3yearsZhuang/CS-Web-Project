/**
 * @file 成员名录模块 — 兼容层 re-export
 *
 * 代码已迁移至 src/modules/members/。
 * TODO(phase4): 迁移所有调用方后删除此文件。
 */
export {
  listMembers,
  listAllTechTags,
  type MemberItem,
} from '@/modules/members/server';