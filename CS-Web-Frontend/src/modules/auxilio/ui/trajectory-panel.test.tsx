// @vitest-environment jsdom

/**
 * @file TrajectoryPanel 组件测试（W-7 学习助手）：
 * 事件流加载渲染 / 运行视图切换 / 失败提示。
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

const apiRequestMock = vi.fn();

vi.mock('@/shared/hooks/use-api-request', () => ({
  apiRequest: (...args: unknown[]) => apiRequestMock(...(args as [])),
}));

import TrajectoryPanel from './trajectory-panel';

beforeEach(() => {
  apiRequestMock.mockReset();
});

function mockSuccess() {
  apiRequestMock.mockImplementation(async (url: string) => {
    if (url.endsWith('/events')) {
      return {
        ok: true,
        status: 200,
        data: {
          events: [
            { id: 1, seq: 1, eventType: 'delta', payload: { text: '你好' } },
            { id: 2, seq: 2, eventType: 'tool_call', payload: { name: 'search_resources', arguments: '{}' } },
            { id: 3, seq: 3, eventType: 'error', payload: { message: '模型超时' } },
          ],
        },
      };
    }
    return {
      ok: true,
      status: 200,
      data: {
        runs: [
          {
            id: 7,
            status: 'failed',
            presetId: 'general',
            totalTokens: 120,
            latencyMs: 350,
            errorMessage: 'boom',
          },
        ],
      },
    };
  });
}

describe('TrajectoryPanel', () => {
  it('加载会话事件流并按 seq 展示预览', async () => {
    mockSuccess();
    render(<TrajectoryPanel conversationId={12} onClose={vi.fn()} />);

    await screen.findByText('#1');
    expect(screen.getByText('你好')).toBeTruthy();
    expect(screen.getByText('search_resources({})')).toBeTruthy();
    expect(screen.getByText('模型超时')).toBeTruthy();
    expect(apiRequestMock).toHaveBeenCalledWith(
      '/api/tools/auxilio/conversations/12/events',
      { cache: 'no-store' },
    );
  });

  it('切换到运行视图展示 Run 状态/用量/错误', async () => {
    mockSuccess();
    render(<TrajectoryPanel conversationId={12} onClose={vi.fn()} />);
    await screen.findByText('#1');

    fireEvent.click(screen.getByText('运行'));
    await waitFor(() => expect(screen.getByText('Run #7')).toBeTruthy());
    expect(screen.getByText('failed')).toBeTruthy();
    expect(screen.getByText('boom')).toBeTruthy();
    expect(screen.getByText(/120 tokens/)).toBeTruthy();
  });

  it('加载失败：展示失败文案', async () => {
    apiRequestMock.mockResolvedValue({ ok: false, status: 500, data: null });
    render(<TrajectoryPanel conversationId={12} onClose={vi.fn()} />);
    await screen.findByText('replayFailed');
  });

  it('关闭按钮回调', async () => {
    mockSuccess();
    const onClose = vi.fn();
    render(<TrajectoryPanel conversationId={12} onClose={onClose} />);
    await screen.findByText('#1');
    fireEvent.click(screen.getByLabelText('close'));
    expect(onClose).toHaveBeenCalled();
  });
});
