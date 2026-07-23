/**
 * @file 粒子莫比乌斯环 — Canvas 2D 静止显示 + 鼠标排斥 + 点击头像彩蛋
 *
 * 设计参考：logo 粉蓝渐变色调，融合明日方舟工业终端粒子质感
 *
 * 设计原则：
 *   - 莫比乌斯环上均匀分布的粒子，持续稳定显示（取消时隐时现的呼吸/闪烁）
 *   - 固定俯视角度
 *   - 鼠标靠近时投影到环平面上的粒子向外推开，弹簧物理回弹（lerp）
 *   - 点击莫比乌斯环触发彩蛋：弹出随机管理员头像（标题同款 scale-blur-focus 动画）
 *   - 头像显示 3 秒后自动淡出消失
 *   - 尊重 prefers-reduced-motion
 *
 * 视觉层次：
 *   - 透视投影：远小近大、远暗近亮（depthRatio 控制透明度）
 *   - 大粒子附带辉光（size > 1.2 且 alpha > 0.6 时绘制 3x 半径光晕）
 *   - 头像浮层：backdrop-blur 半透明背景 + ark-corner-bracket 角标装饰
 *
 * 移动端兼容：
 *   - canvas pointer-events: none，触控通过 window touchmove 全局监听
 *   - 尺寸由父容器 className 控制
 *
 * 莫比乌斯环参数方程：
 *   x = (R + v * cos(u/2)) * cos(u)
 *   y = (R + v * cos(u/2)) * sin(u)
 *   z = v * sin(u/2)
 *   u ∈ [0, 2π]，v ∈ [-w, w]
 */
'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Avatar } from '@/components/avatar';
import { ADMIN_AVATARS, getAdminAvatarUrl, type AdminAvatar } from '@/lib/admin-avatars';

/** logo 调色板 — 粉蓝渐变 */
const PALETTE = [
  '#a0d0f0',
  '#90d0f0',
  '#80a0f0',
  '#5080e0',
  '#4070e0',
  '#f0b0c0',
  '#f0c0d0',
];

interface Particle {
  u: number;
  v: number;
  size: number;
  color: string;
  phase: number;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  targetOffsetX: number;
  targetOffsetY: number;
  targetOffsetZ: number;
}

interface MobiusRingProps {
  className?: string;
  particleCount?: number;
  radius?: number;
  width?: number;
  /** 鼠标排斥半径（屏幕像素，默认 150） */
  repelRadius?: number;
  /** 排斥强度（默认 60，粒子最大推开距离） */
  repelStrength?: number;
}

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * 粒子莫比乌斯环组件 — 持续显示 + 鼠标排斥 + 点击头像彩蛋
 */
