/**
 * @file 积分系统服务层
 *
 * 提供积分余额查询、积分发放、积分历史查询。
 *
 * 安全设计：
 *   - 积分发放需要 source_type + source_id 可追溯
 *   - 每次发放记录 balance_after 快照
 *   - 用户不可自行增减积分，只能查看
 */

import { getDb } from './db';

interface PointsTransactionRow {
  id: string;
  user_id: string;
  amount: number;
  reason: string;
  source_type: string;
  source_id: string | null;
  balance_after: number;
  created_at: string;
}

export interface PointsTransaction {
  id: string;
  userId: string;
  amount: number;
  reason: string;
  sourceType: string;
  sourceId: string | null;
  balanceAfter: number;
  createdAt: string;
}

function toTransaction(row: PointsTransactionRow): PointsTransaction {
  return {
    id: row.id,
    userId: row.user_id,
    amount: row.amount,
    reason: row.reason,
    sourceType: row.source_type,
    sourceId: row.source_id,
    balanceAfter: row.balance_after,
    createdAt: row.created_at,
  };
}

/** 获取用户当前积分余额 */
export function getUserPointsBalance(userId: string): number {
  const db = getDb();
  const lastTx = db.prepare(
    'SELECT balance_after FROM points_transactions WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1',
  ).get(userId) as { balance_after: number } | undefined;

  return lastTx?.balance_after ?? 0;
}

/** 发放积分 */
export function addPoints(
  userId: string,
  amount: number,
  sourceType: string,
  sourceId: string | null,
  reason: string,
): PointsTransaction {
  if (amount <= 0) {
    const e = new Error('积分数量必须大于 0');
    e.name = 'VALIDATION_ERROR';
    throw e;
  }

  const db = getDb();
  const currentBalance = getUserPointsBalance(userId);
  const newBalance = currentBalance + amount;
  const id = crypto.randomUUID();

  db.prepare(
    `INSERT INTO points_transactions (id, user_id, amount, reason, source_type, source_id, balance_after)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, userId, amount, reason, sourceType, sourceId, newBalance);

  const row = db.prepare('SELECT * FROM points_transactions WHERE id = ?').get(id) as PointsTransactionRow;
  return toTransaction(row);
}

/** 扣除积分 */
export function deductPoints(
  userId: string,
  amount: number,
  sourceType: string,
  sourceId: string | null,
  reason: string,
): PointsTransaction {
  if (amount <= 0) {
    const e = new Error('扣除数量必须大于 0');
    e.name = 'VALIDATION_ERROR';
    throw e;
  }

  const db = getDb();
  const currentBalance = getUserPointsBalance(userId);

  if (currentBalance < amount) {
    const e = new Error(`积分不足（当前 ${currentBalance}，需要 ${amount}）`);
    e.name = 'INSUFFICIENT_POINTS';
    throw e;
  }

  const newBalance = currentBalance - amount;
  const id = crypto.randomUUID();

  db.prepare(
    `INSERT INTO points_transactions (id, user_id, amount, reason, source_type, source_id, balance_after)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, userId, -amount, reason, sourceType, sourceId, newBalance);

  const row = db.prepare('SELECT * FROM points_transactions WHERE id = ?').get(id) as PointsTransactionRow;
  return toTransaction(row);
}

/** 获取用户积分详情（含当前余额 + 交易历史 + 等级） */
export function getUserPointsProfile(userId: string): {
  balance: number;
  level: number;
  levelTitle: string;
  transactions: PointsTransaction[];
} {
  const balance = getUserPointsBalance(userId);
  const { level, title } = calculateLevel(balance);

  const db = getDb();
  const rows = db.prepare(
    'SELECT * FROM points_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
  ).all(userId) as PointsTransactionRow[];

  return {
    balance,
    level,
    levelTitle: title,
    transactions: rows.map(toTransaction),
  };
}

/** 获取积分排行榜（前 N 名） */
export function getLeaderboard(topN = 20): Array<{
  userId: string;
  displayName: string | null;
  balance: number;
  level: number;
  levelTitle: string;
}> {
  const db = getDb();

  const rows = db.prepare(
    `SELECT user_id, MAX(balance_after) AS balance
     FROM points_transactions
     GROUP BY user_id
     ORDER BY balance DESC
     LIMIT ?`,
  ).all(topN) as Array<{ user_id: string; balance: number }>;

  return rows.map((r) => {
    const { level, title } = calculateLevel(r.balance);
    const user = db.prepare('SELECT display_name FROM users WHERE id = ?').get(r.user_id) as { display_name: string | null } | undefined;
    return {
      userId: r.user_id,
      displayName: user?.display_name ?? null,
      balance: r.balance,
      level,
      levelTitle: title,
    };
  });
}

/** 积分等级定义 */
export const LEVEL_THRESHOLDS: Array<{ level: number; title: string; minPoints: number }> = [
  { level: 1, title: '新人学徒', minPoints: 0 },
  { level: 2, title: '初级成员', minPoints: 50 },
  { level: 3, title: '活跃成员', minPoints: 150 },
  { level: 4, title: '资深成员', minPoints: 400 },
  { level: 5, title: '核心骨干', minPoints: 1000 },
  { level: 6, title: '技术专家', minPoints: 2500 },
  { level: 7, title: '协会元老', minPoints: 5000 },
];

/** 根据积分计算等级 */
export function calculateLevel(points: number): { level: number; title: string } {
  let result = LEVEL_THRESHOLDS[0];
  for (const threshold of LEVEL_THRESHOLDS) {
    if (points >= threshold.minPoints) {
      result = threshold;
    }
  }
  return { level: result.level, title: result.title };
}
