/**
 * @file 结构化日志封装（Q4）
 *
 * 基于 pino，提供 JSON 结构化日志，每条日志可携带 requestId 串联链路。
 *
 * 设计：
 *   - logger：全局单例，开发环境用 pino-pretty 美化输出，生产环境输出 JSON
 *   - createRequestLogger(req)：从请求头读取 x-request-id（由 server.ts + proxy.ts 注入），
 *     返回绑定 requestId 的子 logger，API 路由可直接使用
 *   - getRequestId(req)：提取 requestId 的工具函数，供 monitoring.ts 等复用
 *
 * 日志格式（生产环境 JSON）：
 *   {"level":30,"time":1751...,"requestId":"abc-123","msg":"操作成功","module":"Forum"}
 *
 * 使用：
 *   ```ts
 *   import { logger, createRequestLogger } from '@/shared/logger';
 *
 *   // 全局日志（无 requestId）
 *   logger.info({ module: 'Server' }, '启动成功');
 *
 *   // 请求级日志（带 requestId）
 *   const log = createRequestLogger(req);
 *   log.error({ err }, '获取主题列表失败');
 *   ```
 */
import pino from 'pino';

const isDev = process.env.NODE_ENV !== 'production';

/**
 * 全局 logger 单例
 *
 * 开发环境启用 pino-pretty 美化输出，便于终端阅读；
 * 生产环境输出 NDJSON，便于日志聚合服务采集。
 */
export const logger = pino({
  level: process.env.LOG_LEVEL || (isDev ? 'debug' : 'info'),
  base: { service: 'fztbucs' },
  ...(isDev
    ? {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:HH:MM:ss.l',
            ignore: 'service,pid,hostname',
          },
        },
      }
    : {}),
});

/** 请求头中 requestId 的键名（小写，与 server.ts / proxy.ts 约定一致） */
export const REQUEST_ID_HEADER = 'x-request-id';

/**
 * 从 Request 对象中提取 requestId
 *
 * server.ts 在 HTTP 入口层注入 x-request-id 请求头，
 * proxy.ts 将其传递到下游 API 路由的 req.headers 中。
 *
 * @param req - Next.js Request 或 Web Request
 * @returns requestId 字符串，缺失时返回 'unknown'
 */
export function getRequestId(req: Request | { headers: Headers | Record<string, string | string[] | undefined> }): string {
  const headers = req instanceof Request ? req.headers : (req.headers as Headers);
  if (headers instanceof Headers) {
    return headers.get(REQUEST_ID_HEADER) || 'unknown';
  }
  const val = (headers as Record<string, string | string[] | undefined>)[REQUEST_ID_HEADER];
  return (typeof val === 'string' ? val : undefined) || 'unknown';
}

/**
 * 创建绑定 requestId 的请求级 logger
 *
 * 从请求头读取 x-request-id（由 server.ts 生成、proxy.ts 传递），
 * 返回 pino child logger，所有日志自动携带 requestId 字段。
 *
 * @param req - Next.js API 路由收到的 Request 对象
 * @returns 绑定 requestId 的子 logger
 *
 * @example
 *   ```ts
 *   export async function GET(req: Request) {
 *     const log = createRequestLogger(req);
 *     try {
 *       // ...
 *       log.info('操作成功');
 *     } catch (err) {
 *       log.error({ err }, '操作失败');
 *     }
 *   }
 *   ```
 */
export function createRequestLogger(req: Request): pino.Logger {
  const requestId = getRequestId(req);
  return logger.child({ requestId });
}
