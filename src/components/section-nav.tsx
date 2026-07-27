'use client';

/**
 * @file SectionNav — 页面侧边章节快速跳转导航
 *
 * 设计原则：
 *   - 自动扫描页面内所有 [data-section-nav] 元素，提取编号和标题
 *   - 固定在页面右侧（桌面端），移动端隐藏
 *   - 点击跳转到对应 section，平滑滚动
 *   - 当前可见 section 高亮
 *
 * 用法：在各页面的 <section> 上添加 data-section-nav="编号|标题" 属性
 *   <section data-section-nav="01|年度计划">
 *
 * 视觉层次：
 *   - 固定右侧中部，垂直排列
 *   - 编号 + 细线指示器
 *   - hover 显示标题
 */

import { useEffect, useState, useCallback } from 'react';

interface SectionItem {
  key: string;
  index: string;
  title: string;
  el: HTMLElement;
}

export function SectionNav() {
  const [sections, setSections] = useState<SectionItem[]>([]);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  /** 扫描页面内所有 data-section-nav 元素（只读，不修改 DOM） */
  const scanSections = useCallback(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-section-nav]');
    const items: SectionItem[] = [];
    els.forEach((el) => {
      const raw = el.getAttribute('data-section-nav') || '';
      const [index, title] = raw.split('|');
      if (index) {
        const key = `section-${index.trim()}`;
        items.push({
          key,
          index: index.trim(),
          title: (title || '').trim(),
          el,
        });
      }
    });
    setSections(items);
  }, []);

  useEffect(() => {
    scanSections();
    // 延迟二次扫描，确保动态内容已渲染
    const timer = setTimeout(scanSections, 500);
    return () => clearTimeout(timer);
  }, [scanSections]);

  /** IntersectionObserver 追踪当前可见 section */
  useEffect(() => {
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const matched = sections.find((s) => s.el === entry.target);
            if (matched) setActiveKey(matched.key);
          }
        }
      },
      { rootMargin: '-20% 0px -60% 0px', threshold: 0 },
    );

    sections.forEach((s) => observer.observe(s.el));
    return () => observer.disconnect();
  }, [sections]);

  /** 点击跳转 — 直接用元素引用，避免查询 DOM */
  const handleClick = useCallback((el: HTMLElement) => {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  if (sections.length < 2) return null;

  return (
    <nav
      className="hidden lg:flex fixed right-6 top-1/2 -translate-y-1/2 z-30 flex-col gap-1"
      aria-label="章节快速跳转"
    >
      {sections.map((s) => (
        <button
          key={s.key}
          onClick={() => handleClick(s.el)}
          className="group flex items-center gap-2 py-1 transition-all"
          aria-label={`跳转到 ${s.title || s.index}`}
        >
          {/* 标题 — 默认隐藏，hover 展开 */}
          <span
            className={`meta-mono text-[10px] transition-all whitespace-nowrap overflow-hidden ${
              activeKey === s.key
                ? 'text-[var(--primary)] max-w-[120px] opacity-100'
                : 'text-[var(--muted-foreground)] max-w-0 opacity-0 group-hover:max-w-[120px] group-hover:opacity-100'
            }`}
          >
            {s.title}
          </span>
          {/* 编号 + 指示线 */}
          <span className="flex items-center gap-1.5">
            <span
              className={`meta-mono text-[10px] transition-colors ${
                activeKey === s.key
                  ? 'text-[var(--primary)]'
                  : 'text-[var(--muted-foreground)] group-hover:text-[var(--foreground)]'
              }`}
            >
              {s.index}
            </span>
            <span
              className={`block h-[1px] transition-all ${
                activeKey === s.key
                  ? 'w-8 bg-[var(--primary)]'
                  : 'w-4 bg-[var(--muted-foreground)]/40 group-hover:w-6 group-hover:bg-[var(--foreground)]'
              }`}
            />
          </span>
        </button>
      ))}
    </nav>
  );
}
