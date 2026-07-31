/**
 * @file 错误监控封装
 *
 * 提供统一的错误捕获接口，通过 pino 结构化日志输出（Q4）。
 * 1.0 起：可选接入 Sentry（SENTRY_DSN 环境变量驱动，动态 import 不加硬依赖）。
 * 1.0 起：集成错误率监控器（error-rate-monitor.ts），captureError 自动 recordError。
 */

import { logger } from '@/shared/logger';
import { maskEmail } from '@/shared/utils/mask';
import { recordError } from '@/shared/utils/error-rate-monitor';

/**
 * Sentry 动态初始化（可选）
 *
 * 当 SENTRY_DSN 环境变量存在时，动态 import @sentry/node 并初始化。
 * 不在 package.json 中硬依赖 @sentry/node——按需安装（pnpm add @sentry/node）。
 * 初始化失败仅记日志，不影响应用启动。
 */
let sentryInitialized = false;
async function ensureSentry(): Promise<void> {
  if (sentryInitialized) return;
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  try {
    // @ts-ignore - @sentry/node 为可选依赖（按需 pnpm add @sentry/node），未安装时类型解析失败但不影响运行时动态 import
    const Sentry = await import('@sentry/node');
    Sentry.init({
      dsn,
      environment: process.env.NODE_ENV,
      tracesSampleRate: 0.1,
    });
    sentryInitialized = true;
    logger.info({ monitoring: 'sentry' }, '[monitoring] Sentry 已接入');
  } catch (err) {
    logger.warn(
      { err, monitoring: 'sentry' },
      '[monitoring] SENTRY_DSN 已配置但 @sentry/node 未安装，仅 pino 日志生效。安装：pnpm add @sentry/node',
    );
    sentryInitialized = true; // 标记已尝试，避免重复 import 失败
  }
}

type Severity = 'fatal' | 'error' | 'warning' | 'info' | 'debug';

/** pino 日志级别名（warning → warn 映射） */
type PinoLevel = 'fatal' | 'error' | 'warn' | 'info' | 'debug';

/** 将 Severity 映射为 pino 日志级别（warning → warn） */
function toPinoLevel(severity?: Severity): PinoLevel {
  if (severity === 'warning') return 'warn';
  return (severity || 'error') as PinoLevel;
}

interface CaptureContext {
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
  user?: { id: string; email?: string };
  level?: Severity;
}

/** 将 CaptureContext 映射为 pino 日志附加字段 */
function contextToFields(context?: CaptureContext): Record<string, unknown> {
  if (!context) return {};
  const fields: Record<string, unknown> = {};
  if (context.tags) fields.tags = context.tags;
  if (context.extra) fields.extra = context.extra;
  if (context.user) {
    fields.user = {
      id: context.user.id,
      email: context.user.email ? maskEmail(context.user.email) : undefined,
    };
  }
  return fields;
}

/** 捕获异常 — 写入 pino 结构化日志 + 上报 Sentry（可选）+ 更新错误率监控 */
export function captureError(error: unknown, context?: CaptureContext): void {
  const level = toPinoLevel(context?.level);
  logger[level]({ err: error, ...contextToFields(context) }, '[monitoring] 异常捕获');

  // 错误率监控（SLO 告警）
  recordError(context?.tags?.endpoint);

  // Sentry 可选上报（fatal/error 级别）
  if (level === 'fatal' || level === 'error') {
    void ensureSentry().then(() => {
      if (sentryInitialized && process.env.SENTRY_DSN) {
        // @ts-ignore - @sentry/node 为可选依赖（按需 pnpm add @sentry/node），未安装时类型解析失败但不影响运行时动态 import
        import('@sentry/node').then((Sentry) => {
          Sentry.captureException(error, {
            tags: context?.tags,
            extra: context?.extra,
            user: context?.user
              ? {
                  id: context.user.id,
                  email: context.user.email ? maskEmail(context.user.email) : undefined,
                }
              : undefined,
          });
        }).catch(() => { /* Sentry 上报失败不影响应用 */ });
      }
    });
  }
}

/**
 * 捕获消息 — 写入 pino 结构化日志
 * @param message - 消息文本
 * @param context - 可选的上下文信息（标签、额外数据、用户信息、级别等）
 */
export function captureMessage(message: string, context?: CaptureContext): void {
  const level = toPinoLevel(context?.level);
  logger[level]({ ...contextToFields(context) }, message);
}

/**
 * 同步捕获异常 — 用于不能 await 的场景（如 error boundary）
 *
 * @param error - 异常对象
 * @param context - 可选的上下文信息
 */
export function captureErrorSync(error: unknown, context?: CaptureContext): void {
  captureError(error, context);
}

/**
 * 检查外部监控是否已启用
 *
 * 1.0 起：SENTRY_DSN 环境变量存在即视为已启用（动态 import @sentry/node）。
 * 错误率监控（error-rate-monitor.ts）始终启用，不依赖此函数。
 *
 * @returns 外部监控（Sentry）是否已配置
 */
export function isMonitoringEnabled(): boolean {
  return Boolean(process.env.SENTRY_DSN);
}
