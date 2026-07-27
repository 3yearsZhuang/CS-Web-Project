/**
 * @file src/shared/ui/loading.tsx — 统一加载占位组件
 *
 * 设计原则：
 *   - 编辑式技术极简风格：meta-mono `[ LOADING ]` 标记 + display-serif 文案
 *   - 支持全屏（路由级）与内联（组件级）两种模式
 *   - 消除 6 份 loading.tsx 的逐字复制粘贴
 *
 * 视觉层次：
 *   - 全屏模式  min-h-screen 居中，字号 clamp(20px,4vw,32px)
 *   - 内联模式  min-h-[40vh] 居中，字号 text-sm
 *
 * 移动端兼容：
 *   - clamp() 自适应字号
 *   - px-4 水平 padding 防溢出
 */
import { type ReactNode } from 'react';

export interface LoadingProps {
  /** 全屏模式（min-h-screen）或内联模式（min-h-[40vh]） */
  fullScreen?: boolean;
  /** 自定义加载文案，默认"加载中..." */
  label?: string;
  /** 自定义 meta-mono 标记文本，默认"[ LOADING ]" */
  marker?: string;
  /** 额外子节点（如错误重试按钮） */
  children?: ReactNode;
}

/**
 * 统一加载占位组件
 *
 * 用法：
 *   <Loading />                              // 全屏默认
 *   <Loading fullScreen={false} label="正在加载列表" />  // 内联模式
 *
 * 路由级 loading.tsx 使用：
 *   export default function Loading() {
 *     return <Loading />;
 *   }
 */
export function Loading({
  fullScreen = true,
  label = '加载中...',
  marker = '[ LOADING ]',
  children,
}: LoadingProps) {
  const containerClass = fullScreen
    ? 'min-h-screen flex items-center justify-center px-4'
    : 'min-h-[40vh] flex items-center justify-center px-4';

  return (
    <main className={containerClass}>
      <div className="text-center space-y-4">
        <div className="meta-mono text-[var(--muted-foreground)] text-[11px] animate-pulse">
          {marker}
        </div>
        <div
          className={`display-serif text-[var(--muted-foreground)] animate-pulse ${
            fullScreen ? 'text-[clamp(20px,4vw,32px)]' : 'text-sm'
          }`}
        >
          {label}
        </div>
        {children}
      </div>
    </main>
  );
}
