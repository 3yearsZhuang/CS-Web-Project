/**
 * @file 嵌套错误边界 — 隔离子路由错误，保留全局布局
 */
'use client';

import { useEffect } from 'react';
import { captureErrorSync } from '@/shared/monitoring';
import { Button } from '@/components/ui';

export default function SubError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureErrorSync(error, { level: 'error', extra: { digest: error.digest } });
  }, [error]);

  return (
    <main className="min-h-[50vh] flex items-center justify-center px-4 py-20">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="meta-mono text-[var(--muted-foreground)] text-[11px]">[ ERROR ]</div>
        <h1 className="display-serif text-[clamp(24px,5vw,40px)] text-[var(--foreground)]">
          页面出错了
        </h1>
        <p className="text-[13px] text-[var(--muted-foreground)] leading-relaxed">
          此页面遇到了一个错误。错误已自动上报，请尝试重试。
        </p>
        {error.digest && (
          <p className="meta-mono text-[10px] text-[var(--muted-foreground)]">
            Error ID: {error.digest}
          </p>
        )}
        <Button onClick={reset}>
          重试
        </Button>
      </div>
    </main>
  );
}
