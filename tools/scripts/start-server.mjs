#!/usr/bin/env node
/**
 * @file tools/scripts/start-server.mjs — 跨平台生产服务器启动脚本
 *
 * 功能：
 *   1. 检查 .build/server.js 是否存在（必须先运行 pnpm build）
 *   2. 设置默认端口（2333，可被 DEPLOY_RUN_PORT 覆盖）
 *   3. 通过 node 启动打包后的生产服务器
 *
 * 环境变量：
 *   - DEPLOY_RUN_PORT — 自定义端口（默认 2333）
 *   - PORT — 自定义端口（与 DEPLOY_RUN_PORT 同义，优先级较低）
 *
 * 前置条件：
 *   - 必须先运行 `pnpm build` 生成 .build/server.js
 *
 * 用法：
 *   pnpm start                          # 默认端口 2333
 *   DEPLOY_RUN_PORT=3000 pnpm start     # 指定端口 3000
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const projectRoot = resolve(__dirname, '..');

/** 默认端口 2333 — 自定义端口，避开 macOS AirPlay 占用的 5000 */
const DEFAULT_PORT = 2333;
const port = process.env.DEPLOY_RUN_PORT || process.env.PORT || DEFAULT_PORT;

/** 主流程 */
async function main() {
  const serverFile = resolve(projectRoot, '.build/server.js');
  if (!existsSync(serverFile)) {
    console.error(`✗ Build output not found: ${serverFile}`);
    console.error('  Run `pnpm build` first.');
    process.exit(1);
  }

  console.log(`▶ Starting production server on port ${port}...`);
  const { spawn } = await import('node:child_process');
  const child = spawn('node', [serverFile], {
    cwd: projectRoot,
    stdio: 'inherit',
    env: { ...process.env, PORT: String(port) },
  });

  child.on('exit', (code) => {
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error('✗ Start script failed:', err);
  process.exit(1);
});
