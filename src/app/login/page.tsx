/**
 * @file 登录/注册页面（/login）— 编辑式极简表单
 *
 * 基于 Supabase Auth 实现邮箱登录与注册，支持登录/注册模式切换。
 * 凭证未配置时以降级模式渲染表单 UI（显示提示横幅，禁用提交按钮）。
 *
 * 认证流程改进（按 identity-and-secrets 框架）：
 * - 区分错误类型：凭证错误 / 网络错误 / 用户已存在 / 邮箱未确认 / 配置错误
 * - 注册成功但需邮箱确认时清晰提示，不再尝试自动登录（Supabase 默认开启邮箱确认时密码登录会被拒绝）
 * - 密码强度指示器
 * - 邮箱格式细化校验（HTML5 + 正则）
 * - 加载状态 spinner
 */
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useMemo } from 'react';
import { useSupabaseConfig } from '@/lib/client/supabase-config-inject';
import { getSupabaseBrowserClientWithRetry } from '@/lib/client/supabase-browser';

/** 邮箱格式正则（RFC 5322 简化版） */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 密码强度等级 */
type PasswordStrength = {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  color: string;
};

/** 计算密码强度 */
function getPasswordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, label: '', color: 'transparent' };
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password) && /[^a-zA-Z\d]/.test(password)) score++;

  const levels = [
    { label: '弱', color: 'var(--destructive)' },
    { label: '一般', color: '#e88565' },
    { label: '中等', color: '#d4a574' },
    { label: '强', color: '#5bc9c5' },
  ];
  const level = levels[Math.max(0, score - 1)];
  return {
    score: score as 0 | 1 | 2 | 3 | 4,
    label: score === 0 ? '' : level.label,
    color: score === 0 ? 'transparent' : level.color,
  };
}

