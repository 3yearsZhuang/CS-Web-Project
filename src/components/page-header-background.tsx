/**
 * @file 页首背景图层组件
 *
 * 设计原则：
 *   - 预留图片位 — 即使未配置图片，也渲染一层装饰背景（栅格发丝线）
 *   - 低透明度 — 默认 opacity 0.25，确保 Hero 文字始终可读
 *   - 渐变遮罩 — 底部淡出到背景色，避免图片边缘硬切
 *   - 可定制 — 通过 src/shared/config/header-images.ts 配置文件替换图片
 *
 * 视觉层次：
 *   [底层] 图片 / 装饰栅格  →  [中层] 渐变遮罩  →  [上层] 内容（由父级提供）
 *
 * 移动端兼容：
 *   - 图片使用 object-cover 自适应裁剪
 *   - 透明度在小屏略低以保证文字对比度
 *
 * 用法：
 *   <section className="relative ...">
 *     <PageHeaderBackground pageKey="about" />
 *     <div className="relative z-10">...内容...</div>
 *   </section>
 */
'use client';

import { getHeaderImage } from '@/shared/config/header-images';

/** PageHeaderBackground 组件 Props */
interface PageHeaderBackgroundProps {
  /** 页面标识 — 对应 header-images.ts 中的 key */
  pageKey: string;
  /** 是否使用默认栅格装饰背景（默认 true） */
  showGridFallback?: boolean;
}

/**
 * 渲染页首背景图层
 *
 * - 已配置图片：渲染图片 + 渐变遮罩
 * - 未配置图片：渲染栅格发丝线装饰背景（可选）
 *
 * 始终 absolute 定位铺满父级（父级需 relative + overflow-hidden）
 */
/** 页面头部背景 — 渐变背景 + 装饰性图案 */
export function PageHeaderBackground({
  pageKey,
  showGridFallback = true,
}: PageHeaderBackgroundProps) {
  const config = getHeaderImage(pageKey);

  if (config) {
    const opacity = config.opacity ?? 0.25;
    const position = config.position ?? 'center';
    return (
      <>
        {/* 背景图片层 */}
        <div
          className="absolute inset-0 pointer-events-none"
          aria-hidden="true"
          style={{
            backgroundImage: `url("${config.src}")`,
            backgroundSize: 'cover',
            backgroundPosition: position,
            backgroundRepeat: 'no-repeat',
            opacity,
          }}
        />
        {/* 渐变遮罩 — 底部淡出到背景色，避免图片边缘硬切 */}
        <div
          className="absolute inset-0 pointer-events-none"
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(to bottom, transparent 0%, transparent 50%, var(--background) 100%)',
          }}
        />
        {/* 无障碍 — 隐藏的图片描述 */}
        {config.alt && (
          <span className="sr-only">{config.alt}</span>
        )}
      </>
    );
  }

  // 未配置图片 — 渲染默认栅格装饰背景
  if (showGridFallback) {
    return (
      <div
        className="absolute inset-0 opacity-40 pointer-events-none"
        aria-hidden="true"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: 'calc(100% / 12) 100%',
        }}
      />
    );
  }

  return null;
}
