/**
 * @file 权限点定义与角色元数据（聚合 re-export）
 *
 * 原先集中定义的权限点与内置角色已按职责拆分为独立模块，此文件仅作聚合 re-export，
 * 保持 `@/shared/security/permissions` 导入路径向后兼容。
 *
 *   - permission-points  权限点接口、PERMISSION_MODULES、ALL_PERMISSIONS 等
 *   - builtin-roles      RoleDefinition 接口、BUILTIN_ROLES 及角色判断函数
 *
 * 设计原则：
 *   - 权限点采用三段式 `module.resource.action`（如 `forum.topic.hide`）
 *   - 权限点本身为代码常量，不进 DB（与应用逻辑强绑定）
 *   - 角色元数据与角色→权限映射存 DB（roles / role_permissions 表）
 *   - root 角色永远拥有所有权限（硬编码，不查 DB）；user 角色永远无管理权限
 *   - root_only 权限（如 user.delete / audit.view / role.manage）不存 DB，仅 root 可用
 *
 * 运行时边界：client + server（纯常量与类型定义，不依赖 Node API）
 */

export {
  PERMISSION_MODULES,
  ALL_PERMISSIONS,
  ALL_PERMISSION_KEYS,
  ROOT_ONLY_PERMISSIONS,
  isRootOnlyPermission,
  isValidPermissionKey,
} from './permission-points';
export type { PermissionPoint, PermissionModule } from './permission-points';

export {
  BUILTIN_ROLES,
  BUILTIN_ROLE_KEYS,
  isBuiltinRole,
  PROTECTED_ROLE_KEYS,
  isProtectedRole,
  BUILTIN_ADMIN_ROLE_KEYS,
} from './builtin-roles';
export type { RoleDefinition } from './builtin-roles';
