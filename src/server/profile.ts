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
import { getDb } from './db';
import type { SafeUser } from './auth';
import { toSafeUser, type UserRow } from './auth';
import { isValidPresetId, getPresetById } from '@/lib/avatar-presets';

/** 个人资料可编辑字段 */
export interface ProfileUpdate {
  displayName?: string | null;
  bio?: string | null;
  githubUrl?: string | null;
  websiteUrl?: string | null;
}

/** 字段长度限制 */
export const LIMITS = {
  DISPLAY_NAME_MAX: 32,
  BIO_MAX: 200,
  URL_MAX: 500,
} as const;

/** 头像上传限制 */
export const AVATAR_LIMITS = {
  MAX_SIZE: 2 * 1024 * 1024, // 2MB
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

/** URL 格式校验（http/https） */
function isValidUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/** 校验并清理个人资料更新字段 */
function validateProfileUpdate(update: ProfileUpdate): {
  ok: boolean;
  error?: string;
  clean: ProfileUpdate;
} {
  const clean: ProfileUpdate = {};

  if (update.displayName !== undefined) {
    const name = update.displayName?.trim() ?? '';
    if (name.length > LIMITS.DISPLAY_NAME_MAX) {
      return { ok: false, error: `显示名不能超过 ${LIMITS.DISPLAY_NAME_MAX} 个字符`, clean };
    }
    clean.displayName = name || null;
  }

  if (update.bio !== undefined) {
    const bio = update.bio?.trim() ?? '';
    if (bio.length > LIMITS.BIO_MAX) {
      return { ok: false, error: `个人简介不能超过 ${LIMITS.BIO_MAX} 个字符`, clean };
    }
    clean.bio = bio || null;
  }

  if (update.githubUrl !== undefined) {
    const url = update.githubUrl?.trim() ?? '';
    if (url && !isValidUrl(url)) {
      return { ok: false, error: 'GitHub 链接格式不正确', clean };
    }
    if (url.length > LIMITS.URL_MAX) {
      return { ok: false, error: '链接过长', clean };
    }
    clean.githubUrl = url || null;
  }

  if (update.websiteUrl !== undefined) {
    const url = update.websiteUrl?.trim() ?? '';
    if (url && !isValidUrl(url)) {
      return { ok: false, error: '个人网站链接格式不正确', clean };
    }
    if (url.length > LIMITS.URL_MAX) {
      return { ok: false, error: '链接过长', clean };
    }
    clean.websiteUrl = url || null;
  }

  return { ok: true, clean };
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

/**
 * 更新用户资料
 *
 * @throws Error('VALIDATION_ERROR') 输入校验失败
 */
export function updateProfile(userId: string, update: ProfileUpdate): SafeUser {
  const validation = validateProfileUpdate(update);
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

  if (sets.length === 0) {
    // 无更新字段，直接返回当前用户
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as UserRow;
    return toSafeUser(row);
  }

  sets.push("updated_at = datetime('now')");
  values.push(userId);

  db.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(...values);

  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as UserRow;
  return toSafeUser(row);
}

/**
 * 设置预设头像
 *
 * @throws Error('INVALID_PRESET') 预设 ID 无效
 */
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
 * @throws Error('FILE_TOO_LARGE' | 'INVALID_TYPE' | 'SAVE_FAILED')
 */
export function saveUploadedAvatar(
  userId: string,
  fileBuffer: Buffer,
  mimeType: string,
  originalName: string,
): SafeUser {
  // 1. 文件大小校验
  if (fileBuffer.length > AVATAR_LIMITS.MAX_SIZE) {
    const err = new Error(`文件大小不能超过 ${AVATAR_LIMITS.MAX_SIZE / 1024 / 1024}MB`);
    err.name = 'FILE_TOO_LARGE';
    throw err;
  }

  // 2. MIME 类型校验
  if (!AVATAR_LIMITS.ALLOWED_MIME.includes(mimeType as (typeof AVATAR_LIMITS.ALLOWED_MIME)[number])) {
    const err = new Error('仅支持 JPEG / PNG / WebP / GIF 格式');
    err.name = 'INVALID_TYPE';
    throw err;
  }

  // 3. 扩展名校验
  const ext = path.extname(originalName).toLowerCase();
  if (!AVATAR_LIMITS.ALLOWED_EXT.includes(ext as (typeof AVATAR_LIMITS.ALLOWED_EXT)[number])) {
    const err = new Error('文件扩展名不被允许');
    err.name = 'INVALID_TYPE';
    throw err;
  }

  // 4. 魔数校验（防止伪造 MIME 类型）
  if (!validateImageMagicBytes(fileBuffer)) {
    const err = new Error('文件内容与声明类型不匹配');
    err.name = 'INVALID_TYPE';
    throw err;
  }

  // 5. 保存文件 — 文件名使用 userId + timestamp，不使用原始文件名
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
    console.error('[Profile] 头像保存失败:', e);
    const err = new Error('头像保存失败');
    err.name = 'SAVE_FAILED';
    throw err;
  }

  // 6. 更新数据库
  const db = getDb();
  const avatarUrl = `/api/avatars/${filename}`;

  // 删除旧的上传头像文件（如果是上传类型）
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
 * 验证图片文件的魔数（前几个字节）
 *
 * 防止攻击者上传恶意文件但伪造 MIME 类型。
 */
function validateImageMagicBytes(buf: Buffer): boolean {
  if (buf.length < 4) return false;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  )
    return true;

  // GIF: 47 49 46 38 (GIF8)
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return true;

  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf.length >= 12 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  )
    return true;

  return false;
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
  // 严格的文件名校验：UUID-timestamp.ext 格式
  if (!/^[a-f0-9-]{36}-\d+\.(jpg|jpeg|png|webp|gif)$/i.test(filename)) {
    return null;
  }

  // 防止路径遍历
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
