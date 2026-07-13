/**
 * @file 通用工具函数
 */
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * 合并 Tailwind CSS 类名，处理条件类与冲突去重
 *
 * clsx 负责将对象/数组/字符串展平为类名字符串，twMerge 负责解决
 * Tailwind 类名冲突（如 `px-2 px-4` → `px-4`）。
 *
 * @param inputs - 类名值（字符串、对象、数组等 ClassValue）
 * @returns 去重后的类名字符串
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
