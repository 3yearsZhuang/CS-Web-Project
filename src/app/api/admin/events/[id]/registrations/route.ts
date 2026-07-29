/**
 * @file 管理员活动报名列表 API
 */

import { NextResponse } from 'next/server';
import { getDb } from '@/modules/events/server';
import { requireAdmin } from '@/modules/admin/server';
import { assertAllowedOrigin, getClientIp, jsonError, errorResponse, adminActionsLimiter } from '@/shared/security/security';

export const runtime = 'nodejs';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  const ip = getClientIp(req);
  if (!adminActionsLimiter.check(`event-registrations:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  const { id } = await params;

  try {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT r.id, r.user_id, r.event_id, r.status, r.form_data, r.registered_at, r.cancelled_at,
                u.email, u.display_name
         FROM event_registrations r
         LEFT JOIN users u ON r.user_id = u.id
         WHERE r.event_id = ?
         ORDER BY r.registered_at ASC`,
      )
      .all(id) as Array<{
        id: string;
        user_id: string;
        event_id: string;
        status: string;
        form_data: string | null;
        registered_at: string;
        cancelled_at: string | null;
        email: string | null;
        display_name: string | null;
      }>;

    const registrations = rows.map((r) => {
      let formData: Record<string, string> | null = null;
      try {
        if (r.form_data) formData = JSON.parse(r.form_data) as Record<string, string>;
      } catch { /* ignore */ }
      return {
        id: r.id,
        userId: r.user_id,
        eventId: r.event_id,
        status: r.status,
        formData,
        registeredAt: r.registered_at,
        cancelledAt: r.cancelled_at,
        email: r.email,
        displayName: r.display_name,
      };
    });

    return NextResponse.json({ registrations });
  } catch (err) {
    return errorResponse(err);
  }
}