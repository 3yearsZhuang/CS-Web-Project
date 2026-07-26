/**
 * @file 主题回复列表 + 创建 API — GET/POST /api/forum/topics/[id]/replies
 *
 * GET：公开浏览主题下的主回复（分页，仅 parent_reply_id IS NULL）。
 *      楼中楼请用 GET /api/forum/replies/[id]/nested。
 * POST：登录用户创建回复（主回复或楼中楼），速率限制 10/min/IP。
 *
 * 安全控制（POST）：
 *   - Origin 白名单校验
 *   - Content-Type 必须为 application/json
 *   - 速率限制：forumReplyLimiter（10/min/IP）
 *   - 必须登录
 *   - 楼中楼约束：parentReplyId 必须指向同主题下的主回复（在 forum.ts 内校验）
 */
import { NextResponse } from 'next/server';
import { listReplies, createReply } from '@/server/forum';
import { getSession } from '@/server/auth';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import {
  assertAllowedOrigin,
  parseJsonBody,
  getCookieValue,
  getClientIp,
  forumReplyLimiter,
  jsonError,
  errorResponse,
} from '@/lib/security';
import { createReplySchema } from '@/lib/shared/schemas';

export const runtime = 'nodejs';

/** 可选登录：未登录返回 null */
function optionalUserId(req: Request): string | undefined {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) return undefined;
  const session = getSession(token);
  return session?.user.id;
}

/** GET /api/forum/topics/[id]/replies — 公开列出主回复（分页） */
export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const url = new URL(req.url);
    const page = url.searchParams.get('page') ? Number(url.searchParams.get('page')) : 1;
    const pageSize = url.searchParams.get('page_size')
      ? Number(url.searchParams.get('page_size'))
      : undefined;
    const currentUserId = optionalUserId(req);

    const result = listReplies({
      topicId: id,
      page,
      pageSize,
      currentUserId,
    });
    return NextResponse.json(result);
  } catch (err) {
    console.error('[Forum] 获取回复列表失败:', err);
    return NextResponse.json({ error: '获取回复列表失败' }, { status: 500 });
  }
}

/** POST /api/forum/topics/[id]/replies — 登录用户创建回复 */
export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }
  const session = getSession(token);
  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  // 速率限制
  const ip = getClientIp(req);
  const rateKey = `forum-reply:${ip}`;
  if (!forumReplyLimiter.check(rateKey)) {
    const retryAfter = forumReplyLimiter.retryAfterSeconds(rateKey);
    return jsonError('回复过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = createReplySchema.safeParse(parsed.body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.issues[0]?.message || '请求格式不正确' },
      { status: 400 },
    );
  }

  const { contentMarkdown, parentReplyId } = result.data;

  const { id } = await context.params;

  try {
    const reply = createReply(session.user.id, id, {
      contentMarkdown,
      parentReplyId: parentReplyId ?? null,
    });
    return NextResponse.json({ ok: true, reply }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
