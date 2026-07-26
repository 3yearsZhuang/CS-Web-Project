/**
 * @file 任务认领 API — POST / DELETE /api/tools/task/[id]/claim
 */
import { NextResponse } from 'next/server';
import { getSession } from '@/server/auth';
import { claimTask, cancelClaim } from '@/server/tools/task';
import { getDb } from '@/server/db';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import { getCookieValue } from '@/lib/security';

export const runtime = 'nodejs';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const session = getSession(token);
  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const { id } = await params;

  try {
    let body: { note?: string } = {};
    try {
      body = await req.json();
    } catch { /* no body */ }

    const result = claimTask(session.user.id, id, body.note);
    return NextResponse.json({ claim: result });
  } catch (e: any) {
    const statusMap: Record<string, number> = {
      NOT_FOUND: 404,
      INVALID_STATUS: 400,
      CLAIM_LIMIT: 409,
      ALREADY_CLAIMED: 409,
      VALIDATION_ERROR: 400,
    };
    return NextResponse.json({ error: e.message }, { status: statusMap[e.name] || 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const session = getSession(token);
  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const db = getDb();
    const claimRow = db.prepare('SELECT id FROM task_claims WHERE task_id = ? AND user_id = ? AND status = ?').get(id, session.user.id, 'claimed') as { id: string } | undefined;
    if (!claimRow) {
      return NextResponse.json({ error: '认领不存在' }, { status: 404 });
    }
    cancelClaim(session.user.id, claimRow.id);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    const statusMap: Record<string, number> = {
      NOT_FOUND: 404,
      INVALID_STATUS: 400,
    };
    return NextResponse.json({ error: e.message }, { status: statusMap[e.name] || 500 });
  }
}
