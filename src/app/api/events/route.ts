/**
 * @file 活动 API — GET /api/events
 *
 * 公开读取：任何访客可查看活动列表（按 category 过滤）。
 * 写操作通过 /api/admin/events 路由（需管理员权限）。
 */
import { NextResponse } from 'next/server';
import { listEvents, type EventCategory } from '@/server/events';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const category = url.searchParams.get('category');

  // category 参数校验：仅允许 plan / archive / 不传（返回全部）
  if (category && category !== 'plan' && category !== 'archive') {
    return NextResponse.json({ error: 'category 参数无效' }, { status: 400 });
  }

  const events = listEvents(
    category === 'plan' || category === 'archive' ? (category as EventCategory) : undefined,
  );
  return NextResponse.json({ events });
}
