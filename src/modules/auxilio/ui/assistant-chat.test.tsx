// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import AssistantChat from './assistant-chat';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

afterEach(() => {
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
