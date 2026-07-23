/**
 * @file 个人主页 — 资料与安全设置
 *
 * 设计参考：明日方舟 ak.hypergryph.com 的工业终端质感
 *
 * 设计原则：
 *   - 合并头像选择与资料编辑为统一 section
 *   - 新增密码修改功能
 *   - 保持与其他页面一致的视觉语言
 *
 * 视觉层次：
 *   - 12 栏栅格 + section-marker 编号
 *   - 琥珀金强调色用于交互元素
 *   - 等宽字体用于元数据
 *
 * 移动端兼容：
 *   - 头像与资料在小屏幕下垂直排列
 *   - 表单宽度自适应
 */
'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import { Avatar } from '@/components/avatar';
import { AVATAR_PRESETS } from '@/lib/avatar-presets';
import type { User, ActivityParticipation } from '@/lib/types';

/** 表单字段长度限制（与后端 LIMITS 保持一致） */
const LIMITS = {
  DISPLAY_NAME_MAX: 32,
  BIO_MAX: 200,
  URL_MAX: 500,
} as const;

/** 统一的输入框样式 — 工业终端风格 */
const INPUT_CLASS =
  'w-full px-4 py-3 bg-transparent border border-[var(--border)] text-[var(--foreground)] text-[14px] font-mono placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)] focus-amber transition-colors';

