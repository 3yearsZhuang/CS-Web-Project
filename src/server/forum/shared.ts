/**
 * @file 论坛服务层 — 共享基础
 *
 * 提供论坛模块的全部业务逻辑：版块、主题、回复、点赞、收藏、浏览计数、
 * @ 提及扫描、管理员审核。
 *
 * 架构对齐：
 *   - 沿用 TEXT PRIMARY KEY (UUID) + datetime('now') 约定
 *   - 反范式计数（topic_count / reply_count / like_count 等）在写操作事务内同步更新
 *   - 两层回复结构：parent_reply_id IS NULL 为主回复；非 NULL 必须指向主回复（应用层校验）
 *   - 状态机：published ⇄ hidden（管理员）；published → deleted（作者软删 / 管理员硬删，终态）
 *
 * 安全设计：
 *   - 公开读取（list/get）不要求登录；写操作由路由层 getSession 校验
 *   - 作者校验：编辑/删除前验证 author_id == 当前用户（或管理员）
 *   - 输入长度校验：title / content / slug 等
 *   - @ 提及扫描：单帖上限 10 个，超出截断
 *   - 浏览计数去重：登录用户按 user_id，匿名按 IP HMAC，24 小时窗口
 *   - IP HMAC 使用独立密钥（FORUM_IP_HASH_SECRET），与 session token 密钥隔离，
 *     单一密钥泄露不影响其他子系统
 *
 * 错误约定：所有校验失败抛 Error，name 字段为业务错误码：
 *   - 'VALIDATION_ERROR'    输入校验失败
 *   - 'NOT_FOUND'           资源不存在
 *   - 'NOT_OWNER'           无权操作（非作者且非管理员）
 *   - 'INVALID_PARENT'      楼中楼 parent_reply_id 不合法
 *   - 'SLUG_EXISTS'         版块 slug 已存在
 *   - 'STATUS_CONFLICT'     状态机转换不合法
 */
import crypto from 'node:crypto';
import { getDb } from '../db';
import { computePagination, computeTotalPages } from '@/lib/shared/pagination';

// ============= 类型定义 =============

/** 主题/回复状态 */
export type ForumStatus = 'published' | 'hidden' | 'deleted';

/** 点赞目标类型 */
export type LikeTargetType = 'topic' | 'reply';

/** @ 提及来源类型 */
export type MentionSourceType = 'topic' | 'reply';

/** 版块（公开对象） */
export interface ForumCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  sortOrder: number;
  topicCount: number;
  postCount: number;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/** 主题作者摘要（列表/详情均使用） */
export interface ForumAuthorSummary {
  id: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  avatarType: string;
}

/** 主题（公开对象） */
export interface ForumTopic {
  id: string;
  categoryId: string;
  authorId: string;
  title: string;
  contentMarkdown: string;
  status: ForumStatus;
  isPinned: boolean;
  isFeatured: boolean;
  viewCount: number;
  replyCount: number;
  likeCount: number;
  favoriteCount: number;
  lastReplyAt: string | null;
  lastReplyId: string | null;
  hiddenBy: string | null;
  hiddenAt: string | null;
  hiddenReason: string | null;
  author: ForumAuthorSummary | null;
  category: Pick<ForumCategory, 'id' | 'slug' | 'name'> | null;
  createdAt: string;
  updatedAt: string;
}

/** 主题详情（含当前用户的点赞/收藏状态） */
export interface ForumTopicDetail extends ForumTopic {
  isLikedByMe: boolean;
  isFavoritedByMe: boolean;
}

/** 回复（公开对象） */
export interface ForumReply {
  id: string;
  topicId: string;
  authorId: string;
  parentReplyId: string | null;
  contentMarkdown: string;
  status: ForumStatus;
  likeCount: number;
  replyCount: number; // 楼中楼数（仅主回复有意义）
  hiddenBy: string | null;
  hiddenAt: string | null;
  hiddenReason: string | null;
  author: ForumAuthorSummary | null;
  createdAt: string;
  updatedAt: string;
}

