/**
 * @file Sentry 错误监控封装
 *
 * 在生产环境通过 @sentry/nextjs 捕获前端与服务端错误。
 * 未配置 SENTRY_DSN 时自动降级为 console.error，不影响运行。
 *
 * 使用方式：
 *   import { captureError, captureMessage } from '@/shared/monitoring';
 *   captureError(err, { extra: { userId } });
 */

type Severity = 'fatal' | 'error' | 'warning' | 'info' | 'debug';

interface CaptureContext {
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
  user?: { id: string; email?: string };
  level?: Severity;
}

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN;
const SENTRY_ENV = process.env.NODE_ENV || 'development';
const SENTRY_RELEASE = process.env.SENTRY_RELEASE || 'dev';

let sentryClient: { captureException: (e: unknown, ctx?: unknown) => void; captureMessage: (m: string, ctx?: unknown) => void } | null = null;
let initAttempted = false;

/** 惰性初始化 Sentry 客户端 */
async function ensureSentry(): Promise<typeof sentryClient> {
  if (initAttempted) return sentryClient;
  initAttempted = true;

  if (!SENTRY_DSN) return null;

  try {
    // @ts-expect-error — @sentry/nextjs 是可选依赖，未安装时降级
    const Sentry = await import('@sentry/nextjs');
    Sentry.init({
      dsn: SENTRY_DSN,
      environment: SENTRY_ENV,
      release: SENTRY_RELEASE,
      tracesSampleRate: SENTRY_ENV === 'production' ? 0.1 : 1.0,
      profilesSampleRate: SENTRY_ENV === 'production' ? 0.1 : 0,
      beforeSend(event: any) {
        // 过滤掉开发环境的噪声
        if (SENTRY_ENV === 'development' && event.level === 'info') return null;
        return event;
      },
    });
    sentryClient = {
      captureException: (e: unknown, ctx?: unknown) => Sentry.captureException(e, ctx),
      captureMessage: (m: string, ctx?: unknown) => Sentry.captureMessage(m, ctx),
    };
    return sentryClient;
  } catch {
    // @sentry/nextjs 未安装时降级
    return null;
  }
}

/** 捕获异常 — 优先发送到 Sentry，降级到 console.error */
export async function captureError(error: unknown, context?: CaptureContext): Promise<void> {
  const client = await ensureSentry();

  if (client) {
    client.captureException(error, {
      tags: context?.tags,
      extra: context?.extra,
      user: context?.user,
      level: context?.level || 'error',
    });
  } else {
    console.error('[monitoring]', error, context || '');
  }
}

/** 捕获消息 — 优先发送到 Sentry，降级到 console.log */
export async function captureMessage(message: string, context?: CaptureContext): Promise<void> {
  const client = await ensureSentry();

  if (client) {
    client.captureMessage(message, {
      tags: context?.tags,
      extra: context?.extra,
      user: context?.user,
      level: context?.level || 'info',
    });
  } else {
    console.log('[monitoring]', message, context || '');
  }
}

/** 同步版本（用于不能 await 的场景，如 error boundary） */
export function captureErrorSync(error: unknown, context?: CaptureContext): void {
  ensureSentry().then((client) => {
    if (client) {
      client.captureException(error, {
        tags: context?.tags,
        extra: context?.extra,
        user: context?.user,
        level: context?.level || 'error',
      });
    } else {
      console.error('[monitoring]', error, context || '');
    }
  });
}

/** 检查 Sentry 是否已配置 */
export function isMonitoringEnabled(): boolean {
  return !!SENTRY_DSN;
}
