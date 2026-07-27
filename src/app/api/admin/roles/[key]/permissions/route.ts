/**
 * @file 角色权限更新 API — PUT /api/admin/roles/[key]/permissions
 *
 * 全量替换指定角色的权限点列表 — 仅 root
 *
 * 安全控制：
 *   - 仅 root 可访问（requireRoot）
 *   - Origin 白名单 + JSON Content-Type
 *   - 速率限制 admin-action:${ip}
 *   - 受保护角色（root/user）权限不可修改
 *   - root_only 权限自动过滤（不授予非 root 角色）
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
import { updateRolePermissions } from '@/server/roles';
import { z } from 'zod';

const updatePermissionsSchema = z.object({
  permissions: z.array(z.string()),
});

export const runtime = 'nodejs';

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = updatePermissionsSchema.safeParse(parsed.body);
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
    const role = updateRolePermissions(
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
