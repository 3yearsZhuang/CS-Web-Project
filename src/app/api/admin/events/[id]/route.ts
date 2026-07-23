/**
 * @file 管理员活动 API — PUT/DELETE /api/admin/events/:id
 *
 * PUT: 更新活动（全量或部分字段）
 * DELETE: 删除活动
 *
 * 安全控制：
 *   - 必须管理员登录（requireAdmin 守卫）
 *   - Origin 白名单（PUT + DELETE，DELETE 为状态变更亦需校验）
 *   - JSON Content-Type（PUT）
 *   - 速率限制（adminActionsLimiter）
 *   - 审计日志（在 events.ts 中完成）
 */
import { NextResponse } from 'next/server';
import { updateEvent, deleteEvent, type EventInput } from '@/server/events';
import { requireAdmin } from '@/server/admin';
import {
  parseJsonBody,
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  adminActionsLimiter,
} from '@/lib/security';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // 1. 管理员身份校验
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  // 2. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 3. 速率限制
  const ip = getClientIp(req);
  if (!adminActionsLimiter.check(`events-put:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  // 4. Content-Type + JSON 解析
  const { id } = await params;
  const parsed = await parseJsonBody<Partial<EventInput>>(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  // 5. 构造输入
  const input: Partial<EventInput> = {};
  if (typeof body.category === 'string') input.category = body.category as EventInput['category'];
  if (body.month !== undefined) input.month = typeof body.month === 'string' ? body.month : null;
  if (body.date !== undefined) input.date = typeof body.date === 'string' ? body.date : null;
  if (typeof body.title === 'string') input.title = body.title;
  if (body.description !== undefined)
    input.description = typeof body.description === 'string' ? body.description : null;
  if (body.status !== undefined)
    input.status = body.status as EventInput['status'];
  if (body.year !== undefined) input.year = typeof body.year === 'string' ? body.year : null;
  if (Array.isArray(body.topics))
    input.topics = body.topics.filter((t) => typeof t === 'string');
  if (Array.isArray(body.tags))
    input.tags = body.tags.filter((t) => typeof t === 'string');
  if (typeof body.sortOrder === 'number') input.sortOrder = body.sortOrder;
  if (typeof body.capacity === 'number') input.capacity = body.capacity;
  if (body.contentMarkdown !== undefined)
    input.contentMarkdown =
      typeof body.contentMarkdown === 'string' ? body.contentMarkdown : null;

  try {
    const event = updateEvent(admin.user.id, id, input);
    return NextResponse.json({ event });
  } catch (err) {
    if (err instanceof Error) {
      if (err.name === 'NOT_FOUND') {
        return NextResponse.json({ error: err.message }, { status: 404 });
      }
      if (err.name === 'VALIDATION_ERROR') {
        return NextResponse.json({ error: err.message }, { status: 400 });
      }
    }
    console.error('[Admin] 更新活动失败:', err);
    return NextResponse.json({ error: '更新失败，请稍后再试' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // 1. 管理员身份校验
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  // 2. Origin 白名单校验（DELETE 为状态变更，需防 CSRF）
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 3. 速率限制
  const ip = getClientIp(req);
  if (!adminActionsLimiter.check(`events-delete:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  const { id } = await params;
  try {
    deleteEvent(admin.user.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.name === 'NOT_FOUND') {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    console.error('[Admin] 删除活动失败:', err);
    return NextResponse.json({ error: '删除失败，请稍后再试' }, { status: 500 });
  }
}
