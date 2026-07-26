/**
 * @file 论坛图片上传 API — POST /api/forum/upload
 *
 * 接收 multipart/form-data，提取 `file` 字段并保存为论坛图片。
 * 返回 { url } 供 Markdown 编辑器插入 ![alt](url) 引用。
 *
 * 安全控制：
 *   - 必须登录
 *   - Origin 白名单校验
 *   - 速率限制：forumUploadLimiter（10/min/IP）
 *   - 文件大小 ≤ 5MB
 *   - MIME 类型白名单（JPEG/PNG/WebP/GIF）
 *   - 魔数校验（防止伪造 MIME）
 *   - 文件名使用 userId+timestamp+random，不使用原始文件名
 */
import { NextResponse } from 'next/server';
import { getSession } from '@/server/auth';
import { saveForumImage } from '@/server/forum';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import {
  assertAllowedOrigin,
  getCookieValue,
  getClientIp,
  forumUploadLimiter,
  jsonError,
  errorResponse,
} from '@/lib/security';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function POST(req: Request) {
  // 1. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 2. 登录校验
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }
  const session = getSession(token);
  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }
  const userId = session.user.id;

  // 3. 速率限制
  const ip = getClientIp(req);
  const rateKey = `forum-upload:${ip}`;
  if (!forumUploadLimiter.check(rateKey)) {
    const retryAfter = forumUploadLimiter.retryAfterSeconds(rateKey);
    return jsonError('上传过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 4. 解析 multipart/form-data
  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json(
      { error: '请使用 multipart/form-data 上传' },
      { status: 400 },
    );
  }

  const file = formData.get('file');
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: '请选择图片文件' }, { status: 400 });
  }

  // 5. 读取文件内容
  const fileBuffer = Buffer.from(await file.arrayBuffer());

  // 6. 保存图片
  try {
    const url = saveForumImage(userId, fileBuffer, file.type, file.name);
    return NextResponse.json({ ok: true, url }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
