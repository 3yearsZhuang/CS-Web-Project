/**
 * @file 管理员活动 API — GET/POST /api/admin/events
 *
 * GET: 列出所有活动（含 plan + archive），管理员查看
 * POST: 创建新活动
 *
 * 安全控制：
 *   - 必须管理员登录（requireAdmin 守卫）
 *   - Origin 白名单（GET + POST，与其他 admin 路由一致）
 *   - POST 需 JSON Content-Type
 *   - 速率限制（adminActionsLimiter）
 *   - 所有写操作记录审计日志（在 events.ts 中完成）
 */
import { NextResponse } from 'next/server';
import { listEvents, createEvent, type EventCategory, type EventInput, type RegistrationField } from '@/server/events';
import { requireAdmin } from '@/server/admin';
import {
  parseJsonBody,
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  adminActionsLimiter,
} from '@/lib/security';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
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
  if (!adminActionsLimiter.check(`events-list:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  const url = new URL(req.url);
  const category = url.searchParams.get('category');
  const events = listEvents(
    category === 'plan' || category === 'archive' ? (category as EventCategory) : undefined,
  );
  return NextResponse.json({ events });
}

export async function POST(req: Request) {
  // 1. 管理员身份校验
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  // 2. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 3. 速率限制
  const ip = getClientIp(req);
  if (!adminActionsLimiter.check(`events-create:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  // 4. Content-Type + JSON 解析
  const parsed = await parseJsonBody<EventInput>(req);
  if (!parsed.ok) return parsed.response;

  const body = parsed.body;

  // 5. 构造输入
  const input: EventInput = {
    category: body.category as EventCategory,
    month: typeof body.month === 'string' ? body.month : null,
    date: typeof body.date === 'string' ? body.date : null,
    title: typeof body.title === 'string' ? body.title : '',
    description: typeof body.description === 'string' ? body.description : null,
    status: body.status as EventInput['status'],
    year: typeof body.year === 'string' ? body.year : null,
    topics: Array.isArray(body.topics) ? body.topics.filter((t) => typeof t === 'string') : [],
    tags: Array.isArray(body.tags) ? body.tags.filter((t) => typeof t === 'string') : [],
    sortOrder: typeof body.sortOrder === 'number' ? body.sortOrder : 0,
    isPinned: typeof body.isPinned === 'boolean' ? body.isPinned : false,
    capacity: typeof body.capacity === 'number' ? body.capacity : 0,
    contentMarkdown: typeof body.contentMarkdown === 'string' ? body.contentMarkdown : null,
    registrationFields: Array.isArray(body.registrationFields)
      ? (body.registrationFields as RegistrationField[])
      : undefined,
  };

  try {
    const event = createEvent(admin.user.id, input);
    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
