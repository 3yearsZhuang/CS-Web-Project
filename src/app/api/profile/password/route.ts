/**
 * @file 修改密码 API 路由 — POST /api/profile/password
 *
 * 接收 { currentPassword, newPassword }，校验当前密码后更新为新密码。
 *
 * 安全控制（服务端强制）：
 *   - 必须登录（session cookie 校验）
 *   - Content-Type 必须为 application/json
 *   - Origin / Referer 必须命中白名单
 *   - 每个 IP 每分钟最多 10 次
 *   - 必须验证当前密码（authenticateUser 时序抗性，防枚举）
 *   - 新密码长度校验（6-1024，与注册一致）
 *   - 修改后删除所有其他 session（保留当前 session）
 */
import { NextResponse } from 'next/server';
import { getSession, authenticateUser, hashPassword } from '@/server/auth';
import { getDb } from '@/server/db';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import {
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
} from '@/lib/shared/auth-constants';
import {
  parseJsonBody,
  assertAllowedOrigin,
  getCookieValue,
  getClientIp,
  jsonError,
  profileUpdateLimiter,
} from '@/lib/security';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function POST(req: Request) {
  // 1. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 2. 登录校验
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }
  const session = getSession(token);
  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  // 3. 速率限制
  const ip = getClientIp(req);
  const rateKey = `profile-password:${ip}`;
  if (!profileUpdateLimiter.check(rateKey)) {
    const retryAfter = profileUpdateLimiter.retryAfterSeconds(rateKey);
    return jsonError('请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 4. Content-Type + JSON 解析
  const parsed = await parseJsonBody<{
    currentPassword?: unknown;
    newPassword?: unknown;
  }>(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const currentPassword =
    typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newPassword =
    typeof body.newPassword === 'string' ? body.newPassword : '';

  // 5. 新密码长度校验（含上限，防 scryptSync DoS）
  if (newPassword.length < PASSWORD_MIN_LENGTH) {
    return NextResponse.json({ error: '密码长度至少为 6 位' }, { status: 400 });
  }
  if (newPassword.length > PASSWORD_MAX_LENGTH) {
    return NextResponse.json({ error: '密码过长' }, { status: 400 });
  }

  // 5.1 当前密码长度上限校验（防 scryptDoS — 与 newPassword 一致 1024 字符上限）
  // 返回与"密码错误"相同的消息，避免基于响应差异的枚举攻击
  if (currentPassword.length === 0 || currentPassword.length > PASSWORD_MAX_LENGTH) {
    return NextResponse.json({ error: '当前密码错误' }, { status: 400 });
  }

  // 6. 校验当前密码（authenticateUser 内置时序抗性）
  const user = authenticateUser(session.user.email, currentPassword);
  if (!user) {
    return NextResponse.json({ error: '当前密码错误' }, { status: 400 });
  }

  // 7. 更新密码哈希
  const db = getDb();
  const passwordHash = hashPassword(newPassword);
  db.prepare(
    "UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?",
  ).run(passwordHash, session.user.id);

  // 8. 删除所有其他 session（保留当前 session，通过 session.session.id 区分）
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND id != ?').run(
    session.user.id,
    session.session.id,
  );

  return NextResponse.json({ ok: true });
}
