/**
 * @file HTTP 入口安全工具
 *
 * 集中实现客户端 → 服务端信任边界上的入口点加固：
 *   - assertJsonRequest        Content-Type 与 body 解析校验
 *   - assertAllowedOrigin      Origin / Referer 白名单校验（防 Login CSRF）
 *   - RateLimiter              内存版 IP+key 速率限制（防暴力破解）
 *
 * 设计原则：所有控制服务端强制，不依赖客户端检查。攻击者完全控制客户端 JS，
 * 也无法绕过这些校验。
 */

import { NextResponse } from 'next/server';
import 'server-only';
import { logger } from '@/shared/logger';
import { ALLOWED_ORIGINS } from '@/shared/config/auth-constants';

import type { ZodSchema, ZodError } from 'zod';

/**
 * 构建通用 JSON 错误响应
 *
 * @param message - 错误消息文本
 * @param status - HTTP 状态码
 * @param extraHeaders - 可选的额外响应头
 * @returns NextResponse JSON 错误响应
 */
export function jsonError(message: string, status: number, extraHeaders?: Record<string, string>) {
  const res = NextResponse.json({ error: message }, { status });
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) res.headers.set(k, v);
  }
  return res;
}

/**
 * 解析 JSON body 并使用 zod schema 校验
 *
 * 组合 parseJsonBody 和 zod 校验，一步完成 Content-Type 校验、JSON 解析、
 * 结构校验和类型推断。
 *
 * 成功时返回 `{ ok: true, data }`（data 为 schema 推断的类型）；
 * 失败时返回 `{ ok: false, response }`，response 包含具体校验错误消息。
 */
export async function validateBody<T>(
  req: Request,
  schema: ZodSchema<T>,
): Promise<
  | { ok: true; data: T }
  | { ok: false; response: NextResponse }
> {
  const parsed = await parseJsonBody<unknown>(req);
  if (!parsed.ok) return parsed;

  const result = schema.safeParse(parsed.body);
  if (!result.success) {
    const messages = (result.error as ZodError).issues
      .map((e) => e.message)
      .join('; ');
    return { ok: false, response: jsonError(messages, 400) };
  }

  return { ok: true, data: result.data };
}

/**
 * 格式化 zod 校验错误为人类可读字符串
 */
export function formatZodErrors(error: ZodError): string {
  return error.issues.map((e) => e.message).join('; ');
}

/**
 * 服务端错误名 → HTTP 状态码的统一映射
 *
 * 服务层通过 `err.name` 标识错误类型，路由层据此选择 HTTP 状态码。
 * 新增错误类型时在此表追加即可，所有路由自动生效。
 */
const ERROR_STATUS_MAP: Record<string, number> = {
  // 400 Bad Request — 输入校验、状态非法、自我保护
  VALIDATION_ERROR: 400,
  ALREADY_PROCESSED: 400,
  SELF_DEMOTE: 400,
  SELF_DISABLE: 400,
  SELF_DELETE: 400,
  SELF_APPROVE: 400,
  LAST_ADMIN: 400,
  INVALID_PRESET: 400,
  INVALID_PARENT: 400,
  FILE_TOO_LARGE: 400,
  INVALID_TYPE: 400,
  INVALID_STATUS: 400,
  STATE_INVALID: 400,
  STATE_EXPIRED: 400,
  NO_CHANGE: 400,
  // 403 Forbidden — 权限不足
  FORBIDDEN: 403,
  ROOT_PROTECTED: 403,
  // 404 Not Found
  NOT_FOUND: 404,
  // 409 Conflict — 资源已存在或状态冲突
  EMAIL_EXISTS: 409,
  ALREADY_REGISTERED: 409,
  ALREADY_CANCELLED: 409,
  ALREADY_REVIEWED: 409,
  FULL: 409,
  STATUS_CONFLICT: 409,
  SLUG_EXISTS: 409,
  CLAIM_LIMIT: 409,
  ALREADY_CLAIMED: 409,
  ROLE_EXISTS: 409,
  ROLE_IN_USE: 409,
  // 500 Internal Server Error
  SAVE_FAILED: 500,
  OAUTH_ERROR: 500,
};

/**
 * 将服务层抛出的 Error 转为 NextResponse
 *
 * 已知错误名（在 ERROR_STATUS_MAP 中）按映射返回对应状态码；
 * 未知错误返回 500 并打印日志。
 *
 * customMessages 可覆盖特定错误名的响应消息（如固定文案替代 err.message）。
 */
