/**
 * @file 统一输入验证 Schema 定义
 *
 * 使用 zod 对所有 API 入参进行结构化校验，替代分散在各路由中的手动词 typeof/if-else 验证。
 * Schema 按业务领域分组，可被路由层和服务层复用。
 */
import { z } from 'zod';
import {
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_COMPLEXITY,
} from '@/shared/config/auth-constants';

// ---------------------------------------------------------------------------
// 基础类型
// ---------------------------------------------------------------------------

/** 邮箱 schema — 非空 + 格式校验 */
export const emailSchema = z
  .string()
  .trim()
  .min(1, '邮箱不能为空')
  .email('邮箱格式不正确');

/**
 * 密码 schema — 长度边界 + 复杂度校验
 *
 * 复杂度规则由 PASSWORD_COMPLEXITY 配置驱动，默认要求大小写 + 数字 + 特殊字符。
 * 常见弱密码（如 12345678、password）也会被拒绝。
 */
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `密码最少 ${PASSWORD_MIN_LENGTH} 个字符`)
  .max(PASSWORD_MAX_LENGTH, `密码最多 ${PASSWORD_MAX_LENGTH} 个字符`)
  .refine((pwd) => !PASSWORD_COMPLEXITY.requireUpper || /[A-Z]/.test(pwd), '密码必须包含至少 1 个大写字母')
  .refine((pwd) => !PASSWORD_COMPLEXITY.requireLower || /[a-z]/.test(pwd), '密码必须包含至少 1 个小写字母')
  .refine((pwd) => !PASSWORD_COMPLEXITY.requireDigit || /\d/.test(pwd), '密码必须包含至少 1 个数字')
  .refine((pwd) => !PASSWORD_COMPLEXITY.requireSymbol || /[^a-zA-Z\d]/.test(pwd), '密码必须包含至少 1 个特殊字符')
  .refine((pwd) => !COMMON_WEAK_PASSWORDS.has(pwd.toLowerCase()), '该密码过于常见，请更换');

/** 常见弱密码黑名单（小写匹配，含符号变体） */
const COMMON_WEAK_PASSWORDS = new Set([
  'password1!', 'password123!', 'passw0rd1!',
  '12345678!', '123456789!', '1234567890!',
  'qwerty123!', 'qwerty1!',
  'abc12345!', 'abcdefgh1!',
  'iloveyou1!', 'letmein1!',
  'admin123!', 'welcome1!',
  'monkey123!', 'dragon123!',
  'fztbu_cs!', 'fztbucs1!',
]);

/** 验证码 schema — 6 位数字 */
export const verificationCodeSchema = z
  .string()
  .regex(/^\d{6}$/, '验证码必须是 6 位数字');

// ---------------------------------------------------------------------------
// 认证相关
// ---------------------------------------------------------------------------

/** 登录请求 schema */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, '密码不能为空'),
});

/** 注册请求 schema */
export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  verificationCode: verificationCodeSchema,
});

/** 发送验证码请求 schema */
export const sendCodeSchema = z.object({
  email: emailSchema,
});

/** 忘记密码请求 schema */
export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

/** 修改密码请求 schema */
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, '当前密码不能为空'),
  newPassword: passwordSchema,
});

// ---------------------------------------------------------------------------
// 用户资料
// ---------------------------------------------------------------------------

/** 更新个人资料请求 schema */
export const updateProfileSchema = z.object({
  displayName: z.string().max(50, '显示名最多 50 个字符').optional(),
  bio: z.string().max(500, '简介最多 500 个字符').optional(),
  avatarUrl: z.string().url('头像 URL 格式不正确').optional(),
  avatarType: z.enum(['initial', 'upload', 'github']).optional(),
  githubUrl: z.string().url('GitHub URL 格式不正确').optional().or(z.literal('')),
  websiteUrl: z.string().url('个人网站 URL 格式不正确').optional().or(z.literal('')),
  techTags: z.array(z.string()).max(10, '技术标签最多 10 个').optional(),
});

// ---------------------------------------------------------------------------
// 论坛
// ---------------------------------------------------------------------------

/** 创建主题请求 schema */
export const createTopicSchema = z.object({
  categoryId: z.string().min(1, '版块不能为空'),
  title: z.string().min(1, '标题不能为空').max(200, '标题最多 200 个字符'),
  contentMarkdown: z.string().min(1, '内容不能为空').max(50000, '内容最多 50000 个字符'),
  tags: z.array(z.string()).max(5, '标签最多 5 个').optional(),
});

/** 更新主题请求 schema */
export const updateTopicSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  contentMarkdown: z.string().min(1).max(50000).optional(),
  categoryId: z.string().min(1).optional(),
  tags: z.array(z.string()).max(5).optional(),
});

