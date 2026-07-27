import type { Database as DB } from 'better-sqlite3';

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