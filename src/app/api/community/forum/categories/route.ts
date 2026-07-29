/**
 * @file 论坛分类 API
 */

import { NextResponse } from 'next/server';
import { listCategories } from '@/modules/community/server';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const categories = listCategories();
    return NextResponse.json({ items: categories });
  } catch (err) {
    console.error('[Forum] 获取版块列表失败:', err);
    return NextResponse.json({ error: '获取版块列表失败' }, { status: 500 });
  }
}
