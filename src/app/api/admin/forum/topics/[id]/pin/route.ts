/**
 * @file 管理员置顶/取消置顶 API — POST /api/admin/forum/topics/[id]/pin
 *
 * 切换主题置顶状态。置顶主题永远排在列表最前。
 *
 * 安全控制：
 *   - 必须管理员登录（requireAdmin 守卫）
 *   - Origin 白名单
 *   - JSON Content-Type
 *   - 速率限制（adminActionsLimiter）
 *   - 审计日志（在 forum.ts 内完成）
 *
 * Body: { pinned: boolean }
 */
import { NextResponse } from 'next/server';
import { setTopicPinned } from '@/server/forum';
import { requireAdmin } from '@/server/admin';
import {
  parseJsonBody,
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  adminActionsLimiter,
} from '@/lib/security';
import { pinTopicSchema } from '@/lib/shared/schemas';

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
  if (!adminActionsLimiter.check(`forum-topic-pin:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  // 4. Content-Type + JSON 解析 + 结构校验
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = pinTopicSchema.safeParse(parsed.body);
  if (!result.success) {
    return NextResponse.json(
      { error: '缺少必填字段：pinned (boolean)' },
      { status: 400 },
    );
  }
  const { pinned } = result.data;

  const { id } = await context.params;
  try {
    setTopicPinned(admin.user.id, id, pinned);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
