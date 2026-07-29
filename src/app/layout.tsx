/**
 * @file 根布局
 *
 * 设计原则：
 *   - 全局 HTML 结构 + SEO metadata + ThemeProvider + Navbar + Footer 挂载点
 *   - 主题通过 next-themes 管理 .dark 类切换，localStorage 持久化
 *   - 防闪烁脚本通过 next/script beforeInteractive 在 React hydrate 前注入
 *
 * 安全（F2 CSP nonce 化）：
 *   - proxy.ts 每请求生成随机 nonce，经 x-nonce 请求头传入
 *   - 本组件通过 next/headers 读取 nonce，注入到内联 script 标签
 *   - CSP script-src 不再含 'unsafe-inline'，内联脚本须携带 nonce 方可执行
 *
 * 视觉层次：
 *   - ark-scanline 全局扫描线纹理叠加，增添工业终端质感
 *   - bg-background + text-foreground 由 CSS 变量驱动双主题
 *
 * 移动端兼容：
 *   - 布局结构本身无断点差异；导航栏与页脚各自处理移动端适配
 */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Script from 'next/script';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { ThemeProvider } from '@/components/theme-provider';
import { PageTransition } from '@/components/effects/page-transition';
import { AnnouncementBanner } from '@/components/feedback/announcement-banner';
import { ConfirmProvider } from '@/components/primitives/confirm-dialog';
import './globals.css';

/** 全局 SEO 元数据 */
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:2333',
  ),
  manifest: '/manifest.json',
  title: {
    default: '计算机协会 | 探索技术的无限可能',
    template: '%s | 计算机协会',
  },
  description:
    '大学计算机协会官方主页 - 汇聚热爱技术的学生，探索编程、算法、人工智能与开源世界的无限可能。',
  keywords: [
    '计算机协会',
    '编程社团',
    '大学社团',
    '算法竞赛',
    '人工智能',
    '开源社区',
    '技术交流',
  ],
  authors: [{ name: '计算机协会' }],
  // 浏览器标签页图标 — 使用 logo.png（用户要求）
  icons: {
    icon: [{ url: '/logo.png', type: 'image/png', sizes: 'any' }],
    apple: [{ url: '/logo.png', sizes: '180x180' }],
    shortcut: ['/logo.png'],
  },
  openGraph: {
    title: '计算机协会 | 探索技术的无限可能',
    description: '汇聚热爱技术的学生，探索编程与开源世界的无限可能。',
    locale: 'zh_CN',
    type: 'website',
    images: [{ url: '/logo.png', width: 1254, height: 1254, alt: '计算机协会 Logo' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '计算机协会 | 探索技术的无限可能',
    description: '汇聚热爱技术的学生，探索编程与开源世界的无限可能。',
    images: ['/logo.png'],
  },
  robots: {
    index: true,
    follow: true,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: '计算机协会',
  },
};

/**
 * 防止主题闪烁的内联脚本
 *
 * 在 React hydrate 之前根据 localStorage 中存储的主题设置 .dark 类，
 * 避免首屏渲染时显示默认主题然后突然切换的问题。
 */
const themeInitScript = `
(function() {
  try {
    const stored = localStorage.getItem('theme');
    const theme = stored || 'dark';
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

/**
 * Service Worker 注册脚本
 *
 * 在页面加载后注册 sw.js，启用离线缓存和 PWA 支持。
 * 仅在支持 serviceWorker 的浏览器中执行，静默失败不影响主流程。
 */
const swRegisterScript = `
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function() {
    navigator.serviceWorker.register('/sw.js').catch(function() {});
  });
}
`;

/**
 * 根布局组件
 *
 * 结构：html > head[script] > body > [Inspector(仅开发)] > ThemeProvider > Navbar + children + Footer
 *
 * async：F2 需通过 next/headers 读取 proxy.ts 注入的 CSP nonce，
 * headers() 返回 Promise，须 await（Next.js 15+ 异步约定）。
 */
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // F2：读取 proxy.ts 注入的 per-request CSP nonce
  const nonce = (await headers()).get('x-nonce') ?? '';

  return (
    <html lang="zh_CN" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="antialiased bg-background text-foreground">
        {/* 防闪烁脚本 — beforeInteractive 策略由 Next.js 注入到 head，在 React hydrate 前执行 */}
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
        <Script
          id="sw-register"
          strategy="afterInteractive"
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: swRegisterScript }}
        />
        {/* 扫描线纹理叠加 — 极淡水平扫描线，增添工业终端质感 */}
        <div className="ark-scanline" aria-hidden="true" />
        <ThemeProvider>
          <ConfirmProvider>
            <Navbar />
            <AnnouncementBanner />
            <PageTransition>{children}</PageTransition>
            <Footer />
          </ConfirmProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
