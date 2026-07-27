/**
 * @file 权限点定义与角色元数据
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

/**
 * 权限点定义
 */
export interface PermissionPoint {
  /** 权限点 key，三段式 `module.resource.action` */
  key: string;
  /** 中文标签 */
  label: string;
  /** 权限说明 */
  description: string;
  /** 是否仅 root 拥有（true 时不存 DB，硬编码在 hasPermission 中） */
  rootOnly?: boolean;
}

/**
 * 权限模块分组（用于 UI 展示）
 */
export interface PermissionModule {
  /** 模块 key */
  key: string;
  /** 模块中文标签 */
  label: string;
  /** 模块下的权限点 */
  permissions: PermissionPoint[];
}

/**
 * 系统内置角色定义
 *
 * - isSystem: true 表示系统内置，不可删除
 * - isProtected: true 表示权限不可修改（root 永远全权限，user 永远无管理权限）
 * - defaultPermissions: 该角色的默认权限点 key 列表（首次迁移时写入 DB）
 */
export interface RoleDefinition {
  /** 角色 key（对应 users.role 字段值） */
  key: string;
  /** 中文标签 */
  label: string;
  /** 角色描述 */
  description: string;
  /** 是否系统内置（不可删除） */
  isSystem: boolean;
  /** 是否受保护（权限不可修改） */
  isProtected: boolean;
  /** 排序权重（数字越小越靠前） */
  sortOrder: number;
  /** 默认权限点 key 列表 */
  defaultPermissions: string[];
}

/* ============= 权限模块与权限点 ============= */

