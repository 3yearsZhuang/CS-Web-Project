/**
 * @file 论坛图片文件服务 — GET /api/forum/images/[filename]
 *
 * 提供上传论坛图片的静态文件服务。
 *
 * 安全控制：
 *   - filename 严格校验（UUID-timestamp-hex.ext 格式）
 *   - 防路径遍历（拒绝 .. / \）
 *   - 公开访问（论坛图片非敏感数据，无需登录）
 *
 * 说明：图片由 POST /api/forum/upload 上传，URL 形如
 *      /api/forum/images/<userId>-<timestamp>-<hex>.<ext>
 *      直接嵌入 Markdown ![](url) 引用。
 */
import { readForumImage } from '@/server/forum';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;

  const result = readForumImage(filename);
  if (!result) {
    return new Response('Not Found', { status: 404 });
  }

  // Buffer → Uint8Array 视图，兼容 BodyInit 类型
  const body = new Uint8Array(result.data);

  return new Response(body, {
    headers: {
      'Content-Type': result.mimeType,
      'Cache-Control': 'public, max-age=86400, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
