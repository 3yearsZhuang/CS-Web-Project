/**
 * @file Next.js 全局代理 — 请求 ID 注入 + 安全响应头
 *
 * Next.js 16 将 middleware 文件约定重命名为 proxy，功能不变。
 * 详见 https://nextjs.org/docs/messages/middleware-to-proxy
 *
 * 职责：
 *   1. Q6 请求 ID 注入：每个请求分配唯一 requestId，贯穿日志链路
 *      - 优先复用客户端传入的 X-Request-Id（用于跨服务追踪）
 *      - 否则生成 UUID v4
 *      - 注入到响应头 X-Request-Id（客户端可观测）
 *      - 注入到请求头 x-request-id（下游 API 路由可读取用于日志）
 *
 *   2. F3 安全响应头统一入口：从 next.config.ts 迁移至 proxy
 *      - Content-Security-Policy / HSTS / X-Frame-Options 等
 *      - 为 F2 nonce-based CSP 预留扩展点（当前仍用 'unsafe-inline'）
 *      - 静态资源（_next/static）由 next.config.ts headers() 兜底
 *
 * matcher 排除静态资源与图片优化，避免无谓开销：
 *   - _next/static/*   构建产物（JS/CSS），由 next.config headers() 覆盖
 *   - _next/image/*    图片优化代理
 *   - favicon.ico      站点图标
 *
 * 运行时：默认 Edge Runtime — crypto.randomUUID / getRandomValues 均可用
 */
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/** 请求 ID 响应头名称 */
const REQUEST_ID_HEADER = 'X-Request-Id';

/**
 * 生成 RFC 4122 v4 UUID
 *
 * 优先使用 crypto.randomUUID（Node.js 19+ / Edge 均支持），
 * 回退到基于 crypto.getRandomValues 的手动实现。
 */
function generateRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'));
  return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10, 16).join('')}`;
}

/**
 * 安全响应头配置
 *
 * 与原 next.config.ts headers() 保持一致，迁移至此便于未来 F2 nonce 化。
 * 当实施 F2 时，script-src 的 'unsafe-inline' 将替换为动态 nonce。
 */
const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://q1.qlogo.cn https://q2.qlogo.cn https://q.qlogo.cn",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
};

export function proxy(request: NextRequest): NextResponse {
  // Q6：请求 ID 注入（优先复用客户端传入，否则生成）
  const incomingRequestId = request.headers.get(REQUEST_ID_HEADER.toLowerCase());
  const requestId = incomingRequestId || generateRequestId();

  // 将 requestId 注入请求头，下游 API 路由可通过 req.headers['x-request-id'] 读取
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-request-id', requestId);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  // 安全响应头（F3）
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(key, value);
  }

  // 响应头暴露 requestId（客户端可观测，便于排障）
  response.headers.set(REQUEST_ID_HEADER, requestId);

  return response;
}

export const config = {
  matcher: [
    // 排除静态资源与图片优化，这些由 next.config.ts headers() 兜底
    '/((?!_next/static|_next/image|favicon\\.ico).*)',
  ],
};
