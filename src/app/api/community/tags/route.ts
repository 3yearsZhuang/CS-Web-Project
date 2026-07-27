/**
 * @file 社区聚合标签 API — GET /api/community/tags
 *
 * 返回跨模块的聚合标签列表，用于前端筛选器。
 */
import { NextResponse } from 'next/server';
import { getFeedTags } from '@/modules/community/server';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const tags = getFeedTags();
    return NextResponse.json({ tags });
  } catch (err) {
    console.error('[Community] 标签查询失败:', err);
    return NextResponse.json({ error: '获取标签失败' }, { status: 500 });
  }
}
