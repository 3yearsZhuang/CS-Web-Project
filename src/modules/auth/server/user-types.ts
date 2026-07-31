/**
 * @file 用户类型与角色判定 — 模块内 re-export 层
 *
 * 拆分自 identity.ts。SafeUser / UserRow / toSafeUser / isAdminRole 已下沉至
 * @/shared/types，本文件 re-export 保持模块内 './user-types' 引用便利，
 * 并承载 auth/server barrel 的向后兼容。
 *
 * 不可在此引入 auth 模块其他 server-only 文件，避免循环依赖。
 */

export {
  type SafeUser,
  type UserRow,
  toSafeUser,
  isAdminRole,
} from '@/shared/types';
