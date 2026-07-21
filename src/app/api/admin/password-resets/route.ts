/**
 * @file 密码重置申请列表 API 路由 — GET /api/admin/password-resets
 *
 * GET: 管理员查看密码重置申请列表，支持 status 查询参数过滤。
 *
 * 安全控制：
 *   - 必须管理员（requireAdmin 实时从 DB 读取 role 与 is_active）
 *   - Origin 白名单校验
 *   - 速率限制 admin-action:${ip}
 *   - status 查询参数过滤（默认 pending，可选 approved / rejected）
 */
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/server/admin';
import {
  listResetRequests,
  type ResetRequestStatus,
} from '@/server/password-reset';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  adminActionsLimiter,
} from '@/lib/security';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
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
  const rateKey = `admin-action:${ip}`;
  if (!adminActionsLimiter.check(rateKey)) {
    const retryAfter = adminActionsLimiter.retryAfterSeconds(rateKey);
    return jsonError('请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 4. 解析 status 查询参数（默认 pending）
  const url = new URL(req.url);
  const statusParam = url.searchParams.get('status') || 'pending';
  const validStatuses: ResetRequestStatus[] = ['pending', 'approved', 'rejected'];
  const status = validStatuses.includes(statusParam as ResetRequestStatus)
    ? (statusParam as ResetRequestStatus)
    : 'pending';

  // 5. 查询并返回
  const requests = listResetRequests(status);
  return NextResponse.json({ requests });
}
