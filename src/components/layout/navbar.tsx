'use client';

/**
 * @file 全局导航 — 编辑式极简
 *
 * 设计原则：
 *   - 左侧 logo + 文字标识，中间导航链接（当前路由琥珀下划线）
 *   - 右侧主题切换 + 用户菜单（未登录显示登录按钮，已登录显示头像下拉）
 *
 * 视觉层次：
 *   - fixed top-0 全宽，bg-background + border-b 发丝线
 *   - 导航链接 13px tracking-tight，active 时 primary 色加 1px 下划线
 *
 * 移动端兼容：
 *   - <md 断点隐藏桌面导航，显示汉堡按钮 + 全屏抽屉菜单
 *   - 抽屉菜单大号 44px display-serif 链接，body overflow 锁定
 */

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ThemeToggle } from '@/components/theme-toggle';
import { NotificationBell } from '@/components/notification-bell';
import { UserMenu } from '@/components/user-menu';
import { useAuth } from '@/shared/hooks/use-auth';
import { useFocusTrap } from '@/shared/hooks/use-focus-trap';

const NAV_LINKS = [
  { href: '/about', label: '关于', en: 'About & Join' },
  { href: '/events', label: '活动', en: 'Events' },
  // 社区聚合入口 — 合并论坛 / 博客 / 成员三页为统一 Feed
  { href: '/community', label: '社区', en: 'Community' },
  { href: '/tools', label: '工具', en: 'Tools', requireAuth: true },
];

/** 全站导航栏 — 含公告横幅、用户菜单、通知铃、主题切换 */
export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isLoggedIn } = useAuth();
  const hamburgerRef = useRef<HTMLButtonElement>(null);

  const mobileDrawerRef = useFocusTrap<HTMLDivElement>({
    active: mobileOpen,
    triggerRef: hamburgerRef,
    onClose: () => setMobileOpen(false),
    lockScroll: true,
  });

  const visibleLinks = NAV_LINKS.filter(
    (link) => !link.requireAuth || isLoggedIn,
  );

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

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
              {visibleLinks.map((link) => {
                const isActive =
                  pathname === link.href ||
                  (link.href !== '/' && pathname.startsWith(`${link.href}/`));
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

            {/* 通知铃铛 */}
            <NotificationBell />

            {/* 分隔发丝线 */}
            <span className="h-4 w-px bg-[var(--border)] mx-2" />

            {/* 用户菜单 — 未登录显示登录按钮，已登录显示头像下拉 */}
            <UserMenu />
          </div>

          {/* 移动端右侧 — 主题切换 + 通知 + 汉堡按钮
           *  所有按钮 min-w/min-h 44px 以满足 WCAG 2.5.5 触摸目标要求 */}
          <div className="flex md:hidden items-center gap-1">
            <ThemeToggle />
            <NotificationBell />
            <button
              ref={hamburgerRef}
              onClick={() => setMobileOpen((v) => !v)}
              className="flex flex-col gap-[5px] p-2 min-w-[44px] min-h-[44px] items-center justify-center focus-amber"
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

      {/* 移动端全屏菜单 — 始终渲染以保持 UserMenu 缓存，用 opacity + pointer-events 控制显隐
       *  z-[45] 确保高于公告横幅(z-40)，低于 header(z-50) 以保留汉堡按钮可点击 */}
      <div
        ref={mobileDrawerRef}
        className={`fixed inset-0 z-[45] bg-[var(--background)] md:hidden flex flex-col pt-16 transition-opacity duration-300 ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex-1 flex flex-col justify-between px-6 py-12">
          <nav className="flex flex-col gap-2">
            {visibleLinks.map((link, idx) => {
              const isActive =
                pathname === link.href ||
                (link.href !== '/' && pathname.startsWith(`${link.href}/`));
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
          {/* 抽屉底部 — 主题切换 + 用户菜单
             *  ThemeToggle 使用 size='lg' 大号变体，更易触摸
             *  border-t 分隔线区分导航区与操作区 */}
          <div className="mt-8 flex items-center justify-between border-t border-[var(--border)] pt-6">
            <ThemeToggle size="lg" />
            <UserMenu size={56} />
          </div>
        </div>
      </div>
    </>
  );
}
