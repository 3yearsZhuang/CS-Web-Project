import { NextResponse } from 'next/server';
import { batchUpdateEvents, type EventCategory, type EventStatus } from '@/server/events';
import { requireAdmin } from '@/server/admin';
import {
  parseJsonBody,
  assertAllowedOrigin,
  jsonError,
  adminActionsLimiter,
  getClientIp,
} from '@/lib/security';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  const ip = getClientIp(req);
  if (!adminActionsLimiter.check(`events-batch:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  const parsed = await parseJsonBody<{
    eventIds: string[];
    status?: EventStatus | null;
    category?: EventCategory;
  }>(req);
  if (!parsed.ok) return parsed.response;

  const { eventIds, status, category } = parsed.body;

  if (!Array.isArray(eventIds) || eventIds.length === 0) {
    return jsonError('请选择至少一个活动', 400);
  }

  if (!status && !category) {
    return jsonError('请指定操作（修改状态或类别）', 400);
  }

  const result = batchUpdateEvents(admin.user.id, eventIds, { status, category });
  return NextResponse.json(result);
}
