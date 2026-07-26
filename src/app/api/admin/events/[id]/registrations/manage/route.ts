import { NextResponse } from 'next/server';
import { adminAddRegistration, adminUpdateRegistrationStatus } from '@/server/events';
import { requireAdmin } from '@/server/admin';
import {
  parseJsonBody,
  assertAllowedOrigin,
  jsonError,
  errorResponse,
  adminActionsLimiter,
  getClientIp,
} from '@/lib/security';

export const runtime = 'nodejs';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  const ip = getClientIp(req);
  if (!adminActionsLimiter.check(`registrations-manage:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  const { id: eventId } = await params;
  const parsed = await parseJsonBody<{ userId: string; formData?: Record<string, string> }>(req);
  if (!parsed.ok) return parsed.response;

  const { userId, formData } = parsed.body;
  if (!userId || typeof userId !== 'string') {
    return jsonError('用户 ID 不能为空', 400);
  }

  try {
    const result = adminAddRegistration(admin.user.id, userId, eventId, formData);
    return NextResponse.json({ ok: true, registration: result.registration }, { status: 201 });
  } catch (err) {
    return errorResponse(err, {
      NOT_FOUND: '活动不存在',
      ALREADY_REGISTERED: '该用户已报名此活动',
      FULL: '活动名额已满',
    });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  const ip = getClientIp(req);
  if (!adminActionsLimiter.check(`registrations-manage:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  const parsed = await parseJsonBody<{
    registrationId: string;
    status: 'cancelled' | 'waitlisted' | 'registered';
  }>(req);
  if (!parsed.ok) return parsed.response;

  const { registrationId, status } = parsed.body;
  if (!registrationId || typeof registrationId !== 'string') {
    return jsonError('报名记录 ID 不能为空', 400);
  }
  if (!['cancelled', 'waitlisted', 'registered'].includes(status)) {
    return jsonError('无效的状态', 400);
  }

  try {
    adminUpdateRegistrationStatus(admin.user.id, registrationId, status);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, {
      NOT_FOUND: '报名记录不存在',
    });
  }
}
