/**
 * @file 主题回复编辑器 — Markdown 编辑器 + 发布/清空按钮
 *
 * 设计原则：
 *   - 受控组件，由调用方维护回复内容与提交状态
 *   - 支持楼中楼回复（显示 parentReplyId 提示）
 *   - 未登录时展示登录引导卡片
 *
 * 视觉层次：
 *   [02] 标题 → (楼中楼提示) → 编辑器 → 错误 → 操作按钮
 */
'use client';

import Link from 'next/link';
import { MarkdownEditor } from '@/modules/forum/ui/markdown-editor';

interface TopicReplyEditorProps {
  replyContent: string;
  replyParentId: string | null;
  replyError: string | null;
  submittingReply: boolean;
  isLoggedIn: boolean;
  onContentChange: (content: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
}

export function TopicReplyEditor({
  replyContent,
  replyParentId,
  replyError,
  submittingReply,
  isLoggedIn,
  onContentChange,
  onSubmit,
  onCancel,
}: TopicReplyEditorProps) {
  if (!isLoggedIn) {
    return (
      <div className="border border-[var(--border)] p-8 sm:p-12 text-center">
        <p className="meta-mono text-[var(--muted-foreground)] mb-6">
          {'// 登录后才能参与讨论'}
        </p>
        <Link href="/login" className="btn-primary focus-amber">
          立即登录 →
        </Link>
      </div>
    );
  }

  return (
    <div className="border-t border-[var(--border)] pt-8">
      {replyParentId && (
        <div className="mb-3 meta-mono text-[var(--primary)]">
          {'// 回复楼中楼 (parent: '}{replyParentId.slice(0, 8)}{'...)'}
          <button
            onClick={onCancel}
            className="ml-3 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          >
            取消
          </button>
        </div>
      )}
      <MarkdownEditor
        value={replyContent}
        onChange={onContentChange}
        placeholder="在此输入你的回复... (支持 Markdown)"
        minHeight={200}
      />
      {replyError && (
        <div className="mt-3 meta-mono text-[var(--destructive)]">
          {replyError}
        </div>
      )}
      <div className="flex gap-3 mt-4">
        <button
          type="button"
          onClick={onSubmit}
          disabled={submittingReply || !replyContent.trim()}
          className="btn-primary focus-amber disabled:opacity-50"
        >
          {submittingReply ? 'Posting...' : '发布回复'}
        </button>
        {replyContent && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submittingReply}
            className="btn-outline focus-amber"
          >
            清空
          </button>
        )}
      </div>
    </div>
  );
}
