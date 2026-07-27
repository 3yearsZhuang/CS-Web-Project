/**
 * @file 博客模块 — 共享类型
 */

export type BlogPostStatus = 'draft' | 'published' | 'archived';

export interface BlogPostInput {
  title: string;
  excerpt?: string;
  contentMarkdown: string;
  coverImage?: string;
  category?: string;
  tags?: string[];
  seriesId?: string;
  seriesOrder?: number;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  contentMarkdown: string;
  coverImage: string | null;
  category: string;
  tags: string[];
  status: BlogPostStatus;
  authorId: string;
  authorName: string | null;
  seriesId: string | null;
  seriesOrder: number;
  viewCount: number;
  likeCount: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BlogSeries {
  id: string;
  title: string;
  description: string | null;
  slug: string;
  createdBy: string;
  createdAt: string;
  postCount: number;
}

export interface BlogSeriesInput {
  title: string;
  description?: string;
}

export interface BlogListOptions {
  status?: BlogPostStatus;
  category?: string;
  authorId?: string;
  seriesId?: string;
  tag?: string;
  page?: number;
  pageSize?: number;
}

export const VALID_CATEGORIES = ['general', 'frontend', 'backend', 'devops', 'algorithm', 'design', 'tutorial', 'essay'];
export const VALID_STATUSES: BlogPostStatus[] = ['draft', 'published', 'archived'];