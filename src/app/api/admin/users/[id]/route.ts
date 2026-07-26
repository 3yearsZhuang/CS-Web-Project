/**
 * @file 用户管理 API 路由 — GET / PUT / DELETE /api/admin/users/[id]
 *
 * GET:    获取单个用户详情 — admin / root
 * PUT:    更新用户资料（显示名、简介、社交链接、角色、启用状态）— 仅 root
 * DELETE: 硬删除用户（级联清理 sessions / activity_participations）— 仅 root
 *
 * 安全控制：
 *   - GET 由 requireAdmin 放行（admin / root 均可）
 *   - PUT / DELETE 由 requireRoot 限制（仅 root）
 *   - PUT / DELETE 需 Origin 白名单 + JSON Content-Type
 *   - 速率限制 admin-action:${ip}
 *   - 自我保护：不能降级自己 / 禁用自己 / 删除自己（服务层抛 SELF_* 错误）
 *   - root 保护：root 账号不可被修改 / 删除（服务层抛 ROOT_PROTECTED）
 *   - 写操作记录到 admin_actions 审计表
 */
import { NextResponse } from 'next/server';
import {
  requireAdmin,
  requireRoot,
  getUserById,
  updateUserByAdmin,
  deleteUserByAdmin,
  type AdminUserUpdate,
} from '@/server/admin';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  parseJsonBody,
  adminActionsLimiter,
} from '@/lib/security';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function GET(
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
  const rateKey = `admin-action:${ip}`;
  if (!adminActionsLimiter.check(rateKey)) {
    const retryAfter = adminActionsLimiter.retryAfterSeconds(rateKey);
    return jsonError('请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 4. 查询
  const { id } = await params;
  const user = getUserById(id);
  if (!user) {
    return NextResponse.json({ error: '用户不存在' }, { status: 404 });
  }

  return NextResponse.json({ user });
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // 1. 超级管理员身份校验（仅 root 可编辑用户）
  const admin = requireRoot(req);
  if (!admin.ok) return admin.response;

  // 2. Origin 白名单校验（写操作）
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 3. 速率限制
  const ip = getClientIp(req);
  const rateKey = `admin-action:${ip}`;
  if (!adminActionsLimiter.check(rateKey)) {
    const retryAfter = adminActionsLimiter.retryAfterSeconds(rateKey);
    return jsonError('请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 4. Content-Type + JSON 解析
  const parsed = await parseJsonBody<AdminUserUpdate>(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  // 5. 字段校验
  if (
    body.role !== undefined &&
    body.role !== 'user' &&
    body.role !== 'admin'
  ) {
    return jsonError('角色必须为 user 或 admin', 400);
  }
  if (body.isActive !== undefined && typeof body.isActive !== 'boolean') {
    return jsonError('isActive 必须为布尔值', 400);
  }

  // 6. 更新
  const { id } = await params;
  try {
    const user = updateUserByAdmin(admin.user.id, id, body);
    return NextResponse.json({ user });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // 1. 超级管理员身份校验（仅 root 可硬删除用户）
  const admin = requireRoot(req);
  if (!admin.ok) return admin.response;

  // 2. Origin 白名单校验（写操作）
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 3. 速率限制
  const ip = getClientIp(req);
  const rateKey = `admin-action:${ip}`;
  if (!adminActionsLimiter.check(rateKey)) {
    const retryAfter = adminActionsLimiter.retryAfterSeconds(rateKey);
    return jsonError('请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 4. 删除
  const { id } = await params;
  try {
    deleteUserByAdmin(admin.user.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
