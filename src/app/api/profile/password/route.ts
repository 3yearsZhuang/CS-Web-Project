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
import {
  getSession,
  authenticateUser,
  hashPassword,
  isPasswordInHistory,
  recordPasswordHistory,
} from '@/modules/auth/server';
import { getDb } from '@/shared/db';
import { AUTH_COOKIE_NAME } from '@/modules/auth/types/constants';
import { PASSWORD_MAX_LENGTH } from '@/modules/auth/types/constants';
import {
  parseJsonBody,
  assertAllowedOrigin,
  getCookieValue,
  getClientIp,
  jsonError,
  profileUpdateLimiter,
} from '@/shared/security/security';
import { changePasswordSchema } from '@/shared/security/schemas';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }
  const session = getSession(token);
  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rateKey = `profile-password:${ip}`;
  if (!profileUpdateLimiter.check(rateKey)) {
    const retryAfter = profileUpdateLimiter.retryAfterSeconds(rateKey);
    return jsonError('请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = changePasswordSchema.safeParse(parsed.body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.issues[0]?.message || '请求格式不正确' },
      { status: 400 },
    );
  }
  const { currentPassword, newPassword } = result.data;

  if (currentPassword.length > PASSWORD_MAX_LENGTH) {
    return NextResponse.json({ error: '当前密码错误' }, { status: 400 });
  }

  const user = authenticateUser(session.user.email, currentPassword);
  if (!user) {
    return NextResponse.json({ error: '当前密码错误' }, { status: 400 });
  }

  const db = getDb();

  // 历史密码复用检测：新密码不能与最近 N 次历史密码相同
  if (isPasswordInHistory(session.user.id, newPassword)) {
    return NextResponse.json(
      { error: '新密码不能与最近使用过的密码相同' },
      { status: 400 },
    );
  }

  // 记录旧密码到历史表（在更新前获取当前哈希）
  const oldRow = db
    .prepare('SELECT password_hash FROM users WHERE id = ?')
    .get(session.user.id) as { password_hash: string } | undefined;
  if (oldRow?.password_hash) {
    recordPasswordHistory(session.user.id, oldRow.password_hash);
  }

  const passwordHash = hashPassword(newPassword);
  db.prepare(
    "UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?",
  ).run(passwordHash, session.user.id);

  db.prepare('DELETE FROM sessions WHERE user_id = ? AND id != ?').run(
    session.user.id,
    session.session.id,
  );

  return NextResponse.json({ ok: true });
}