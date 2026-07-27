/**
 * @file 论坛服务层 — @ 提及扫描与通知
 *
 * 从 Markdown 内容中扫描 @ 提及的用户名，匹配用户后发送站内通知。
 * 上限 FORUM_LIMITS.MENTIONS_MAX，超出截断。
 */
import crypto from 'node:crypto';
import { getDb } from '@/server/db';
import { createNotification } from '@/server/notifications';
import {
  FORUM_LIMITS,
  MENTION_PATTERN,
  type MentionSourceType,
} from './shared';

/**
 * 从 Markdown 内容中扫描 @ 提及的用户名
 *
 * 模式：@<非空白非 @ 字符>。返回去重后的用户名列表（保留大小写）。
 * 上限 FORUM_LIMITS.MENTIONS_MAX，超出截断。
 */
export function scanMentions(content: string): string[] {
  const matches = content.matchAll(MENTION_PATTERN);
  const set = new Set<string>();
  for (const m of matches) {
    const name = m[1].trim();
    if (name && !set.has(name)) set.add(name);
    if (set.size >= FORUM_LIMITS.MENTIONS_MAX) break;
  }
  return [...set];
}

/**
 * 扫描内容中的 @ 提及并发送通知
 *
 * 匹配规则：按 displayName 精确匹配（大小写敏感）。
 * 通知内容含来源链接，由前端 NotificationBell 渲染。
 *
 * @param content         Markdown 内容
 * @param sourceType      'topic' | 'reply'
 * @param sourceId        主题/回复 ID
 * @param sourceAuthorId  提及者（不通知自己）
 * @param topicTitle      主题标题（用于通知文案，回复场景可省略）
 */
export function notifyMentionsForContent(
  content: string,
  sourceType: MentionSourceType,
  sourceId: string,
  sourceAuthorId: string,
  topicTitle?: string,
): void {
  const names = scanMentions(content);
  if (names.length === 0) return;

  const db = getDb();
  const placeholders = names.map(() => '?').join(',');
  const rows = db
    .prepare(
      `SELECT id, display_name FROM users
       WHERE display_name IN (${placeholders}) AND is_active = 1`,
    )
    .all(...names) as Array<{ id: string; display_name: string }>;

  for (const user of rows) {
    // 不通知自己
    if (user.id === sourceAuthorId) continue;

    // 写入提及记录（用于审计与统计）
    const mentionId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO forum_mentions (id, mentioned_user_id, source_type, source_id, source_author_id, is_notified)
       VALUES (?, ?, ?, ?, ?, 1)`,
    ).run(mentionId, user.id, sourceType, sourceId, sourceAuthorId);

    // 发送站内通知
    const title =
      sourceType === 'topic'
        ? `你在主题「${topicTitle ?? '未命名'}」中被提及`
        : '你在论坛回复中被提及';
    const content2 =
      sourceType === 'topic'
        ? `${topicTitle ? `「${topicTitle}」` : '某主题'}中提到了你，点击查看。`
        : '某条回复中提到了你，点击查看。';
    createNotification(user.id, 'system', title, content2, sourceAuthorId);
  }
}