export function errorResponse(
  err: unknown,
  customMessages?: Record<string, string>,
): NextResponse {
  if (err instanceof Error && err.name in ERROR_STATUS_MAP) {
    const message = customMessages?.[err.name] ?? err.message;
    return NextResponse.json(
      { error: message },
      { status: ERROR_STATUS_MAP[err.name] },
    );
  }
  logger.error({ err }, '未处理的错误');
  return NextResponse.json(
    { error: '请求失败，请稍后再试' },
    { status: 500 },
  );
}

/**
 * 解析 JSON body 并校验 Content-Type
 *
 * - 拒绝非 `application/json` 的 Content-Type（防止 text/plain / multipart CSRF）
 * - 拒绝 JSON 解析失败
 *
 * 成功时返回 `{ ok: true, body }`；失败时返回 `{ ok: false, response }`。
 */
export async function parseJsonBody<T = unknown>(req: Request): Promise<
  | { ok: true; body: T }
  | { ok: false; response: NextResponse }
> {
  const ct = req.headers.get('content-type') || '';
  if (!ct.toLowerCase().includes('application/json')) {
    return { ok: false, response: jsonError('请求格式错误', 415) };
  }
  let body: T;
  try {
    body = (await req.json()) as T;
  } catch {
    return { ok: false, response: jsonError('请求格式错误', 400) };
  }
  return { ok: true, body };
}



/**
 * 校验请求来源是否在白名单中
 *
 * 检查顺序：Origin → Referer。两者都缺失时放行（同源浏览器请求可能不带 Origin）；
 * 任一存在但不在白名单内时拒绝。
 *
 * 安全：使用精确 origin 匹配（scheme + host + port），而非 `startsWith` 前缀匹配。
 * 前缀匹配会被形如 `https://example.com.evil.com` 的同形子域名绕过 ——
 * 攻击者注册 `example.com.evil.com` 即可伪装成受信来源。
 *
 * 返回 null 表示通过；NextResponse 表示拒绝。
 */
export function assertAllowedOrigin(req: Request): NextResponse | null {
  const origin = req.headers.get('origin');
  const referer = req.headers.get('referer');
  const candidate = origin || referer;

  if (!candidate) {
    // 同源 GET/POST 浏览器请求可能不带 Origin/Referer；放行由 SameSite cookie 兜底
    return null;
  }

  // 精确匹配：解析 candidate 的 scheme+host+port，与白名单逐一比较
  let candidateOrigin: string;
  try {
    candidateOrigin = new URL(candidate).origin;
  } catch {
    // Origin/Referer 解析失败 → 视为非法来源
    return jsonError('请求来源不合法', 403);
  }

  const allowed = ALLOWED_ORIGINS.some((base) => {
    try {
      return new URL(base).origin === candidateOrigin;
    } catch {
      return false;
    }
  });
  if (!allowed) {
    return jsonError('请求来源不合法', 403);
  }
  return null;
}

/**
 * 内存速率限制器
 *
 * 按 key（建议为 `ip + ':' + identifier`，如 `127.0.0.1:email@x.com`）统计请求次数，
 * 超过阈值后返回 false。窗口结束后自动重置。
 *
 * 注意：单进程内存实现，适合单实例部署；多实例需替换为 Redis 等共享存储。
 */
interface RateBucket {
  count: number;
  resetAt: number;
}

export class RateLimiter {
  private buckets = new Map<string, RateBucket>();
  private readonly max: number;
  private readonly windowMs: number;

  constructor(max = 10, windowMs = 60_000) {
    this.max = max;
    this.windowMs = windowMs;
  }

  /** 检查 key 是否在限流阈值内。返回 true 表示放行，false 表示已超限。 */
  check(key: string): boolean {
    const now = Date.now();
    const entry = this.buckets.get(key);

    if (!entry || entry.resetAt < now) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }

    entry.count++;
    if (entry.count > this.max) {
      return false;
    }
    return true;
  }

  /** 当前 key 的剩余尝试次数（用于调试与响应头） */
  remaining(key: string): number {
    const entry = this.buckets.get(key);
    if (!entry || entry.resetAt < Date.now()) return this.max;
    return Math.max(0, this.max - entry.count);
  }

  /** 当前 key 的重置时间戳（Unix ms），用于 Retry-After 头 */
  retryAfterSeconds(key: string): number {
    const entry = this.buckets.get(key);
    if (!entry || entry.resetAt < Date.now()) return 0;
    return Math.ceil((entry.resetAt - Date.now()) / 1000);
  }

  /** 主动清除过期 bucket（建议定期调用） */
  sweep(): void {
    const now = Date.now();
    for (const [k, v] of this.buckets) {
      if (v.resetAt < now) this.buckets.delete(k);
    }
  }
}