/** 创建回复请求 schema */
export const createReplySchema = z.object({
  topicId: z.string().min(1, '主题 ID 不能为空'),
  contentMarkdown: z.string().min(1, '内容不能为空').max(10000, '内容最多 10000 个字符'),
  parentReplyId: z.string().optional(),
});

/** 点赞请求 schema */
export const likeSchema = z.object({
  targetType: z.enum(['topic', 'reply'], { message: '目标类型必须是 topic 或 reply' }),
  targetId: z.string().min(1, '目标 ID 不能为空'),
});

/** 收藏请求 schema */
export const favoriteSchema = z.object({
  topicId: z.string().min(1, '主题 ID 不能为空'),
  action: z.enum(['add', 'remove'], { message: '操作必须是 add 或 remove' }),
});

/** 论坛搜索请求 schema */
export const forumSearchSchema = z.object({
  q: z.string().min(1, '搜索关键词不能为空').max(100),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

// ---------------------------------------------------------------------------
// 活动
// ---------------------------------------------------------------------------

/** 创建活动请求 schema */
export const createEventSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(200),
  description: z.string().max(10000).nullable().optional(),
  contentMarkdown: z.string().max(50000).nullable().optional(),
  month: z.string().min(1).max(8).nullable().optional(),
  date: z.string().min(1).max(32).nullable().optional(),
  year: z.string().min(1).max(8).nullable().optional(),
  status: z.enum(['upcoming', 'ongoing', 'ended']).nullable().optional(),
  topics: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  capacity: z.coerce.number().int().min(0).optional(),
  registrationFields: z.array(z.object({
    key: z.string(),
    label: z.string(),
    required: z.boolean().optional(),
  })).optional(),
});

/** 更新活动请求 schema */
export const updateEventSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(10000).nullable().optional(),
  contentMarkdown: z.string().max(50000).nullable().optional(),
  month: z.string().min(1).max(8).nullable().optional(),
  date: z.string().min(1).max(32).nullable().optional(),
  year: z.string().min(1).max(8).nullable().optional(),
  status: z.enum(['upcoming', 'ongoing', 'ended']).nullable().optional(),
  topics: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  capacity: z.coerce.number().int().min(0).optional(),
  registrationFields: z.array(z.object({
    key: z.string(),
    label: z.string(),
    required: z.boolean().optional(),
  })).optional(),
});

/** 管理报名请求 schema */
export const manageRegistrationSchema = z.object({
  userId: z.string().min(1),
});

/** 更新报名状态请求 schema */
export const updateRegistrationSchema = z.object({
  registrationId: z.string().min(1),
  status: z.enum(['registered', 'cancelled', 'waitlisted']),
});

// ---------------------------------------------------------------------------
// 管理
// ---------------------------------------------------------------------------

/** 置顶主题请求 schema */
export const pinTopicSchema = z.object({
  pinned: z.boolean(),
});

/** 加精主题请求 schema */
export const featureTopicSchema = z.object({
  featured: z.boolean(),
});

export const resetPasswordSchema = z.object({
  password: passwordSchema,
  password_confirmation: z.string().optional(),
});

export const adminActionLogQuerySchema = z.object({
  before: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const hideTopicSchema = z.object({
  reason: z.string().max(500).optional(),
});

export const batchEventSchema = z.object({
  eventIds: z.array(z.string().min(1)).min(1, '至少选择一个活动'),
  status: z.enum(['upcoming', 'ongoing', 'ended']),
});

export const createCategorySchema = z.object({
  slug: z.string().min(1, '标识不能为空').max(50).regex(/^[a-z0-9-]+$/, '标识只能包含小写字母、数字和连字符'),
  name: z.string().min(1, '名称不能为空').max(50),
  description: z.string().max(500).optional(),
  icon: z.string().max(50).optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export const updateCategorySchema = z.object({
  slug: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/).optional(),
  name: z.string().min(1).max(50).optional(),
  description: z.string().max(500).optional(),
  icon: z.string().max(50).optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export const adminUpdateUserSchema = z.object({
  role: z.enum(['user', 'admin']).optional(),
  isActive: z.boolean().optional(),
  techTags: z.array(z.string()).max(10).optional(),
});

export const broadcastNotificationSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(200),
  content: z.string().min(1, '内容不能为空').max(5000),
  type: z.enum(['system', 'admin', 'activity']),
  targetUserId: z.string().optional(),
});

export const eventRegistrationSchema = z.object({
  formData: z.record(z.string(), z.string()).optional(),
});

export const approveRejectResetSchema = z.object({
  note: z.string().max(500).optional(),
});

export const deleteActionLogSchema = z.object({
  before: z.string().min(1, '时间参数不能为空'),
});

export const presetAvatarSchema = z.object({
  presetId: z.coerce.number().int().min(0),
});

// ---------------------------------------------------------------------------
// 考试
// ---------------------------------------------------------------------------

export const createExamSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(200),
  description: z.string().max(2000).optional(),
  startTime: z.string().min(1, '开始时间不能为空'),
  endTime: z.string().min(1, '结束时间不能为空'),
  durationMinutes: z.coerce.number().int().min(1, '考试时长至少 1 分钟').max(1440, '考试时长最多 1440 分钟'),
  techTags: z.array(z.string()).max(10).optional(),
});

export const updateExamSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  durationMinutes: z.coerce.number().int().min(1).max(1440).optional(),
  techTags: z.array(z.string()).max(10).optional(),
  status: z.enum(['draft', 'published', 'started', 'ended']).optional(),
});

