/**
 * @file Avatar 头像组件
 *
 * 设计参考：明日方舟 ak.hypergryph.com 的工业终端质感
 *
 * 设计原则：
 *   - 直角方形（无 border-radius），匹配工业美学
 *   - 上传/预设头像：显示图片
 *   - 默认（initial）：显示邮箱首字母，琥珀色背景
 *   - 加载失败时回退到 initial
 *
 * 视觉层次：
 *   - 细发丝线边框（1px var(--border)）
 *   - 悬停时边框变琥珀色
 *   - 可点击时有 cursor-pointer
 *
 * 移动端兼容：
 *   - size 通过 prop 控制，自适应不同场景（navbar 32px / profile 128px）
 */

'use client';

import { useState } from 'react';
import { DEFAULT_AVATAR_URL } from '@/lib/avatar-presets';

export interface AvatarProps {
  /** 用户邮箱（用于生成首字母回退） */
  email: string;
  /** 显示名（优先用于首字母） */
  displayName?: string | null;
  /** 头像 URL（null 时使用首字母回退） */
  avatarUrl?: string | null;
  /** 头像类型 */
  avatarType?: string;
  /** 尺寸（px），默认 32 */
  size?: number;
  /** 是否可点击（添加 cursor-pointer + hover 效果） */
  clickable?: boolean;
  /** 点击回调 */
  onClick?: () => void;
  /** 额外 className */
  className?: string;
}

/**
 * 从邮箱或显示名提取首字母（大写）
 */
function getInitial(name: string, email: string): string {
  const source = (name?.trim() || email?.trim() || '?').trim();
  return source.charAt(0).toUpperCase();
}

export function Avatar({
  email,
  displayName,
  avatarUrl,
  avatarType,
  size = 32,
  clickable = false,
  onClick,
  className = '',
}: AvatarProps) {
  const [imgError, setImgError] = useState(false);
  const showImage = avatarUrl && avatarType !== 'initial' && !imgError;
  const initial = getInitial(displayName || '', email);

  const baseStyle: React.CSSProperties = {
    width: size,
    height: size,
    minWidth: size,
  };

  const interactiveCls = clickable
    ? 'cursor-pointer hover:border-[var(--primary)] transition-colors'
    : '';

  if (showImage) {
    return (
      <div
        className={`relative overflow-hidden border border-[var(--border)] bg-[var(--muted)] ${interactiveCls} ${className}`}
        style={baseStyle}
        onClick={onClick}
        role={clickable ? 'button' : undefined}
        aria-label={clickable ? '用户菜单' : undefined}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={avatarUrl}
          alt="头像"
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      </div>
    );
  }

  // 首字母回退 — 琥珀色背景 + 深色文字
  return (
    <div
      className={`flex items-center justify-center border border-[var(--border)] bg-[var(--primary)] text-[var(--primary-foreground)] font-mono font-bold ${interactiveCls} ${className}`}
      style={{
        ...baseStyle,
        fontSize: Math.max(12, size * 0.4),
      }}
      onClick={onClick}
      role={clickable ? 'button' : undefined}
      aria-label={clickable ? '用户菜单' : undefined}
    >
      {initial}
    </div>
  );
}

/**
 * 默认头像组件 — 用于未登录或匿名场景
 */
export function DefaultAvatar({ size = 32 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={DEFAULT_AVATAR_URL}
      alt="默认头像"
      width={size}
      height={size}
      className="border border-[var(--border)]"
      style={{ width: size, height: size }}
    />
  );
}
