// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { EventItem } from '../types';
import { MonthCalendar } from './month-calendar';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('./event-status-badge', () => ({
  EventStatusBadge: () => null,
  EventStatusDot: () => null,
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function event(date: string, title: string): EventItem {
  return {
    id: title, date, title, month: null, year: null, description: null, status: null,
    topics: [], tags: [], isPinned: false, capacity: 0, contentMarkdown: null,
    registrationFields: [], createdBy: null, createdAt: '', updatedAt: '',
  };
}

it('周一起排，闰日与下月首日可分别查看活动', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2024, 1, 14, 12));
  const { container } = render(<MonthCalendar events={[
    event('2024.02.29', 'Leap'), event('2024/03/01', 'Spring'),
  ]} />);
  const cells = container.querySelectorAll('button[aria-pressed]');
  expect(cells).toHaveLength(42);
  expect(cells[3].textContent).toBe('1');
  expect(cells[31].textContent).toContain('Leap');
  expect(cells[32].textContent).toContain('Spring');
  fireEvent.click(cells[31]);
  expect(screen.getByRole('link', { name: /Leap/ }).getAttribute('href')).toBe('/events/Leap');
  fireEvent.click(cells[32]);
  expect(cells[32].getAttribute('aria-pressed')).toBe('true');
  expect((await screen.findByRole('link', { name: /Spring/ }, { timeout: 2000 })).getAttribute('href')).toBe('/events/Spring');
});

it('一月首行的上年活动仍能准确选中', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 0, 1, 12));
  const { container } = render(<MonthCalendar events={[
    event('2025-12-29', 'Previous'), event('2026-01-01', 'January'),
  ]} />);
  const cells = container.querySelectorAll('button[aria-pressed]');
  expect(cells[3].textContent).toContain('January');
  fireEvent.click(cells[0]);
  expect(screen.getByRole('link', { name: /Previous/ }).getAttribute('href')).toBe('/events/Previous');
});

it('纯日期活动不因本地时区跳过一天而错位', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2011, 11, 15, 12));
  const { container } = render(<MonthCalendar events={[event('2011-12-30', 'Civil')]} />);
  const cells = container.querySelectorAll('button[aria-pressed]');
  expect(cells[32].textContent).toContain('Civil');
  expect(cells[33].textContent).not.toContain('Civil');
});
