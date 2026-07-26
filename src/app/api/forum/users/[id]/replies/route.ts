/**
 * @file 用户发布的回复 API — GET /api/forum/users/[id]/replies
 *
 * 公开浏览某用户发布的回复（分页），仅返回 published 状态。
 *
 * 安全控制：
 *   - 公开读取，无需登录
 *   - Origin 白名单（GET 含公开数据，仍校验来源）
 *   - 速率限制（forumLikeLimiter 复用）
 */
import { NextResponse } from 'next/server';
import { listUserReplies } from '@/server/forum';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  forumLikeLimiter,
} from '@/lib/security';

export const runtime = 'nodejs';

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  // 1. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 2. 速率限制
  const ip = getClientIp(req);
  if (!forumLikeLimiter.check(`forum-user-replies:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  // 3. 解析分页参数
  const { id } = await context.params;
  const url = new URL(req.url);
  const page = url.searchParams.get('page') ? Number(url.searchParams.get('page')) : 1;
  const pageSize = url.searchParams.get('page_size')
    ? Number(url.searchParams.get('page_size'))
    : undefined;

  try {
    const result = listUserReplies(id, page, pageSize);
    return NextResponse.json(result);
  } catch (err) {
    console.error('[Forum] 获取用户回复列表失败:', err);
    return NextResponse.json({ error: '获取用户回复列表失败' }, { status: 500 });
  }
}
