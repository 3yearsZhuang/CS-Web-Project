/**
 * @file 登出 API 路由 — POST /api/auth/logout
 *
 * 从 cookie 读取 session token，删除 session，清除 cookie。
 *
 * 安全控制：
 *   - Origin 白名单校验（防 Login CSRF）
 *   - Cookie 在生产环境启用 Secure 标志
 *
 * 说明：logout 不需要 Content-Type 校验，因为：
 *   1. body 为空，无 JSON 注入面
 *   2. CSRF 攻击登出的危害仅为强制下线，无数据外泄
 *   3. Origin 白名单已提供充分的 CSRF 防御
 */
import { NextResponse } from 'next/server';
import { deleteSession } from '@/server/auth';
import { AUTH_COOKIE_NAME, COOKIE_SECURE } from '@/lib/auth-constants';
import { assertAllowedOrigin } from '@/lib/security';

export async function POST(req: Request) {
  // 1. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  const cookieHeader = req.headers.get('cookie') || '';
  const token = cookieHeader
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${AUTH_COOKIE_NAME}=`))
    ?.split('=')[1];

  if (token) {
    try {
      deleteSession(token);
    } catch (err) {
      console.error('[Auth] 登出时删除 session 失败:', err);
    }
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    secure: COOKIE_SECURE,
  });
  return res;
}
