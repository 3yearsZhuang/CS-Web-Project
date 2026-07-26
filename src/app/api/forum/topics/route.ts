/**
 * @file 主题列表 + 创建 API — GET/POST /api/forum/topics
 *
 * GET：公开浏览，支持 category / search / page / page_size / sort 过滤。
 * POST：登录用户发新主题，速率限制 5/min/IP。
 *
 * 安全控制（POST）：
 *   - Origin 白名单校验（防 Login CSRF）
 *   - Content-Type 必须为 application/json
 *   - 速率限制：forumPostLimiter（5/min/IP）
 *   - 必须登录（session cookie）
 *   - 输入校验：categoryId / title / content 长度限制
 */
import { NextResponse } from 'next/server';
import { listTopics, createTopic, getCategoryBySlug, type ListTopicsFilters } from '@/server/forum';
import { getSession } from '@/server/auth';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import {
  assertAllowedOrigin,
  parseJsonBody,
  getCookieValue,
  getClientIp,
  forumPostLimiter,
  jsonError,
  errorResponse,
} from '@/lib/security';
import { createTopicSchema } from '@/lib/shared/schemas';

export const runtime = 'nodejs';

/** GET /api/forum/topics — 公开列出主题 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const categorySlug = url.searchParams.get('category') ?? undefined;

    let categoryId: string | undefined;
    if (categorySlug) {
      const cat = getCategoryBySlug(categorySlug);
      if (!cat) {
        return NextResponse.json({ error: '版块不存在' }, { status: 404 });
      }
      categoryId = cat.id;
    }

    const filters: ListTopicsFilters = {
      categoryId,
      search: url.searchParams.get('search') ?? undefined,
      sort: (url.searchParams.get('sort') as 'latest' | 'hot' | 'top') ?? undefined,
      page: url.searchParams.get('page') ? Number(url.searchParams.get('page')) : undefined,
      pageSize: url.searchParams.get('page_size')
        ? Number(url.searchParams.get('page_size'))
        : undefined,
    };
    // 管理员视角：包含 hidden 状态（仅当显式传 include_hidden=1 且用户为管理员时）
    // 这里 GET 列表不暴露 hidden，管理员审核走 /api/admin/forum
    const result = listTopics(filters);
    return NextResponse.json(result);
  } catch (err) {
    console.error('[Forum] 获取主题列表失败:', err);
    return NextResponse.json({ error: '获取主题列表失败' }, { status: 500 });
  }
}

/** POST /api/forum/topics — 登录用户创建主题 */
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
  // 被禁用的账号 session 已在 getSession 中失效，此处无需重复校验

  // 3. 速率限制
  const ip = getClientIp(req);
  const rateKey = `forum-post:${ip}`;
  if (!forumPostLimiter.check(rateKey)) {
    const retryAfter = forumPostLimiter.retryAfterSeconds(rateKey);
    return jsonError('发帖过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 4. 解析 body
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = createTopicSchema.safeParse(parsed.body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.issues[0]?.message || '请求格式不正确' },
      { status: 400 },
    );
  }

  const { categoryId, title, contentMarkdown } = result.data;

  // 5. 创建主题
  try {
    const topic = createTopic(session.user.id, { categoryId, title, contentMarkdown });
    return NextResponse.json({ ok: true, topic }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