/** 回复详情（含当前用户的点赞状态） */
export interface ForumReplyDetail extends ForumReply {
  isLikedByMe: boolean;
  /**
   * 所属主题摘要 — 仅 listUserReplies 返回（用于个人主页展示回复所属主题）。
   * 其他端点（如主题详情下的回复列表）不返回此字段。
   */
  topic?: {
    id: string;
    title: string;
    category: { slug: string; name: string } | null;
  } | null;
}

// ============= 常量 =============

/** 字段长度限制（与 docs/forum-plan.md §6.2 一致） */
export const FORUM_LIMITS = {
  TITLE_MAX: 120,
  TOPIC_CONTENT_MAX: 20000,
  REPLY_CONTENT_MAX: 5000,
  CATEGORY_NAME_MAX: 32,
  CATEGORY_DESC_MAX: 200,
  CATEGORY_SLUG_MAX: 32,
  MENTIONS_MAX: 10,
  TOPICS_PAGE_SIZE: 50,
  REPLIES_PAGE_SIZE: 30,
} as const;

/** 版块 slug 正则：小写字母/数字/短横线，1-32 字符 */
export const SLUG_PATTERN = /^[a-z0-9-]{1,32}$/;

/** @ 提及正则：@后跟非空白字符，捕获用户名 */
export const MENTION_PATTERN = /@([^\s@<>]+)/g;

/** 浏览去重窗口：24 小时 */
export const VIEW_DEDUP_WINDOW_HOURS = 24;

// ============= 分页（re-export 便于 forum 模块统一引用） =============

export { computePagination, computeTotalPages };

/**
 * 浏览计数 IP HMAC 密钥
 *
 * 使用独立密钥而非复用 AUTH_SESSION_SECRET：
 *   - 密钥隔离：单一密钥泄露不影响其他子系统
 *   - 可独立轮换：未来可为论坛引入专用密钥轮换机制
 *
 * 与 session token 一样使用 globalThis 缓存以应对 Next.js dev mode 热重载。
 */
const IP_HASH_SECRET =
  process.env.FORUM_IP_HASH_SECRET ||
  (() => {
    const key = '__FZTBU_FORUM_IP_HASH_SECRET__';
    const g = globalThis as Record<string, unknown>;
    if (typeof g[key] === 'string') return g[key] as string;
    const secret = crypto.randomBytes(32).toString('hex');
    g[key] = secret;
    return secret;
  })();

if (!process.env.FORUM_IP_HASH_SECRET && process.env.NODE_ENV === 'production') {
  console.warn(
    '[Forum] 警告：FORUM_IP_HASH_SECRET 未设置，生产环境将使用进程级随机密钥，' +
      '重启后匿名浏览去重失效。请通过环境变量设置稳定的随机密钥。',
  );
}

/** IP HMAC 哈希（用于匿名浏览去重，不存明文 IP） */
export function hashIpForView(ip: string): string {
  return crypto.createHmac('sha256', IP_HASH_SECRET).update(ip).digest('hex');
}

// ============= 数据库行类型 =============

