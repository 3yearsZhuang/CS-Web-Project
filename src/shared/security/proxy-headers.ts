/**
 * @file 反向代理头清理
 *
 * 在不信任反向代理（trustProxy=false）时，清理客户端伪造的代理头并注入真实 socket IP，
 * 防止攻击者伪造 X-Forwarded-For / X-Real-IP 绕过速率限制。
 *
 * 从 src/server.ts 提取以便单元测试覆盖（roadmap R9）。
 *
 * 行为：
 *   - 删除所有 X-Forwarded-For / X-Real-For（大小写不敏感，含 rawHeaders 与 headers）
 *   - 注入 X-Real-IP 为 socket 对端地址（getClientIp 在非信任模式下优先读取此头）
 *   - 规范化 IPv4-mapped IPv6 前缀（::ffff:）
 */
import type { IncomingMessage } from 'http';
import 'server-only';

/** 需要清除的代理相关头名（小写） */
const PROXY_HEADERS = ['x-forwarded-for', 'x-real-ip'];

/**
 * 清理客户端伪造的代理头，注入真实 socket IP
 *
 * 仅在不信任代理（trustProxy=false）时调用。直接修改传入的 req 对象。
 *
 * @param req - Node.js 原生 HTTP 请求对象
 */
export function sanitizeProxyHeaders(req: IncomingMessage): void {
  const rawHeaders = req.rawHeaders;
  for (let i = rawHeaders.length - 1; i >= 0; i -= 2) {
    const name = (rawHeaders[i - 1] || '').toLowerCase();
    if (PROXY_HEADERS.includes(name)) {
      rawHeaders.splice(i - 1, 2);
    }
  }
  if (req.headers) {
    delete req.headers['x-forwarded-for'];
    delete req.headers['x-real-ip'];
  }
  const socketIp = req.socket?.remoteAddress || 'unknown';
  const normalizedIp = socketIp.replace(/^::ffff:/, '');
  req.headers['x-real-ip'] = normalizedIp;
}
