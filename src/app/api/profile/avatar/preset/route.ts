/**
 * @file 预设头像选择 API 路由 — POST /api/profile/avatar/preset
 *
 * 接收 { presetId: number }，设置用户头像为指定预设。
 *
 * 安全控制：
 *   - 必须登录
 *   - Origin 白名单 + JSON Content-Type
 *   - presetId 必须在 1-6 范围内
 */
import { NextResponse } from 'next/server';
import { getSession } from '@/server/auth';
import { setPresetAvatar } from '@/server/profile';
import { AUTH_COOKIE_NAME } from '@/lib/auth-constants';
import {
  parseJsonBody,
  assertAllowedOrigin,
  getCookieValue,
} from '@/lib/security';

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
  const userId = session.user.id;

  // 3. Content-Type + JSON 解析
  const parsed = await parseJsonBody<{ presetId?: unknown }>(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  // 4. presetId 类型校验
  const presetId = typeof body.presetId === 'number' ? body.presetId : parseInt(String(body.presetId), 10);
  if (!Number.isInteger(presetId)) {
    return NextResponse.json({ error: '预设 ID 必须为整数' }, { status: 400 });
  }

  // 5. 设置预设头像
  try {
    const user = setPresetAvatar(userId, presetId);
    return NextResponse.json({ user });
  } catch (err) {
    if (err instanceof Error && err.name === 'INVALID_PRESET') {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error('[Profile] 预设头像设置失败:', err);
    return NextResponse.json({ error: '设置失败' }, { status: 500 });
  }
}
