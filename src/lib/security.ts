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
import { ALLOWED_ORIGINS } from './auth-constants';

/** 通用 JSON 错误响应 */
export function jsonError(message: string, status: number, extraHeaders?: Record<string, string>) {
  const res = NextResponse.json({ error: message }, { status });
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) res.headers.set(k, v);
  }
  return res;
}

/**
 * 解析 JSON body 并校验 Content-Type
 *
 * - 拒绝非 `application/json` 的 Content-Type（防止 text/plain / multipart CSRF）
 * - 拒绝 JSON 解析失败
 *
 * @returns 成功时返回 `{ ok: true, body }`；失败时返回 `{ ok: false, response }`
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
 * @returns null 表示通过；NextResponse 表示拒绝
 */
export function assertAllowedOrigin(req: Request): NextResponse | null {
  const origin = req.headers.get('origin');
  const referer = req.headers.get('referer');
  const candidate = origin || referer;

  if (!candidate) {
    // 同源 GET/POST 浏览器请求可能不带 Origin/Referer；放行由其他控制（CSRF token、SameSite）兜底
    return null;
  }

  const allowed = ALLOWED_ORIGINS.some((base) => candidate.startsWith(base));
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
 * 从请求中提取客户端 IP（用于速率限制 key）
 *
 * 优先级：X-Forwarded-For（反向代理）→ X-Real-IP → socket
 * 注意：X-Forwarded-For 可被客户端伪造，需在反向代理层覆盖
 */
export function getClientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  const real = req.headers.get('x-real-ip');
  if (real) return real.trim();
  return 'unknown';
}

/**
 * 从请求的 Cookie 头中提取指定 cookie 的值
 *
 * 安全：仅返回匹配的值，不解析或执行。UUID 不含 = 所以 split('=')[1] 安全。
 *
 * @returns cookie 值或 null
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

/** 全局登录速率限制器：每个 IP+邮箱 每分钟 10 次 */
export const loginRateLimiter = new RateLimiter(10, 60_000);

/** 全局注册速率限制器：每个 IP 每分钟 5 次（注册更敏感） */
export const registerRateLimiter = new RateLimiter(5, 60_000);

/** 全局资料更新速率限制器：每个 IP 每分钟 10 次 */
export const profileUpdateLimiter = new RateLimiter(10, 60_000);

/** 全局预设头像选择速率限制器：每个 IP 每分钟 10 次 */
export const avatarPresetLimiter = new RateLimiter(10, 60_000);

/** 全局头像上传速率限制器：每个 IP 每分钟 5 次 */
export const avatarUploadLimiter = new RateLimiter(5, 60_000);

/** 全局管理员操作速率限制器：每个 IP 每分钟 30 次（管理员操作更敏感但更频繁） */
export const adminActionsLimiter = new RateLimiter(30, 60_000);

/** 全局验证码发送速率限制器：每个 IP+email 每分钟 3 次（防邮件轰炸） */
export const sendCodeLimiter = new RateLimiter(3, 60_000);

/** 全局忘记密码申请速率限制器：每个 IP 每分钟 3 次（防滥用） */
export const forgotPasswordLimiter = new RateLimiter(3, 60_000);
