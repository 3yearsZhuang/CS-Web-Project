/**
 * @file 主题详情 API — GET/PUT/DELETE /api/forum/topics/[id]
 *
 * GET：公开浏览，返回主题详情（含作者、统计、当前用户点赞/收藏状态）。
 *      副作用：记录浏览（登录用户按 user_id 去重，匿名按 IP HMAC 去重，24h 窗口）。
 * PUT：作者或管理员编辑主题（仅 title + content 可编辑）。
 * DELETE：作者软删除自己的主题（管理员硬删除走 /api/admin/forum）。
 *
 * 安全控制（PUT/DELETE）：
 *   - Origin 白名单校验
 *   - Content-Type 校验（PUT）
 *   - 必须登录
 *   - 作者或管理员校验（在 forum.ts 内部执行）
 */
import { NextResponse } from 'next/server';
import {
  getTopicById,
  updateTopic,
  deleteTopic,
  recordTopicView,
  hashIpForView,
} from '@/server/forum';
import { getSession } from '@/server/auth';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import {
  assertAllowedOrigin,
  parseJsonBody,
  getCookieValue,
  getClientIp,
  errorResponse,
} from '@/lib/security';
import { updateTopicSchema } from '@/lib/shared/schemas';

export const runtime = 'nodejs';

/** 可选登录：从 cookie 解析当前用户，未登录返回 null */
function optionalUser(req: Request): { id: string; role: 'user' | 'admin' | 'root' } | null {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) return null;
  const session = getSession(token);
  if (!session) return null;
  return { id: session.user.id, role: session.user.role };
}

/** GET /api/forum/topics/[id] — 公开浏览主题详情 + 记录浏览 */
export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const currentUser = optionalUser(req);

    // 副作用：记录浏览（去重）
    // 登录用户按 user_id，匿名按 IP HMAC
    const ipHash = currentUser ? undefined : hashIpForView(getClientIp(req));
    try {
      recordTopicView(id, currentUser?.id, ipHash);
    } catch (err) {
      // 浏览计数失败不影响详情读取
      console.error('[Forum] 记录浏览失败:', err);
    }

    const topic = getTopicById(id, currentUser?.id);
    if (!topic) {
      return NextResponse.json({ error: '主题不存在' }, { status: 404 });
    }
    // 已删除/隐藏的主题对非作者/非管理员不可见
    if (
      topic.status !== 'published' &&
      (!currentUser ||
        (currentUser.id !== topic.authorId && currentUser.role !== 'admin' && currentUser.role !== 'root'))
    ) {
      return NextResponse.json({ error: '主题不存在' }, { status: 404 });
    }
    return NextResponse.json({ topic });
  } catch (err) {
    console.error('[Forum] 获取主题详情失败:', err);
    return NextResponse.json({ error: '获取主题详情失败' }, { status: 500 });
  }
}

/** PUT /api/forum/topics/[id] — 作者或管理员编辑主题 */
export async function PUT(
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

  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = updateTopicSchema.safeParse(parsed.body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.issues[0]?.message || '请求格式不正确' },
      { status: 400 },
    );
  }

  const { id } = await context.params;
  const isAdmin = session.user.role === 'admin' || session.user.role === 'root';

  try {
    const topic = updateTopic(session.user.id, isAdmin, id, result.data);
    return NextResponse.json({ ok: true, topic });
  } catch (err) {
    return errorResponse(err);
  }
}

/** DELETE /api/forum/topics/[id] — 作者或管理员软删除主题 */
export async function DELETE(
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

  const { id } = await context.params;
  const isAdmin = session.user.role === 'admin' || session.user.role === 'root';

  try {
    deleteTopic(session.user.id, isAdmin, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
