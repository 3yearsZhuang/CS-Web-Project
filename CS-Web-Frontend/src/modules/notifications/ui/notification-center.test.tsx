// @vitest-environment jsdom

/**
 * @file NotificationCenter 组件测试（W-5）：
 * 空态 / 列表渲染 / 点击标记已读 / 筛选切换 / 全部已读。
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/components/effects/motion-primitives', () => ({
  RevealItem: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('@/shared/utils/monitoring', () => ({
  captureError: vi.fn(),
  captureMessage: vi.fn(),
  captureErrorSync: vi.fn(),
  isMonitoringEnabled: () => false,
}));

import { NotificationCenter } from './notification-center';
import type { NotificationsState } from './hooks/use-notifications';

function makeState(overrides: Partial<NotificationsState> = {}): NotificationsState {
  return {
    notifications: [],
    loading: false,
    error: null,
    page: 1,
    totalPages: 1,
    total: 0,
    unreadCount: 0,
    filter: 'all',
    pageSize: 20,
    fetchNotifications: vi.fn(),
    handleFilterChange: vi.fn(),
    handleMarkRead: vi.fn(),
    handleMarkAllRead: vi.fn(),
    handlePageChange: vi.fn(),
    ...overrides,
  } as unknown as NotificationsState;
}

const ITEMS = [
  {
    id: 'n1',
    title: '系统通知',
    content: '正文内容',
    type: 'system' as const,
    isRead: false,
    createdAt: '2026-12-18T00:00:00Z',
    senderId: null,
  },
  {
    id: 'n2',
    title: '活动通知',
    content: null,
    type: 'activity' as const,
    isRead: true,
    createdAt: '2026-12-17T00:00:00Z',
    senderId: null,
  },
];

describe('NotificationCenter', () => {
  it('空列表：渲染空态', () => {
    render(<NotificationCenter {...makeState()} />);
    expect(screen.getByText('empty')).toBeTruthy();
  });

  it('加载中且无数据：渲染加载态', () => {
    render(<NotificationCenter {...makeState({ loading: true })} />);
    expect(screen.queryByText('empty')).toBeNull();
  });

  it('列表渲染标题/正文/类型标签，点击触发已读', () => {
    const state = makeState({ notifications: ITEMS, total: 2, unreadCount: 1 });
    render(<NotificationCenter {...state} />);
    expect(screen.getByText('系统通知')).toBeTruthy();
    expect(screen.getByText('正文内容')).toBeTruthy();
    expect(screen.getByText('活动通知')).toBeTruthy();

    fireEvent.click(screen.getByText('系统通知'));
    expect(state.handleMarkRead).toHaveBeenCalledWith('n1');
  });

  it('筛选 tab 切换与全部已读按钮', () => {
    const state = makeState({ notifications: ITEMS, total: 2, unreadCount: 1 });
    render(<NotificationCenter {...state} />);

    fireEvent.click(screen.getByText('filterUnread'));
    expect(state.handleFilterChange).toHaveBeenCalledWith('unread');

    const markAll = screen.getByText('markAllRead').closest('button')!;
    expect(markAll.disabled).toBe(false);
    fireEvent.click(markAll);
    expect(state.handleMarkAllRead).toHaveBeenCalled();
  });

  it('未读为 0 时全部已读按钮禁用', () => {
    render(
      <NotificationCenter
        {...makeState({ notifications: ITEMS, total: 2, unreadCount: 0 })}
      />,
    );
    const markAll = screen.getByText('markAllRead').closest('button')!;
    expect(markAll.disabled).toBe(true);
  });
});
