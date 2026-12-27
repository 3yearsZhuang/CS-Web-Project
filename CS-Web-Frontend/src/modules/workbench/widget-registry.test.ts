// @vitest-environment jsdom

/**
 * @file 工作台 widget 注册表契约测试（W-3）：
 * id 唯一、尺寸配置自洽、核心 widget 不遗漏。
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/shared/utils/monitoring', () => ({
  captureError: vi.fn(),
  captureMessage: vi.fn(),
  captureErrorSync: vi.fn(),
  isMonitoringEnabled: () => false,
}));

import { WIDGETS } from './widget-registry';

describe('workbench widget-registry', () => {
  it('id 唯一且非空', () => {
    const ids = WIDGETS.map((w) => w.id);
    expect(ids.every((id) => id.trim().length > 0)).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('每个 widget 的 defaultSize 必在 sizeOptions 内且 sizeOptions 非空', () => {
    for (const w of WIDGETS) {
      expect(w.sizeOptions.length, w.id).toBeGreaterThan(0);
      expect(w.sizeOptions, w.id).toContain(w.defaultSize);
    }
  });

  it('每个 widget 都有标题词条 key 与组件', () => {
    for (const w of WIDGETS) {
      expect(w.titleKey.trim().length, w.id).toBeGreaterThan(0);
      expect(typeof w.component, w.id).toBe('function');
    }
  });

  it('核心 widget 均已在册（含 Agent 三卡与 schema 卡）', () => {
    const ids = WIDGETS.map((w) => w.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'greeting',
        'tasks-and-notes',
        'agent-inbox',
        'agent-briefing',
        'agent-weekly',
        'github-heatmap',
        'llm-usage',
        'pomodoro',
        'music',
        'exam-countdown',
        'schema-widget',
      ]),
    );
  });
});
