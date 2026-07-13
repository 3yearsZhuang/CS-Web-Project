/**
 * @file 首页（/）
 *
 * 全屏 Hero 区域：渐变光晕背景（跟随鼠标视差移动）、招新标签、主标题与 CTA 按钮。
 */
'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

/** 首页组件 */
export default function Home() {
  const blobRef = useRef<HTMLDivElement>(null);

  // 鼠标视差效果：根据光标位置偏移背景光晕，营造空间纵深感
  // 偏移量 = (光标位置 / 视口尺寸 - 0.5) * 40px，范围 [-20px, 20px]
  useEffect(() => {
    const handleMouse = (e: MouseEvent) => {
      if (!blobRef.current) return;
      const x = (e.clientX / window.innerWidth - 0.5) * 40;
      const y = (e.clientY / window.innerHeight - 0.5) * 40;
      blobRef.current.style.transform = `translate(${x}px, ${y}px)`;
    };
    window.addEventListener('mousemove', handleMouse);
    return () => window.removeEventListener('mousemove', handleMouse);
  }, []);

  return (
    <main className="relative">
      <div className="noise-overlay" />
      
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Background blobs */}
        <div ref={blobRef} className="absolute inset-0 pointer-events-none transition-transform duration-1000 ease-out">
          <div className="glow-blob w-[700px] h-[700px] bg-[#d4a574] top-[-15%] left-[-10%]" />
          <div className="glow-blob w-[500px] h-[500px] bg-[#c77dba] bottom-[-10%] right-[-5%]" />
          <div className="glow-blob w-[400px] h-[400px] bg-[#5bc9c5] top-[40%] right-[20%]" />
        </div>

        {/* Subtle grid */}
        <div
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)',
            backgroundSize: '80px 80px',
          }}
        />

        <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full border border-white/[0.08] bg-white/[0.03] backdrop-blur-sm mb-10">
              <span className="w-2 h-2 rounded-full bg-gradient-to-r from-[#d4a574] to-[#e88565] animate-pulse" />
              <span className="text-[12px] text-[#a0a0a8] tracking-wider font-medium">
                2025 秋季招新进行中
              </span>
            </div>
          </div>

          <h1 className="animate-fade-up animate-delay-200 text-[clamp(42px,8vw,80px)] font-bold leading-[1.05] tracking-tight mb-8">
            探索技术的
            <br />
            <span className="gradient-text">无限可能</span>
          </h1>

          <p className="animate-fade-up animate-delay-300 text-[clamp(16px,2vw,19px)] text-[#a0a0a8] leading-relaxed max-w-2xl mx-auto mb-12">
            我们是校园中最纯粹的技术社区。在这里，代码不只是工具，
            <br className="hidden sm:block" />
            而是表达创意、解决问题、连接未来的语言。
          </p>

          <div className="animate-fade-up animate-delay-400 flex items-center justify-center gap-5">
            <Link
              href="/login"
              className="btn-glow px-8 py-3.5 rounded-full bg-gradient-to-r from-[#d4a574] to-[#e88565] text-[#0f0f13] text-[14px] font-semibold hover:opacity-90 transition-all duration-300 shadow-xl shadow-[#d4a574]/20"
            >
              立即加入
            </Link>
            <Link
              href="/about"
              className="px-8 py-3.5 rounded-full border border-white/[0.12] text-[#f0f0f0] text-[14px] hover:bg-white/[0.05] hover:border-white/[0.2] transition-all duration-300 backdrop-blur-sm"
            >
              了解更多
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
