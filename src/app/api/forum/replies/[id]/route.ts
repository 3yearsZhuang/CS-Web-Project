/**
 * @file 回复详情 API — PUT/DELETE /api/forum/replies/[id]
 *
 * PUT：作者或管理员编辑回复（仅 contentMarkdown 可编辑）。
 * DELETE：作者软删除自己的回复（管理员硬删除走 /api/admin/forum/replies/[id]）。
 *
 * 安全控制（PUT/DELETE）：
 *   - Origin 白名单校验
 *   - Content-Type 校验（PUT）
 *   - 必须登录
 *   - 作者或管理员校验（在 forum.ts 内部执行）
 */
import { NextResponse } from 'next/server';
import { updateReply, deleteReply } from '@/server/forum';
import { getSession } from '@/server/auth';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import {
  assertAllowedOrigin,
  parseJsonBody,
  getCookieValue,
  errorResponse,
} from '@/lib/security';
import { z } from 'zod';

const updateReplyContentSchema = z.object({
  contentMarkdown: z.string().min(1, '内容不能为空').max(10000, '内容最多 10000 个字符'),
});

export const runtime = 'nodejs';

/** PUT /api/forum/replies/[id] — 作者或管理员编辑回复 */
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

  const result = updateReplyContentSchema.safeParse(parsed.body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.issues[0]?.message || '请求格式不正确' },
      { status: 400 },
    );
  }

  const { contentMarkdown } = result.data;

  const { id } = await context.params;
  const isAdmin = session.user.role === 'admin' || session.user.role === 'root';

  try {
    const reply = updateReply(session.user.id, isAdmin, id, contentMarkdown);
    return NextResponse.json({ ok: true, reply });
  } catch (err) {
    return errorResponse(err);
  }
}

/** DELETE /api/forum/replies/[id] — 作者或管理员软删除回复 */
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
    deleteReply(session.user.id, isAdmin, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
