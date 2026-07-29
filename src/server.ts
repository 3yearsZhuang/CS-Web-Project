/**
 * @file 自定义 Next.js HTTP 服务器入口
 *
 * 替代 Next.js 默认启动方式，支持通过 PORT 环境变量指定端口。
 * 由 tools/scripts/dev.mjs（开发）和 tools/scripts/start.mjs（生产）调用。
 *
 * 默认端口 2333 — 自定义端口，避开 macOS AirPlay 占用的 5000。
 * 开发时可通过 `DEPLOY_RUN_PORT=2333 pnpm dev` 显式指定。
 *
 * 注意：自定义 server 不会自动加载 .env 文件，需在此处手动加载，
 * 确保环境变量在 Next.js 启动之前可用（如 AUTH_SESSION_SECRET）。
 *
 * 安全 — 反向代理头处理（TRUST_PROXY）：
 *   - 默认（未设置 / false）：不信任客户端传入的 X-Forwarded-For / X-Real-IP，
 *     从 socket 对端地址注入 X-Real-IP，并删除客户端伪造的代理头，
 *     防止攻击者伪造 IP 绕过速率限制。
 *   - TRUST_PROXY=true：信任反向代理链，保留 X-Forwarded-For。
 *     仅当部署在 Cloudflare / Nginx 等可信反向代理后时启用。
 */
import { createServer, type IncomingMessage } from 'http';
import { parse } from 'url';
import fs from 'node:fs';
import path from 'node:path';
import next from 'next';

// 手动加载 .env 文件（自定义 server 不支持自动加载）
// 仅设置尚未存在的环境变量，不覆盖已有的 shell 环境变量
const envPath = path.join(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf-8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx < 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const value = trimmed.slice(eqIdx + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOSTNAME || 'localhost';
// 默认端口 2333 — 自定义端口，避开 macOS AirPlay 占用的 5000
const port = parseInt(process.env.PORT || '2333', 10);
// 是否信任反向代理的 X-Forwarded-For / X-Real-IP
// 默认 false：从 socket 注入真实 IP，防止伪造代理头绕过限流
const trustProxy = process.env.TRUST_PROXY === 'true';

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

/**
 * 清理客户端伪造的代理头，注入真实 socket IP
 *
 * 仅在不信任代理（trustProxy=false）时调用：
 *   - 删除 X-Forwarded-For / X-Real-IP（防止攻击者伪造）
 *   - 注入 X-Real-IP 为 socket 对端地址（ getClientIp 读取此头）
 */
function sanitizeProxyHeaders(req: IncomingMessage): void {
  const rawHeaders = req.rawHeaders;
  // 删除所有代理相关头（大小写不敏感）
  const headersToRemove = ['x-forwarded-for', 'x-real-ip'];
  for (let i = rawHeaders.length - 1; i >= 0; i -= 2) {
    const name = (rawHeaders[i - 1] || '').toLowerCase();
    if (headersToRemove.includes(name)) {
      rawHeaders.splice(i - 1, 2);
    }
  }
  // 重新构建 headers 对象（Next.js 同时读取 rawHeaders 和 headers）
  if (req.headers) {
    delete req.headers['x-forwarded-for'];
    delete req.headers['x-real-ip'];
  }
  // 注入真实 socket IP（ getClientIp 在非信任模式下优先读取此头）
  const socketIp = req.socket?.remoteAddress || 'unknown';
  // ::ffff: 是 IPv4-mapped IPv6 前缀，去除以规范化
  const normalizedIp = socketIp.replace(/^::ffff:/, '');
  req.headers['x-real-ip'] = normalizedIp;
}

app.prepare().then(() => {
  const server = createServer(async (req, res) => {
    try {
      // 安全：不信任代理时，清理伪造的代理头并注入真实 socket IP
      if (!trustProxy) {
        sanitizeProxyHeaders(req);
      }
      const parsedUrl = parse(req.url!, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('[Server] 请求处理失败:', req.url, err);
      res.statusCode = 500;
      res.end('Internal server error');
    }
  });
  server.once('error', err => {
    console.error('[Server] 监听失败:', err);
    process.exit(1);
  });
  server.listen(port, () => {
    console.log(
      `[Server] 监听: http://${hostname}:${port} (${
        dev ? 'development' : process.env.NODE_ENV
      }, trustProxy: ${trustProxy})`,
    );
  });
});
