/**
 * @file 全局错误边界 — 捕获未处理的运行时错误
 *
 * 捕获到错误时：
 *   1. 通过 monitoring 模块上报到 Sentry（或降级 console.error）
 *   2. 展示友好的错误页面，提供重试按钮
 */

'use client';

import { useEffect } from 'react';
import { captureErrorSync } from '@/shared/monitoring';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureErrorSync(error, {
      level: 'error',
      extra: { digest: error.digest },
    });
  }, [error]);

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="meta-mono text-[var(--muted-foreground)] text-[11px]">[ ERROR ]</div>
        <h1 className="display-serif text-[clamp(28px,5vw,48px)] text-[var(--foreground)]">
          出错了
        </h1>
        <p className="text-[14px] text-[var(--muted-foreground)] leading-relaxed">
          页面遇到了一个意外错误。错误已自动上报，请尝试重新加载。
        </p>
        {error.digest && (
          <p className="meta-mono text-[10px] text-[var(--muted-foreground)]">
            Error ID: {error.digest}
          </p>
        )}
        <button
          onClick={reset}
          className="btn-primary focus-amber"
        >
          重试
        </button>
      </div>
    </main>
  );
}
