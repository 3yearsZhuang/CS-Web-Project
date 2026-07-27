/**
 * @file src/shared/ui/loading.tsx — 统一加载占位组件
 *
 * 设计原则：
 *   - 替代 7 份逐字节相同的 loading.tsx
 *   - 终端风：meta-mono 编号 + display-serif 大标题 + 脉冲动画
 *   - 通过 label 定制不同模块的文案
 *
 * 视觉层次：
 *   - [ LOADING ] meta-mono 编号（animate-pulse）
 *   - 加载中... display-serif 大标题（animate-pulse）
 *
 * 移动端兼容：
 *   - 字号 clamp 自适应
 *   - 居中布局，min-h-screen 全屏
 *
 * 用法：
 *   <Loading />                           // 默认 "加载中..."
 *   <Loading label="正在载入社区数据" />   // 自定义文案
 */

export interface LoadingProps {
  /** 自定义加载文案（默认 "加载中..."） */
  label?: string;
}

export function Loading({ label = '加载中...' }: LoadingProps) {
  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center space-y-4">
        <div className="meta-mono text-[var(--muted-foreground)] text-[11px] animate-pulse">
          [ LOADING ]
        </div>
        <div className="display-serif text-[clamp(20px,4vw,32px)] text-[var(--muted-foreground)] animate-pulse">
          {label}
        </div>
      </div>
    </main>
  );
}