export function MobiusRing({
  className = '',
  particleCount = 1500,
  radius = 200,
  width = 50,
  repelRadius = 150,
  repelStrength = 60,
}: MobiusRingProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const autoHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showAvatar, setShowAvatar] = useState(false);
  const [isHiding, setIsHiding] = useState(false);
  const [currentAdmin, setCurrentAdmin] = useState<AdminAvatar | null>(null);

  /** 随机选取一位管理员 */
  const pickRandomAdmin = useCallback(() => {
    const idx = Math.floor(Math.random() * ADMIN_AVATARS.length);
    return ADMIN_AVATARS[idx];
  }, []);

  /** 清除自动隐藏计时器 */
  const clearAutoHideTimer = useCallback(() => {
    if (autoHideTimerRef.current) {
      clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
  }, []);

  /** 点击莫比乌斯环 — 触发彩蛋：弹出随机管理员头像，3秒后自动淡出 */
  const handleRingClick = useCallback(() => {
    clearAutoHideTimer();
    setIsHiding(false);
    setCurrentAdmin(pickRandomAdmin());
    setShowAvatar(true);

    // 3 秒后触发淡出，淡出动画完成后隐藏
    autoHideTimerRef.current = setTimeout(() => {
      setIsHiding(true);
      // 淡出动画 0.5s 后完全隐藏
      setTimeout(() => {
        setShowAvatar(false);
        setIsHiding(false);
      }, 500);
    }, 3000);
  }, [clearAutoHideTimer, pickRandomAdmin]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let widthPx = 0;
    let heightPx = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      widthPx = rect.width;
      heightPx = rect.height;
      canvas.width = widthPx * dpr;
      canvas.height = heightPx * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const rotationX = -0.4;
    const rotationY = 0.2;
    const cosY = Math.cos(rotationY);
    const sinY = Math.sin(rotationY);
    const cosX = Math.cos(rotationX);
    const sinX = Math.sin(rotationX);

    const particles: Particle[] = [];
    for (let i = 0; i < particleCount; i++) {
      const u = (i / particleCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.05;
      const v = (Math.random() * 2 - 1) * width * (0.8 + Math.random() * 0.2);
      particles.push({
        u,
        v,
        size: 0.8 + Math.random() * 1.6,
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        phase: Math.random() * Math.PI * 2,
        offsetX: 0,
        offsetY: 0,
        offsetZ: 0,
        targetOffsetX: 0,
        targetOffsetY: 0,
        targetOffsetZ: 0,
      });
    }

    const getParticlePos = (p: Particle) => {
      const halfU = p.u * 0.5;
      const cosHalfU = Math.cos(halfU);
      const sinHalfU = Math.sin(halfU);
      const r = radius + p.v * cosHalfU;
      return {
        x: r * Math.cos(p.u) + p.offsetX,
        y: r * Math.sin(p.u) + p.offsetY,
        z: p.v * sinHalfU + p.offsetZ,
      };
    };

    const project = (pos: { x: number; y: number; z: number }) => {
      const x1 = pos.x * cosY + pos.z * sinY;
      const z1 = -pos.x * sinY + pos.z * cosY;
      const y1 = pos.y;
      const y2 = y1 * cosX - z1 * sinX;
      const z2 = y1 * sinX + z1 * cosX;
      const x2 = x1;

      const focal = 600;
      const scale = focal / (focal + z2 + radius);
      if (scale <= 0) return null;

      const cx = widthPx / 2;
      const cy = heightPx / 2;
      return {
        x: cx + x2 * scale,
        y: cy + y2 * scale,
        scale,
        z: z2,
      };
    };

    const updateTargetOffsets = () => {
      const mouse = mouseRef.current;
      if (!mouse.active) {
        for (const p of particles) {
          p.targetOffsetX = 0;
          p.targetOffsetY = 0;
          p.targetOffsetZ = 0;
        }
        return;
      }

      for (const p of particles) {
        const pos = getParticlePos(p);
        const projected = project(pos);
        if (!projected) {
          p.targetOffsetX = 0;
          p.targetOffsetY = 0;
          p.targetOffsetZ = 0;
          continue;
        }

        const dx = projected.x - mouse.x;
        const dy = projected.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < repelRadius && dist > 0.01) {
          const force = (1 - dist / repelRadius) * repelStrength;
          const nx = dx / dist;
          const ny = dy / dist;
          p.targetOffsetX = nx * force;
          p.targetOffsetY = ny * force * cosX;
          p.targetOffsetZ = ny * force * sinX;
        } else {
          p.targetOffsetX = 0;
          p.targetOffsetY = 0;
          p.targetOffsetZ = 0;
        }
      }
    };

    let lastTime = performance.now();

    const render = (time: number) => {
      const dt = Math.min((time - lastTime) / 16.67, 2);
      lastTime = time;

      ctx.clearRect(0, 0, widthPx, heightPx);

      updateTargetOffsets();

      const lerpFactor = prefersReducedMotion ? 0.2 : 0.12;
      for (const p of particles) {
        p.offsetX += (p.targetOffsetX - p.offsetX) * lerpFactor * dt;
        p.offsetY += (p.targetOffsetY - p.offsetY) * lerpFactor * dt;
        p.offsetZ += (p.targetOffsetZ - p.offsetZ) * lerpFactor * dt;
      }

      const projected: Array<{
        x: number;
        y: number;
        size: number;
        alpha: number;
        color: string;
        z: number;
      }> = [];

      for (const p of particles) {
        const pos = getParticlePos(p);
        const proj = project(pos);
        if (!proj) continue;

        const depthRatio = (proj.z + radius) / (2 * radius);
        const baseAlpha = 0.4 + (1 - depthRatio) * 0.6;
        const alpha = baseAlpha;

        projected.push({
          x: proj.x,
          y: proj.y,
          size: p.size * proj.scale,
          alpha: Math.max(0, Math.min(1, alpha)),
          color: p.color,
          z: proj.z,
        });
      }

      projected.sort((a, b) => b.z - a.z);

      for (const p of projected) {
        const r = Math.max(0.3, p.size);
        ctx.beginPath();
        ctx.fillStyle = hexToRgba(p.color, p.alpha);
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();

        if (p.size > 1.2 && p.alpha > 0.6) {
          ctx.beginPath();
          ctx.fillStyle = hexToRgba(p.color, p.alpha * 0.15);
          ctx.arc(p.x, p.y, r * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animationRef.current = requestAnimationFrame(render);
    };

    animationRef.current = requestAnimationFrame(render);

    const handleWindowMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        mouseRef.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          active: true,
        };
      } else {
        mouseRef.current.active = false;
      }
    };
    const handleWindowTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      const rect = canvas.getBoundingClientRect();
      const touch = e.touches[0];
      if (
        touch.clientX >= rect.left &&
        touch.clientX <= rect.right &&
        touch.clientY >= rect.top &&
        touch.clientY <= rect.bottom
      ) {
        mouseRef.current = {
          x: touch.clientX - rect.left,
          y: touch.clientY - rect.top,
          active: true,
        };
      } else {
        mouseRef.current.active = false;
      }
    };
    const handleTouchEnd = () => {
      mouseRef.current.active = false;
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('touchmove', handleWindowTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      cancelAnimationFrame(animationRef.current);
      ro.disconnect();
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('touchmove', handleWindowTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [particleCount, radius, width, repelRadius, repelStrength]);

  useEffect(() => {
    return () => clearAutoHideTimer();
  }, [clearAutoHideTimer]);

  return (
    <div
      ref={containerRef}
      className={`relative cursor-pointer pointer-events-auto select-none ${className}`}
      onClick={handleRingClick}
      role="button"
      aria-label="点击莫比乌斯环查看随机管理员"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleRingClick();
        }
      }}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        aria-hidden="true"
        style={{ display: 'block' }}
      />

      {/* 管理员头像浮层 — 点击触发，标题同款弹出动画，3秒后自动淡出
       * z-30: 确保浮层在 canvas 之上
       * bg-background/85 + backdrop-blur: 半透明背景确保文字在粒子背景上可读
       * pointer-events-none: 浮层不拦截点击，允许反复点击切换管理员 */}
      <AnimatePresence>
        {showAvatar && currentAdmin && (
          <motion.div
            key="admin-avatar"
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-3 z-30 pointer-events-none px-8 py-6 backdrop-blur-md border border-[var(--border)]"
            style={{
              background: 'color-mix(in srgb, var(--background) 85%, transparent)',
            }}
            initial={{ opacity: 0, y: 24, scale: 1.02, filter: 'blur(14px)' }}
            animate={
              isHiding
                ? { opacity: 0, y: -12, scale: 0.95, filter: 'blur(8px)' }
                : { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }
            }
            exit={{ opacity: 0, scale: 0.95, filter: 'blur(8px)' }}
            transition={
              isHiding
                ? { duration: 0.5, ease: [0.16, 1, 0.3, 1] }
                : { duration: 1.0, ease: [0.16, 1, 0.3, 1] }
            }
          >
            <div className="ark-corner-bracket">
              <Avatar
                email={currentAdmin.qq}
                displayName={currentAdmin.name}
                avatarUrl={getAdminAvatarUrl(currentAdmin, 140)}
                size={72}
                className="border-[var(--primary)]"
              />
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="display-serif text-[18px] text-[var(--foreground)]">
                {currentAdmin.name}
              </span>
              <span className="meta-mono text-[var(--primary)]">
                {currentAdmin.grade} {currentAdmin.position}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
