/**
 * @file 忘记密码申请 API 路由 — POST /api/auth/forgot-password
 *
 * 接收 { email }，创建密码重置申请，等待管理员审批。
 *
 * 安全控制（服务端强制）：
 *   - Content-Type 必须为 application/json
 *   - Origin / Referer 必须命中白名单
 *   - 每个 IP 每分钟最多 3 次（防滥用）
 *   - 邮箱格式校验
 *   - 防枚举：无论邮箱是否注册都返回相同成功消息
 */
import { NextResponse } from 'next/server';
import { createResetRequest } from '@/server/password-reset';
import { EMAIL_REGEX } from '@/lib/auth-constants';
import {
  parseJsonBody,
  assertAllowedOrigin,
  jsonError,
  getClientIp,
  forgotPasswordLimiter,
} from '@/lib/security';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function POST(req: Request) {
  // 1. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 2. Content-Type + JSON 解析
  const parsed = await parseJsonBody<{ email?: unknown }>(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const email = typeof body.email === 'string' ? body.email.trim() : '';

  // 3. 邮箱格式校验
  if (!EMAIL_REGEX.test(email)) {
    return NextResponse.json({ error: '邮箱格式不正确' }, { status: 400 });
  }

  // 4. 速率限制：按 IP（防滥用）
  const ip = getClientIp(req);
  const rateKey = `forgotpwd:${ip}`;
  if (!forgotPasswordLimiter.check(rateKey)) {
    const retryAfter = forgotPasswordLimiter.retryAfterSeconds(rateKey);
    return jsonError('请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 5. 创建申请（防枚举：不向客户端区分邮箱是否已注册）
  try {
    createResetRequest(email);
  } catch (err) {
    console.error('[Auth] 创建忘记密码申请失败:', err);
    // 不向客户端暴露错误细节，返回统一成功消息
  }

  // 6. 返回统一成功消息（防枚举）
  return NextResponse.json({
    ok: true,
    message: '如该邮箱已注册，您的申请已提交，请等待管理员处理',
  });
}
