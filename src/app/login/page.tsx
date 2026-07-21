/**
 * @file 登录/注册页（/login）— 编辑式极简表单
 *
 * 设计参考：
 * - 明日方舟 ak.hypergryph.com 的工业终端质感（// 分隔、扫描线、影院级揭示）
 * - DeepSeek 的深邃感
 * - Trae.cn 的数字章节标记 [00]
 *
 * 设计原则：
 *   - 极简编辑式 — 数字章节标记 + 12 栏栅格 + 工业双斜杠
 *   - 单屏聚焦 — 居中表单 + 元数据标记，无滚动诱惑
 *   - 影院级动效 — StaggerContainer / RevealTitle / RevealItem 交错揭示
 *
 * 视觉层次：
 *   [ Auth ]                      →  顶部元数据标记
 *   ─────────────────────────────────────────
 *   欢迎 回来。/ 创建 新账号。     ←  大标题（影院级焦点拉近）
 *   [01] Email                    ←  邮箱输入（实时格式校验）
 *   [02] Password                 ←  密码输入（SHOW/HIDE + 强度指示器）
 *   [03] Confirm                  ←  确认密码（仅注册模式）
 *   [Sign In → / Create Account →]  ←  直角琥珀色按钮
 *
 * 认证方案：
 *   - SQLite + better-sqlite3 自建认证
 *   - 登录：POST /api/auth/login
 *   - 注册：POST /api/auth/register（409 时自动切回登录模式）
 *   - 错误类型：凭证 / 网络 / 用户已存在 / 密码强度 / 邮箱格式
 *
 * 移动端兼容：
 *   - clamp 字号自适应
 *   - 表单最大宽度 max-w-md，居中适配
 *   - 按钮全宽 + spinner 状态
 */
'use client';

import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useMemo } from 'react';
import { EMAIL_REGEX } from '@/lib/auth-constants';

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
 * 根据 fetch 错误与 HTTP 响应推断前端错误文案
 */
async function resolveErrorMessage(res: Response | null, fallback: string): Promise<string> {
  if (!res) {
    // 网络错误
    return '网络错误，请检查网络后重试';
  }
  try {
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    if (data?.error) return data.error;
  } catch {
    // 忽略 JSON 解析失败
  }
  return fallback;
}

/**
 * 登录/注册页面组件
 *
 * 登录流程：邮箱+密码 → POST /api/auth/login → 跳转个人主页
 * 注册流程：邮箱+密码+确认密码 → POST /api/auth/register → 跳转个人主页
 */
export default function LoginPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 密码强度
  const passwordStrength = useMemo(() => getPasswordStrength(password), [password]);

  // 邮箱格式校验
  const emailValid = useMemo(() => {
    if (!email) return null;
    return EMAIL_REGEX.test(email);
  }, [email]);

  /**
   * 表单提交处理 — 根据当前模式调用对应 API
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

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
      setError('密码长度至少为 6 位');
      return;
    }

    if (!isLogin) {
      if (password !== confirmPassword) {
        setError('两次输入的密码不一致');
        return;
      }
    }

    setLoading(true);

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const fallbackMsg = isLogin ? '邮箱或密码错误' : '请求失败，请稍后再试';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const msg = await resolveErrorMessage(res, fallbackMsg);
        setError(msg);
        // 注册时邮箱已存在，自动切回登录模式
        if (!isLogin && res.status === 409) {
          setIsLogin(true);
        }
        return;
      }

      // 成功 — 跳转个人主页
      router.push('/profile');
    } catch (err) {
      console.error('[Auth] 请求失败:', err instanceof Error ? err.message : err);
      const msg = await resolveErrorMessage(null, '请求失败，请稍后再试');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen pt-16 flex items-center justify-center px-6 py-20">
      <div className="relative w-full max-w-md">
        {/* 顶部元数据 */}
        <StaggerContainer>
          <div className="mb-12">
            <div className="meta-mono mb-4 text-[var(--primary)]">[ Auth ]</div>
            <RevealTitle>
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
            </RevealTitle>
            <RevealItem>
              <p className="mt-4 text-[13px] text-[var(--muted-foreground)]">
                {isLogin ? '登录你的账号继续探索' : '只需邮箱与密码，30 秒完成注册'}
              </p>
            </RevealItem>
          </div>
        </StaggerContainer>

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
            disabled={loading}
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
