/**
 * @file 个人资料服务
 *
 * 提供用户资料的读取、更新、头像管理、活动记录查询。
 *
 * 安全设计（identity-and-secrets specialist）：
 *   - userId 始终从 session 获取，不接受客户端传入
 *   - 所有更新操作限定当前用户范围
 *   - 输入字段长度与格式校验
 *   - 头像上传文件类型/大小校验
 */

import path from 'node:path';
import fs from 'node:fs';
import { getDb } from '@/shared/db';
import { logger } from '@/shared/logger';
import { toSafeUser, type SafeUser, type UserRow } from '@/modules/auth/server';
import { isValidPresetId, getPresetById } from '@/shared/config/avatar-presets';
import { validateProfileFields, type ProfileFields } from '../types';
import { validateTechTags } from '@/shared/utils/tech-tags';
import { validateImageMagicBytes } from '@/shared/utils/image-utils';

/**
 * 个人资料可编辑字段
 *
 * 与 `ProfileFields` 同构，作为公共类型别名供 API 路由使用。
 */
export type ProfileUpdate = ProfileFields & {
  /** 技术方向标签（可选，key 数组） */
  techTags?: string[];
};

/** 头像上传限制 */
export const AVATAR_LIMITS = {
  MAX_SIZE: 2 * 1024 * 1024,
  ALLOWED_MIME: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const,
  ALLOWED_EXT: ['.jpg', '.jpeg', '.png', '.webp', '.gif'] as const,
} as const;

/** 活动参与记录 */
export interface ActivityParticipation {
  id: string;
  activityTitle: string;
  activityDate: string;
  role: string | null;
  createdAt: string;
}

/**
 * 获取用户完整资料（含活动记录）
 */
export function getProfile(userId: string): {
  user: SafeUser;
  activities: ActivityParticipation[];
} | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as UserRow | undefined;
  if (!row) return null;

  const activities = db
    .prepare(
      'SELECT id, activity_title, activity_date, role, created_at FROM activity_participations WHERE user_id = ? ORDER BY activity_date DESC',
    )
    .all(userId) as Array<{
    id: string;
    activity_title: string;
    activity_date: string;
    role: string | null;
    created_at: string;
  }>;

  return {
    user: toSafeUser(row),
    activities: activities.map((a) => ({
      id: a.id,
      activityTitle: a.activity_title,
      activityDate: a.activity_date,
      role: a.role,
      createdAt: a.created_at,
    })),
  };
}

