// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useGlobalSearch } from './use-global-search';

const tick = (ms = 300) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const reply = (query: string) => Response.json({ query, scope: 'all', results: {} });
function pending() {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>(done => { resolve = done; });
  return { promise, resolve };
}
const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.useFakeTimers();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('清空输入后，即使请求忽略取消也不会重新填入结果', async () => {
  const old = pending();
  fetchMock.mockReturnValueOnce(old.promise);
  const { result } = renderHook(() => useGlobalSearch({ scope: 'all' }));
  act(() => result.current.setQuery('旧内容'));
  await tick();
  expect(fetchMock).toHaveBeenCalledOnce();
  act(() => result.current.clear());
  await tick();
  await act(async () => { old.resolve(reply('旧内容')); });
  expect(result.current.response).toBeNull();
  expect(result.current.loading).toBe(false);
  expect(result.current.error).toBeNull();
  expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true);
});

it('在新查询防抖期间忽略旧失败，保留查询参数和最短长度', async () => {
  const old = pending();
  fetchMock.mockReturnValueOnce(old.promise).mockResolvedValueOnce(reply('新内容'));
  const { result } = renderHook(() => useGlobalSearch({ scope: 'events', limit: 3 }));
  act(() => result.current.setQuery('旧内容'));
  await tick();
  act(() => result.current.setQuery(' 新内容 '));
  await act(async () => { old.resolve(Response.json({ error: '旧错误' }, { status: 500 })); });
  expect(result.current.loading).toBe(true);
  expect(result.current.error).toBeNull();
  await tick(299);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  await tick(1);
  const url = new URL(String(fetchMock.mock.calls[1][0]), 'https://example.org');
  expect(Object.fromEntries(url.searchParams)).toEqual({ q: '新内容', scope: 'events', limit: '3' });
  expect(result.current.response?.query).toBe('新内容');
  act(() => result.current.setQuery('短'));
  await tick();
  expect(result.current.response).toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it('切换范围、关闭与卸载中止请求，重新打开后可以继续搜索', async () => {
  fetchMock.mockImplementation(() => pending().promise);
  const { result, rerender, unmount } = renderHook(
    ({ enabled, scope }: { enabled: boolean; scope: 'all' | 'tools' }) => useGlobalSearch({ enabled, scope }),
    { initialProps: { enabled: true, scope: 'all' } },
  );
  act(() => result.current.setQuery('编译器'));
  await tick();
  rerender({ enabled: true, scope: 'tools' });
  expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true);
  await tick();
  rerender({ enabled: false, scope: 'tools' });
  expect(fetchMock.mock.calls[1][1]?.signal?.aborted).toBe(true);
  expect(result.current.loading).toBe(false);
  rerender({ enabled: true, scope: 'tools' });
  await tick();
  unmount();
  expect(fetchMock.mock.calls[2][1]?.signal?.aborted).toBe(true);
});

it('当前请求的错误仍然可见', async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ error: '服务繁忙' }, { status: 503 }));
  const { result } = renderHook(() => useGlobalSearch({ scope: 'all' }));
  act(() => result.current.setQuery('请求'));
  await tick();
  expect(result.current.error).toBe('服务繁忙');
  expect(result.current.loading).toBe(false);
});
