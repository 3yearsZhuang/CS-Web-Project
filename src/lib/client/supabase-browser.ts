/**
 * @file 浏览器端 Supabase 客户端
 *
 * 提供三种获取客户端实例的方式，适配不同调用场景：
 * - getSupabaseBrowserClient：同步获取，配置未就绪时抛错
 * - getSupabaseBrowserClientWithRetry：同步重试获取（固定间隔轮询）
 * - getSupabaseBrowserClientAsync：异步等待配置就绪后获取（事件驱动）
 *
 * 配置来源：window.__SUPABASE_CONFIG__，由 SupabaseConfigProvider 写入。
 * 客户端实例为单例，首次创建后复用。
 */
import { createClient, SupabaseClient } from '@supabase/supabase-js';

declare global {
  interface Window {
    __SUPABASE_CONFIG__?: {
      url: string;
      anonKey: string;
    };
  }
}

const SUPABASE_CONFIG_READY_EVENT = 'supabase-config-ready';

let browserClient: SupabaseClient | null = null;

/**
 * 等待 Supabase 配置就绪
 *
 * 监听 supabase-config-ready 事件（由 SupabaseConfigProvider 派发），
 * 若超时仍未就绪则根据当前 window 全局变量状态返回结果。
 *
 * @param maxWait - 最大等待时间（ms），默认 5000
 * @returns 配置是否就绪
 */
function waitForConfig(maxWait = 5000): Promise<boolean> {
  if (window.__SUPABASE_CONFIG__?.url && window.__SUPABASE_CONFIG__?.anonKey) {
    console.log('[Supabase Client] 配置已就绪（同步检查通过）');
    return Promise.resolve(true);
  }

  console.log(`[Supabase Client] 等待配置就绪（最多 ${maxWait}ms）...`);
  return new Promise((resolve) => {
    let resolved = false;

    const handler = () => {
      if (!resolved) {
        resolved = true;
        window.removeEventListener(SUPABASE_CONFIG_READY_EVENT, handler);
        console.log('[Supabase Client] 配置就绪事件已接收');
        resolve(true);
      }
    };

    window.addEventListener(SUPABASE_CONFIG_READY_EVENT, handler);

    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        window.removeEventListener(SUPABASE_CONFIG_READY_EVENT, handler);
        const ready = !!(window.__SUPABASE_CONFIG__?.url && window.__SUPABASE_CONFIG__?.anonKey);
        console.warn(`[Supabase Client] 等待超时（${maxWait}ms），配置状态: ${ready ? '就绪' : '未就绪'}`);
        resolve(ready);
      }
    }, maxWait);
  });
}

/**
 * 检查 Supabase 配置是否已就绪（同步）
 *
 * @returns 配置是否已写入 window 全局变量
 */
function isConfigReady(): boolean {
  return !!(window.__SUPABASE_CONFIG__?.url && window.__SUPABASE_CONFIG__?.anonKey);
}

/** 延迟工具函数 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 获取浏览器端 Supabase 客户端实例（单例）
 *
 * 首次调用时从 window.__SUPABASE_CONFIG__ 读取配置并创建客户端，
 * 后续调用直接返回缓存实例。
 *
 * 启用 autoRefreshToken 和 persistSession，由 Supabase SDK 自动管理会话。
 *
 * @throws {Error} 配置未就绪时抛出（需确保 SupabaseConfigProvider 已加载配置）
 */
function getSupabaseBrowserClient(): SupabaseClient {
  if (browserClient === null) {
    const config = window.__SUPABASE_CONFIG__;

    if (!config || !config.url || !config.anonKey) {
      throw new Error(
        'Supabase config not found. Make sure SupabaseConfigProvider is included in your layout.tsx and use useSupabaseConfig() to wait for config to be ready.'
      );
    }

    console.log('[Supabase Client] 创建浏览器端客户端实例（单例）');
    browserClient = createClient(config.url, config.anonKey, {
      db: {
        timeout: 60000,
      },
      auth: {
        autoRefreshToken: true,
        persistSession: true,
      },
    });
  }

  return browserClient;
}

/**
 * 带重试的客户端获取（轮询模式）
 *
 * 配置可能尚未加载完成，通过固定间隔重试直到成功或达到最大次数。
 * 适用于事件循环中不方便 await 的场景。
 *
 * @param maxRetries - 最大重试次数，默认 5
 * @param retryInterval - 重试间隔（ms），默认 1000
 * @returns Supabase 客户端实例
 */
async function getSupabaseBrowserClientWithRetry(maxRetries = 5, retryInterval = 1000): Promise<SupabaseClient> {
  console.log(`[Supabase Client] 带重试的客户端获取开始（最多 ${maxRetries} 次，间隔 ${retryInterval}ms）`);
  for (let i = 0; i < maxRetries; i++) {
    try {
      return getSupabaseBrowserClient();
    } catch {
      if (i < maxRetries - 1) {
        console.warn(`[Supabase Client] 第 ${i + 1}/${maxRetries} 次尝试失败，${retryInterval}ms 后重试`);
        await sleep(retryInterval);
      }
    }
  }
  console.warn(`[Supabase Client] 重试 ${maxRetries} 次后仍未成功，执行最终尝试`);
  return getSupabaseBrowserClient();
}

/**
 * 异步等待配置就绪后获取客户端（事件驱动模式）
 *
 * 通过 waitForConfig 监听配置就绪事件，比轮询模式更高效。
 * 若已存在缓存实例则直接返回。
 *
 * @throws {Error} 等待超时后配置仍未就绪时抛出
 */
async function getSupabaseBrowserClientAsync(): Promise<SupabaseClient> {
  if (browserClient !== null) {
    return browserClient;
  }

  const ready = await waitForConfig();
  if (!ready) {
    throw new Error(
      'Supabase config not found after waiting. Make sure SupabaseConfigProvider is included in your layout.tsx'
    );
  }

  return getSupabaseBrowserClient();
}

export { getSupabaseBrowserClient, getSupabaseBrowserClientWithRetry, getSupabaseBrowserClientAsync, waitForConfig, isConfigReady };
