/**
 * @file 活动自动归档
 *
 * 时间校验：将 date 字段已过且 status 不是 ended 的活动自动标记为 ended。
 * 该逻辑在 listEvents / getUserRegisteredEvents 等读取入口执行，确保前端看到的状态与时间一致。
 *
 * 拆分自 src/server/events.ts 中内联的时间校验代码（行为保持一致）。
 */
import type { Database as DB } from 'better-sqlite3';

/**
 * 自动归档过期活动
 *
 * - 将 status != 'ended' 且 date < now 的活动标记为 ended
 * - 返回受影响行数（调用方根据需要决定是否记录日志）
 *
 * 调用方：listEvents / getUserRegisteredEvents 等读取入口。
 */
export function autoArchivePastEvents(db: DB): number {
  const now = new Date().toISOString();
  const result = db
    .prepare(
      `UPDATE events SET status = 'ended', updated_at = datetime('now')
       WHERE status != 'ended' AND date IS NOT NULL AND date != '' AND date < ?`,
    )
    .run(now);
  return result.changes;
}
