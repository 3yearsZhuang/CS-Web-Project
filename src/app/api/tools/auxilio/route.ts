/**
 * @file Auxilio Agent API 路由 — GET /api/tools/auxilio
 *
 * GET: 返回当前用户的学习分析结果
 */
import { NextResponse } from 'next/server';
import { getSession } from '@/server/auth';
import { analyzeLearningProfile } from '@/server/tools/agent';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import { getCookieValue } from '@/lib/security';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const session = getSession(token);
  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const analysis = analyzeLearningProfile(session.user.id);
  return NextResponse.json({ analysis });
}