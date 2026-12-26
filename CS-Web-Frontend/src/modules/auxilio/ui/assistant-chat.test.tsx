// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import AssistantChat from './assistant-chat';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

afterEach(() => {
  // 先卸载组件，避免流结束后的 effect 在滚动模拟已移除时运行。
  cleanup();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollTo');
});

it('忽略心跳和无效数据，显示多行事件中的中文回复', async () => {
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', { configurable: true, value: vi.fn() });
  const body = ': ping\n\ndata: null\n\ndata: {"type":"delta",\r\ndata:"text":"你好"}\r\n\r\n';
  vi.stubGlobal('fetch', vi.fn(async () => new Response(body)));
  render(<AssistantChat mode="lite" />);
  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: '测试' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(await screen.findByText('你好')).toBeTruthy();
});

it('完整会话跳过坏帧，记录会话编号并在 done 后读取已保存的消息', async () => {
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', { configurable: true, value: vi.fn() });
  const active = vi.fn();
  const fetchMock = vi.fn(async (url: string) => {
    if (url.endsWith('/chat')) {
      return new Response('data: {bad}\n\ndata: {"type":"conversation","conversationId":42}\n\ndata: {"type":"done"}\n\n');
    }
    if (url.endsWith('/42/messages')) {
      return Response.json({ messages: [{ id: 12, role: 'assistant', content: '已保存回复' }] });
    }
    return Response.json({ conversations: [] });
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<AssistantChat onActiveConversation={active} />);
  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: '测试会话' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(await screen.findByText('已保存回复')).toBeTruthy();
  expect(active).toHaveBeenCalledWith(42);
  expect(fetchMock.mock.calls.filter(([url]) => url.endsWith('/conversations'))).toHaveLength(2);
});

it('助手显示工具失败状态和流中返回的错误消息', async () => {
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', { configurable: true, value: vi.fn() });
  const body = [
    { type: 'tool_call', name: 'search' },
    { type: 'tool_result', name: 'search', ok: false },
    { type: 'error', message: '搜索暂不可用' },
    { type: 'done' },
  ].map(event => `data: ${JSON.stringify(event)}\n\n`).join('');
  vi.stubGlobal('fetch', vi.fn(async (url: string) =>
    url.endsWith('/chat') ? new Response(body) : Response.json({ conversations: [] }),
  ));
  render(<AssistantChat mode="full" />);
  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: '测试工具' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(await screen.findByText(/搜索暂不可用/)).toBeTruthy();
  expect(screen.getByText('search')).toBeTruthy();
  expect(screen.getByText('✕')).toBeTruthy();
});
