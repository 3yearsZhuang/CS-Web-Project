/**
 * @file 管理员主题列表 API — GET /api/admin/forum/topics
 *
 * 列出所有主题（含 hidden 状态，仍排除 deleted），用于管理员审核面板。
 * 支持按 category / search / status / page / page_size / sort 过滤。
 *
 * 安全控制：
 *   - 必须管理员登录（requireAdmin 守卫）
 *   - Origin 白名单
 *   - 速率限制（adminActionsLimiter）
 */
import { NextResponse } from 'next/server';
import { listTopics, type ListTopicsFilters } from '@/server/forum';
import { requireAdmin } from '@/server/admin';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  adminActionsLimiter,
} from '@/lib/security';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  // 1. 管理员身份校验
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  // 2. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 3. 速率限制
  const ip = getClientIp(req);
  if (!adminActionsLimiter.check(`forum-topic-list:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  // 4. 解析查询参数
  const url = new URL(req.url);
  const status = url.searchParams.get('status');
  const filters: ListTopicsFilters = {
    categoryId: url.searchParams.get('category') ?? undefined,
    search: url.searchParams.get('search') ?? undefined,
    sort: (url.searchParams.get('sort') as 'latest' | 'hot' | 'top') ?? undefined,
    page: url.searchParams.get('page') ? Number(url.searchParams.get('page')) : undefined,
    pageSize: url.searchParams.get('page_size')
      ? Number(url.searchParams.get('page_size'))
      : undefined,
    // 管理员视角：默认包含 hidden；可通过 status=published 仅看已发布
    status:
      status === 'published' || status === 'hidden' || status === 'deleted'
        ? status
        : undefined,
    includeHidden: !status, // 未指定 status 时包含 hidden
  };

  try {
    const result = listTopics(filters);
    return NextResponse.json(result);
  } catch (err) {
    console.error('[Admin] 获取主题列表失败:', err);
    return NextResponse.json({ error: '获取主题列表失败' }, { status: 500 });
  }
}