/**
 * 从请求中获取客户端 IP
 *
 * 两种模式：
 *   - TRUST_PROXY=true（信任反向代理）：读取 X-Forwarded-For 首个 IP，
 *     回退到 X-Real-IP。适用于 Cloudflare / Nginx 等可信代理后的部署。
 *   - 默认（不信任代理）：仅读取 X-Real-IP（由 server.ts 从 socket 注入），
 *     忽略客户端伪造的 X-Forwarded-For，防止绕过限流。
 *
 * 安全：server.ts 在非信任模式下已删除客户端传入的代理头并注入真实 socket IP，
 * 此处的二次校验是纵深防御 — 即使 server.ts 未启用（如 Edge runtime 或直接调用），
 * 也不会信任 X-Forwarded-For。
 *
 * 返回客户端 IP 字符串。
 */
export function getClientIp(req: Request): string {
  const trustProxy = process.env.TRUST_PROXY === 'true';
  if (trustProxy) {
    // 信任反向代理链：X-Forwarded-For 首个 IP 为客户端真实 IP
    const fwd = req.headers.get('x-forwarded-for');
    if (fwd) return fwd.split(',')[0].trim();
  }
  // 非信任模式：仅读取 server.ts 注入的 X-Real-IP（socket 对端地址）
  const real = req.headers.get('x-real-ip');
  if (real) return real.trim();
  return 'unknown';
}

/**
 * 从请求的 Cookie 头中提取指定 cookie 的值
 *
 * 安全：仅返回匹配的值，不解析或执行。UUID 不含 = 所以 split('=')[1] 安全。
 *
 * 返回 cookie 值或 null。
 */
