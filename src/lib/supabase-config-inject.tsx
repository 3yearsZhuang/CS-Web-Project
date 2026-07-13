/**
 * @file Supabase 配置 Provider 与 Context
 *
 * 在客户端通过 /api/supabase-config 获取 Supabase URL 与 anonKey，
 * 通过 React Context 向下游组件提供配置状态（加载中/已配置/错误）。
 *
 * 同时将配置写入 window.__SUPABASE_CONFIG__ 并派发 supabase-config-ready 事件，
 * 供非 React 代码（如 supabase-browser.ts 的 waitForConfig）监听使用。
 */
'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

interface SupabaseConfig {
  url: string;
  anonKey: string;
}

interface SupabaseConfigContextType {
  config: SupabaseConfig | null;
  isLoading: boolean;
  error: string | null;
}

const SupabaseConfigContext = createContext<SupabaseConfigContextType>({
  config: null,
  isLoading: true,
  error: null,
});

/** 配置就绪事件名，供 window 事件监听使用 */
export const SUPABASE_CONFIG_READY_EVENT = 'supabase-config-ready';

/**
 * 获取 Supabase 配置状态的 Hook
 *
 * @returns {config, isLoading, error} — 配置对象、加载状态、错误信息
 */
export function useSupabaseConfig() {
  return useContext(SupabaseConfigContext);
}

interface SupabaseConfigProviderProps {
  children: ReactNode;
}

/**
 * Supabase 配置 Provider
 *
 * 挂载时请求 /api/supabase-config 获取配置：
 * - configured: true → 写入 Context + window 全局变量 + 派发就绪事件
 * - configured: false → 设置 error 为 'not-configured'（凭证未配置，降级模式）
 * - 请求失败 → 设置 error 为错误信息
 *
 * 在根布局（layout.tsx）中包裹整个应用。
 */
export function SupabaseConfigProvider({ children }: SupabaseConfigProviderProps) {
  const [config, setConfig] = useState<SupabaseConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log('[Supabase Config] 开始请求 /api/supabase-config');
    const startTime = Date.now();
    fetch('/api/supabase-config')
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        if (data.configured && data.url && data.anonKey) {
          const cfg = { url: data.url, anonKey: data.anonKey };
          setConfig(cfg);
          // 写入 window 全局变量，供 supabase-browser.ts 的非 React 代码读取
          (window as unknown as { __SUPABASE_CONFIG__: SupabaseConfig }).__SUPABASE_CONFIG__ = cfg;
          // 派发事件，通知 waitForConfig 等监听器配置已就绪
          window.dispatchEvent(new CustomEvent(SUPABASE_CONFIG_READY_EVENT, { detail: cfg }));
          console.log(`[Supabase Config] 配置加载成功 (${Date.now() - startTime}ms)，已写入 window 并派发就绪事件`);
        } else if (data.configured === false) {
          console.warn('[Supabase Config] 服务端返回未配置状态，进入降级模式');
          setError('not-configured');
        } else {
          throw new Error('Invalid config response');
        }
      })
      .catch((err) => {
        console.error('[Supabase Config] 配置加载失败:', err.message);
        setError(err.message);
      })
      .finally(() => {
        console.log(`[Supabase Config] 加载流程结束 (${Date.now() - startTime}ms)`);
        setIsLoading(false);
      });
  }, []);

  return (
    <SupabaseConfigContext.Provider value={{ config, isLoading, error }}>
      {children}
    </SupabaseConfigContext.Provider>
  );
}
