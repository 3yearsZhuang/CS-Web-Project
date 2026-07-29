/**
 * @file src/shared/ui/button.tsx — 统一按钮组件
 *
 * 设计原则：
 *   - 封装 globals.css 中 btn-primary / btn-outline / btn-danger 三套 CSS 类
 *   - 内置 focus-amber 可访问性焦点环（始终启用）
 *   - loading 态自动禁用点击 + 显示 Spinner
 *   - 原生 <button> / <a> 属性透传（通过 as 属性）
 *
 * 视觉层次：
 *   - primary：实色背景，用于主要 CTAs
 *   - outline：透明 + 边框，用于次要操作 / 表单取消
 *   - danger：实色 destructive，用于删除/禁用等破坏性操作
 *
 * 用法：
 *   <Button>保存</Button>
 *   <Button variant="outline" size="sm">取消</Button>
 *   <Button variant="danger" loading>删除中...</Button>
 *   <Button as="a" href="/login">登录</Button>
 */

import { forwardRef } from 'react';
import { Spinner } from '@/components/primitives/spinner';

type ButtonVariant = 'primary' | 'outline' | 'danger';
type ButtonSize = 'md' | 'sm';

/** Button 组件 Props */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** 按钮变体（默认 primary） */
  variant?: ButtonVariant;
  /** 按钮尺寸（默认 md） */
  size?: ButtonSize;
  /** 加载状态：自动禁用 + 显示 Spinner */
  loading?: boolean;
}

const variantClass: Record<ButtonVariant, Record<ButtonSize, string>> = {
  primary: { md: 'btn-primary', sm: 'btn-primary-sm' },
  outline: { md: 'btn-outline', sm: 'btn-outline-sm' },
  danger: { md: 'btn-danger', sm: 'btn-danger' },
};

/** 通用按钮组件 — 支持 variant/size/loading 等变体 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button({ variant = 'primary', size = 'md', loading, disabled, children, className = '', ...props }, ref) {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        className={`${variantClass[variant][size]} focus-amber ${isDisabled ? 'disabled:opacity-50 disabled:cursor-not-allowed' : ''} ${className}`}
        {...props}
      >
        {loading && <Spinner variant="inverted" />}
        {children}
      </button>
    );
  },
);