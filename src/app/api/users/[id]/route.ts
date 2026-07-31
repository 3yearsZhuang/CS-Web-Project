/**
 * @file 公开用户资料 API — GET /api/users/:id
 *
 * GET: 获取用户公开资料（无需登录）
 *   - 基本信息：displayName, bio, avatarUrl, githubUrl, websiteUrl, techTags
 *   - 论坛统计：主题数、回复数
 *   - 考试统计：参加考试数、通过数
 */
import { NextResponse } from 'next/server';
import { getDb } from '@/shared/db';
import { getSession } from '@/modules/auth/server';
import { getCookieValue } from '@/shared/security/security';
import { AUTH_COOKIE_NAME } from '@/modules/auth/types/constants';
import { maskEmail } from '@/shared/utils';

export const runtime = 'nodejs';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  const session = token ? getSession(token) : null;
  const isLoggedIn = session !== null;

  const db = getDb();

  const row = db.prepare(
    `SELECT id, email, display_name, bio, avatar_url, avatar_type, github_url, website_url, tech_tags, role, created_at
     FROM users WHERE id = ? AND is_active = 1`,
  ).get(id) as {
    id: string;
    email: string;
    display_name: string | null;
    bio: string | null;
    avatar_url: string | null;
    avatar_type: string | null;
    github_url: string | null;
    website_url: string | null;
    tech_tags: string | null;
    role: string;
    created_at: string;
  } | undefined;

  if (!row) {
    return NextResponse.json({ error: '用户不存在' }, { status: 404 });
  }

  let techTags: string[] = [];
  if (row.tech_tags) {
    try { techTags = JSON.parse(row.tech_tags); } catch { /* ignore */ }
  }

  const topicCount = (db.prepare(
    "SELECT COUNT(*) as cnt FROM forum_topics WHERE author_id = ? AND status = 'published'",
  ).get(id) as { cnt: number }).cnt;

  const replyCount = (db.prepare(
    "SELECT COUNT(*) as cnt FROM forum_replies WHERE author_id = ? AND status = 'published'",
  ).get(id) as { cnt: number }).cnt;

  const examCount = (db.prepare(
    `SELECT COUNT(DISTINCT ea.exam_id) as cnt
     FROM exam_attempts ea
     JOIN exams e ON ea.exam_id = e.id
     WHERE ea.user_id = ? AND e.status = 'ended'`,
  ).get(id) as { cnt: number }).cnt;

  const examPassedCount = (db.prepare(
    `SELECT COUNT(DISTINCT ea.exam_id) as cnt
     FROM exam_attempts ea
     JOIN exams e ON ea.exam_id = e.id
     WHERE ea.user_id = ? AND e.status = 'ended'
     GROUP BY ea.exam_id
     HAVING SUM(ea.score) >= (
       SELECT SUM(eq.score) FROM exam_questions eq WHERE eq.exam_id = ea.exam_id
     ) * 0.6`,
  ).get(id) as { cnt: number } | undefined)?.cnt ?? 0;

  return NextResponse.json({
    user: {
      id: row.id,
      email: isLoggedIn ? maskEmail(row.email) ?? undefined : undefined,
      displayName: row.display_name,
      bio: row.bio,
      avatarUrl: row.avatar_url,
      avatarType: row.avatar_type ?? 'initial',
      githubUrl: row.github_url,
      websiteUrl: row.website_url,
      techTags,
      role: row.role,
      createdAt: row.created_at,
    },
    stats: {
      topicCount,
      replyCount,
      examCount,
      examPassedCount,
    },
  });
}