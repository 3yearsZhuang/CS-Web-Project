import { NextResponse } from 'next/server';
import { getSupabaseCredentials } from '@/storage/database/supabase-client';

export async function GET() {
  try {
    const { url, anonKey } = getSupabaseCredentials();

    if (!url || !anonKey) {
      return NextResponse.json({ configured: false });
    }

    return NextResponse.json({ configured: true, url, anonKey });
  } catch (error) {
    // 凭证未配置或加载失败时，统一返回未配置状态，避免阻断前端 UI
    console.error('Failed to get Supabase config:', error);
    return NextResponse.json({ configured: false });
  }
}
