/**
 * @file 服务端 Supabase 客户端与凭证管理
 *
 * 在服务端（API 路由、SSR）中使用。通过 dotenv 从 .env 加载环境变量，
 * 提供带用户会话 token 或 service role key 的 Supabase 客户端实例。
 *
 * 环境变量：
 * - SUPABASE_URL — Supabase 项目 URL
 * - SUPABASE_ANON_KEY — 匿名公钥
 * - SUPABASE_SERVICE_ROLE_KEY — 服务端密钥（可选，用于特权操作）
 */
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

let envLoaded = false;

interface SupabaseCredentials {
  url: string;
  anonKey: string;
}

/**
 * 加载 .env 环境变量（仅首次调用时执行）
 *
 * 若环境变量已存在（如通过部署平台注入）则跳过 dotenv 加载。
 */
function loadEnv(): void {
  if (envLoaded || (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY)) {
    return;
  }

  console.log('[Supabase Client] 首次加载 .env 环境变量');
  dotenv.config();
  envLoaded = true;
}

/**
 * 获取 Supabase 连接凭证（URL + anonKey）
 *
 * @throws {Error} 当 SUPABASE_URL 或 SUPABASE_ANON_KEY 未设置时抛出
 */
function getSupabaseCredentials(): SupabaseCredentials {
  loadEnv();

  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;

  if (!url) {
    throw new Error('SUPABASE_URL is not set');
  }
  if (!anonKey) {
    throw new Error('SUPABASE_ANON_KEY is not set');
  }

  return { url, anonKey };
}

/**
 * 获取 Supabase service role key（可选）
 *
 * @returns service role key，未配置时返回 undefined
 */
function getSupabaseServiceRoleKey(): string | undefined {
  loadEnv();
  return process.env.SUPABASE_SERVICE_ROLE_KEY;
}

/**
 * 创建服务端 Supabase 客户端实例
 *
 * 密钥选择策略：
 * - 传入 token 时：使用 anonKey + Bearer header（代表用户身份操作，受 RLS 约束）
 * - 未传 token 时：优先使用 service role key（绕过 RLS 的特权操作），回退到 anonKey
 *
 * 服务端客户端禁用 autoRefreshToken 和 persistSession，因为会话管理由调用方负责。
 *
 * @param token - 用户会话 JWT（可选）。传入时以用户身份访问数据，受 RLS 约束
 * @returns Supabase 客户端实例
 */
function getSupabaseClient(token?: string): SupabaseClient {
  const { url, anonKey } = getSupabaseCredentials();

  let key: string;
  if (token) {
    // 用户请求模式：使用 anonKey + Bearer token，受 RLS 约束
    console.log('[Supabase Client] 创建用户身份客户端（带 token，受 RLS 约束）');
    key = anonKey;
  } else {
    const serviceRoleKey = getSupabaseServiceRoleKey();
    key = serviceRoleKey ?? anonKey;
    console.log(`[Supabase Client] 创建服务端客户端（${serviceRoleKey ? 'service role key，绕过 RLS' : 'anon key，回退'}）`);
  }

  const globalOptions: { headers?: Record<string, string> } = {};
  if (token) {
    globalOptions.headers = { Authorization: `Bearer ${token}` };
  }

  return createClient(url, key, {
    global: globalOptions,
    db: {
      timeout: 60000,
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export { loadEnv, getSupabaseCredentials, getSupabaseServiceRoleKey, getSupabaseClient };
