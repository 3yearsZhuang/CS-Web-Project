/**
 * @file 加载状态组件 — 统一的加载占位
 *
 * 设计原则：居中显示，meta-mono 标签 + display-serif 文本，pulse 动画
 */
'use client';

import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  text?: string;
  className?: string;
}

export function LoadingState({ text = '加载中...', className = '' }: LoadingStateProps) {
  return (
    <div className={`flex items-center justify-center py-12 ${className}`}>
      <div className="text-center space-y-3">
        <Loader2 className="w-5 h-5 animate-spin text-[var(--muted-foreground)] mx-auto" />
        <div className="meta-mono text-[var(--muted-foreground)] text-[11px] animate-pulse">
          {text}
        </div>
      </div>
    </div>
  );
}
