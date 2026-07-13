'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSupabaseConfig } from '@/lib/supabase-config-inject';
import { getSupabaseBrowserClientWithRetry } from '@/lib/supabase-browser';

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

  useEffect(() => {
    // 检查是否已登录
    const checkAuth = async () => {
      if (isLoading) return;
      try {
        const supabase = await getSupabaseBrowserClientWithRetry();
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          router.push('/');
        }
      } catch {
        // 忽略错误
      }
    };
    checkAuth();
  }, [isLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = await getSupabaseBrowserClientWithRetry();

      if (isLogin) {
        // 登录
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          setError('邮箱或密码错误，请重试');
          return;
        }

        if (data.session) {
          router.push('/');
        }
      } else {
        // 注册
        if (password !== confirmPassword) {
          setError('两次输入的密码不一致');
          return;
        }

        if (password.length < 6) {
          setError('密码长度至少为 6 位');
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) {
          if (error.message.includes('already registered')) {
            setError('该邮箱已被注册');
          } else {
            setError('注册失败，请重试');
          }
          return;
        }

        // mailer_auto_confirm: true，注册后自动确认，直接登录
        if (data.session) {
          router.push('/');
        } else {
          // 如果没有 session，尝试登录
          const { error: loginError } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (loginError) {
            setError('注册成功，请登录');
            setIsLogin(true);
          } else {
            router.push('/');
          }
        }
      }
    } catch {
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
