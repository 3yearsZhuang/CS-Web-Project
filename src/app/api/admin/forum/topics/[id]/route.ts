/**
 * @file 管理员主题硬删除 API — DELETE /api/admin/forum/topics/[id]
 *
 * 硬删除主题（不可恢复）。关联数据通过 FK ON DELETE CASCADE 自动清理：
 * 回复、点赞、收藏、浏览记录、提及。审计日志保留（admin_actions.admin_id 为 SET NULL）。
 *
 * 安全控制：
 *   - 必须管理员登录（requireAdmin 守卫）
 *   - Origin 白名单（DELETE 为状态变更，需防 CSRF）
 *   - 速率限制（adminActionsLimiter）
 *   - 审计日志（在 forum.ts 内完成）
 */
import { NextResponse } from 'next/server';
import { hardDeleteTopic } from '@/server/forum';
import { requireAdmin } from '@/server/admin';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  adminActionsLimiter,
} from '@/lib/security';

export const runtime = 'nodejs';

export async function DELETE(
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
  if (!adminActionsLimiter.check(`forum-topic-hard-delete:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  const { id } = await context.params;
  try {
    hardDeleteTopic(admin.user.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
