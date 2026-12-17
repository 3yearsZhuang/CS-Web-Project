/**
 * @file API usage BFF route test (W-4 ApiUsage):
 * default/passthrough days, success response, 401 cookie clear, auth pair write-back.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const proxyMock = vi.fn();

vi.mock('next/server', () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      body,
      status: init?.status ?? 200,
    }),
  },
}));

vi.mock('@/shared/backend-client', () => ({
  proxyBackend: (...args: unknown[]) => proxyMock(...args),
  clearAuthCookies: vi.fn(),
  setAuthCookies: vi.fn(),
}));

import { clearAuthCookies, setAuthCookies } from '@/shared/backend-client';
import { GET } from './route';

const clearMock = vi.mocked(clearAuthCookies);
const setMock = vi.mocked(setAuthCookies);

beforeEach(() => {
  proxyMock.mockReset();
  clearMock.mockReset();
  setMock.mockReset();
});

function req(query = ''): Request {
  return new Request(`http://localhost/api/workbench/stats/api-usage${query}`);
}

describe('GET /api/workbench/stats/api-usage (BFF)', () => {
  it('forwards default days=30 to backend', async () => {
    proxyMock.mockResolvedValue({
      status: 200,
      body: { ok: true, days: 30, totalCalls: 1 },
    });
    const request = req();
    const res = (await GET(request)) as unknown as {
      status: number;
      body: unknown;
    };
    expect(proxyMock).toHaveBeenCalledWith(request, {
      path: '/workbench/stats/api-usage?days=30',
    });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, days: 30, totalCalls: 1 });
    expect(clearMock).not.toHaveBeenCalled();
    expect(setMock).not.toHaveBeenCalled();
  });

  it('forwards days query parameter', async () => {
    proxyMock.mockResolvedValue({ status: 200, body: { ok: true } });
    const request = req('?days=7');
    await GET(request);
    expect(proxyMock).toHaveBeenCalledWith(request, {
      path: '/workbench/stats/api-usage?days=7',
    });
  });

  it('upstream 401 with clearAuth: responds 401 and clears cookies', async () => {
    proxyMock.mockResolvedValue({
      status: 401,
      body: { error: 'unauthorized' },
      clearAuth: true,
    });
    const res = (await GET(req())) as unknown as { status: number };
    expect(res.status).toBe(401);
    expect(clearMock).toHaveBeenCalledTimes(1);
  });

  it('auth rotation: writes back new authPair', async () => {
    const authPair = { accessToken: 'a', refreshToken: 'r' };
    proxyMock.mockResolvedValue({
      status: 200,
      body: { ok: true },
      authPair,
    });
    await GET(req());
    expect(setMock).toHaveBeenCalledTimes(1);
    expect(setMock.mock.calls[0][1]).toEqual(authPair);
  });

  it('non-200 upstream response degrades to 401 status', async () => {
    proxyMock.mockResolvedValue({ status: 500, body: { error: 'boom' } });
    const res = (await GET(req())) as unknown as { status: number };
    expect(res.status).toBe(401);
  });
});
