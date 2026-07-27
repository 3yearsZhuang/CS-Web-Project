/**
 * @file src/shared/ui/index.ts — 共享 UI 基础组件 barrel
 *
 * 统一导入入口：
 *   import { Button, Input, Textarea, Loading } from '@/shared/ui';
 */
export { Button } from './button';
export type { ButtonProps, ButtonVariant, ButtonSize } from './button';

export { Input, Textarea } from './input';
export type { InputProps, TextareaProps } from './input';

export { Loading } from './loading';
export type { LoadingProps } from './loading';