export const PERMISSION_MODULES: PermissionModule[] = [
  {
    key: 'forum',
    label: '论坛管理',
    permissions: [
      { key: 'forum.topic.update', label: '编辑任意主题', description: '修改其他用户发布的主题内容' },
      { key: 'forum.topic.delete', label: '硬删除主题', description: '永久删除主题（不可恢复）' },
      { key: 'forum.topic.hide', label: '隐藏主题', description: '将主题标记为隐藏，前台不展示' },
      { key: 'forum.topic.restore', label: '恢复主题', description: '取消隐藏状态' },
      { key: 'forum.topic.pin', label: '置顶主题', description: '切换主题置顶状态' },
      { key: 'forum.topic.feature', label: '加精主题', description: '切换主题精华状态' },
      { key: 'forum.reply.update', label: '编辑任意回复', description: '修改其他用户的回复内容' },
      { key: 'forum.reply.delete', label: '硬删除回复', description: '永久删除回复' },
      { key: 'forum.reply.hide', label: '隐藏回复', description: '将回复标记为隐藏' },
      { key: 'forum.reply.restore', label: '恢复回复', description: '取消回复隐藏状态' },
      { key: 'forum.category.create', label: '创建版块', description: '新增论坛分类' },
      { key: 'forum.category.update', label: '编辑版块', description: '修改分类名称、描述、排序' },
      { key: 'forum.category.delete', label: '删除版块', description: '删除论坛分类' },
    ],
  },
  {
    key: 'exam',
    label: '考试管理',
    permissions: [
      { key: 'exam.create', label: '创建考试', description: '新建考试场次' },
      { key: 'exam.update', label: '编辑考试', description: '修改考试信息' },
      { key: 'exam.delete', label: '删除考试', description: '永久删除考试' },
      { key: 'exam.publish', label: '发布考试', description: '将考试状态改为进行中' },
      { key: 'exam.end', label: '结束考试', description: '结束考试并锁定答案' },
      { key: 'exam.question.create', label: '创建题目', description: '新增考试题目' },
      { key: 'exam.question.update', label: '编辑题目', description: '修改题目内容' },
      { key: 'exam.question.delete', label: '删除题目', description: '永久删除题目' },
      { key: 'exam.ranking.view', label: '查看排名', description: '查看考试排名与成绩' },
    ],
  },
  {
    key: 'task',
    label: '任务管理',
    permissions: [
      { key: 'task.create', label: '创建任务', description: '新建任务' },
      { key: 'task.update', label: '编辑任务', description: '修改任务内容' },
      { key: 'task.delete', label: '删除任务', description: '永久删除任务' },
      { key: 'task.publish', label: '发布任务', description: '将任务状态改为进行中' },
      { key: 'task.close', label: '关闭任务', description: '结束任务并锁定认领' },
      { key: 'task.claim.review', label: '审核认领', description: '通过或拒绝用户的任务认领申请' },
    ],
  },
  {
    key: 'event',
    label: '活动管理',
    permissions: [
      { key: 'event.create', label: '创建活动', description: '新增活动' },
      { key: 'event.update', label: '编辑活动', description: '修改活动信息' },
      { key: 'event.delete', label: '删除活动', description: '永久删除活动' },
      { key: 'event.batch_update', label: '批量更新', description: '批量修改活动状态' },
      { key: 'event.registration.manage', label: '报名管理', description: '管理员代报名、修改报名状态' },
      { key: 'event.checkin.generate', label: '生成签到码', description: '为活动生成签到码' },
      { key: 'event.checkin.verify', label: '现场签到', description: '核销签到码完成签到' },
    ],
  },
  {
    key: 'blog',
    label: '博客管理',
    permissions: [
      { key: 'blog.post.update', label: '编辑任意文章', description: '修改其他用户的博客文章' },
      { key: 'blog.post.publish', label: '发布审核', description: '审核并发布待发布文章' },
      { key: 'blog.post.archive', label: '归档文章', description: '将文章标记为归档状态' },
      { key: 'blog.post.delete', label: '删除文章', description: '永久删除博客文章' },
    ],
  },
  {
    key: 'resource',
    label: '资源站管理',
    permissions: [
      { key: 'resource.review', label: '资源审核', description: '审核用户上传的资源' },
    ],
  },
  {
    key: 'notification',
    label: '通知与公告',
    permissions: [
      { key: 'notification.broadcast', label: '群发通知', description: '向全体用户或指定角色发送站内通知' },
      { key: 'announcement.create', label: '创建公告', description: '新增系统公告' },
      { key: 'announcement.update', label: '编辑公告', description: '修改已有公告' },
      { key: 'announcement.delete', label: '删除公告', description: '永久删除公告' },
    ],
  },
  {
    key: 'join',
    label: '入社审批',
    permissions: [
      { key: 'join.review', label: '审批入社申请', description: '通过或拒绝入社申请' },
    ],
  },
  {
    key: 'password_reset',
    label: '密码重置审批',
    permissions: [
      { key: 'password_reset.list', label: '查看申请列表', description: '查看忘记密码重置申请' },
      { key: 'password_reset.approve', label: '批准重置', description: '批准密码重置申请' },
      { key: 'password_reset.reject', label: '拒绝重置', description: '拒绝密码重置申请' },
    ],
  },
  {
    key: 'user',
    label: '用户管理',
    permissions: [
      { key: 'user.list', label: '查看用户列表', description: '查看全体用户列表' },
      { key: 'user.view', label: '查看用户详情', description: '查看单个用户详细信息' },
      { key: 'user.disable', label: '禁用用户', description: '禁用普通用户账号' },
      { key: 'user.enable', label: '启用用户', description: '启用被禁用的账号' },
      { key: 'user.reset_password_default', label: '默认重置密码', description: '将用户密码重置为默认密码' },
      { key: 'user.update', label: '编辑用户资料', description: '修改用户资料、角色、标签', rootOnly: true },
      { key: 'user.delete', label: '硬删除用户', description: '永久删除用户账号', rootOnly: true },
      { key: 'user.reset_password_custom', label: '自定义重置密码', description: '将用户密码重置为自定义值', rootOnly: true },
    ],
  },
  {
    key: 'audit',
    label: '日志管理',
    permissions: [
      { key: 'audit.view', label: '查看审计日志', description: '查询管理员操作审计记录', rootOnly: true },
      { key: 'audit.delete', label: '删除审计日志', description: '删除单条或批量清理过期审计日志', rootOnly: true },
    ],
  },
  {
    key: 'role',
    label: '角色权限管理',
    permissions: [
      { key: 'role.manage', label: '管理角色权限', description: '访问 [ 00 ] 角色权限管理面板', rootOnly: true },
      { key: 'role.assign', label: '分配用户角色', description: '修改用户的角色字段', rootOnly: true },
    ],
  },
];

/**
 * 所有权限点（扁平化，便于查找）
 */
export const ALL_PERMISSIONS: PermissionPoint[] = PERMISSION_MODULES.flatMap(
  (m) => m.permissions,
);

/**
 * 所有权限点 key 集合（用于校验）
 */
export const ALL_PERMISSION_KEYS = new Set(ALL_PERMISSIONS.map((p) => p.key));

/**
 * root_only 权限 key 集合
 *
 * 这些权限不存 DB，仅 root 角色拥有；其他角色即使在 role_permissions 表中被授予也无效。
 */
export const ROOT_ONLY_PERMISSIONS = new Set(
  ALL_PERMISSIONS.filter((p) => p.rootOnly).map((p) => p.key),
);

/**
 * 判断权限点是否为 root 专属
 */
