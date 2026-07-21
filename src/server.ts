/**
 * @file 自定义 Next.js HTTP 服务器入口
 *
 * 替代 Next.js 默认启动方式，支持通过 PORT 环境变量指定端口。
 * 由 scripts/dev.mjs（开发）和 scripts/start.mjs（生产）调用。
 *
 * 默认端口 5100 — macOS AirPlay 占用 5000，避免冲突。
 * 开发时可通过 `DEPLOY_RUN_PORT=5100 pnpm dev` 显式指定。
 *
 * 注意：自定义 server 不会自动加载 .env 文件，需在此处手动加载，
 * 确保环境变量在 Next.js 启动之前可用（如 AUTH_SESSION_SECRET）。
 */
import { createServer } from 'http';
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
// 默认端口 5100 — macOS AirPlay 占用 5000
const port = parseInt(process.env.PORT || '5100', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url!, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('Internal server error');
    }
  });
  server.once('error', err => {
    console.error(err);
    process.exit(1);
  });
  server.listen(port, () => {
    console.log(
      `> Server listening at http://${hostname}:${port} as ${
        dev ? 'development' : process.env.NODE_ENV
      }`,
    );
  });
});
