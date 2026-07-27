/**
 * @file 表单字段容器组件 — 从 admin/page.tsx 提取的统一 Field 外壳
 *
 * 设计原则：
 * - 标签使用 meta-mono 风格
 * - 必填标记使用 destructive 颜色
 * - 提示文字使用 muted-foreground
 */
import { type ReactNode } from 'react';

interface FieldProps {
  label: string;
  children: ReactNode;
  required?: boolean;
  hint?: string;
}

export function Field({ label, children, required = false, hint }: FieldProps) {
  return (
    <div>
      <label className="meta-mono text-[11px] text-[var(--muted-foreground)] mb-1.5 flex items-center gap-1">
        <span>[ {label} ]</span>
        {required && (
          <span className="text-[var(--destructive)]" aria-label="必填">
            *
          </span>
        )}
      </label>
      {children}
      {hint && (
        <p className="text-[11px] text-[var(--muted-foreground)] mt-1">{hint}</p>
      )}
    </div>
  );
}