export function isRootOnlyPermission(key: string): boolean {
  return ROOT_ONLY_PERMISSIONS.has(key);
}

/**
 * 校验权限点 key 是否合法
 */
export function isValidPermissionKey(key: string): boolean {
  return ALL_PERMISSION_KEYS.has(key);
}

/* ============= 系统内置角色定义 ============= */

/**
 * 系统内置角色清单
 *
 * - root：超级管理员，永远拥有所有权限（含 root_only），权限不可修改
 * - admin：普通管理员，拥有除 root_only 外的全部权限
 * - content_moderator：内容管理员，仅论坛相关权限
 * - exam_admin：考试管理员，仅考试相关权限
 * - task_publisher：任务发布者，仅任务相关权限
 * - user：普通用户，无任何管理权限
 *
 * 这些定义在迁移 v2 中写入 DB 的 roles 表，作为初始数据。
 * 后续可在 [ 00 ] 面板创建自定义角色（非 system）。
 */
export const BUILTIN_ROLES: RoleDefinition[] = [
  {
    key: 'root',
    label: '超级管理员',
    description: '系统最高权限，拥有所有管理能力。账号唯一，仅通过 CLI 创建。',
    isSystem: true,
    isProtected: true,
    sortOrder: 0,
    defaultPermissions: [], // root 永远全权限，不需要存 DB
  },
  {
    key: 'admin',
    label: '管理员',
    description: '通用管理员，拥有除 root 专属外的全部管理权限。',
    isSystem: true,
    isProtected: false,
    sortOrder: 1,
    // 默认拥有所有非 root_only 权限
    defaultPermissions: ALL_PERMISSIONS.filter((p) => !p.rootOnly).map((p) => p.key),
  },
  {
    key: 'content_moderator',
    label: '内容管理员',
    description: '论坛模块专项管理员，仅可管理论坛主题、回复与版块。',
    isSystem: true,
    isProtected: false,
    sortOrder: 2,
    defaultPermissions: [
      'forum.topic.update',
      'forum.topic.delete',
      'forum.topic.hide',
      'forum.topic.restore',
      'forum.topic.pin',
      'forum.topic.feature',
      'forum.reply.update',
      'forum.reply.delete',
      'forum.reply.hide',
      'forum.reply.restore',
      'forum.category.create',
      'forum.category.update',
      'forum.category.delete',
    ],
  },
  {
    key: 'exam_admin',
    label: '考试管理员',
    description: '考试模块专项管理员，仅可管理考试与题目。',
    isSystem: true,
    isProtected: false,
    sortOrder: 3,
    defaultPermissions: [
      'exam.create',
      'exam.update',
      'exam.delete',
      'exam.publish',
      'exam.end',
      'exam.question.create',
      'exam.question.update',
      'exam.question.delete',
      'exam.ranking.view',
    ],
  },
  {
    key: 'task_publisher',
    label: '任务发布者',
    description: '任务模块专项管理员，仅可发布与审核任务认领。',
    isSystem: true,
    isProtected: false,
    sortOrder: 4,
    defaultPermissions: [
      'task.create',
      'task.update',
      'task.delete',
      'task.publish',
      'task.close',
      'task.claim.review',
    ],
  },
  {
    key: 'user',
    label: '普通用户',
    description: '站点普通用户，无任何管理权限。',
    isSystem: true,
    isProtected: true,
    sortOrder: 99,
    defaultPermissions: [],
  },
];

/**
 * 所有内置角色 key 集合
 */
export const BUILTIN_ROLE_KEYS = new Set(BUILTIN_ROLES.map((r) => r.key));

/**
 * 判断角色 key 是否为内置角色
 */
export function isBuiltinRole(key: string): boolean {
  return BUILTIN_ROLE_KEYS.has(key);
}

/**
 * 受保护角色（权限不可修改）：root 和 user
 */
export const PROTECTED_ROLE_KEYS = new Set(
  BUILTIN_ROLES.filter((r) => r.isProtected).map((r) => r.key),
);

/**
 * 判断角色是否受保护（权限不可修改）
 */
export function isProtectedRole(key: string): boolean {
  return PROTECTED_ROLE_KEYS.has(key);
}

/**
 * 内置管理员角色 key 集合（用于 isAdminRole 判断）
 *
 * 与 BUILTIN_ROLES 中 isSystem=true 且非 user 的角色一致。
 * 自定义角色不自动算作管理员，需通过角色配置中的权限点判断。
 */
export const BUILTIN_ADMIN_ROLE_KEYS = new Set(
  BUILTIN_ROLES.filter((r) => r.isSystem && r.key !== 'user').map((r) => r.key),
);