/** 更新用户资料 — 输入校验失败抛 Error('VALIDATION_ERROR') */
export function updateProfile(userId: string, update: ProfileUpdate): SafeUser {
  const validation = validateProfileFields(update);
  if (!validation.ok) {
    const err = new Error(validation.error || '输入校验失败');
    err.name = 'VALIDATION_ERROR';
    throw err;
  }

  const db = getDb();
  const sets: string[] = [];
  const values: unknown[] = [];

  if (validation.clean.displayName !== undefined) {
    sets.push('display_name = ?');
    values.push(validation.clean.displayName);
  }
  if (validation.clean.bio !== undefined) {
    sets.push('bio = ?');
    values.push(validation.clean.bio);
  }
  if (validation.clean.githubUrl !== undefined) {
    sets.push('github_url = ?');
    values.push(validation.clean.githubUrl);
  }
  if (validation.clean.websiteUrl !== undefined) {
    sets.push('website_url = ?');
    values.push(validation.clean.websiteUrl);
  }
  if (update.techTags !== undefined) {
    const tagsValidation = validateTechTags(update.techTags);
    if (!tagsValidation.ok) {
      const err = new Error(tagsValidation.error);
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
    sets.push('tech_tags = ?');
    values.push(JSON.stringify(tagsValidation.tags));
  }

  if (sets.length === 0) {
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as UserRow;
    return toSafeUser(row);
  }

  sets.push("updated_at = datetime('now')");
  values.push(userId);

  db.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(...values);

  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as UserRow;
  return toSafeUser(row);
}

/** 设置预设头像 — 预设 ID 无效时抛 Error('INVALID_PRESET') */
export function setPresetAvatar(userId: string, presetId: number): SafeUser {
  if (!isValidPresetId(presetId)) {
    const err = new Error('无效的预设头像 ID');
    err.name = 'INVALID_PRESET';
    throw err;
  }

  const preset = getPresetById(presetId)!;
  const db = getDb();

  db.prepare(
    "UPDATE users SET avatar_url = ?, avatar_type = 'preset', updated_at = datetime('now') WHERE id = ?",
  ).run(preset.url, userId);

  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as UserRow;
  return toSafeUser(row);
}

/**
 * 保存上传的头像文件
 *
 * 安全控制：
 *   - 文件大小校验（≤ 2MB）
 *   - MIME 类型白名单
 *   - 文件扩展名白名单
 *   - 文件名使用 userId + timestamp，不使用原始文件名
 *   - 存储路径限定在 data/avatars/ 下
 *
 * 抛 Error('FILE_TOO_LARGE' | 'INVALID_TYPE' | 'SAVE_FAILED')。
 */
export function saveUploadedAvatar(
  userId: string,
  fileBuffer: Buffer,
  mimeType: string,
  originalName: string,
): SafeUser {
  if (fileBuffer.length > AVATAR_LIMITS.MAX_SIZE) {
    const err = new Error(`文件大小不能超过 ${AVATAR_LIMITS.MAX_SIZE / 1024 / 1024}MB`);
    err.name = 'FILE_TOO_LARGE';
    throw err;
  }

  if (!AVATAR_LIMITS.ALLOWED_MIME.includes(mimeType as (typeof AVATAR_LIMITS.ALLOWED_MIME)[number])) {
    const err = new Error('仅支持 JPEG / PNG / WebP / GIF 格式');
    err.name = 'INVALID_TYPE';
    throw err;
  }

  const ext = path.extname(originalName).toLowerCase();
  if (!AVATAR_LIMITS.ALLOWED_EXT.includes(ext as (typeof AVATAR_LIMITS.ALLOWED_EXT)[number])) {
    const err = new Error('文件扩展名不被允许');
    err.name = 'INVALID_TYPE';
    throw err;
  }

  if (!validateImageMagicBytes(fileBuffer)) {
    const err = new Error('文件内容与声明类型不匹配');
    err.name = 'INVALID_TYPE';
    throw err;
  }

  const avatarsDir = path.join(process.cwd(), 'data', 'avatars');
  if (!fs.existsSync(avatarsDir)) {
    fs.mkdirSync(avatarsDir, { recursive: true });
  }

  const timestamp = Date.now();
  const filename = `${userId}-${timestamp}${ext}`;
  const filePath = path.join(avatarsDir, filename);

  try {
    fs.writeFileSync(filePath, fileBuffer);
  } catch (e) {
    logger.error({ err: e }, '头像保存失败');
    const err = new Error('头像保存失败');
    err.name = 'SAVE_FAILED';
    throw err;
  }

  const db = getDb();
  const avatarUrl = `/api/avatars/${filename}`;

  const oldRow = db.prepare('SELECT avatar_url, avatar_type FROM users WHERE id = ?').get(userId) as
    | { avatar_url: string | null; avatar_type: string | null }
    | undefined;
  if (oldRow?.avatar_type === 'uploaded' && oldRow.avatar_url) {
    const oldFilename = path.basename(oldRow.avatar_url);
    const oldPath = path.join(avatarsDir, oldFilename);
    if (fs.existsSync(oldPath)) {
      try {
        fs.unlinkSync(oldPath);
      } catch {
        // 旧文件删除失败不阻塞流程
      }
    }
  }

  db.prepare(
    "UPDATE users SET avatar_url = ?, avatar_type = 'uploaded', updated_at = datetime('now') WHERE id = ?",
  ).run(avatarUrl, userId);

  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as UserRow;
  return toSafeUser(row);
}

/**
 * 读取上传的头像文件（供 API 路由服务）
 *
 * 安全：filename 仅允许 `[a-zA-Z0-9-]+\.(jpg|jpeg|png|webp|gif)` 格式，
 * 防止路径遍历攻击。
 */
export function readUploadedAvatar(filename: string): {
  data: Buffer;
  mimeType: string;
} | null {
  if (!/^[a-f0-9-]{36}-\d+\.(jpg|jpeg|png|webp|gif)$/i.test(filename)) {
    return null;
  }

  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return null;
  }

  const filePath = path.join(process.cwd(), 'data', 'avatars', filename);
  if (!fs.existsSync(filePath)) {
    return null;
  }

  const ext = path.extname(filename).toLowerCase();
  const mimeMap: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
  };

  try {
    const data = fs.readFileSync(filePath);
    return { data, mimeType: mimeMap[ext] || 'application/octet-stream' };
  } catch {
    return null;
  }
}