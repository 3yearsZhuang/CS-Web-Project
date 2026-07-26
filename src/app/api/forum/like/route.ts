/**
 * @file 点赞切换 API — POST /api/forum/like
 *
 * 登录用户对主题或回复切换点赞（已点赞则取消，未点赞则点赞）。
 *
 * 安全控制：
 *   - Origin 白名单校验
 *   - Content-Type 必须为 application/json
 *   - 速率限制：forumLikeLimiter（30/min/IP，点赞动作轻量但需防刷）
 *   - 必须登录（session cookie）
 *   - 输入校验：targetType ∈ {'topic','reply'}，targetId 必填
 *
 * 返回：{ ok: true, liked: boolean, likeCount: number }
 */
import { NextResponse } from 'next/server';
import { toggleLike, type LikeTargetType } from '@/server/forum';
import { getSession } from '@/server/auth';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import {
  assertAllowedOrigin,
  parseJsonBody,
  getCookieValue,
  getClientIp,
  forumLikeLimiter,
  jsonError,
  errorResponse,
} from '@/lib/security';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  // 1. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 2. 登录校验
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }
  const session = getSession(token);
  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  // 3. 速率限制
  const ip = getClientIp(req);
  const rateKey = `forum-like:${ip}`;
  if (!forumLikeLimiter.check(rateKey)) {
    const retryAfter = forumLikeLimiter.retryAfterSeconds(rateKey);
    return jsonError('操作过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 4. 解析 body
  const parsed = await parseJsonBody<{
    targetType?: string;
    targetId?: string;
  }>(req);
  if (!parsed.ok) return parsed.response;

  const { targetType, targetId } = parsed.body;
  if (targetType !== 'topic' && targetType !== 'reply') {
    return NextResponse.json(
      { error: 'targetType 必须为 topic 或 reply' },
      { status: 400 },
    );
  }
  if (!targetId || typeof targetId !== 'string') {
    return NextResponse.json({ error: '缺少必填字段：targetId' }, { status: 400 });
  }

  // 5. 切换点赞
  try {
    const result = toggleLike(
      session.user.id,
      targetType as LikeTargetType,
      targetId,
    );
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return errorResponse(err);
  }
}
