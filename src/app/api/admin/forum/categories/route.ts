/**
 * @file 管理员版块 API — GET/POST /api/admin/forum/categories
 *
 * GET: 列出所有版块（含完整统计，管理员视角）
 * POST: 创建新版块
 *
 * 安全控制：
 *   - 必须管理员登录（requireAdmin 守卫）
 *   - Origin 白名单
 *   - POST 需 JSON Content-Type
 *   - 速率限制（adminActionsLimiter）
 *   - 审计日志（在 forum.ts 内完成）
 */
import { NextResponse } from 'next/server';
import { listCategories, createCategory, type CategoryInput } from '@/server/forum';
import { requireAdmin } from '@/server/admin';
import {
  parseJsonBody,
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  adminActionsLimiter,
} from '@/lib/security';
import { createCategorySchema } from '@/lib/shared/schemas';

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
  if (!adminActionsLimiter.check(`forum-cat-list:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  const categories = listCategories();
  return NextResponse.json({ items: categories });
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
  if (!adminActionsLimiter.check(`forum-cat-create:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  // 4. Content-Type + JSON 解析
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = createCategorySchema.safeParse(parsed.body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.issues[0]?.message || '请求格式不正确' },
      { status: 400 },
    );
  }

  const input: CategoryInput = {
    slug: result.data.slug,
    name: result.data.name,
    description: result.data.description ?? null,
    icon: result.data.icon ?? null,
    sortOrder: result.data.sortOrder ?? 0,
  };

  try {
    const category = createCategory(admin.user.id, input);
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
