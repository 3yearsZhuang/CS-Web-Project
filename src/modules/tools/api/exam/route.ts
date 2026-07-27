import { NextResponse } from 'next/server';
import { listExams } from '@/modules/tools/server/exam';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get('page') || '1', 10);
  const pageSize = parseInt(url.searchParams.get('pageSize') || '20', 10);

  try {
    const result = listExams({
      status: 'published',
      page: Number.isFinite(page) ? page : 1,
      pageSize: Number.isFinite(pageSize) ? pageSize : 20,
    });
    return NextResponse.json(result);
  } catch (err) {
    console.error('[Exam] 获取考试列表失败:', err);
    return NextResponse.json({ error: '获取考试列表失败' }, { status: 500 });
  }
}