export const addQuestionSchema = z.object({
  type: z.enum(['single_choice', 'coding']),
  title: z.string().min(1, '标题不能为空').max(500),
  contentMarkdown: z.string().max(10000).nullable().optional(),
  score: z.coerce.number().int().min(1).max(100).optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  options: z.array(z.object({
    label: z.string().min(1, '选项标签不能为空').max(10),
    content: z.string().min(1, '选项内容不能为空').max(2000),
    isCorrect: z.boolean().optional(),
    sortOrder: z.coerce.number().int().min(0).optional(),
  })).optional(),
});

export const updateQuestionSchema = z.object({
  type: z.enum(['single_choice', 'coding']).optional(),
  title: z.string().min(1).max(500).optional(),
  contentMarkdown: z.string().max(10000).nullable().optional(),
  score: z.coerce.number().int().min(1).max(100).optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  options: z.array(z.object({
    label: z.string().min(1).max(10),
    content: z.string().min(1).max(2000),
    isCorrect: z.boolean().optional(),
    sortOrder: z.coerce.number().int().min(0).optional(),
  })).optional(),
});

export const submitAnswerSchema = z.object({
  questionId: z.string().min(1, '题目 ID 不能为空'),
  answer: z.string().min(1, '答案不能为空'),
});

// ---------------------------------------------------------------------------
// 全站公告
// ---------------------------------------------------------------------------

/**
 * 公告过期时间 schema — 可空、可选，但非空时必须是可解析的日期字符串
 *
 * R17 修复：原先仅 z.string() 接受任意字符串，导致自由格式日期与
 * datetime('now') 比较时产生同类缺陷。此处强制校验可解析性，
 * 配合 server 层 datetime(expires_at) 归一化双保险。
 */
const announcementExpiresAtSchema = z
  .string()
  .nullable()
  .optional()
  .refine(
    (val) => val === null || val === undefined || val === '' || !Number.isNaN(new Date(val).getTime()),
    '过期时间格式不正确，请提供有效的日期时间',
  );

export const createAnnouncementSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(200),
  content: z.string().max(5000).optional(),
  level: z.enum(['info', 'warning', 'success', 'error']).optional(),
  isDismissible: z.boolean().optional(),
  priority: z.coerce.number().int().min(0).max(100).optional(),
  expiresAt: announcementExpiresAtSchema,
  targetRoles: z.array(z.string()).nullable().optional(),
});

export const updateAnnouncementSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  content: z.string().max(5000).optional(),
  level: z.enum(['info', 'warning', 'success', 'error']).optional(),
  isActive: z.boolean().optional(),
  isDismissible: z.boolean().optional(),
  priority: z.coerce.number().int().min(0).max(100).optional(),
  expiresAt: announcementExpiresAtSchema,
  targetRoles: z.array(z.string()).nullable().optional(),
});

// ---------------------------------------------------------------------------
// 学习资源站
// ---------------------------------------------------------------------------

export const createResourceSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(200),
  url: z.string().min(1, '链接不能为空').url('链接格式不正确').max(2000),
  description: z.string().max(5000).optional(),
  resourceType: z.enum(['article', 'video', 'course', 'tool', 'book', 'other']).optional(),
  techTags: z.array(z.string()).max(10).optional(),
  fileUrl: z.string().max(500).optional(),
});

export const updateResourceSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  url: z.string().url('链接格式不正确').max(2000).optional(),
  description: z.string().max(5000).optional(),
  resourceType: z.enum(['article', 'video', 'course', 'tool', 'book', 'other']).optional(),
  techTags: z.array(z.string()).max(10).optional(),
});

export const reviewResourceSchema = z.object({
  status: z.enum(['published', 'hidden']),
  note: z.string().max(500).optional(),
});

export const resourceQuerySchema = z.object({
  resourceType: z.string().optional(),
  techTag: z.string().optional(),
  status: z.enum(['draft', 'published', 'hidden']).optional(),
  sort: z.enum(['latest', 'popular']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

// ---------------------------------------------------------------------------
// 工具函数
// ---------------------------------------------------------------------------

/**
 * 将 zod 校验错误扁平化为前端友好的消息字符串。
 * 用于 API 响应中的 error 字段。
 */
export function formatZodError(error: z.ZodError): string {
  return error.issues
    .map((e) => e.message)
    .join('; ');
}

export type { z };
