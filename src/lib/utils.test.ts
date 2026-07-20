/**
 * @file cn() 工具函数测试
 *
 * 覆盖 happy path、edge cases 与 failure modes：
 * - happy path：单字符串、多字符串、条件类、数组类
 * - tailwind-merge：冲突类去重、不同前缀共存、后者覆盖
 * - edge cases：空输入、undefined / null、混合类型
 * - failure modes：非字符串类型（数字、布尔）
 */
import { describe, it, expect } from 'vitest';
import { cn } from './utils';

describe('cn — happy path', () => {
  it('单个字符串原样返回', () => {
    expect(cn('btn')).toBe('btn');
  });

  it('多个字符串以空格连接', () => {
    expect(cn('btn', 'btn-primary', 'lg')).toBe('btn btn-primary lg');
  });

  it('条件类（对象）仅包含 truthy 键', () => {
    expect(cn('btn', { active: true, disabled: false })).toBe('btn active');
  });

  it('条件类全 false 时仅保留非条件部分', () => {
    expect(cn('btn', { active: false, disabled: false })).toBe('btn');
  });

  it('数组类被展平', () => {
    expect(cn(['btn', ['btn-primary', 'lg']])).toBe('btn btn-primary lg');
  });

  it('嵌套数组 + 对象 + 字符串混合', () => {
    expect(cn('btn', ['a', { b: true, c: false }], 'd')).toBe('btn a b d');
  });
});

describe('cn — tailwind-merge 行为', () => {
  it('冲突类名后者覆盖前者（px-2 px-4 → px-4）', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
  });

  it('冲突类名前者覆盖后者（顺序无关，tailwind-merge 规则）', () => {
    // tailwind-merge 始终保留最后一个冲突类
    expect(cn('px-4', 'px-2')).toBe('px-2');
  });

  it('不同前缀不冲突，全部保留', () => {
    expect(cn('px-2', 'py-4')).toBe('px-2 py-4');
  });

  it('text-* 类冲突去重', () => {
    expect(cn('text-sm', 'text-lg')).toBe('text-lg');
  });

  it('冲突类与不冲突类混合', () => {
    expect(cn('px-2 py-4 m-1', 'px-4')).toBe('py-4 m-1 px-4');
  });

  it('同名工具类不同值（rounded-lg rounded-xl）', () => {
    expect(cn('rounded-lg', 'rounded-xl')).toBe('rounded-xl');
  });
});

describe('cn — edge cases', () => {
  it('无参数返回空字符串', () => {
    expect(cn()).toBe('');
  });

  it('空字符串参数被忽略', () => {
    expect(cn('', 'btn', '')).toBe('btn');
  });

  it('undefined 参数被忽略', () => {
    expect(cn('btn', undefined)).toBe('btn');
  });

  it('null 参数被忽略', () => {
    expect(cn('btn', null)).toBe('btn');
  });

  it('false 参数被忽略', () => {
    expect(cn('btn', false)).toBe('btn');
  });

  it('混合 undefined / null / false / 字符串', () => {
    expect(cn('btn', undefined, null, false, 'lg', '', { active: true })).toBe(
      'btn lg active',
    );
  });

  it('空数组返回空字符串', () => {
    expect(cn([])).toBe('');
  });

  it('空对象返回空字符串', () => {
    expect(cn({})).toBe('');
  });
});

describe('cn — failure / 非字符串类型', () => {
  it('数字 0 参数被 clsx 视为 falsy 忽略', () => {
    // clsx 语义：0 与 false / null / undefined / '' 一样被视为 falsy
    expect(cn('btn', 0)).toBe('btn');
  });

  it('非零数字参数被 clsx 转为字符串保留', () => {
    expect(cn('btn', 42)).toBe('btn 42');
  });

  it('true 参数被忽略（clsx 语义）', () => {
    expect(cn('btn', true)).toBe('btn');
  });

  it('深度嵌套数组仍可展平', () => {
    expect(cn('btn', [['a', ['b', ['c']]]])).toBe('btn a b c');
  });

  it('对象中值为 0 的键被 clsx 视为 falsy 排除', () => {
    // clsx 语义：值为 0 时键被排除（与 false / null / undefined / '' 同列）
    expect(cn({ zero: 0 })).toBe('');
  });

  it('对象中值为空字符串的键被 clsx 视为 falsy 排除', () => {
    expect(cn({ empty: '' })).toBe('');
  });

  it('对象中值为非空字符串的键被保留', () => {
    expect(cn({ active: 'yes' })).toBe('active');
  });
});

describe('cn — 典型业务场景', () => {
  it('模拟条件 className 组合', () => {
    const isActive = true;
    const isDisabled = false;
    const size = 'lg';
    expect(
      cn('btn', `btn-${size}`, {
        'btn-active': isActive,
        'btn-disabled': isDisabled,
      }),
    ).toBe('btn btn-lg btn-active');
  });

  it('模拟组件 props 透传 className', () => {
    function Button({
      className,
      variant = 'default',
    }: {
      className?: string;
      variant?: 'default' | 'outline';
    }) {
      return cn('btn', `btn-${variant}`, className);
    }
    expect(Button({ className: 'custom', variant: 'outline' })).toBe(
      'btn btn-outline custom',
    );
  });

  it('模拟覆盖默认样式', () => {
    // 用户传入 px-6 应覆盖默认 px-2
    expect(cn('px-2 py-4', 'px-6')).toBe('py-4 px-6');
  });
});
