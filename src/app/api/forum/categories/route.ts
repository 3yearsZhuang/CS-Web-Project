/**
 * @file 版块列表 API — GET /api/forum/categories
 *
 * 公开读取，无需登录。返回所有版块（按 sort_order 升序），含统计数。
 */
import { NextResponse } from 'next/server';
import { listCategories } from '@/server/forum';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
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
