/**
 * @file API 调用统计 BFF 路由测试（W-4 ApiUsage）：
 * days 默认/透传、成功响应、401 清 Cookie、认证回写。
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
  it('默认 days=30 透传到后端', async () => {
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

  it('days 查询参数透传', async () => {
    proxyMock.mockResolvedValue({ status: 200, body: { ok: true } });
    const request = req('?days=7');
    await GET(request);
    expect(proxyMock).toHaveBeenCalledWith(request, {
      path: '/workbench/stats/api-usage?days=7',
    });
  });

  it('后端 401 且要求清理认证：返回 401 并清 Cookie', async () => {
    proxyMock.mockResolvedValue({
      status: 401,
      body: { error: 'unauthorized' },
      clearAuth: true,
    });
    const res = (await GET(req())) as unknown as { status: number };
    expect(res.status).toBe(401);
    expect(clearMock).toHaveBeenCalledTimes(1);
  });

  it('认证轮换：写回新的 authPair', async () => {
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

  it('后端非 200 响应降级为 401 状态', async () => {
    proxyMock.mockResolvedValue({ status: 500, body: { error: 'boom' } });
    const res = (await GET(req())) as unknown as { status: number };
    expect(res.status).toBe(401);
  });
});
