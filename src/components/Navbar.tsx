/**
 * @file 全局导航栏
 *
 * 固定在页面顶部，包含 Logo、桌面端导航链接、移动端汉堡菜单。
 * 滚动超过 40px 时切换为毛玻璃背景；路由变化时自动收起移动端菜单。
 */
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

/**
 * 全局导航栏组件
 *
 * - 桌面端（md+）：水平排列链接 + "立即加入"按钮
 * - 移动端：汉堡菜单图标，点击展开全屏抽屉式导航
 */
export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // 滚动超过 40px 时添加毛玻璃背景与底部边框
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // 路由切换时自动收起移动端菜单
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const links = [
    { label: '关于', href: '/about' },
    { label: '方向', href: '/directions' },
    { label: '活动', href: '/events' },
    { label: '加入', href: '/join' },
  ];

  const isActive = (href: string) => pathname === href;

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? 'bg-[#0f0f13]/90 backdrop-blur-2xl border-b border-white/[0.06]'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-8 h-8 rounded-lg overflow-hidden shadow-lg shadow-[#d4a574]/10">
            <Image
              src="/logo.png"
              alt="计算机协会 Logo"
              width={32}
              height={32}
              className="w-full h-full object-cover"
            />
          </div>
          <span className="text-[15px] font-semibold text-[#f0f0f0] tracking-wide">
            计算机协会
          </span>
        </Link>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-8">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-[13px] transition-colors duration-300 tracking-wide relative group ${
                isActive(link.href)
                  ? 'text-[#f0f0f0]'
                  : 'text-[#a0a0a8] hover:text-[#f0f0f0]'
              }`}
            >
              {link.label}
              <span
                className={`absolute -bottom-1 left-0 h-[1px] bg-gradient-to-r from-[#d4a574] to-[#e88565] transition-all duration-300 ${
                  isActive(link.href) ? 'w-full' : 'w-0 group-hover:w-full'
                }`}
              />
            </Link>
          ))}
          <Link
            href="/login"
            className="text-[13px] px-5 py-2 rounded-full bg-gradient-to-r from-[#d4a574]/10 to-[#e88565]/10 text-[#d4a574] border border-[#d4a574]/20 hover:from-[#d4a574]/20 hover:to-[#e88565]/20 transition-all duration-300"
          >
            立即加入
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          className="md:hidden w-8 h-8 flex items-center justify-center"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          <div className="flex flex-col gap-1.5">
            <span
              className={`block w-5 h-[1.5px] bg-[#f0f0f0] transition-all duration-300 ${
                mobileOpen ? 'rotate-45 translate-y-[4px]' : ''
              }`}
            />
            <span
              className={`block w-5 h-[1.5px] bg-[#f0f0f0] transition-all duration-300 ${
                mobileOpen ? '-rotate-45 -translate-y-[3px]' : ''
              }`}
            />
          </div>
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-x-0 top-16 bottom-0 bg-[#0f0f13]/98 backdrop-blur-2xl overflow-y-auto animate-fade-in">
          {/* Noise overlay */}
          <div className="noise-overlay" />
          
          {/* Background glow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[300px] h-[300px] bg-[#d4a574] rounded-full opacity-[0.04] blur-[100px] pointer-events-none" />
          
          <div className="relative px-6 py-8">
            {/* Menu items */}
            <div className="space-y-2 mb-8">
              {links.map((link, index) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`block p-4 rounded-xl border transition-all duration-300 group ${
                    isActive(link.href)
                      ? 'bg-gradient-to-r from-[#d4a574]/10 to-[#e88565]/10 border-[#d4a574]/20'
                      : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.04] hover:border-white/[0.1]'
                  }`}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[15px] font-medium transition-colors duration-300 ${
                        isActive(link.href) ? 'text-[#d4a574]' : 'text-[#f0f0f0]'
                      }`}
                    >
                      {link.label}
                    </span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={`transform transition-all duration-300 ${
                        isActive(link.href)
                          ? 'text-[#d4a574] translate-x-0 opacity-100'
                          : 'text-[#a0a0a8] -translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100'
                      }`}
                    >
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </div>
                </Link>
              ))}
            </div>

            {/* CTA Button */}
            <Link
              href="/login"
              className="block w-full text-center py-4 rounded-xl bg-gradient-to-r from-[#d4a574] to-[#e88565] text-[#0f0f13] text-[15px] font-semibold shadow-lg shadow-[#d4a574]/20 hover:opacity-90 transition-opacity duration-300"
            >
              立即加入
            </Link>

            {/* Footer info */}
            <div className="mt-12 pt-8 border-t border-white/[0.06] text-center">
              <p className="text-[12px] text-[#666670]">
                计算机协会 &copy; {new Date().getFullYear()}
              </p>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