export function getCookieValue(req: Request, name: string): string | null {
  const cookieHeader = req.headers.get('cookie') || '';
  const found = cookieHeader
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`));
  if (!found) return null;
  // 取第一个 = 之后的所有内容（值可能包含 =，虽然我们的 token 不含）
  const eqIdx = found.indexOf('=');
  return eqIdx >= 0 ? found.slice(eqIdx + 1) : null;
}

/**
 * 速率限制集中配置
 *
 * 所有限制器的阈值与窗口集中定义于此，便于统一调整。
 * 支持环境变量覆盖（运维无需改代码即可调参）：
 *   RATE_LIMIT_<NAME>_MAX        — 窗口内最大请求次数
 *   RATE_LIMIT_<NAME>_WINDOW_MS  — 窗口时长（毫秒）
 *
 * <NAME> 为下方 key 的大写形式，如 login → RATE_LIMIT_LOGIN_MAX=20。
 * 未设置或解析失败时回退到默认值。
 */
interface RateLimitEntry {
  /** 窗口内最大请求次数 */
  max: number;
  /** 窗口时长（毫秒） */
  windowMs: number;
  /** 用途说明（供运维理解） */
  desc: string;
}

const RATE_LIMIT_CONFIG = {
  login:          { max: 10, windowMs: 60_000, desc: '登录：每个 IP+邮箱每分钟 10 次' },
  register:       { max: 5,  windowMs: 60_000, desc: '注册：每个 IP 每分钟 5 次（注册更敏感）' },
  profileUpdate:  { max: 10, windowMs: 60_000, desc: '资料更新：每个 IP 每分钟 10 次' },
  avatarPreset:   { max: 10, windowMs: 60_000, desc: '预设头像选择：每个 IP 每分钟 10 次' },
  avatarUpload:   { max: 5,  windowMs: 60_000, desc: '头像上传：每个 IP 每分钟 5 次' },
  adminActions:   { max: 30, windowMs: 60_000, desc: '管理员操作：每个 IP 每分钟 30 次' },
  sendCode:       { max: 3,  windowMs: 60_000, desc: '验证码发送：每个 IP+email 每分钟 3 次（防邮件轰炸）' },
  forgotPassword: { max: 3,  windowMs: 60_000, desc: '忘记密码：每个 IP 每分钟 3 次（防滥用）' },
  auth:           { max: 20, windowMs: 60_000, desc: '认证操作：每个 IP 每分钟 20 次' },
  forumPost:      { max: 5,  windowMs: 60_000, desc: '论坛发主题：每个 IP 每分钟 5 次（防垃圾主题）' },
  forumReply:     { max: 10, windowMs: 60_000, desc: '论坛回复：每个 IP 每分钟 10 次' },
  forumLike:      { max: 30, windowMs: 60_000, desc: '论坛点赞：每个 IP 每分钟 30 次（点赞轻量）' },
  forumUpload:    { max: 10, windowMs: 60_000, desc: '论坛图片上传：每个 IP 每分钟 10 次' },
  examSubmit:     { max: 10, windowMs: 60_000, desc: '考试答题提交：每个 IP 每分钟 10 次（防刷分）' },
  resourceSubmit: { max: 5,  windowMs: 60_000, desc: '资源提交：每个 IP 每分钟 5 次（防垃圾资源）' },
  resourceUpload: { max: 5,  windowMs: 60_000, desc: '资源文件上传：每个 IP 每分钟 5 次' },
  joinApplication:{ max: 3,  windowMs: 60_000, desc: '入社申请：每个 IP 每分钟 3 次（防垃圾申请）' },
  eventCheckin:   { max: 10, windowMs: 60_000, desc: '活动签到核销：每个 IP 每分钟 10 次' },
  twoFactor:      { max: 5,  windowMs: 60_000, desc: '2FA 验证：每个 IP+用户每分钟 5 次（防 TOTP 暴力破解）' },
} as const satisfies Record<string, RateLimitEntry>;

/**
 * 从配置创建 RateLimiter，支持环境变量覆盖
 *
 * 环境变量格式：RATE_LIMIT_<NAME>_MAX / RATE_LIMIT_<NAME>_WINDOW_MS
 * 解析失败或未设置时回退到 RATE_LIMIT_CONFIG 中的默认值。
 */
function createRateLimiter(name: keyof typeof RATE_LIMIT_CONFIG): RateLimiter {
  const config = RATE_LIMIT_CONFIG[name];
  const prefix = `RATE_LIMIT_${name.toUpperCase()}`;
  const envMax = parseInt(process.env[`${prefix}_MAX`] ?? '', 10);
  const envWindow = parseInt(process.env[`${prefix}_WINDOW_MS`] ?? '', 10);
  return new RateLimiter(
    Number.isFinite(envMax) && envMax > 0 ? envMax : config.max,
    Number.isFinite(envWindow) && envWindow > 0 ? envWindow : config.windowMs,
  );
}

// ============= 速率限制器实例（从配置生成） =============

/** 全局登录速率限制器 */
export const loginRateLimiter = createRateLimiter('login');

/** 全局注册速率限制器 */
export const registerRateLimiter = createRateLimiter('register');

/** 全局资料更新速率限制器 */
export const profileUpdateLimiter = createRateLimiter('profileUpdate');

/** 全局预设头像选择速率限制器 */
export const avatarPresetLimiter = createRateLimiter('avatarPreset');

/** 全局头像上传速率限制器 */
export const avatarUploadLimiter = createRateLimiter('avatarUpload');

/** 全局管理员操作速率限制器 */
export const adminActionsLimiter = createRateLimiter('adminActions');

/** 全局验证码发送速率限制器 */
export const sendCodeLimiter = createRateLimiter('sendCode');

/** 全局忘记密码申请速率限制器 */
export const forgotPasswordLimiter = createRateLimiter('forgotPassword');

/** 全局认证操作速率限制器 */
export const authRateLimiter = createRateLimiter('auth');

/** 论坛发主题速率限制器 */
export const forumPostLimiter = createRateLimiter('forumPost');

/** 论坛回复速率限制器 */
export const forumReplyLimiter = createRateLimiter('forumReply');

/** 论坛点赞速率限制器 */
export const forumLikeLimiter = createRateLimiter('forumLike');

/** 论坛图片上传速率限制器 */
export const forumUploadLimiter = createRateLimiter('forumUpload');

/** 考试答题提交速率限制器 */
export const examSubmitLimiter = createRateLimiter('examSubmit');

/** 资源提交速率限制器 */
export const resourceSubmitLimiter = createRateLimiter('resourceSubmit');

/** 资源文件上传速率限制器 */
export const resourceUploadLimiter = createRateLimiter('resourceUpload');

/** 入社申请速率限制器 */
export const joinApplicationLimiter = createRateLimiter('joinApplication');

/** 活动签到核销速率限制器 */
export const eventCheckinLimiter = createRateLimiter('eventCheckin');

/** 2FA 验证速率限制器（防 TOTP 暴力破解） */
export const twoFactorLimiter = createRateLimiter('twoFactor');
