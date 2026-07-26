/**
 * @file 路由加载骨架 — Next.js 流式渲染占位
 */
export default function Loading() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center space-y-4">
        <div className="meta-mono text-[var(--muted-foreground)] text-[11px] animate-pulse">
          [ LOADING ]
        </div>
        <div className="display-serif text-[clamp(20px,4vw,32px)] text-[var(--muted-foreground)] animate-pulse">
          加载中...
        </div>
      </div>
    </main>
  );
}
