/**
 * @file 发送验证码 API 路由 — POST /api/auth/send-code
 *
 * 接收 { email }，生成 6 位验证码并通过邮件发送。
 *
 * 安全控制（服务端强制）：
 *   - Content-Type 必须为 application/json
 *   - Origin / Referer 必须命中白名单
 *   - 每个 IP+邮箱 每分钟最多 3 次（防邮件轰炸）
 *   - 邮箱格式严格校验
 *   - 开发环境（SMTP_HOST 为空）验证码输出到服务器控制台
 */
import { NextResponse } from 'next/server';
import { generateCode } from '@/server/verification-code';
import { getDb } from '@/server/db';
import { EMAIL_REGEX } from '@/lib/auth-constants';
import {
  parseJsonBody,
  assertAllowedOrigin,
  jsonError,
  getClientIp,
  sendCodeLimiter,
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

  // 4. 速率限制：按 IP + 邮箱（防邮件轰炸）
  const ip = getClientIp(req);
  const rateKey = `sendcode:${ip}:${email.toLowerCase()}`;
  if (!sendCodeLimiter.check(rateKey)) {
    const retryAfter = sendCodeLimiter.retryAfterSeconds(rateKey);
    return jsonError('请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 5. 注册验证码仅用于新用户注册：已注册邮箱不可发送验证码
  //    防止向已注册用户发垃圾验证码 + 避免注册时验证码被消耗后才报 409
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

  // 6. 生成并发送验证码
  try {
    await generateCode(email);
  } catch (err) {
    console.error('[Auth] 验证码发送失败:', err);
    return NextResponse.json(
      { error: '验证码发送失败，请稍后再试' },
      { status: 500 },
    );
  }

  // 7. 返回（开发环境提示查看控制台）
  const isDev = !process.env.SMTP_HOST;
  return NextResponse.json({
    ok: true,
    message: '验证码已发送',
    ...(isDev ? { devHint: '请查看服务器控制台获取验证码' } : {}),
  });
}
