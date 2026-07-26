/**
 * @file 管理员加精/取消加精 API — POST /api/admin/forum/topics/[id]/feature
 *
 * 切换主题加精状态。加精主题在 UI 上显示「精华」标识。
 *
 * 安全控制：
 *   - 必须管理员登录（requireAdmin 守卫）
 *   - Origin 白名单
 *   - JSON Content-Type
 *   - 速率限制（adminActionsLimiter）
 *   - 审计日志（在 forum.ts 内完成）
 *
 * Body: { featured: boolean }
 */
import { NextResponse } from 'next/server';
import { setTopicFeatured } from '@/server/forum';
import { requireAdmin } from '@/server/admin';
import {
  parseJsonBody,
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  adminActionsLimiter,
} from '@/lib/security';
import { featureTopicSchema } from '@/lib/shared/schemas';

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
  if (!adminActionsLimiter.check(`forum-topic-feature:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  // 4. Content-Type + JSON 解析 + 结构校验
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = featureTopicSchema.safeParse(parsed.body);
  if (!result.success) {
    return NextResponse.json(
      { error: '缺少必填字段：featured (boolean)' },
      { status: 400 },
    );
  }
  const { featured } = result.data;

  const { id } = await context.params;
  try {
    setTopicFeatured(admin.user.id, id, featured);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
