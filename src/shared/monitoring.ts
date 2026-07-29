/**
 * @file 错误监控封装
 *
 * 提供统一的错误捕获接口，默认降级到 console.error / console.log。
 * 如需 Sentry 等外部监控服务，替换 captureError / captureMessage 的实现即可。
 */

type Severity = 'fatal' | 'error' | 'warning' | 'info' | 'debug';

interface CaptureContext {
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
  user?: { id: string; email?: string };
  level?: Severity;
}

/** 捕获异常 — 默认写入 console.error */
export function captureError(error: unknown, context?: CaptureContext): void {
  console.error('[monitoring]', error, context || '');
}

/**
 * 捕获消息 — 默认写入 console.log
 * @param message - 消息文本
 * @param context - 可选的上下文信息（标签、额外数据、用户信息、级别等）
 */
export function captureMessage(message: string, context?: CaptureContext): void {
  console.log('[monitoring]', message, context || '');
}

/**
 * 同步捕获异常 — 用于不能 await 的场景（如 error boundary）
 *
 * @param error - 异常对象
 * @param context - 可选的上下文信息
 */
export function captureErrorSync(error: unknown, context?: CaptureContext): void {
  console.error('[monitoring]', error, context || '');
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
