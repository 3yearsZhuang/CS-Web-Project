/**
 * @file 个人资料 API 路由 — GET / PUT /api/profile
 *
 * GET: 获取当前用户完整资料（含活动记录）
 * PUT: 更新显示名、简介、社交链接
 *
 * 安全控制：
 *   - 必须登录（session cookie 校验）
 *   - PUT 需 Origin 白名单 + JSON Content-Type
 *   - userId 始终从 session 获取，不接受请求体传入
 */
import { NextResponse } from 'next/server';
import { getSession } from '@/server/auth';
import { getProfile, updateProfile } from '@/server/profile';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import {
  parseJsonBody,
  assertAllowedOrigin,
  getCookieValue,
  getClientIp,
  jsonError,
  errorResponse,
  profileUpdateLimiter,
} from '@/lib/security';
import { updateProfileSchema } from '@/lib/shared/schemas';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

/** 从请求中提取已登录用户 ID，未登录返回 null */
function getUserIdFromRequest(req: Request): string | null {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) return null;
  const session = getSession(token);
  if (!session) return null;
  return session.user.id;
}

export async function GET(req: Request) {
  const userId = getUserIdFromRequest(req);
  if (!userId) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const profile = getProfile(userId);
  if (!profile) {
    return NextResponse.json({ error: '用户不存在' }, { status: 404 });
  }

  return NextResponse.json(profile);
}

export async function PUT(req: Request) {
  // 1. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 2. 登录校验
  const userId = getUserIdFromRequest(req);
  if (!userId) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  // 3. 速率限制
  const ip = getClientIp(req);
  const rateKey = `profile-update:${ip}`;
  if (!profileUpdateLimiter.check(rateKey)) {
    const retryAfter = profileUpdateLimiter.retryAfterSeconds(rateKey);
    return jsonError('请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 4. Content-Type + JSON 解析 + 结构校验
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = updateProfileSchema.safeParse(parsed.body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.issues[0]?.message || '请求格式不正确' },
      { status: 400 },
    );
  }

  // 5. 更新资料
  try {
    const user = updateProfile(userId, result.data);
    return NextResponse.json({ user });
  } catch (err) {
    return errorResponse(err);
  }
}
