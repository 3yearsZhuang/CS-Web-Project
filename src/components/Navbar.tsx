'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ThemeToggle } from '@/components/theme-toggle';

const NAV_LINKS = [
  { href: '/about', label: '关于', en: 'About' },
  { href: '/directions', label: '方向', en: 'Directions' },
  { href: '/events', label: '活动', en: 'Events' },
  { href: '/join', label: '加入', en: 'Join' },
];

/**
 * 全局导航 — 编辑式极简
 *
 * - 左侧：logo 图片 + 文字标识
 * - 中间：导航链接（当前路由琥珀下划线）
 * - 右侧：主题切换 + 登录按钮
 * - 移动端：全屏抽屉式菜单
 */
export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-[var(--background)] border-b border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto px-6 md:px-8 h-16 flex items-center justify-between">
          {/* Logo — 图片 + 文字标识 */}
          <Link href="/" className="group flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="计算机协会 Logo"
              width={32}
              height={32}
              className="w-8 h-8 object-contain"
              priority
            />
            <span className="display-serif text-[20px] text-[var(--foreground)] tracking-tight">
              CS
              <span className="text-[var(--primary)]"> Association</span>
            </span>
            <span className="meta-mono hidden lg:inline text-[var(--muted-foreground)]">
              / 计算机协会
            </span>
          </Link>

          {/* 桌面端右侧 — 导航 + 主题切换 + 登录 */}
          <div className="hidden md:flex items-center gap-1">
            <nav className="flex items-center gap-1">
              {NAV_LINKS.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`relative px-4 py-2 text-[13px] tracking-tight transition-colors ${
                      isActive
                        ? 'text-[var(--primary)]'
                        : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                    }`}
                  >
                    {link.label}
                    {isActive && (
                      <span className="absolute left-4 right-4 bottom-0 h-[1px] bg-[var(--primary)]" />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* 主题切换按钮 */}
            <ThemeToggle />

            {/* 分隔发丝线 */}
            <span className="h-4 w-px bg-[var(--border)] mx-2" />

            {/* 登录按钮 */}
            <Link
              href="/login"
              className="px-4 py-2 text-[12px] font-mono uppercase tracking-wider bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition-opacity"
            >
              登录
            </Link>
          </div>

          {/* 移动端右侧 — 主题切换 + 汉堡按钮 */}
          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />
            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="flex flex-col gap-[5px] p-2 focus-amber"
              aria-label="切换菜单"
              aria-expanded={mobileOpen}
            >
              <span
                className={`block w-6 h-[1px] bg-[var(--foreground)] transition-transform duration-300 ${
                  mobileOpen ? 'translate-y-[3px] rotate-45' : ''
                }`}
              />
              <span
                className={`block w-6 h-[1px] bg-[var(--foreground)] transition-transform duration-300 ${
                  mobileOpen ? '-translate-y-[3px] -rotate-45' : ''
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* 移动端全屏菜单 */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-[var(--background)] md:hidden flex flex-col pt-16">
          <div className="flex-1 flex flex-col justify-between px-6 py-12">
            <nav className="flex flex-col gap-2">
              {NAV_LINKS.map((link, idx) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`group flex items-baseline gap-6 py-4 border-b border-[var(--border)] ${
                      isActive ? 'text-[var(--primary)]' : 'text-[var(--foreground)]'
                    }`}
                  >
                    <span className="meta-mono text-[var(--muted-foreground)]">
                      0{idx + 1}
                    </span>
                    <span className="display-serif text-[44px] leading-none">
                      {link.label}
                    </span>
                    <span className="meta-mono ml-auto text-[var(--muted-foreground)]">
                      {link.en}
                    </span>
                  </Link>
                );
              })}
            </nav>
            <Link
              href="/login"
              className="mt-8 inline-flex items-center justify-between px-6 py-4 bg-[var(--primary)] text-[var(--primary-foreground)] text-[13px] font-mono uppercase tracking-wider"
            >
              <span>登录 / 注册</span>
              <span>→</span>
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
