/**
 * @file 楼中楼列表 API — GET /api/forum/replies/[id]/nested
 *
 * 公开浏览某主回复下的楼中楼（不分页，量小）。
 * 仅返回 parent_reply_id = :id 的回复，且其状态为 published（管理员视角走 /api/admin/forum）。
 *
 * 安全控制：
 *   - 公开读取，无需登录
 *   - 可选登录：用于回填 isLikedByMe
 */
import { NextResponse } from 'next/server';
import { listNestedReplies } from '@/server/forum';
import { getSession } from '@/server/auth';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import { getCookieValue } from '@/lib/security';

export const runtime = 'nodejs';

/** 可选登录：未登录返回 null */
function optionalUserId(req: Request): string | undefined {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) return undefined;
  const session = getSession(token);
  return session?.user.id;
}

/** GET /api/forum/replies/[id]/nested — 列出主回复下的楼中楼 */
export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const currentUserId = optionalUserId(req);
    const result = listNestedReplies(id, currentUserId);
    return NextResponse.json(result);
  } catch (err) {
    console.error('[Forum] 获取楼中楼列表失败:', err);
    return NextResponse.json({ error: '获取楼中楼列表失败' }, { status: 500 });
  }
}
