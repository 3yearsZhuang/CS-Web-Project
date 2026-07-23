/**
 * @file 粒子莫比乌斯环 — Canvas 2D 静止 + 鼠标排斥
 *
 * 设计参考：logo 粉蓝渐变色调，融合明日方舟工业终端粒子质感
 *
 * 设计原则：
 *   - 莫比乌斯环上均匀分布的粒子，整体保持静止（仅微弱呼吸）
 *   - 固定俯视角度（取消自由旋转）
 *   - 鼠标靠近时投影到环平面上的粒子向外推开，弹簧物理回弹（lerp）
 *   - 尊重 prefers-reduced-motion（呼吸停止，仅保留鼠标排斥）
 *
 * 视觉层次：
 *   - 透视投影：远小近大、远暗近亮（depthRatio 控制透明度）
 *   - 大粒子附带辉光（size > 1.2 且 alpha > 0.6 时绘制 3x 半径光晕）
 *
 * 移动端兼容：
 *   - canvas pointer-events: none，触控通过 window touchmove 全局监听
 *   - 尺寸由父容器 className 控制（首页按断点差异化：<sm 280 / sm-md 480 / md-lg 600 / ≥lg 700）
 *
 * 莫比乌斯环参数方程：
 *   x = (R + v * cos(u/2)) * cos(u)
 *   y = (R + v * cos(u/2)) * sin(u)
 *   z = v * sin(u/2)
 *   u ∈ [0, 2π]，v ∈ [-w, w]
 */
'use client';

import { useEffect, useRef } from 'react';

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
  // 当前位移偏移（被鼠标推开的方向）
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  // 目标偏移（受鼠标影响计算出的应有位置）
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
 * 粒子莫比乌斯环组件 — 静止 + 鼠标排斥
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
  const animationRef = useRef<number>(0);
  // 鼠标位置（屏幕坐标，相对 canvas）
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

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

    // 固定俯仰角（取消自由旋转）
    const rotationX = -0.4; // 略微俯视
    const rotationY = 0.2; // 略微偏转，让环不正面朝观众
    const cosY = Math.cos(rotationY);
    const sinY = Math.sin(rotationY);
    const cosX = Math.cos(rotationX);
    const sinX = Math.sin(rotationX);

    // 初始化粒子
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

    /**
     * 计算粒子在 3D 空间中的位置（应用莫比乌斯环参数方程 + 当前偏移）
     */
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

    /**
     * 应用旋转 + 透视投影，返回屏幕坐标与可见性
     */
    const project = (pos: { x: number; y: number; z: number }) => {
      // 绕 Y 轴旋转
      const x1 = pos.x * cosY + pos.z * sinY;
      const z1 = -pos.x * sinY + pos.z * cosY;
      const y1 = pos.y;
      // 绕 X 轴倾斜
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

    /**
     * 更新粒子目标偏移 — 根据鼠标位置排斥
     */
    const updateTargetOffsets = () => {
      const mouse = mouseRef.current;
      if (!mouse.active) {
        // 鼠标离开时所有偏移归零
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

        // 屏幕距离
        const dx = projected.x - mouse.x;
        const dy = projected.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < repelRadius && dist > 0.01) {
          // 排斥强度随距离衰减
          const force = (1 - dist / repelRadius) * repelStrength;
          // 推开方向（屏幕坐标归一化）
          const nx = dx / dist;
          const ny = dy / dist;
          // 将屏幕方向反推为 3D 偏移（粗略：x 直接映射，y 考虑 X 轴旋转）
          p.targetOffsetX = nx * force;
          p.targetOffsetY = ny * force * cosX; // 抵消 X 旋转的影响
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

      // 更新目标偏移
      updateTargetOffsets();

      // 平滑过渡到目标偏移（弹簧回弹）
      const lerpFactor = prefersReducedMotion ? 0.2 : 0.12;
      for (const p of particles) {
        p.offsetX += (p.targetOffsetX - p.offsetX) * lerpFactor * dt;
        p.offsetY += (p.targetOffsetY - p.offsetY) * lerpFactor * dt;
        p.offsetZ += (p.targetOffsetZ - p.offsetZ) * lerpFactor * dt;
      }

      // 投影并排序
      const projected: Array<{
        x: number;
        y: number;
        size: number;
        alpha: number;
        color: string;
        z: number;
      }> = [];

      const breath = prefersReducedMotion ? 1 : 0.6 + 0.4 * Math.sin(time * 0.0008);

      for (const p of particles) {
        const pos = getParticlePos(p);
        const proj = project(pos);
        if (!proj) continue;

        const depthRatio = (proj.z + radius) / (2 * radius);
        const baseAlpha = (0.25 + (1 - depthRatio) * 0.75);
        const flicker = 0.7 + 0.3 * Math.sin(time * 0.001 + p.phase);
        const alpha = baseAlpha * flicker * breath;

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

    // 监听 window 事件（canvas pointer-events 为 none，需要全局监听）
    // 仅当鼠标/触摸在 canvas 范围内时触发排斥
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

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden="true"
      style={{ display: 'block' }}
    />
  );
}
