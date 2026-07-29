/**
 * @file src/shared/ui/input.tsx — 统一输入框 / 文本域组件
 *
 * 设计原则：
 *   - 封装 ui-constants.ts 的 INPUT_CLASS，消除每个调用点的 className 拼接
 *   - label + error 提示作为可选 prop，统一 [ 01 ] 编号风格
 *   - textarea 通过 as="textarea" 切换，自动拼接 resize 类
 *   - select 通过 as="select" 切换，自动拼接 appearance-none
 *
 * 视觉层次：
 *   - 透明底 + var(--border) 发丝线边框 + focus 时边框变 primary
 *   - 等宽字体 monospace，placeholder muted
 *   - 可选 label（meta-mono 编号风格）
 *
 * 用法：
 *   <Input name="email" type="email" placeholder="请输入邮箱" />
 *   <Input name="bio" as="textarea" rows={4} />
 *   <Input name="category" as="select">
 *     <option>C 语言</option>
 *   </Input>
 *   <Input label="[ 01 ] Email" name="email" error="邮箱格式不正确" />
 */

import { forwardRef, type ReactNode } from 'react';
import { INPUT_CLASS } from '@/shared/utils/ui-constants';

/** Input 组件 Props */
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** 渲染为 input / textarea / select（默认 input） */
  as?: 'input' | 'textarea' | 'select';
  /** meta-mono 编号标签（如 "[ 01 ] Email"） */
  label?: string;
  /** 错误提示文本 */
  error?: string;
  /** 子元素（仅 as="select" 时需要 <option>） */
  children?: ReactNode;
}

/** 通用输入组件 — 支持 input/textarea/select 多种变体 */
export const Input = forwardRef<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, InputProps>(
  function Input({ as: Component = 'input', label, error, children, className = '', ...props }, ref) {
    const baseClass = `${INPUT_CLASS} ${className}`;

    const labelEl = label ? (
      <label className="block meta-mono text-[var(--muted-foreground)] mb-1.5">{label}</label>
    ) : null;

    const errorEl = error ? (
      <p className="mt-1 text-[11px] font-mono text-[var(--destructive)]">{error}</p>
    ) : null;

    const renderInput = () => {
      if (Component === 'textarea') {
        return (
          <textarea
            ref={ref as React.Ref<HTMLTextAreaElement>}
            className={baseClass}
            {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
          />
        );
      }

      if (Component === 'select') {
        return (
          <select
            ref={ref as React.Ref<HTMLSelectElement>}
            className={`${baseClass} appearance-none pr-8 cursor-pointer`}
            {...(props as React.SelectHTMLAttributes<HTMLSelectElement>)}
          >
            {children}
          </select>
        );
      }

      return (
        <input
          ref={ref as React.Ref<HTMLInputElement>}
          className={baseClass}
          {...(props as React.InputHTMLAttributes<HTMLInputElement>)}
        />
      );
    };

    return (
      <div>
        {labelEl}
        {renderInput()}
        {errorEl}
      </div>
    );
  },
);