/**
 * @file 健康检查端点 — GET /api/health
 *
 * 供容器编排（Caddy / Docker healthcheck）探活，返回应用存活状态与关键运行时信息。
 *
 * 对应 roadmap Q5：健康检查端点
 *   - 验收标准：/api/health 返回 DB/磁盘/版本号；Caddy 健康检查接入
 *
 * 响应示例（200）：
 *   {
 *     "status": "ok",
 *     "timestamp": "2026-07-29T10:00:00.000Z",
 *     "version": "0.1.0",
 *     "runtime": "nodejs",
 *     "checks": {
 *       "database": "ok",
 *       "disk": { "available": 5368709120, "free": 10737418240 }
 *     }
 *   }
 *
 * 响应示例（503，DB 异常）：
 *   {
 *     "status": "degraded",
 *     "timestamp": "...",
 *     "checks": { "database": "error: ..." }
 *   }
 *
 * 安全：此端点为公开存活检查，不返回敏感信息（不暴露 DB 路径、环境变量、用户数）。
 * 深度安全健康检查（含事件监听器状态、速率限制器状态）规划于 /api/health/security，
 * 仅 root 可访问，对应 Devdocs-security.md 第十一章。
 */
import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { getDb } from '@/shared/db';

export const runtime = 'nodejs';

const APP_VERSION = '0.1.0';

interface DiskInfo {
  available: number;
  free: number;
}

function getDiskInfo(): DiskInfo | null {
  try {
    const dataDir = path.join(process.cwd(), 'data');
    const targetDir = fs.existsSync(dataDir) ? dataDir : process.cwd();
    const stats = fs.statfsSync(targetDir);
    return {
      available: stats.bavail * stats.bsize,
      free: stats.bfree * stats.bsize,
    };
  } catch {
    return null;
  }
}

function checkDatabase(): 'ok' | string {
  try {
    const db = getDb();
    db.prepare('SELECT 1').get();
    return 'ok';
  } catch (err) {
    return `error: ${err instanceof Error ? err.message : String(err)}`;
  }
}

export async function GET() {
  const timestamp = new Date().toISOString();
  const dbStatus = checkDatabase();
  const diskInfo = getDiskInfo();

  const dbOk = dbStatus === 'ok';
  const status = dbOk ? 'ok' : 'degraded';
  const httpStatus = dbOk ? 200 : 503;

  return NextResponse.json(
    {
      status,
      timestamp,
      version: APP_VERSION,
      runtime: 'nodejs',
      checks: {
        database: dbStatus,
        disk: diskInfo,
      },
    },
    { status: httpStatus },
  );
}
