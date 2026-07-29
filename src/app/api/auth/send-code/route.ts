/**
 * @file 发送验证码 API 路由 — POST /api/auth/send-code
 *
 * 接收 { email }，生成 6 位验证码并通过邮件发送。
 *
 * 安全控制（服务端强制）：
 *   - Content-Type 必须为 application/json
 *   - Origin / Referer 必须命中白名单
 *   - 每个 IP+邮箱每分钟最多 3 次（防邮件轰炸）
 *   - 邮箱格式严格校验
 *   - 开发环境（SMTP_HOST 为空）验证码输出到服务器控制台
 */
import { NextResponse } from 'next/server';
import { generateCode } from '@/modules/auth/server';
import { getDb } from '@/shared/db';
import {
  parseJsonBody,
  assertAllowedOrigin,
  jsonError,
  getClientIp,
  sendCodeLimiter,
} from '@/shared/security/security';
import { sendCodeSchema } from '@/shared/security/schemas';
import { createRequestLogger } from '@/shared/logger';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = sendCodeSchema.safeParse(parsed.body);
  if (!result.success) {
    return NextResponse.json({ error: '邮箱格式不正确' }, { status: 400 });
  }
  const { email } = result.data;

  const ip = getClientIp(req);
  const rateKey = `sendcode:${ip}:${email.toLowerCase()}`;
  if (!sendCodeLimiter.check(rateKey)) {
    const retryAfter = sendCodeLimiter.retryAfterSeconds(rateKey);
    return jsonError('请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(email.toLowerCase()) as { id: string } | undefined;
  if (existing) {
    return NextResponse.json(
      { error: '该邮箱已注册，请直接登录或使用忘记密码功能' },
      { status: 409 },
    );
  }

  const log = createRequestLogger(req);
  try {
    await generateCode(email);
  } catch (err) {
    log.error({ err }, '验证码发送失败');
    return NextResponse.json(
      { error: '验证码发送失败，请稍后再试' },
      { status: 500 },
    );
  }

  const isDev = !process.env.SMTP_HOST;
  return NextResponse.json({
    ok: true,
    message: '验证码已发送',
    ...(isDev ? { devHint: '请查看服务器控制台获取验证码' } : {}),
  });
}