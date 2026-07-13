/**
 * @file 根布局
 *
 * 全局 HTML 结构、SEO metadata、全局 Provider（SupabaseConfigProvider）、
 * 导航栏与页脚的挂载点。开发环境启用 react-dev-inspector。
 */
import type { Metadata } from 'next';
import { Inspector } from 'react-dev-inspector';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SupabaseConfigProvider } from '@/lib/supabase-config-inject';
import './globals.css';

/** 全局 SEO 元数据 */
export const metadata: Metadata = {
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
  openGraph: {
    title: '计算机协会 | 探索技术的无限可能',
    description: '汇聚热爱技术的学生，探索编程与开源世界的无限可能。',
    locale: 'zh_CN',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
  },
};

/**
 * 根布局组件
 *
 * 结构：html > body > [Inspector(仅开发)] > SupabaseConfigProvider > Navbar + children + Footer
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isDev = process.env.NODE_ENV === 'development';

  return (
    <html lang="zh_CN" className="dark" data-scroll-behavior="smooth">
      <body className={`antialiased bg-[#0f0f13] text-[#f0f0f0]`}>
        {isDev && <Inspector />}
        <SupabaseConfigProvider>
          <Navbar />
          {children}
          <Footer />
        </SupabaseConfigProvider>
      </body>
    </html>
  );
}
