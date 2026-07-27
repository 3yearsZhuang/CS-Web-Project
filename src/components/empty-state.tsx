/**
 * @file 空状态组件 — 统一的空数据占位
 *
 * 设计原则：居中显示，可选图标 + 消息 + 操作按钮
 */
import { type LucideIcon, Inbox } from 'lucide-react';
import { type ReactNode } from 'react';

interface EmptyStateProps {
  icon?: LucideIcon;
  message?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon = Inbox,
  message = '暂无数据',
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`flex items-center justify-center py-12 ${className}`}>
      <div className="text-center space-y-3 max-w-sm">
        <Icon className="w-8 h-8 text-[var(--muted-foreground)] mx-auto opacity-50" />
        <div className="meta-mono text-[var(--muted-foreground)] text-[11px]">
          {message}
        </div>
        {description && (
          <p className="text-[13px] text-[var(--muted-foreground)] leading-relaxed">
            {description}
          </p>
        )}
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  );
}
