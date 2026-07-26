/**
 * @file 管理员版块详情 API — PUT/DELETE /api/admin/forum/categories/[id]
 *
 * PUT: 更新版块（slug / name / description / icon / sortOrder）
 * DELETE: 删除版块（级联删除主题与回复，FK ON DELETE CASCADE）
 *
 * 安全控制：
 *   - 必须管理员登录（requireAdmin 守卫）
 *   - Origin 白名单
 *   - PUT 需 JSON Content-Type
 *   - 速率限制（adminActionsLimiter）
 *   - 审计日志（在 forum.ts 内完成）
 */
import { NextResponse } from 'next/server';
import { updateCategory, deleteCategory, type CategoryInput } from '@/server/forum';
import { requireAdmin } from '@/server/admin';
import {
  parseJsonBody,
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  adminActionsLimiter,
} from '@/lib/security';

export const runtime = 'nodejs';

export async function PUT(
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
  if (!adminActionsLimiter.check(`forum-cat-put:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  // 4. Content-Type + JSON 解析
  const parsed = await parseJsonBody<Partial<CategoryInput>>(req);
  if (!parsed.ok) return parsed.response;

  const body = parsed.body;
  const input: Partial<CategoryInput> = {};
  if (typeof body.slug === 'string') input.slug = body.slug;
  if (typeof body.name === 'string') input.name = body.name;
  if (body.description !== undefined)
    input.description = typeof body.description === 'string' ? body.description : null;
  if (body.icon !== undefined)
    input.icon = typeof body.icon === 'string' ? body.icon : null;
  if (typeof body.sortOrder === 'number') input.sortOrder = body.sortOrder;

  const { id } = await context.params;
  try {
    const category = updateCategory(admin.user.id, id, input);
    return NextResponse.json({ category });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  // 1. 管理员身份校验
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  // 2. Origin 白名单校验（DELETE 为状态变更，需防 CSRF）
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 3. 速率限制
  const ip = getClientIp(req);
  if (!adminActionsLimiter.check(`forum-cat-delete:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  const { id } = await context.params;
  try {
    deleteCategory(admin.user.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
