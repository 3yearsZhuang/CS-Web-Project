'use client';

/**
 * @file useDebounce — 防抖 hook
 *
 * 延迟更新值，适用于搜索输入等高频触发场景。
 */

import { useEffect, useState } from 'react';

/** 防抖 hook — 延迟更新值，适用于搜索输入等高频场景 */
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}
