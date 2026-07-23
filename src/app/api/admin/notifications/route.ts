/**
 * @file 管理员群发通知 API 路由 — POST /api/admin/notifications
 *
 * 管理员向全体活跃用户发送系统通知。
 * 校验标题非空且长度合规，内容可选但有长度限制。
 *
 * 安全控制：
 *   - 必须管理员（requireAdmin 实时从 DB 读取 role 与 is_active）
 *   - Origin 白名单校验（防 CSRF）
 *   - Content-Type 必须为 application/json
 *   - 速率限制 admin-action:${ip}
 *   - 操作记录到 admin_actions 审计表
 */
import { NextResponse } from 'next/server';
import { requireAdmin, logAdminAction } from '@/server/admin';
import { createNotificationForAll } from '@/server/notifications';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  parseJsonBody,
  adminActionsLimiter,
} from '@/lib/security';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  const ip = getClientIp(req);
  const rateKey = `admin-action:${ip}`;
  if (!adminActionsLimiter.check(rateKey)) {
    const retryAfter = adminActionsLimiter.retryAfterSeconds(rateKey);
    return jsonError('请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  const parsed = await parseJsonBody<{ title: string; content?: string }>(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) {
    return NextResponse.json({ error: '标题不能为空' }, { status: 400 });
  }
  if (title.length > 100) {
    return NextResponse.json({ error: '标题不能超过 100 个字符' }, { status: 400 });
  }

  const content = body.content !== undefined ? String(body.content).trim() : undefined;
  if (content !== undefined && content.length > 500) {
    return NextResponse.json({ error: '内容不能超过 500 个字符' }, { status: 400 });
  }

  const count = createNotificationForAll(
    'admin',
    title,
    content || undefined,
    admin.user.id,
  );

  logAdminAction(admin.user.id, 'send_notification', null, { title, count });

  return NextResponse.json({ ok: true, count });
}
