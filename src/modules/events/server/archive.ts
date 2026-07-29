/**
 * @file 活动归档服务
 */

import type { Database as DB } from 'better-sqlite3';

/** 自动将过期的活动归档为 ended 状态 */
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