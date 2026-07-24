/**
 * @file 管理员通知 API — GET/POST /api/admin/notifications
 *
 * GET: 查询最近的群发记录（去重后的代表条目）
 * POST: 群发站内通知给所有启用中的用户
 *
 * 安全控制：
 *   - 必须管理员登录（requireAdmin 守卫）
 *   - Origin 白名单（GET + POST，与其他 admin 路由一致）
 *   - POST 需 JSON Content-Type
 *   - 速率限制（adminActionsLimiter）
 *   - POST 记录审计日志（logAdminAction）
 */
import { NextResponse } from 'next/server';
import {
  createNotificationForAll,
  listRecentBroadcasts,
  type NotificationType,
} from '@/server/notifications';
import { requireAdmin, logAdminAction } from '@/server/admin';
import {
  parseJsonBody,
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  adminActionsLimiter,
} from '@/lib/security';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

/** 通知字段长度限制 */
const TITLE_MAX = 120;
const CONTENT_MAX = 500;

export async function GET(req: Request) {
  // 1. 管理员身份校验
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  // 2. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 3. 速率限制
  const ip = getClientIp(req);
  if (!adminActionsLimiter.check(`notif-list:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  const url = new URL(req.url);
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit')) || 20));

  const broadcasts = listRecentBroadcasts(limit);
  return NextResponse.json({ broadcasts });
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
  if (!adminActionsLimiter.check(`notif-broadcast:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  // 4. Content-Type + JSON 解析
  const parsed = await parseJsonBody<{
    title?: unknown;
    content?: unknown;
    type?: unknown;
  }>(req);
  if (!parsed.ok) return parsed.response;

  const body = parsed.body;

  // 5. 字段提取与校验
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) {
    return jsonError('标题不能为空', 400);
  }
  if (title.length > TITLE_MAX) {
    return jsonError(`标题不能超过 ${TITLE_MAX} 字符`, 400);
  }
  const content =
    typeof body.content === 'string' ? body.content.trim() : '';
  if (content.length > CONTENT_MAX) {
    return jsonError(`内容不能超过 ${CONTENT_MAX} 字符`, 400);
  }
  // 通知类型白名单（管理员仅允许 admin / system / activity）
  const allowedTypes: NotificationType[] = ['system', 'admin', 'activity'];
  const type: NotificationType =
    typeof body.type === 'string' && allowedTypes.includes(body.type as NotificationType)
      ? (body.type as NotificationType)
      : 'admin';

  // 6. 群发
  const count = createNotificationForAll(
    type,
    title,
    content || null,
    admin.user.id,
  );

  // 7. 审计日志
  logAdminAction(admin.user.id, 'broadcast_notification', null, {
    title,
    contentPreview: content ? content.slice(0, 80) : null,
    type,
    recipientCount: count,
  });

  return NextResponse.json({ ok: true, count }, { status: 201 });
}
