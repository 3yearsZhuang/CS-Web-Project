/**
 * @file Supabase 配置 API 路由（/api/supabase-config）
 *
 * 向客户端提供 Supabase URL 与 anonKey。
 * 凭证未配置时返回 { configured: false }，前端据此进入降级模式。
 */
import { NextResponse } from 'next/server';
import { getSupabaseCredentials } from '@/storage/database/supabase-client';

/**
 * GET /api/supabase-config
 *
 * @returns { configured: true, url, anonKey } — 凭证已配置
 * @returns { configured: false } — 凭证未配置或加载失败（不阻断前端 UI）
 */
export async function GET() {
  console.log('[API] GET /api/supabase-config — 请求收到');
  try {
    const { url, anonKey } = getSupabaseCredentials();

    if (!url || !anonKey) {
      console.warn('[API] Supabase 凭证未配置，返回 configured: false');
      return NextResponse.json({ configured: false });
    }

    console.log('[API] Supabase 凭证已配置，返回 configured: true');
    return NextResponse.json({ configured: true, url, anonKey });
  } catch (error) {
    // 凭证未配置或加载失败时，统一返回未配置状态，避免阻断前端 UI
    console.error('[API] 获取 Supabase 配置失败:', error);
    return NextResponse.json({ configured: false });
  }
}
