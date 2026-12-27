import { BACKEND_URL, errJson } from '@/shared/backend-client';

export const runtime = 'nodejs';

// Only proxy the fixed, public approval-gated endpoint. Never fetch a supplied URL.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) return new Response(null, { status: 400 });
  const upstream = await fetch(`${BACKEND_URL}/api/v1/tools/resources/${id}/file`, {
    cache: 'no-store',
    redirect: 'error',
    signal: req.signal,
  });
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  if (upstream.status !== 200) {
    await upstream.body?.cancel();
    const status = [403, 404].includes(upstream.status) ? upstream.status : 502;
    return errJson({ status, body: null, clearAuth: false }, 'Download unavailable', { status, headers });
  }
  headers.set('Content-Disposition', upstream.headers.get('Content-Disposition') ?? 'attachment');
  headers.set('Content-Type', 'application/octet-stream');
  headers.set('X-Content-Type-Options', 'nosniff');
  return new Response(upstream.body, { headers });
}
