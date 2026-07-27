/**
 * @file 成员名录模块 — 共享类型
 */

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