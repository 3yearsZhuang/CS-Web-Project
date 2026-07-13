/**
 * @file 登录/注册页面（/login）
 *
 * 基于 Supabase Auth 实现邮箱登录与注册，支持登录/注册模式切换。
 * 凭证未配置时以降级模式渲染表单 UI（显示提示横幅，禁用提交按钮）。
 */
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSupabaseConfig } from '@/lib/supabase-config-inject';
import { getSupabaseBrowserClientWithRetry } from '@/lib/supabase-browser';

/**
 * 登录/注册页面组件
 *
 * 登录流程：邮箱+密码 → signInWithPassword → 跳转首页
 * 注册流程：邮箱+密码+确认密码 → signUp → 自动登录或切换到登录模式
 */
export default function LoginPage() {
  const router = useRouter();
  const { isLoading, error: configError } = useSupabaseConfig();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 页面加载时检查是否已有会话，已登录则跳转首页
  useEffect(() => {
    const checkAuth = async () => {
      if (isLoading) return;
      console.log('[Auth] 检查现有会话...');
      try {
        const supabase = await getSupabaseBrowserClientWithRetry();
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          console.log('[Auth] 已存在有效会话，跳转首页');
          router.push('/');
        } else {
          console.log('[Auth] 无有效会话，显示登录表单');
        }
      } catch (err) {
        // 配置未就绪时忽略错误，允许用户查看登录 UI
        console.warn('[Auth] 会话检查失败（配置可能未就绪）:', err instanceof Error ? err.message : err);
      }
    };
    checkAuth();
  }, [isLoading, router]);

  /**
   * 表单提交处理 — 根据当前模式执行登录或注册
   *
   * 登录：调用 signInWithPassword，成功后跳转首页
   * 注册：校验密码一致性后调用 signUp，根据返回是否有 session 决定直接跳转或尝试自动登录
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    console.log(`[Auth] 提交认证请求（模式: ${isLogin ? '登录' : '注册'}）`);

    try {
      const supabase = await getSupabaseBrowserClientWithRetry();

      if (isLogin) {
        // 登录模式
        console.log('[Auth] 调用 signInWithPassword...');
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          console.warn('[Auth] 登录失败:', error.message);
          setError('邮箱或密码错误，请重试');
          return;
        }

        if (data.session) {
          console.log('[Auth] 登录成功，跳转首页');
          router.push('/');
        }
      } else {
        // 注册模式
        if (password !== confirmPassword) {
          console.warn('[Auth] 注册校验失败: 两次密码不一致');
          setError('两次输入的密码不一致');
          return;
        }

        if (password.length < 6) {
          console.warn('[Auth] 注册校验失败: 密码长度不足 6 位');
          setError('密码长度至少为 6 位');
          return;
        }

        console.log('[Auth] 调用 signUp...');
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) {
          if (error.message.includes('already registered')) {
            console.warn('[Auth] 注册失败: 邮箱已注册');
            setError('该邮箱已被注册');
          } else {
            console.warn('[Auth] 注册失败:', error.message);
            setError('注册失败，请重试');
          }
          return;
        }

        // Supabase mailer_auto_confirm: true 时注册后返回 session，直接登录
        if (data.session) {
          console.log('[Auth] 注册成功且已自动确认，跳转首页');
          router.push('/');
        } else {
          // 未返回 session（需邮箱确认），尝试自动登录
          console.log('[Auth] 注册后未返回 session，尝试自动登录...');
          const { error: loginError } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (loginError) {
            console.warn('[Auth] 自动登录失败，切换到登录模式:', loginError.message);
            setError('注册成功，请登录');
            setIsLogin(true);
          } else {
            console.log('[Auth] 自动登录成功，跳转首页');
            router.push('/');
          }
        }
      }
    } catch (err) {
      console.error('[Auth] 认证过程发生异常:', err instanceof Error ? err.message : err);
      setError('网络错误，请重试');
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-[#a0a0a8]">加载中...</div>
      </div>
    );
  }

  const configNotice = configError
    ? configError === 'not-configured'
      ? '认证服务未配置，请在项目根目录创建 .env 并设置 SUPABASE_URL 与 SUPABASE_ANON_KEY'
      : `配置加载失败：${configError}`
    : null;

  return (
    <main className="relative min-h-screen flex items-center justify-center px-6 py-20">
      <div className="noise-overlay" />
      
      {/* Background glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-[#d4a574] rounded-full opacity-[0.04] blur-[120px] pointer-events-none" />

      <div className="relative w-full max-w-md">
        {/* App icon and name */}
        <div className="text-center mb-10">
          <div className="inline-block mb-4">
            <Image
              src="/logo.png"
              alt="计算机协会"
              width={64}
              height={64}
              className="rounded-2xl"
              priority
            />
          </div>
          <h1 className="text-[24px] font-bold text-[#f0f0f0] mb-2">
            计算机协会
          </h1>
          <p className="text-[14px] text-[#a0a0a8]">
            {isLogin ? '登录你的账号' : '创建新账号'}
          </p>
        </div>

        {/* Form card */}
        <div className="p-8 rounded-2xl border border-white/[0.06] bg-[#1a1a1f]/50 backdrop-blur-sm">
          {configNotice && (
            <div className="mb-5 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[12px] leading-relaxed">
              {configNotice}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-[13px] text-[#a0a0a8] mb-2">
                邮箱
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-xl bg-white/[0.03] border border-white/[0.08] text-[#f0f0f0] text-[14px] placeholder:text-[#666670] focus:outline-none focus:border-[#d4a574]/40 focus:bg-white/[0.05] transition-all duration-300"
                placeholder="your@email.com"
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-[13px] text-[#a0a0a8] mb-2">
                密码
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-4 py-3 pr-12 rounded-xl bg-white/[0.03] border border-white/[0.08] text-[#f0f0f0] text-[14px] placeholder:text-[#666670] focus:outline-none focus:border-[#d4a574]/40 focus:bg-white/[0.05] transition-all duration-300"
                  placeholder="至少 6 位密码"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a0a0a8] hover:text-[#f0f0f0] transition-colors"
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password (Register only) */}
            {!isLogin && (
              <div>
                <label htmlFor="confirmPassword" className="block text-[13px] text-[#a0a0a8] mb-2">
                  确认密码
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="w-full px-4 py-3 pr-12 rounded-xl bg-white/[0.03] border border-white/[0.08] text-[#f0f0f0] text-[14px] placeholder:text-[#666670] focus:outline-none focus:border-[#d4a574]/40 focus:bg-white/[0.05] transition-all duration-300"
                    placeholder="再次输入密码"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a0a0a8] hover:text-[#f0f0f0] transition-colors"
                  >
                    {showConfirmPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Error message */}
            {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-[13px]">
                {error}
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading || !!configError}
              className="btn-glow w-full py-3.5 rounded-xl bg-gradient-to-r from-[#d4a574] to-[#e88565] text-[#0f0f13] text-[14px] font-semibold hover:opacity-90 transition-all duration-300 shadow-lg shadow-[#d4a574]/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? '处理中...' : isLogin ? '登录' : '注册'}
            </button>
          </form>

          {/* Toggle login/register */}
          <div className="mt-6 text-center">
            <span className="text-[13px] text-[#a0a0a8]">
              {isLogin ? '还没有账号？' : '已有账号？'}
            </span>
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setError(null);
              }}
              className="ml-2 text-[13px] text-[#d4a574] hover:text-[#e88565] transition-colors duration-300"
            >
              {isLogin ? '去注册' : '去登录'}
            </button>
          </div>
        </div>

        {/* Back to home */}
        <div className="mt-8 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[13px] text-[#a0a0a8] hover:text-[#f0f0f0] transition-colors duration-300"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            返回首页
          </Link>
        </div>
      </div>
    </main>
  );
}
