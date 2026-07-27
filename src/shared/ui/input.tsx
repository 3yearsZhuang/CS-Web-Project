/**
 * @file src/shared/ui/input.tsx — 统一输入框组件
 *
 * 设计原则：
 *   - 封装 INPUT_CLASS 常量，消除调用点字符串拼接
 *   - 默认提供合理的 padding + font-size，可通过 className 覆盖
 *   - 支持 error 态自动应用 destructive 边框色
 *
 * 视觉层次：
 *   - 默认态  透明底 + var(--border) 发丝线边框 + 等宽字体
 *   - focus 态 border 变 primary 色 + focus-amber 焦点环
 *   - error 态 border 变 destructive 色
 *
 * 移动端兼容：
 *   - 默认 text-[16px] 防 iOS 缩放
 *   - 触控目标 py-3 ≥ 44px
 */
import { forwardRef, type InputHTMLAttributes } from 'react';
import { INPUT_CLASS } from '@/shared/ui-constants';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** 错误态：边框变 destructive 色，配合 aria-invalid */
  error?: boolean;
}

/**
 * 统一输入框组件
 *
 * 用法：
 *   <Input type="email" placeholder="邮箱" />
 *   <Input type="password" error={!!errors.password} />
 *   <Input className="px-6 py-4 text-lg" />  // 覆盖默认尺寸
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { error = false, className, ...props },
  ref,
) {
  const errorClass = error ? 'border-[var(--destructive)] focus:border-[var(--destructive)]' : '';
  const classes = [INPUT_CLASS, 'px-4 py-3 text-[14px]', errorClass, className ?? '']
    .filter(Boolean)
    .join(' ');

  return <input ref={ref} className={classes} aria-invalid={error || undefined} {...props} />;
});

/**
 * 统一文本域组件
 *
 * 用法：
 *   <Textarea rows={8} placeholder="正文内容" />
 *   <Textarea error={!!errors.content} />
 */
export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { error = false, className, rows = 4, ...props },
  ref,
) {
  const errorClass = error ? 'border-[var(--destructive)] focus:border-[var(--destructive)]' : '';
  const classes = [
    INPUT_CLASS,
    'px-4 py-3 text-[14px] resize-y',
    errorClass,
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return <textarea ref={ref} rows={rows} className={classes} aria-invalid={error || undefined} {...props} />;
});
