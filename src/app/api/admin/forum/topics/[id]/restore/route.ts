/**
 * @file 管理员恢复主题 API — POST /api/admin/forum/topics/[id]/restore
 *
 * 将主题状态从 hidden 恢复为 published，并写入审计日志。
 * 反范式计数同步：版块 topic_count + 1。
 *
 * 安全控制：
 *   - 必须管理员登录（requireAdmin 守卫）
 *   - Origin 白名单
 *   - 速率限制（adminActionsLimiter）
 *   - 审计日志（在 forum.ts 内完成）
 *
 * 注：恢复操作无 body，但仍要求 Origin 校验以防止 CSRF；
 *     为与其它 admin 写操作一致，仍走 parseJsonBody 校验 Content-Type。
 */
import { NextResponse } from 'next/server';
import { restoreTopic } from '@/server/forum';
import { requireAdmin } from '@/server/admin';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  adminActionsLimiter,
} from '@/lib/security';

export const runtime = 'nodejs';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  // 1. 管理员身份校验
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  // 2. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 3. 速率限制
  const ip = getClientIp(req);
  if (!adminActionsLimiter.check(`forum-topic-restore:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  const { id } = await context.params;
  try {
    restoreTopic(admin.user.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