export interface ForumCategoryRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  sort_order: number;
  topic_count: number;
  post_count: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ForumTopicRow {
  id: string;
  category_id: string;
  author_id: string;
  title: string;
  content_markdown: string;
  status: string;
  is_pinned: number;
  is_featured: number;
  view_count: number;
  reply_count: number;
  like_count: number;
  favorite_count: number;
  last_reply_at: string | null;
  last_reply_id: string | null;
  hidden_by: string | null;
  hidden_at: string | null;
  hidden_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface ForumReplyRow {
  id: string;
  topic_id: string;
  author_id: string;
  parent_reply_id: string | null;
  content_markdown: string;
  status: string;
  like_count: number;
  reply_count: number;
  hidden_by: string | null;
  hidden_at: string | null;
  hidden_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserSummaryRow {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  avatar_type: string | null;
}

// ============= 转换函数 =============

export function toCategory(row: ForumCategoryRow): ForumCategory {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description ?? null,
    icon: row.icon ?? null,
    sortOrder: row.sort_order,
    topicCount: row.topic_count,
    postCount: row.post_count,
    createdBy: row.created_by ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toAuthorSummary(row: UserSummaryRow | null | undefined): ForumAuthorSummary | null {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name ?? null,
    avatarUrl: row.avatar_url ?? null,
    avatarType: row.avatar_type ?? 'initial',
  };
}

export function toStatus(s: string): ForumStatus {
  return s === 'hidden' || s === 'deleted' ? s : 'published';
}

// ============= 批量加载（避免 N+1） =============

/** 批量加载用户摘要（避免 N+1） */
export function loadAuthorSummaries(userIds: string[]): Map<string, ForumAuthorSummary> {
  const map = new Map<string, ForumAuthorSummary>();
  if (userIds.length === 0) return map;
  const db = getDb();
  const unique = [...new Set(userIds)].filter(Boolean);
  if (unique.length === 0) return map;
  const placeholders = unique.map(() => '?').join(',');
  const rows = db
    .prepare(
      `SELECT id, email, display_name, avatar_url, avatar_type FROM users WHERE id IN (${placeholders})`,
    )
    .all(...unique) as UserSummaryRow[];
  for (const row of rows) {
    map.set(row.id, toAuthorSummary(row)!);
  }
  return map;
}

/** 批量加载版块摘要（避免 N+1） */
export function loadCategorySummaries(
  categoryIds: string[],
): Map<string, Pick<ForumCategory, 'id' | 'slug' | 'name'>> {
  const map = new Map<string, Pick<ForumCategory, 'id' | 'slug' | 'name'>>();
  if (categoryIds.length === 0) return map;
  const db = getDb();
  const unique = [...new Set(categoryIds)].filter(Boolean);
  if (unique.length === 0) return map;
  const placeholders = unique.map(() => '?').join(',');
  const rows = db
    .prepare(`SELECT id, slug, name FROM forum_categories WHERE id IN (${placeholders})`)
    .all(...unique) as Array<{ id: string; slug: string; name: string }>;
  for (const row of rows) {
    map.set(row.id, { id: row.id, slug: row.slug, name: row.name });
  }
  return map;
}

// ============= 通用：主题行转公开对象 =============

/** 将 ForumTopicRow 转换为公开对象（不含作者/版块摘要，需调用方自行填充） */
export function topicRowToBase(row: ForumTopicRow): ForumTopic {
  return {
    id: row.id,
    categoryId: row.category_id,
    authorId: row.author_id,
    title: row.title,
    contentMarkdown: row.content_markdown,
    status: toStatus(row.status),
    isPinned: row.is_pinned === 1,
    isFeatured: row.is_featured === 1,
    viewCount: row.view_count,
    replyCount: row.reply_count,
    likeCount: row.like_count,
    favoriteCount: row.favorite_count,
    lastReplyAt: row.last_reply_at ?? null,
    lastReplyId: row.last_reply_id ?? null,
    hiddenBy: row.hidden_by ?? null,
    hiddenAt: row.hidden_at ?? null,
    hiddenReason: row.hidden_reason ?? null,
    author: null,
    category: null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** 将 ForumTopicRow 转换为公开对象，并附加作者与版块摘要 */
export function topicRowWithRelations(
  row: ForumTopicRow,
  authorMap: Map<string, ForumAuthorSummary>,
  categoryMap: Map<string, Pick<ForumCategory, 'id' | 'slug' | 'name'>>,
): ForumTopic {
  return {
    ...topicRowToBase(row),
    author: authorMap.get(row.author_id) ?? null,
    category: categoryMap.get(row.category_id) ?? null,
  };
}