/** 简单的 URL 格式校验 */
function isValidUrl(url: string): boolean {
  if (!url) return true;
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/** 格式化 ISO 日期为 YYYY.MM.DD */
function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}.${m}.${day}`;
  } catch {
    return iso;
  }
}

/** 资料编辑表单状态 */
interface ProfileForm {
  displayName: string;
  bio: string;
  githubUrl: string;
  websiteUrl: string;
}

/** 修改密码表单状态 */
interface PasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export default function ProfilePage() {
  const router = useRouter();

  // 数据状态
  const [user, setUser] = useState<User | null>(null);
  const [activities, setActivities] = useState<ActivityParticipation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // 资料表单状态
  const [form, setForm] = useState<ProfileForm>({
    displayName: '',
    bio: '',
    githubUrl: '',
    websiteUrl: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // 头像状态（即时生效）
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarMessage, setAvatarMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 修改密码表单状态
  const [passwordForm, setPasswordForm] = useState<PasswordForm>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  /** 初次加载：获取个人资料 */
  useEffect(() => {
    let cancelled = false;
    fetch('/api/profile')
      .then(async (res) => {
        if (res.status === 401) {
          // 未登录 — 跳转登录页
          router.replace('/login');
          return null;
        }
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(data?.error || '加载失败');
        }
        return res.json();
      })
      .then((data) => {
        if (cancelled || !data) return;
        const u = data.user as User;
        const acts = (data.activities || []) as ActivityParticipation[];
        setUser(u);
        setActivities(acts);
        setForm({
          displayName: u.displayName ?? '',
          bio: u.bio ?? '',
          githubUrl: u.githubUrl ?? '',
          websiteUrl: u.websiteUrl ?? '',
        });
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : '加载失败');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  /** 提交资料更新 */
  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMessage(null);

    // 客户端校验
    if (form.displayName.length > LIMITS.DISPLAY_NAME_MAX) {
      setProfileMessage({
        type: 'error',
        text: `显示名不能超过 ${LIMITS.DISPLAY_NAME_MAX} 个字符`,
      });
      return;
    }
    if (form.bio.length > LIMITS.BIO_MAX) {
      setProfileMessage({
        type: 'error',
        text: `个人简介不能超过 ${LIMITS.BIO_MAX} 个字符`,
      });
      return;
    }
    if (form.githubUrl && !isValidUrl(form.githubUrl)) {
      setProfileMessage({ type: 'error', text: 'GitHub 链接格式不正确' });
      return;
    }
    if (form.websiteUrl && !isValidUrl(form.websiteUrl)) {
      setProfileMessage({ type: 'error', text: '个人网站链接格式不正确' });
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: form.displayName || null,
          bio: form.bio || null,
          githubUrl: form.githubUrl || null,
          websiteUrl: form.websiteUrl || null,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        user?: User;
        error?: string;
      } | null;
      if (!res.ok || !data?.user) {
        setProfileMessage({
          type: 'error',
          text: data?.error || '保存失败，请稍后再试',
        });
        return;
      }
      setUser(data.user);
      setProfileMessage({ type: 'success', text: '资料已保存' });
    } catch {
      setProfileMessage({ type: 'error', text: '网络错误，请稍后再试' });
    } finally {
      setSavingProfile(false);
    }
  };

  /** 选择预设头像（即时生效，无需保存按钮） */
  const handlePresetSelect = useCallback(
    async (presetId: number) => {
      if (!user || avatarSaving) return;
      // 已选中该预设 — 无操作
      if (user.avatarType === 'preset') {
        const preset = AVATAR_PRESETS.find((p) => p.id === presetId);
        if (preset && user.avatarUrl === preset.url) return;
      }

      setAvatarSaving(true);
      setAvatarMessage(null);
      try {
        const res = await fetch('/api/profile/avatar/preset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ presetId }),
        });
        const data = (await res.json().catch(() => null)) as {
          user?: User;
          error?: string;
        } | null;
        if (!res.ok || !data?.user) {
          setAvatarMessage({
            type: 'error',
            text: data?.error || '设置失败',
          });
          return;
        }
        setUser(data.user);
        setAvatarMessage({ type: 'success', text: '头像已更新' });
      } catch {
        setAvatarMessage({ type: 'error', text: '网络错误，请稍后再试' });
      } finally {
        setAvatarSaving(false);
      }
    },
    [user, avatarSaving],
  );

  /** 处理头像上传（即时生效，无需保存按钮） */
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // 客户端校验
    const allowedMime = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedMime.includes(file.type)) {
      setAvatarMessage({ type: 'error', text: '仅支持 JPEG / PNG / WebP / GIF 格式' });
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAvatarMessage({ type: 'error', text: '文件大小不能超过 2MB' });
      e.target.value = '';
      return;
    }

    setAvatarSaving(true);
    setAvatarMessage(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/profile/avatar/upload', {
        method: 'POST',
        body: fd,
      });
      const data = (await res.json().catch(() => null)) as {
        user?: User;
        error?: string;
      } | null;
      if (!res.ok || !data?.user) {
        setAvatarMessage({
          type: 'error',
          text: data?.error || '上传失败',
        });
        return;
      }
      setUser(data.user);
      setAvatarMessage({ type: 'success', text: '头像已上传' });
    } catch {
      setAvatarMessage({ type: 'error', text: '网络错误，请稍后再试' });
    } finally {
      setAvatarSaving(false);
      e.target.value = '';
    }
  };

  /** 提交修改密码 */
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage(null);

    // 客户端校验
    if (!passwordForm.currentPassword) {
      setPasswordMessage({ type: 'error', text: '请输入当前密码' });
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setPasswordMessage({ type: 'error', text: '新密码至少 6 位' });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMessage({ type: 'error', text: '两次输入的新密码不一致' });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch('/api/profile/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        // 400 — 密码不符合要求；401 — 当前密码错误
        if (res.status === 401) {
          setPasswordMessage({
            type: 'error',
            text: data?.error || '当前密码错误',
          });
        } else if (res.status === 400) {
          setPasswordMessage({
            type: 'error',
            text: data?.error || '密码不符合要求',
          });
        } else {
          setPasswordMessage({
            type: 'error',
            text: data?.error || '修改失败，请稍后再试',
          });
        }
        return;
      }

      // 成功 — 清空表单 + 提示
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setPasswordMessage({ type: 'success', text: '密码已修改' });
    } catch {
      setPasswordMessage({ type: 'error', text: '网络错误，请稍后再试' });
    } finally {
      setSavingPassword(false);
    }
  };

  // 加载中状态
  if (loading) {
    return (
      <main className="relative pt-16 min-h-screen flex items-center justify-center">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 border border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
          <span className="meta-mono text-[var(--muted-foreground)]">Loading...</span>
        </div>
      </main>
    );
  }

  // 加载错误状态
  if (loadError || !user) {
    return (
      <main className="relative pt-16 min-h-screen flex items-center justify-center px-6">
        <div className="max-w-md w-full text-center">
          <div className="meta-mono text-[var(--destructive)] mb-4">[ Error ]</div>
          <p className="text-[14px] text-[var(--muted-foreground)] mb-8">
            {loadError || '加载失败'}
          </p>
          <Link
            href="/"
            className="meta-mono text-[var(--primary)] underline-grow"
          >
            ← Back to Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="relative pt-16">
      {/* ============ [01] Hero — 身份信息 ============ */}
      <section data-section-nav="00|身份信息" className="relative px-4 sm:px-6 md:px-8 py-16 sm:py-24 min-h-[60vh] flex flex-col justify-center">
        <div className="max-w-[1600px] mx-auto w-full">
          <StaggerContainer>
            <div className="grid grid-cols-12 gap-0 items-center">
              <div className="col-span-12 md:col-span-2 mb-6 md:mb-0">
                <div className="section-marker">[ 00 ]</div>
                <div className="meta-mono mt-2">Identity</div>
              </div>
              <div className="col-span-12 md:col-span-10">
                <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-10">
                  {/* 大尺寸头像 */}
                  <RevealItem duration={0.9}>
                    <Avatar
                      email={user.email}
                      displayName={user.displayName}
                      avatarUrl={user.avatarUrl}
                      avatarType={user.avatarType}
                      size={128}
                    />
                  </RevealItem>
                  <div className="flex-1 min-w-0">
                    <RevealTitle>
                      <h1 className="display-serif text-[clamp(32px,6vw,72px)] text-[var(--foreground)] leading-[1.05] sm:leading-[0.95] break-words">
                        {user.displayName || (
                          <>
                            未命名
                            <span className="text-[var(--muted-foreground)]"> 用户</span>
                          </>
                        )}
                      </h1>
                    </RevealTitle>
                    <RevealItem>
                      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 meta-mono text-[12px] text-[var(--muted-foreground)]">
                        <span className="break-all">{user.email}</span>
                        <span className="hidden sm:inline">/</span>
                        <span>Joined {formatDate(user.createdAt)}</span>
                      </div>
                    </RevealItem>
                    {user.bio && (
                      <RevealItem>
                        <p className="mt-6 max-w-2xl text-[14px] sm:text-[15px] text-[var(--muted-foreground)] leading-[1.85]">
                          {user.bio}
                        </p>
                      </RevealItem>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </StaggerContainer>
        </div>
      </section>

      {/* ============ [02] 资料与头像 — 合并 section ============ */}
      <section data-section-nav="01|资料与头像" className="px-4 sm:px-6 md:px-8 py-16 sm:py-24 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto">
          <div className="grid grid-cols-12 gap-0 mb-10 sm:mb-16">
            <div className="col-span-12 md:col-span-2 mb-4 md:mb-0">
              <div className="section-marker">[ 01 ]</div>
              <div className="meta-mono mt-2">Profile & Avatar</div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <h2 className="display-serif text-[clamp(26px,4.5vw,48px)] text-[var(--foreground)]">
                资料与头像
                <span className="text-[var(--muted-foreground)]"> / Profile & Avatar</span>
              </h2>
            </div>
          </div>

          {/* 左侧头像选择 + 右侧资料表单 */}
          <div className="grid grid-cols-12 gap-0 border-t border-[var(--border)]">
            {/* ---- 左：头像选择区（即时生效） ---- */}
            <div className="col-span-12 md:col-span-5 p-6 sm:p-8 md:py-10 md:border-r md:border-[var(--border)] space-y-10">
              {/* 当前头像 */}
              <div>
                <div className="meta-mono mb-4 flex items-center justify-between text-[var(--muted-foreground)]">
                  <span>[ Current ]</span>
                  <span className="ark-divider">Avatar</span>
                </div>
                <div className="flex items-center gap-6">
                  <Avatar
                    email={user.email}
                    displayName={user.displayName}
                    avatarUrl={user.avatarUrl}
                    avatarType={user.avatarType}
                    size={96}
                  />
                  <div className="meta-mono text-[12px] text-[var(--muted-foreground)]">
                    <div>
                      Type:{' '}
                      <span className="text-[var(--foreground)]">{user.avatarType}</span>
                    </div>
                    <div className="mt-1">
                      Updated: {formatDate(user.updatedAt)}
                    </div>
                  </div>
                </div>
              </div>

              {/* 预设头像选择 */}
              <div>
                <div className="meta-mono mb-4 flex items-center justify-between text-[var(--muted-foreground)]">
                  <span>[ Presets ]</span>
                  <span>06 options</span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-3 gap-3">
                  {AVATAR_PRESETS.map((preset) => {
                    const selected =
                      user.avatarType === 'preset' &&
                      user.avatarUrl === preset.url;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={avatarSaving}
                        onClick={() => handlePresetSelect(preset.id)}
                        className={`group relative aspect-square p-3 border transition-all disabled:opacity-30 disabled:cursor-not-allowed ${
                          selected
                            ? 'border-[var(--primary)] bg-[var(--primary)]/[0.06]'
                            : 'border-[var(--border)] hover:border-[var(--primary)]/60'
                        }`}
                        title={preset.label}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- 预设头像为 SVG，next/image 需 dangerouslyAllowSVG */}
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="w-full h-full object-contain"
                        />
                        <div className="absolute bottom-1 left-2 meta-mono text-[9px] text-[var(--muted-foreground)] group-hover:text-[var(--primary)] transition-colors">
                          {preset.label}
                        </div>
                        {selected && (
                          <div className="absolute top-1 right-1 meta-mono text-[9px] text-[var(--primary)]">
                            ●
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 上传自定义头像 */}
              <div>
                <div className="meta-mono mb-4 text-[var(--muted-foreground)]">
                  [ Upload ]
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <button
                    type="button"
                    disabled={avatarSaving}
                    onClick={() => fileInputRef.current?.click()}
                    className="btn-glow inline-flex items-center gap-3 px-6 py-3 border border-[var(--border)] bg-transparent text-[var(--foreground)] text-[12px] font-mono uppercase tracking-wider hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    {avatarSaving && (
                      <span className="w-3 h-3 border border-[var(--current)] border-t-transparent rounded-full animate-spin" />
                    )}
                    {avatarSaving ? 'Uploading...' : 'Choose File →'}
                  </button>
                  <span className="meta-mono text-[11px] text-[var(--muted-foreground)]">
                    JPEG / PNG / WebP / GIF · ≤ 2MB
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </div>
                {avatarMessage && (
                  <div
                    className={`mt-4 p-3 border-l-2 text-[12px] font-mono leading-relaxed ${
                      avatarMessage.type === 'success'
                        ? 'border-[var(--primary)] bg-[var(--primary)]/[0.04] text-[var(--primary)]'
                        : 'border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[var(--destructive)]'
                    }`}
                  >
                    {avatarMessage.text}
                  </div>
                )}
              </div>
            </div>

            {/* ---- 右：资料表单（需点击保存） ---- */}
            <div className="col-span-12 md:col-span-7 p-6 sm:p-8 md:py-10">
              <form onSubmit={handleProfileSubmit} className="space-y-8">
                {/* Display Name */}
                <div>
                  <label
                    htmlFor="displayName"
                    className="meta-mono mb-2 flex items-center justify-between text-[var(--muted-foreground)]"
                  >
                    <span>[ 01 ] Display Name</span>
                    <span>
                      {form.displayName.length}/{LIMITS.DISPLAY_NAME_MAX}
                    </span>
                  </label>
                  <input
                    id="displayName"
                    type="text"
                    value={form.displayName}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, displayName: e.target.value }))
                    }
                    maxLength={LIMITS.DISPLAY_NAME_MAX}
                    className={INPUT_CLASS}
                    placeholder="如何称呼你？"
                  />
                </div>

                {/* Bio */}
                <div>
                  <label
                    htmlFor="bio"
                    className="meta-mono mb-2 flex items-center justify-between text-[var(--muted-foreground)]"
                  >
                    <span>[ 02 ] Bio</span>
                    <span>
                      {form.bio.length}/{LIMITS.BIO_MAX}
                    </span>
                  </label>
                  <textarea
                    id="bio"
                    value={form.bio}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, bio: e.target.value.slice(0, LIMITS.BIO_MAX) }))
                    }
                    maxLength={LIMITS.BIO_MAX}
                    rows={4}
                    className={`${INPUT_CLASS} resize-none`}
                    placeholder="一句话介绍自己"
                  />
                </div>

                {/* GitHub URL */}
                <div>
                  <label
                    htmlFor="githubUrl"
                    className="meta-mono mb-2 block text-[var(--muted-foreground)]"
                  >
                    [ 03 ] GitHub
                  </label>
                  <input
                    id="githubUrl"
                    type="url"
                    value={form.githubUrl}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, githubUrl: e.target.value }))
                    }
                    maxLength={LIMITS.URL_MAX}
                    className={INPUT_CLASS}
                    placeholder="https://github.com/your-name"
                  />
                </div>

                {/* Website URL */}
                <div>
                  <label
                    htmlFor="websiteUrl"
                    className="meta-mono mb-2 block text-[var(--muted-foreground)]"
                  >
                    [ 04 ] Website
                  </label>
                  <input
                    id="websiteUrl"
                    type="url"
                    value={form.websiteUrl}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, websiteUrl: e.target.value }))
                    }
                    maxLength={LIMITS.URL_MAX}
                    className={INPUT_CLASS}
                    placeholder="https://your-site.com"
                  />
                </div>

                {/* 消息 + 保存按钮 */}
                {profileMessage && (
                  <div
                    className={`p-3 border-l-2 text-[12px] font-mono leading-relaxed ${
                      profileMessage.type === 'success'
                        ? 'border-[var(--primary)] bg-[var(--primary)]/[0.04] text-[var(--primary)]'
                        : 'border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[var(--destructive)]'
                    }`}
                  >
                    {profileMessage.text}
                  </div>
                )}

                <div className="flex items-center gap-4">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="btn-glow inline-flex items-center gap-3 px-6 py-3 bg-[var(--primary)] text-[var(--primary-foreground)] text-[12px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    {savingProfile && (
                      <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                    )}
                    {savingProfile ? 'Saving...' : 'Save Changes →'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForm({
                        displayName: user.displayName ?? '',
                        bio: user.bio ?? '',
                        githubUrl: user.githubUrl ?? '',
                        websiteUrl: user.websiteUrl ?? '',
                      });
                      setProfileMessage(null);
                    }}
                    className="meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline-grow"
                  >
                    Reset
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* ============ [03] 修改密码 ============ */}
      <section data-section-nav="02|修改密码" className="px-4 sm:px-6 md:px-8 py-16 sm:py-24 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto">
          <div className="grid grid-cols-12 gap-0 mb-10 sm:mb-16">
            <div className="col-span-12 md:col-span-2 mb-4 md:mb-0">
              <div className="section-marker">[ 02 ]</div>
              <div className="meta-mono mt-2">Security</div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <h2 className="display-serif text-[clamp(26px,4.5vw,48px)] text-[var(--foreground)]">
                修改密码
                <span className="text-[var(--muted-foreground)]"> / Password</span>
              </h2>
            </div>
          </div>

          <form
            onSubmit={handlePasswordSubmit}
            className="grid grid-cols-12 gap-0 border-t border-[var(--border)]"
          >
            <div className="col-span-12 md:col-span-8 md:col-start-3 p-6 sm:p-8 md:py-10 space-y-8">
              {/* 当前密码 */}
              <div>
                <label
                  htmlFor="currentPassword"
                  className="meta-mono mb-2 block text-[var(--muted-foreground)]"
                >
                  [ 01 ] Current Password
                </label>
                <input
                  id="currentPassword"
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm((f) => ({ ...f, currentPassword: e.target.value }))
                  }
                  className={INPUT_CLASS}
                  placeholder="输入当前密码"
                  autoComplete="current-password"
                />
              </div>

              {/* 新密码 */}
              <div>
                <label
                  htmlFor="newPassword"
                  className="meta-mono mb-2 flex items-center justify-between text-[var(--muted-foreground)]"
                >
                  <span>[ 02 ] New Password</span>
                  <span>≥ 6</span>
                </label>
                <input
                  id="newPassword"
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm((f) => ({ ...f, newPassword: e.target.value }))
                  }
                  className={INPUT_CLASS}
                  placeholder="至少 6 位"
                  autoComplete="new-password"
                />
              </div>

              {/* 确认新密码 */}
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="meta-mono mb-2 block text-[var(--muted-foreground)]"
                >
                  [ 03 ] Confirm New Password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm((f) => ({ ...f, confirmPassword: e.target.value }))
                  }
                  className={INPUT_CLASS}
                  placeholder="再次输入新密码"
                  autoComplete="new-password"
                />
              </div>

              {/* 消息 */}
              {passwordMessage && (
                <div
                  className={`p-3 border-l-2 text-[12px] font-mono leading-relaxed ${
                    passwordMessage.type === 'success'
                      ? 'border-[var(--primary)] bg-[var(--primary)]/[0.04] text-[var(--primary)]'
                      : 'border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[var(--destructive)]'
                  }`}
                >
                  {passwordMessage.text}
                </div>
              )}

              {/* 提交按钮 */}
              <div className="flex items-center gap-4">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="btn-glow inline-flex items-center gap-3 px-6 py-3 bg-[var(--primary)] text-[var(--primary-foreground)] text-[12px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  {savingPassword && (
                    <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                  )}
                  {savingPassword ? 'Updating...' : 'Update Password →'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPasswordForm({
                      currentPassword: '',
                      newPassword: '',
                      confirmPassword: '',
                    });
                    setPasswordMessage(null);
                  }}
                  className="meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline-grow"
                >
                  Reset
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* ============ [04] 活动参与记录 ============ */}
      <section data-section-nav="03|活动" className="px-4 sm:px-6 md:px-8 py-16 sm:py-24 border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto">
          <div className="grid grid-cols-12 gap-0 mb-10 sm:mb-16">
            <div className="col-span-12 md:col-span-2 mb-4 md:mb-0">
              <div className="section-marker">[ 03 ]</div>
              <div className="meta-mono mt-2">Activity</div>
            </div>
            <div className="col-span-12 md:col-span-10">
              <h2 className="display-serif text-[clamp(26px,4.5vw,48px)] text-[var(--foreground)]">
                活动
                <span className="text-[var(--muted-foreground)]"> / Activity</span>
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-0 border-t border-[var(--border)]">
            <div className="col-span-12 md:col-span-8 md:col-start-3">
              {activities.length === 0 ? (
                // 空状态
                <div className="p-8 sm:p-12 text-center">
                  <div className="meta-mono text-[var(--muted-foreground)] mb-4">
                    [ No Record ]
                  </div>
                  <p className="text-[14px] text-[var(--muted-foreground)]">
                    暂无活动参与记录。
                  </p>
                  <Link
                    href="/events"
                    className="mt-6 inline-block meta-mono text-[var(--primary)] underline-grow"
                  >
                    浏览活动 →
                  </Link>
                </div>
              ) : (
                // 活动列表
                <ul>
                  {activities.map((act, idx) => (
                    <li
                      key={act.id}
                      className={`p-6 sm:p-8 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6 ${
                        idx < activities.length - 1
                          ? 'border-b border-[var(--border)]'
                          : ''
                      }`}
                    >
                      <span className="meta-mono text-[var(--primary)] text-[12px] shrink-0">
                        {formatDate(act.activityDate)}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-[15px] sm:text-[16px] text-[var(--foreground)]">
                          {act.activityTitle}
                        </div>
                        {act.role && (
                          <div className="mt-1 meta-mono text-[11px] text-[var(--muted-foreground)]">
                            Role: {act.role}
                          </div>
                        )}
                      </div>
                      <span className="meta-mono text-[10px] text-[var(--muted-foreground)] shrink-0">
                        0{idx + 1}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
