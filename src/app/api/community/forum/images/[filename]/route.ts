/**
 * @file 论坛图片服务 API
 */

import { readForumImage } from '@/modules/community/server';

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

  const body = new Uint8Array(result.data);

  return new Response(body, {
    headers: {
      'Content-Type': result.mimeType,
      'Cache-Control': 'public, max-age=86400, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
