/**
 * @file Markdown 编辑器基础版 — 纯编辑/预览切换，无工具栏和图片上传
 *
 * 适用场景：
 *   - 活动编辑详情（admin page.tsx — 活动创建/编辑模态框）
 *   - 其它不需要工具栏和图片上传的 Markdown 编辑场景
 *
 * 设计原则：
 *   - 编辑/预览切换 — 顶部 Tab（与完整版风格一致）
 *   - 受控组件 — value/onChange 由父级管理
 *   - 无工具栏 — 精简体积，适合模态框内使用
 *   - 键盘快捷键 — Cmd/Ctrl+B 加粗、Cmd/Ctrl+I 斜体
 *
 * 视觉层次：
 *   - Tab：编辑 / 预览 + 字数统计
 *   - textarea：等宽字体，min-h-[200px]，focus-amber 焦点环
 *   - 预览：复用 MarkdownRenderer
 *
 * 移动端兼容：
 *   - textarea 字号 16px 防 iOS 缩放
 *   - 编辑/预览切换为单栏（移动端默认编辑，Tab 切换预览）
 */

'use client';

import { useRef, useState, useCallback } from 'react';
import { MarkdownRenderer } from './forum-markdown-renderer';

export interface MarkdownEditorBaseProps {
  /** 当前 Markdown 内容 */
  value: string;
  /** 内容变更回调 */
  onChange: (value: string) => void;
  /** 占位符 */
  placeholder?: string;
  /** textarea 行数（rows 属性），默认 8 */
  rows?: number;
  /** textarea 额外 className */
  textareaClassName?: string;
  /** 容器额外 className */
  className?: string;
}

type Mode = 'edit' | 'preview';

export function MarkdownEditorBase({
  value,
  onChange,
  placeholder = '在此输入 Markdown 内容...',
  rows = 8,
  textareaClassName = '',
  className = '',
}: MarkdownEditorBaseProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = useState<Mode>('edit');

  /** 键盘快捷键 — Cmd/Ctrl+B 加粗、Cmd/Ctrl+I 斜体 */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
      e.preventDefault();
      const ta = textareaRef.current;
      if (!ta) return;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const selected = value.slice(start, end);
      const newValue = value.slice(0, start) + '**' + selected + '**' + value.slice(end);
      onChange(newValue);
      requestAnimationFrame(() => {
        ta.focus();
        ta.setSelectionRange(start + 2, end + 2);
      });
    } else if ((e.metaKey || e.ctrlKey) && e.key === 'i') {
      e.preventDefault();
      const ta = textareaRef.current;
      if (!ta) return;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const selected = value.slice(start, end);
      const newValue = value.slice(0, start) + '*' + selected + '*' + value.slice(end);
      onChange(newValue);
      requestAnimationFrame(() => {
        ta.focus();
        ta.setSelectionRange(start + 1, end + 1);
      });
    }
  };

  return (
    <div className={`border border-[var(--border)] bg-[var(--card)] ${className}`}>
      {/* 编辑/预览 Tab */}
      <div className="flex items-center justify-between px-3 sm:px-4 pt-2 pb-1 border-b border-[var(--border)]">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setMode('edit')}
            className={`px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider transition-colors ${
              mode === 'edit'
                ? 'text-[var(--primary)] border-b border-[var(--primary)]'
                : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider transition-colors ${
              mode === 'preview'
                ? 'text-[var(--primary)] border-b border-[var(--primary)]'
                : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            Preview
          </button>
        </div>
        <div className="meta-mono text-[11px] text-[var(--muted-foreground)]">
          {value.length} chars
        </div>
      </div>

      {/* 编辑区 / 预览区 */}
      {mode === 'edit' ? (
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={rows}
          className={`w-full p-4 bg-transparent text-[16px] leading-[1.7] font-mono text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none resize-y min-h-[200px] ${textareaClassName}`}
        />
      ) : (
        <div className="p-4 sm:p-6 overflow-y-auto" style={{ minHeight: rows * 24 + 40 }}>
          {value.trim() ? (
            <MarkdownRenderer content={value} />
          ) : (
            <div className="meta-mono text-[var(--muted-foreground)] text-[14px]">
              暂无内容可预览
            </div>
          )}
        </div>
      )}
    </div>
  );
}
