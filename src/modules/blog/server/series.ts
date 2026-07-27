import crypto from 'node:crypto';
import { getDb } from '@/shared/db';
import type { BlogSeries, BlogSeriesInput } from '../types';
import { generateSlug } from './utils';

interface BlogSeriesRow {
  id: string;
  title: string;
  description: string | null;
  slug: string;
  created_by: string;
  created_at: string;
}

export function createSeries(userId: string, input: BlogSeriesInput): BlogSeries {
  if (!input.title?.trim()) {
    const e = new Error('系列标题不能为空');
    e.name = 'VALIDATION_ERROR';
    throw e;
  }

  const db = getDb();
  const id = crypto.randomUUID();
  const slug = generateSlug(input.title);

  db.prepare(
    'INSERT INTO blog_series (id, title, description, slug, created_by) VALUES (?, ?, ?, ?, ?)',
  ).run(id, input.title.trim(), input.description?.trim() || null, slug, userId);

  return getSeriesById(id)!;
}

export function getSeriesById(seriesId: string): BlogSeries | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM blog_series WHERE id = ?').get(seriesId) as BlogSeriesRow | undefined;
  if (!row) return null;

  const postCount = (db.prepare('SELECT COUNT(*) AS c FROM blog_posts WHERE series_id = ?').get(seriesId) as { c: number }).c;

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    slug: row.slug,
    createdBy: row.created_by,
    createdAt: row.created_at,
    postCount,
  };
}

export function listSeries(): BlogSeries[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM blog_series ORDER BY created_at DESC').all() as BlogSeriesRow[];

  return rows.map((row) => {
    const postCount = (db.prepare('SELECT COUNT(*) AS c FROM blog_posts WHERE series_id = ?').get(row.id) as { c: number }).c;
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      slug: row.slug,
      createdBy: row.created_by,
      createdAt: row.created_at,
      postCount,
    };
  });
}

export function deleteSeries(userId: string, seriesId: string, isAdmin: boolean): void {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM blog_series WHERE id = ?').get(seriesId) as BlogSeriesRow | undefined;
  if (!existing) {
    const e = new Error('系列不存在');
    e.name = 'NOT_FOUND';
    throw e;
  }
  if (!isAdmin && existing.created_by !== userId) {
    const e = new Error('无权删除他人系列');
    e.name = 'FORBIDDEN';
    throw e;
  }

  db.prepare('UPDATE blog_posts SET series_id = NULL WHERE series_id = ?').run(seriesId);
  db.prepare('DELETE FROM blog_series WHERE id = ?').run(seriesId);
}