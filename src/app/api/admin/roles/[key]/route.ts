/**
 * @file 角色 CRUD API — GET/PATCH/DELETE /api/admin/roles/[key]
 *
 * GET:    获取单个角色详情 — 仅 root
 * PATCH:  更新角色元数据（displayName / description）— 仅 root
 * DELETE: 删除自定义角色（内置角色不可删除）— 仅 root
 *
 * 安全控制：
 *   - 仅 root 可访问（requireRoot）
 *   - Origin 白名单 + JSON Content-Type
 *   - 速率限制 admin-action:${ip}
 *   - 写操作记录到 admin_actions 审计表
 */
import { NextResponse } from 'next/server';
import { requireRoot } from '@/server/admin';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  parseJsonBody,
  adminActionsLimiter,
} from '@/lib/security';
import { getRole, updateRole, deleteRole } from '@/server/roles';
import { z } from 'zod';

const updateRoleSchema = z.object({
  displayName: z.string().min(1, '角色名称不能为空').max(32, '角色名称不超过 32 字符').optional(),
  description: z.string().max(200, '角色描述不超过 200 字符').optional(),
});

export const runtime = 'nodejs';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const admin = requireRoot(req);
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

  const { key } = await params;
  try {
    const role = getRole(key);
    return NextResponse.json({ role });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = updateRoleSchema.safeParse(parsed.body);
  if (!result.success) {
    return jsonError(result.error.issues[0]?.message || '请求格式不正确', 400);
  }

  const admin = requireRoot(req);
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

  const { key } = await params;
  try {
    const role = updateRole(
      admin.user.id,
      key,
      result.data,
      { ip, userAgent: req.headers.get('user-agent') },
    );
    return NextResponse.json({ role });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const admin = requireRoot(req);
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

  const { key } = await params;
  try {
    deleteRole(admin.user.id, key, {
      ip,
      userAgent: req.headers.get('user-agent'),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
