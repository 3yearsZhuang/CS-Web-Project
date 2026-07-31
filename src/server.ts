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
 *
 * 可观测性 — 请求 ID 注入（Q6）+ 结构化日志（Q4）：
 *   - 在 HTTP 入口层为每个请求注入 x-request-id 请求头
 *   - 优先复用客户端传入的 X-Request-Id（跨服务追踪），否则生成 UUID v4
 *   - proxy.ts 读取此头并写入响应头，下游 API 路由可读取用于日志关联
 *   - 所有日志通过 pino 输出 JSON 结构化格式，错误日志包含 requestId
 */
import { createServer } from 'http';
import { randomUUID } from 'node:crypto';
import { parse } from 'url';
import fs from 'node:fs';
import path from 'node:path';
import next from 'next';
import { sanitizeProxyHeaders } from '@/shared/security/proxy-headers';
import { logger } from '@/shared/logger';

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

app.prepare().then(() => {
  const server = createServer(async (req, res) => {
    // Q6：在 HTTP 入口层注入 requestId，贯穿 proxy → API 路由 → 服务层日志
    // 优先复用客户端传入的 X-Request-Id（跨服务追踪），否则生成 UUID v4
    const incomingRequestId = req.headers['x-request-id'] as string | undefined;
    const requestId = incomingRequestId || randomUUID();
    req.headers['x-request-id'] = requestId;

    try {
      // 安全：不信任代理时，清理伪造的代理头并注入真实 socket IP
      if (!trustProxy) {
        sanitizeProxyHeaders(req);
      }
      const parsedUrl = parse(req.url!, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      logger.error({ err, requestId, url: req.url }, '请求处理失败');
      res.statusCode = 500;
      res.end('Internal server error');
    }
  });
  server.once('error', err => {
    logger.fatal({ err }, '监听失败');
    process.exit(1);
  });
  server.listen(port, () => {
    logger.info(
      { hostname, port, env: dev ? 'development' : process.env.NODE_ENV, trustProxy },
      `Server 监听: http://${hostname}:${port}`,
    );
  });
}).catch(err => {
  // 启动失败兜底：app.prepare() reject 时进入结构化日志，而非成为 silent unhandledRejection
  logger.fatal({ err }, 'Next.js prepare 失败，服务器无法启动');
  process.exit(1);
});
