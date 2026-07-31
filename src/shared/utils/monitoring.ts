/**
 * @file 错误监控封装
 *
 * 提供统一的错误捕获接口，通过 pino 结构化日志输出（Q4）。
 * 如需 Sentry 等外部监控服务，在 captureError / captureMessage 中追加上报逻辑即可。
 */

import { logger } from '@/shared/logger';
import { maskEmail } from '@/shared/utils/mask';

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

/** 捕获异常 — 写入 pino 结构化日志 */
export function captureError(error: unknown, context?: CaptureContext): void {
  const level = toPinoLevel(context?.level);
  logger[level]({ err: error, ...contextToFields(context) }, '[monitoring] 异常捕获');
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
 * 检查监控是否已启用
 *
 * 无外部服务时始终返回 false，接入 Sentry 等外部服务后根据配置返回。
 *
 * @returns 监控是否已启用
 */
export function isMonitoringEnabled(): boolean {
  return false;
}
