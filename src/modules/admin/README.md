# 管理员模块

## 职责
管理员身份校验守卫、用户管理、密码重置、审计日志

## 数据表
- users
- sessions
- admin_actions

## 公开 API
- require.ts — requireAdmin(), requireRoot(), requirePasswordConfirmation()
- users.ts — listUsers(), getUserById(), updateUserByAdmin(), setUserActiveByAdmin(), deleteUserByAdmin()
- password-reset.ts — resetUserPasswordDefault(), resetUserPasswordCustom()
- audit.ts — logAdminAction(), listAdminActions(), deleteAdminAction(), deleteAdminActionsBefore()

## 类型
- AdminUserUpdate, ListUsersParams, UserListResult, AdminAction, AuditContext

## 事件
- emit: 无
- subscribe: 无

## 依赖
- @/shared/db — 数据库
- @/modules/auth/server/identity — toSafeUser, SafeUser, UserRow, isAdminRole
- @/shared/role-types — UserRole
- @/modules/auth/types/constants — PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH
- @/modules/user/types — validateProfileFields
- @/lib/shared/pagination — computePagination, computeTotalPages
- @/lib/shared/tech-tags — validateTechTags
- @/lib/security — getCookieValue