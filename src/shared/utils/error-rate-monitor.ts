/**
 * @file 错误率监控器（0.9.1 SLO 告警）
 *
 * 对应 Devdocs-slo.md「API 错误率 < 1% / 月」SLO。
 *
 * 设计：
 *   - 滑动窗口统计 5 分钟内错误数与总请求数
 *   - 错误率超阈值时通过 pino 输出 ALERT 级别日志（可被外部日志聚合捕获告警）
 *   - 进程内 in-memory 实现，无外部依赖
 *   - 不阻塞请求路径（同步 O(1) 更新）
 *
 * 触发条件：
 *   - 5 分钟窗口内请求数 ≥ 100（避免低流量误报）
 *   - 且错误率 > 5%（远超 1% SLO，给告警留缓冲）
 *   - 同一窗口内只告警一次（避免日志洪水）
 *
 * 使用：
 *   ```ts
 *   import { recordRequest, recordError } from '@/shared/utils/error-rate-monitor';
 *
 *   // 在 API 路由出口
 *   recordRequest();
 *   if (status >= 500) recordError(endpoint);
 *   ```
 */

import { logger } from '@/shared/logger';

/** 监控窗口（毫秒）— 5 分钟 */
const WINDOW_MS = 5 * 60 * 1000;

/** 触发告警的最小请求数（避免低流量误报） */
const MIN_SAMPLES_FOR_ALERT = 100;

/** 触发告警的错误率阈值（5%，远超 1% SLO） */
const ERROR_RATE_THRESHOLD = 0.05;

interface WindowState {
  total: number;
  errors: number;
  windowStart: number;
  alerted: boolean;
}

let state: WindowState = {
  total: 0,
  errors: 0,
  windowStart: Date.now(),
  alerted: false,
};

/**
 * 重置滑动窗口
 */
function resetWindow(): void {
  state = {
    total: 0,
    errors: 0,
    windowStart: Date.now(),
    alerted: false,
  };
}

/**
 * 检查并滑动窗口（过期则重置）
 */
function slideIfNeeded(): void {
  if (Date.now() - state.windowStart >= WINDOW_MS) {
    resetWindow();
  }
}

/**
 * 记录一次请求（无论成功失败）
 *
 * 在 API 路由出口调用。同步 O(1)，不阻塞请求。
 */
export function recordRequest(): void {
  slideIfNeeded();
  state.total++;
}

/**
 * 记录一次错误（5xx 响应或未捕获异常）
 *
 * @param endpoint - 可选，出错端点路径（用于告警定位）
 */
export function recordError(endpoint?: string): void {
  slideIfNeeded();
  state.errors++;

  if (
    !state.alerted &&
    state.total >= MIN_SAMPLES_FOR_ALERT &&
    state.errors / state.total > ERROR_RATE_THRESHOLD
  ) {
    state.alerted = true;
    const errorRate = ((state.errors / state.total) * 100).toFixed(2);
    logger.error(
      {
        alert: 'HIGH_ERROR_RATE',
        windowMs: WINDOW_MS,
        totalRequests: state.total,
        errors: state.errors,
        errorRate: `${errorRate}%`,
        threshold: `${(ERROR_RATE_THRESHOLD * 100)}%`,
        slo: '1% / month',
        endpoint,
      },
      '[alert] 错误率超阈值，SLO 预算正在快速消耗',
    );
  }
}

/**
 * 获取当前窗口状态（供 /api/health/security 或运维查询用）
 */
export function getErrorRateStats(): {
  windowMs: number;
  total: number;
  errors: number;
  errorRate: number;
  threshold: number;
} {
  slideIfNeeded();
  return {
    windowMs: WINDOW_MS,
    total: state.total,
    errors: state.errors,
    errorRate: state.total > 0 ? state.errors / state.total : 0,
    threshold: ERROR_RATE_THRESHOLD,
  };
}
