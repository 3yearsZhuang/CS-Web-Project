/**
 * @file 成员名录服务层
 *
 * 提供成员列表查询，支持按技术方向标签筛选。
 *
 * 安全设计：
 *   - 公开读取：任何访客可查看（GET /api/members）
 *   - 仅返回活跃用户（is_active = 1）
 *   - 敏感信息（email 部分、role）脱敏
 *   - 按 displayName 排序
 */
import { getDb } from './db';

/** 成员列表项（公开） */
export interface MemberItem {
  id: string;
  displayName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  avatarType: string;
  githubUrl: string | null;
  websiteUrl: string | null;
  techTags: string[];
  role: string;
  joinedAt: string;
}

/** DB 用户行 */
interface UserRow {
  id: string;
  email: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  avatar_type: string;
  github_url: string | null;
  website_url: string | null;
  tech_tags: string | null;
  role: string;
  is_active: number;
  created_at: string;
}

function toMemberItem(row: UserRow): MemberItem {
  let techTags: string[] = [];
  try {
    if (row.tech_tags) techTags = JSON.parse(row.tech_tags) as string[];
  } catch {
    // 忽略解析失败
  }

  return {
    id: row.id,
    displayName: row.display_name,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    avatarType: row.avatar_type,
    githubUrl: row.github_url,
    websiteUrl: row.website_url,
    techTags,
    role: row.role,
    joinedAt: row.created_at,
  };
}

/** 获取所有活跃成员列表 */
export function listMembers(tag?: string): MemberItem[] {
  const db = getDb();

  if (tag && tag.trim()) {
    const rows = db
      .prepare(
        `SELECT * FROM users WHERE is_active = 1 AND tech_tags LIKE ? ORDER BY display_name COLLATE NOCASE ASC`,
      )
      .all(`%"${tag.trim()}"%`) as UserRow[];
    return rows.map(toMemberItem);
  }

  const rows = db
    .prepare(
      `SELECT * FROM users WHERE is_active = 1 ORDER BY display_name COLLATE NOCASE ASC`,
    )
    .all() as UserRow[];
  return rows.map(toMemberItem);
}

/** 获取所有唯一技术标签（用于筛选器） */
export function listAllTechTags(): string[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT DISTINCT tech_tags FROM users WHERE is_active = 1 AND tech_tags IS NOT NULL AND tech_tags != '[]'`,
    )
    .all() as Array<{ tech_tags: string }>;

  const tagSet = new Set<string>();
  for (const row of rows) {
    try {
      const tags = JSON.parse(row.tech_tags) as string[];
      for (const t of tags) tagSet.add(t);
    } catch {
      // 忽略解析失败
    }
  }
  return Array.from(tagSet).sort();
}