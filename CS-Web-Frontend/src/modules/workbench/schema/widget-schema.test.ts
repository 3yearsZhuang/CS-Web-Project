/**
 * @file 工作台 Schema 配置校验器测试（W-6）：
 * 合法配置、非法 id/type/尺寸、数据源前缀与草稿构建。
 */
import { describe, expect, it } from 'vitest';

import {
  buildConfigFromDraft,
  cornerFor,
  EMPTY_DRAFT,
  parseSchemaConfig,
  sizeOptionsFor,
  validateSchemaConfig,
} from './widget-schema';

const VALID = {
  id: 'courses-left',
  title: '剩余课程',
  type: 'count',
  data: { kind: 'static', value: [1, 2, 3] },
};

describe('widget-schema', () => {
  it('合法配置通过校验并可窄化', () => {
    expect(validateSchemaConfig(VALID)).toEqual([]);
    expect(parseSchemaConfig(VALID)).toEqual(VALID);
  });

  it('非法 id / title / type / size 被拒绝', () => {
    expect(validateSchemaConfig(null)).toEqual(['配置必须是对象']);
    expect(validateSchemaConfig({ ...VALID, id: 'Bad_ID' }).length).toBeGreaterThan(0);
    expect(validateSchemaConfig({ ...VALID, title: '  ' }).length).toBeGreaterThan(0);
    expect(validateSchemaConfig({ ...VALID, type: 'chart' }).length).toBeGreaterThan(0);
    expect(validateSchemaConfig({ ...VALID, size: '5x5' }).length).toBeGreaterThan(0);
  });

  it('数据源白名单：local 必须 wb_ 前缀，api 仅允许白名单前缀且禁止模板注入', () => {
    expect(
      validateSchemaConfig({ ...VALID, data: { kind: 'local', key: 'courses' } }),
    ).toContain('local 数据源 key 必须以 wb_ 前缀');
    expect(
      validateSchemaConfig({ ...VALID, data: { kind: 'local', key: 'wb_courses' } }),
    ).toEqual([]);
    expect(
      validateSchemaConfig({
        ...VALID,
        data: { kind: 'api', url: '/api/evil/inject' },
      }).length,
    ).toBeGreaterThan(0);
    expect(
      validateSchemaConfig({
        ...VALID,
        data: { kind: 'api', url: '/api/workbench/x/${id}' },
      }),
    ).toContain('api url 不允许模板注入');
    expect(
      validateSchemaConfig({
        ...VALID,
        data: { kind: 'api', url: '/api/workbench/widgets' },
      }),
    ).toEqual([]);
  });

  it('list 类型必须声明 fields', () => {
    expect(
      validateSchemaConfig({ ...VALID, type: 'list' }),
    ).toContain('list 类型必须声明 fields');
    expect(
      validateSchemaConfig({ ...VALID, type: 'list', fields: [{ key: 'title' }] }),
    ).toEqual([]);
  });

  it('cornerFor / sizeOptionsFor 默认值', () => {
    expect(cornerFor('count')).toBe('CNT');
    expect(cornerFor('list', 'MY')).toBe('MY');
    expect(sizeOptionsFor('note').length).toBeGreaterThan(0);
    expect(sizeOptionsFor('note', ['1x1'])).toEqual(['1x1']);
  });

  it('buildConfigFromDraft：id 派生、local key 补 wb_、list fields 解析', () => {
    const cfg = buildConfigFromDraft({
      ...EMPTY_DRAFT,
      title: 'My Courses Card',
      type: 'list',
      dataKind: 'local',
      dataKey: 'courses',
      fieldsText: 'title, value , ,',
    });
    expect(cfg.id).toBe('my-courses-card');
    expect(cfg.data).toEqual({ kind: 'local', key: 'wb_courses' });
    expect(cfg.fields).toEqual([{ key: 'title' }, { key: 'value' }]);
  });
});
