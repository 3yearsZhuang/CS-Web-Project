/**
 * @file src/shared/ui/button.tsx — 统一按钮组件
 *
 * 设计原则：
 *   - 封装 globals.css 中的 .btn-primary / .btn-outline / .btn-danger CSS 类
 *   - 通过 variant + size props 控制，消除调用点重复的 className 长串
 *   - 保留 className prop 用于额外样式扩展（merge 顺序：基础类 → variant → className）
 *
 * 视觉层次：
 *   - primary  实色 primary 背景 + primary-foreground 文字
 *   - outline  透明底 + border，hover 时 border/color 变 primary
 *   - danger   实色 destructive 背景
 *
 * 移动端兼容：
 *   - sm 尺寸触控目标仍 ≥ 32px（px-3 py-1.5）
 *   - 建议移动端关键 CTA 用默认尺寸（px-6 py-3）
 */
import { forwardRef, type ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'outline' | 'danger';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 视觉变体：primary（实色）/ outline（描边）/ danger（危险） */
  variant?: ButtonVariant;
  /** 尺寸：sm（小）/ md（默认大） */
  size?: ButtonSize;
  /** 加载态：禁用按钮 + 显示 spinner，不响应点击 */
  loading?: boolean;
}

/**
 * 按钮变体 → CSS 类映射
 *
 * 与 globals.css 的 .btn-* 类一一对应：
 *   - primary  → btn-primary / btn-primary-sm
 *   - outline  → btn-outline / btn-outline-sm
 *   - danger   → btn-danger（无 sm 变体，固定大尺寸）
 */
function variantToClass(variant: ButtonVariant, size: ButtonSize): string {
  const sm = size === 'sm';
  switch (variant) {
    case 'outline':
      return sm ? 'btn-outline-sm' : 'btn-outline';
    case 'danger':
      // btn-danger 无 sm 变体，小尺寸时复用大类 + 手动覆盖
      return sm ? 'btn-danger btn-primary-sm' : 'btn-danger';
    case 'primary':
    default:
      return sm ? 'btn-primary-sm' : 'btn-primary';
  }
}

/**
 * 统一按钮组件
 *
 * 用法：
 *   <Button variant="primary" size="md">提交</Button>
 *   <Button variant="outline" size="sm" loading={saving}>保存</Button>
 *   <Button variant="danger" onClick={handleDelete}>删除</Button>
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, disabled, className, children, ...props },
  ref,
) {
  const baseClass = variantToClass(variant, size);
  const classes = [
    baseClass,
    'focus-amber',
    loading || disabled ? 'opacity-30 pointer-events-none' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button ref={ref} className={classes} disabled={disabled || loading} aria-busy={loading} {...props}>
      {loading && (
        <span
          aria-hidden="true"
          className="inline-block w-3 h-3 mr-2 align-middle border border-current border-t-transparent rounded-full animate-spin"
        />
      )}
      {children}
    </button>
  );
});
