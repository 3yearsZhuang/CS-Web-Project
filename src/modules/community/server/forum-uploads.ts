/**
 * @file 论坛服务层 — 图片上传
 *
 * 比 avatar 更宽松（5MB），允许截图与图表。
 * MIME / 扩展名白名单与 avatar 一致，魔数校验复用 profile.ts。
 *
 * 安全控制：
 *   - 文件大小校验（≤ 5MB）
 *   - MIME 类型白名单
 *   - 文件扩展名白名单
 *   - 魔数校验（防止伪造 MIME 类型）
 *   - 文件名使用 userId + timestamp + 随机后缀，不使用原始文件名
 *   - 存储路径限定在 data/forum-images/ 下
 */
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { validateImageMagicBytes } from '@/shared/utils/image-utils';

/**
 * 论坛图片上传限制
 *
 * 比 avatar 更宽松（5MB），允许截图与图表。
 * MIME / 扩展名白名单与 avatar 一致，魔数校验复用 profile.ts。
 */
export const FORUM_IMAGE_LIMITS = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_MIME: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const,
  ALLOWED_EXT: ['.jpg', '.jpeg', '.png', '.webp', '.gif'] as const,
} as const;

/**
 * 保存上传的论坛图片
 *
 * 安全控制（与 avatar 上传同构）：
 *   - 文件大小校验（≤ 5MB）
 *   - MIME 类型白名单
 *   - 文件扩展名白名单
 *   - 魔数校验（防止伪造 MIME 类型）
 *   - 文件名使用 userId + timestamp + 随机后缀，不使用原始文件名
 *   - 存储路径限定在 data/forum-images/ 下
 *
 * 返回可访问的 URL：/api/forum/images/<filename>
 * 抛 Error('FILE_TOO_LARGE' | 'INVALID_TYPE' | 'SAVE_FAILED')。
 */
export function saveForumImage(
  userId: string,
  fileBuffer: Buffer,
  mimeType: string,
  originalName: string,
): string {
  // 1. 文件大小校验
  if (fileBuffer.length > FORUM_IMAGE_LIMITS.MAX_SIZE) {
    const err = new Error(`文件大小不能超过 ${FORUM_IMAGE_LIMITS.MAX_SIZE / 1024 / 1024}MB`);
    err.name = 'FILE_TOO_LARGE';
    throw err;
  }

  // 2. MIME 类型校验
  if (
    !FORUM_IMAGE_LIMITS.ALLOWED_MIME.includes(
      mimeType as (typeof FORUM_IMAGE_LIMITS.ALLOWED_MIME)[number],
    )
  ) {
    const err = new Error('仅支持 JPEG / PNG / WebP / GIF 格式');
    err.name = 'INVALID_TYPE';
    throw err;
  }

  // 3. 扩展名校验
  const ext = path.extname(originalName).toLowerCase();
  if (
    !FORUM_IMAGE_LIMITS.ALLOWED_EXT.includes(
      ext as (typeof FORUM_IMAGE_LIMITS.ALLOWED_EXT)[number],
    )
  ) {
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

  // 5. 保存文件 — 文件名使用 userId + timestamp + 随机后缀，不使用原始文件名
  const imagesDir = path.join(process.cwd(), 'data', 'forum-images');
  if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
  }

  const timestamp = Date.now();
  const randomSuffix = crypto.randomBytes(4).toString('hex');
  const filename = `${userId}-${timestamp}-${randomSuffix}${ext}`;
  const filePath = path.join(imagesDir, filename);

  try {
    fs.writeFileSync(filePath, fileBuffer);
  } catch (e) {
    console.error('[Forum] 图片保存失败:', e);
    const err = new Error('图片保存失败');
    err.name = 'SAVE_FAILED';
    throw err;
  }

  // 返回可访问的 URL（由 /api/forum/images/[filename] 路由服务）
  return `/api/forum/images/${filename}`;
}

/**
 * 读取上传的论坛图片
 *
 * 严格的文件名校验：userId-timestamp-hex.ext 格式。
 * 防路径遍历：拒绝 .. / \。
 *
 * 返回 { data, mimeType } 或 null（文件不存在/文件名非法）。
 */
export function readForumImage(filename: string): {
  data: Buffer;
  mimeType: string;
} | null {
  // 严格的文件名校验：UUID-timestamp-hex.ext 格式
  if (!/^[a-f0-9-]{36}-\d+-[a-f0-9]{8}\.(jpg|jpeg|png|webp|gif)$/i.test(filename)) {
    return null;
  }

  // 防止路径遍历
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return null;
  }

  const filePath = path.join(process.cwd(), 'data', 'forum-images', filename);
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