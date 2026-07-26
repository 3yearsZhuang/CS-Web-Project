/**
 * @file 管理员博客管理 API — POST /api/admin/blog
 *
 * sub=publish  — 发布文章
 * sub=archive  — 归档文章
 * sub=delete   — 删除文章（需密码确认）
 */
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/server/admin';
import { publishPost, archivePost, deletePost } from '@/server/blog';
import { isAdminRole } from '@/server/auth/identity';
import { assertAllowedOrigin, errorResponse } from '@/lib/security';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  const params = req.nextUrl.searchParams;
  const sub = params.get('sub');
  const body = await req.json();

  if (sub === 'publish') {
    try {
      const post = publishPost(admin.user.id, body.postId);
      return NextResponse.json({ post });
    } catch (e: any) {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
  }

  if (sub === 'archive') {
    try {
      const post = archivePost(admin.user.id, body.postId);
      return NextResponse.json({ post });
    } catch (e: any) {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
  }

  if (sub === 'delete') {
    try {
      deletePost(admin.user.id, body.postId, isAdminRole(admin.user.role));
      return NextResponse.json({ ok: true });
    } catch (e: any) {
      return errorResponse(e);
    }
  }

  return NextResponse.json({ error: '未知操作' }, { status: 400 });
}
