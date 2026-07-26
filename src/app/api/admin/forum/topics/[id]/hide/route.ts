/**
 * @file 管理员隐藏主题 API — POST /api/admin/forum/topics/[id]/hide
 *
 * 将主题状态从 published 切换到 hidden，并写入审计日志。
 * 反范式计数同步：版块 topic_count - 1。
 *
 * 安全控制：
 *   - 必须管理员登录（requireAdmin 守卫）
 *   - Origin 白名单
 *   - JSON Content-Type
 *   - 速率限制（adminActionsLimiter）
 *   - 审计日志（在 forum.ts 内完成）
 */
import { NextResponse } from 'next/server';
import { hideTopic } from '@/server/forum';
import { requireAdmin } from '@/server/admin';
import {
  parseJsonBody,
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  adminActionsLimiter,
} from '@/lib/security';
import { hideTopicSchema } from '@/lib/shared/schemas';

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
  if (!adminActionsLimiter.check(`forum-topic-hide:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  // 4. Content-Type + JSON 解析（reason 可选）
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = hideTopicSchema.safeParse(parsed.body);
  const reason = result.success ? result.data.reason : undefined;

  const { id } = await context.params;
  try {
    hideTopic(admin.user.id, id, reason);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
