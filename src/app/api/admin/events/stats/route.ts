/**
 * @file 管理员活动统计 API — GET /api/admin/events/stats
 *
 * 返回所有活动的报名统计汇总（注册人数、取消人数、候补人数等）。
 */
import { NextResponse } from 'next/server';
import { getDb } from '@/modules/events/server';
import { requireAdmin } from '@/modules/admin/server';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  adminActionsLimiter,
} from '@/shared/security/security';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  const ip = getClientIp(req);
  if (!adminActionsLimiter.check(`events-stats:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  const db = getDb();

  const rows = db
    .prepare(
      `SELECT
        e.id,
        e.title,
        e.capacity,
        COUNT(er.id) as total_registrations,
        SUM(CASE WHEN er.status = 'registered' THEN 1 ELSE 0 END) as registered_count,
        SUM(CASE WHEN er.status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_count,
        SUM(CASE WHEN er.status = 'waitlisted' THEN 1 ELSE 0 END) as waitlisted_count
      FROM events e
      LEFT JOIN event_registrations er ON e.id = er.event_id
      GROUP BY e.id
      ORDER BY e.date DESC`,
    )
    .all() as Array<{
    id: string;
    title: string;
    capacity: number;
    total_registrations: number;
    registered_count: number;
    cancelled_count: number;
    waitlisted_count: number;
  }>;

  const stats = rows.map((row) => ({
    eventId: row.id,
    title: row.title,
    capacity: row.capacity || 0,
    total: row.total_registrations,
    registered: row.registered_count,
    cancelled: row.cancelled_count,
    waitlisted: row.waitlisted_count,
  }));

  return NextResponse.json({ stats });
}