/**
 * 登录/注册页面组件
 *
 * 登录流程：邮箱+密码 → signInWithPassword → 跳转首页
 * 注册流程：邮箱+密码+确认密码 → signUp → 提示用户查收邮件（不再尝试自动登录）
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
  const [info, setInfo] = useState<string | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);

  // 密码强度
  const passwordStrength = useMemo(() => getPasswordStrength(password), [password]);

  // 邮箱格式校验
  const emailValid = useMemo(() => {
    if (!email) return null;
    return EMAIL_REGEX.test(email);
  }, [email]);

  // 页面加载时检查是否已有会话，已登录则跳转首页
  useEffect(() => {
    const checkAuth = async () => {
      if (isLoading) return;
      if (configError) {
        // 配置未就绪时不检查会话，直接显示登录表单
        setSessionChecked(true);
        return;
      }
      console.log('[Auth] 检查现有会话...');
      try {
        const supabase = await getSupabaseBrowserClientWithRetry();
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          console.log('[Auth] 已存在有效会话，跳转首页');
          router.push('/');
          return;
        }
        console.log('[Auth] 无有效会话，显示登录表单');
      } catch (err) {
        // 配置未就绪时忽略错误，允许用户查看登录 UI
        console.warn('[Auth] 会话检查失败:', err instanceof Error ? err.message : err);
      }
      setSessionChecked(true);
    };
    checkAuth();
  }, [isLoading, configError, router]);

  /**
   * 表单提交处理 — 根据当前模式执行登录或注册
   *
   * 登录：调用 signInWithPassword，成功后跳转首页
   * 注册：校验密码一致性后调用 signUp，根据返回结果提示用户
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    // 客户端校验
    if (!email || !password) {
      setError('请填写邮箱与密码');
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      setError('邮箱格式不正确');
      return;
    }
    if (password.length < 6) {
      setError(isLogin ? '密码长度至少为 6 位' : '密码长度至少为 6 位');
      return;
    }

    if (!isLogin) {
      if (password !== confirmPassword) {
        setError('两次输入的密码不一致');
        return;
      }
    }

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
          // 按错误类型分类反馈
          if (
            error.message.includes('Invalid login credentials') ||
            error.message.includes('invalid')
          ) {
            setError('邮箱或密码错误，请重试');
          } else if (error.message.includes('Email not confirmed')) {
            setError('邮箱尚未验证，请查收确认邮件后再登录');
          } else if (error.message.includes('rate limit') || error.message.includes('too many')) {
            setError('请求过于频繁，请稍后再试');
          } else if (
            error.message.includes('network') ||
            error.message.includes('fetch')
          ) {
            setError('网络错误，请检查网络后重试');
          } else {
            setError(`登录失败：${error.message}`);
          }
          return;
        }

        if (data.session) {
          console.log('[Auth] 登录成功，跳转首页');
          router.push('/');
        } else {
          setError('登录异常：未返回会话，请重试');
        }
      } else {
        // 注册模式
        console.log('[Auth] 调用 signUp...');
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) {
          console.warn('[Auth] 注册失败:', error.message);
          if (error.message.includes('already registered') || error.message.includes('already been registered')) {
            setError('该邮箱已被注册，请直接登录');
            setIsLogin(true);
          } else if (error.message.includes('weak password') || error.message.includes('Password')) {
            setError('密码强度不足，请使用更复杂的密码');
          } else if (error.message.includes('rate limit') || error.message.includes('too many')) {
            setError('请求过于频繁，请稍后再试');
          } else if (
            error.message.includes('network') ||
            error.message.includes('fetch')
          ) {
            setError('网络错误，请检查网络后重试');
          } else {
            setError(`注册失败：${error.message}`);
          }
          return;
        }

        // Supabase 配置不同行为不同：
        // - mailer_auto_confirm=true 时返回 session → 直接登录
        // - 默认配置不返回 session → 需要用户查收邮箱确认
        if (data.session) {
          console.log('[Auth] 注册成功且已自动确认，跳转首页');
          router.push('/');
        } else if (data.user) {
          console.log('[Auth] 注册成功，等待邮箱确认');
          setInfo(`注册成功！验证邮件已发送至 ${email}，请查收邮件后点击确认链接激活账号，再登录。`);
          setIsLogin(true);
          setPassword('');
          setConfirmPassword('');
        } else {
          console.warn('[Auth] 注册返回空响应');
          setError('注册异常：服务端未返回用户信息，请重试');
        }
      }
    } catch (err) {
      console.error('[Auth] 认证过程发生异常:', err instanceof Error ? err.message : err);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Supabase config not found') || msg.includes('config not ready')) {
        setError('认证服务未就绪，请刷新页面或稍后再试');
      } else if (msg.includes('network') || msg.includes('fetch')) {
        setError('网络错误，请检查网络后重试');
      } else {
        setError(`请求失败：${msg}`);
      }
    } finally {
      setLoading(false);
    }
  };

  if (isLoading || !sessionChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center pt-16">
        <div className="flex items-center gap-3 meta-mono text-[var(--muted-foreground)]">
          <span className="w-3 h-3 border border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
          Loading...
        </div>
      </div>
    );
  }

  const configNotice = configError
    ? configError === 'not-configured'
      ? '认证服务未配置。请复制 .env.example 为 .env 并填写 SUPABASE_URL 与 SUPABASE_ANON_KEY 后重启开发服务器'
      : `配置加载失败：${configError}`
    : null;

  return (
    <main className="relative min-h-screen pt-16 flex items-center justify-center px-6 py-20">
      <div className="relative w-full max-w-md">
        {/* 顶部元数据 */}
        <div className="mb-12">
          <div className="meta-mono mb-4 text-[var(--primary)]">[ Auth ]</div>
          <h1 className="display-serif text-[clamp(36px,8vw,64px)] text-[var(--foreground)] leading-[1.05] sm:leading-[0.95]">
            {isLogin ? (
              <>
                欢迎
                <span className="text-[var(--primary)]"> 回来</span>
                。
              </>
            ) : (
              <>
                创建
                <br />
                <span className="text-[var(--primary)]">新账号</span>
                。
              </>
            )}
          </h1>
          <p className="mt-4 text-[13px] text-[var(--muted-foreground)]">
            {isLogin ? '登录你的账号继续探索' : '只需邮箱与密码，30 秒完成注册'}
          </p>
        </div>

        {/* 配置提示 — 直角琥珀横幅 */}
        {configNotice && (
          <div className="mb-6 p-4 border-l-2 border-[var(--primary)] bg-[var(--primary)]/[0.04] text-[12px] text-[var(--primary)] font-mono leading-relaxed">
            {configNotice}
          </div>
        )}

        {/* 信息提示 — 绿色横幅（注册成功等） */}
        {info && (
          <div className="mb-6 p-4 border-l-2 border-[var(--chart-2)] bg-[var(--chart-2)]/[0.04] text-[12px] text-[var(--foreground)] font-mono leading-relaxed">
            {info}
          </div>
        )}

        {/* 表单 — 直角、发丝线边框 */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="meta-mono mb-2 block text-[var(--muted-foreground)]"
            >
              [ 01 ] Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className={`w-full px-4 py-3 bg-transparent border text-[var(--foreground)] text-[14px] font-mono placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)] focus-amber transition-colors ${
                emailValid === false
                  ? 'border-[var(--destructive)]'
                  : 'border-[var(--border)]'
              }`}
              placeholder="your@email.com"
            />
            {emailValid === false && (
              <div className="mt-1 text-[11px] font-mono text-[var(--destructive)]">
                邮箱格式不正确
              </div>
            )}
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="meta-mono mb-2 block text-[var(--muted-foreground)]"
            >
              [ 02 ] Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                className="w-full px-4 py-3 pr-16 bg-transparent border border-[var(--border)] text-[var(--foreground)] text-[14px] font-mono placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)] focus-amber transition-colors"
                placeholder="至少 6 位密码"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors"
              >
                {showPassword ? 'HIDE' : 'SHOW'}
              </button>
            </div>
            {/* 密码强度指示器 — 仅注册模式显示 */}
            {!isLogin && password && (
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-[2px] bg-[var(--border)] overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${(passwordStrength.score / 4) * 100}%`,
                      backgroundColor: passwordStrength.color,
                    }}
                  />
                </div>
                <span
                  className="meta-mono"
                  style={{ color: passwordStrength.color === 'transparent' ? 'var(--muted-foreground)' : passwordStrength.color }}
                >
                  {passwordStrength.label}
                </span>
              </div>
            )}
          </div>

          {/* Confirm Password (Register only) */}
          {!isLogin && (
            <div>
              <label
                htmlFor="confirmPassword"
                className="meta-mono mb-2 block text-[var(--muted-foreground)]"
              >
                [ 03 ] Confirm
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  className={`w-full px-4 py-3 pr-16 bg-transparent border text-[var(--foreground)] text-[14px] font-mono placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)] focus-amber transition-colors ${
                    confirmPassword && password !== confirmPassword
                      ? 'border-[var(--destructive)]'
                      : 'border-[var(--border)]'
                  }`}
                  placeholder="再次输入密码"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors"
                >
                  {showConfirmPassword ? 'HIDE' : 'SHOW'}
                </button>
              </div>
              {confirmPassword && password !== confirmPassword && (
                <div className="mt-1 text-[11px] font-mono text-[var(--destructive)]">
                  两次密码不一致
                </div>
              )}
            </div>
          )}

          {/* Error message — 红色横幅 */}
          {error && (
            <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] text-[var(--destructive)] font-mono leading-relaxed">
              {error}
            </div>
          )}

          {/* Submit button — 直角琥珀实色 + spinner */}
          <button
            type="submit"
            disabled={loading || !!configError}
            className="btn-glow w-full py-4 bg-[var(--primary)] text-[var(--primary-foreground)] text-[13px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-3"
          >
            {loading && (
              <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
            )}
            {loading
              ? 'Processing...'
              : isLogin
                ? 'Sign In →'
                : 'Create Account →'}
          </button>
        </form>

        {/* Toggle login/register */}
        <div className="mt-8 pt-6 border-t border-[var(--border)] flex items-center justify-between">
          <span className="meta-mono text-[var(--muted-foreground)]">
            {isLogin ? 'No account?' : 'Have account?'}
          </span>
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError(null);
              setInfo(null);
            }}
            className="meta-mono text-[var(--primary)] underline-grow"
          >
            {isLogin ? 'Register →' : 'Sign In →'}
          </button>
        </div>

        {/* Back to home */}
        <div className="mt-6 text-center">
          <Link
            href="/"
            className="meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline-grow"
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
