#!/usr/bin/env node
/**
 * @file scripts/dev.mjs — 跨平台开发服务器启动脚本（Node.js 版）
 *
 * 替代原 dev.sh，使用 Node.js 内置模块实现跨平台兼容（macOS / Linux / Windows）。
 *
 * 功能：
 *   1. 释放目标端口（lsof / netstat 自动适配）
 *   2. 设置默认端口（5000，可被 DEPLOY_RUN_PORT 覆盖）
 *   3. 通过 pnpm tsx watch 启动 src/server.ts，文件变更自动重启
 *
 * 环境变量：
 *   - DEPLOY_RUN_PORT — 自定义端口（默认 5000）
 *   - macOS AirPlay 占用 5000 时，建议 `DEPLOY_RUN_PORT=5100 pnpm dev`
 *
 * 用法：
 *   pnpm dev                          # 默认端口 5000
 *   DEPLOY_RUN_PORT=5100 pnpm dev     # 指定端口 5100
 */
import { execSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const projectRoot = resolve(__dirname, '..');

/** 默认端口（macOS AirPlay 占用 5000 时可改用 5100） */
const DEFAULT_PORT = 5000;
const port = process.env.DEPLOY_RUN_PORT || process.env.PORT || DEFAULT_PORT;

/**
 * 查找并杀死占用指定端口的进程
 *
 * 跨平台策略：
 *   - macOS / Linux: 使用 lsof
 *   - Windows: 使用 netstat + taskkill
 */
function killPortIfListening(targetPort) {
  const platform = process.platform;
  let pids = [];

  try {
    if (platform === 'win32') {
      // Windows: netstat -ano | findstr :PORT
      const out = execSync(`netstat -ano | findstr :${targetPort}`, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      pids = [
        ...new Set(
          out
            .split('\n')
            .map((line) => line.trim().split(/\s+/).pop())
            .filter(Boolean),
        ),
      ];
    } else {
      // macOS / Linux: lsof -ti :PORT
      const out = execSync(`lsof -ti :${targetPort}`, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      pids = out
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  } catch {
    // lsof / netstat 返回非零表示无进程占用
  }

  if (pids.length === 0) {
    console.log(`✓ Port ${targetPort} is free.`);
    return;
  }

  console.log(`⚠ Port ${targetPort} in use by PIDs: ${pids.join(', ')}, killing...`);
  for (const pid of pids) {
    try {
      if (platform === 'win32') {
        execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
      } else {
        process.kill(Number(pid), 'SIGKILL');
      }
    } catch {
      // 进程可能已退出
    }
  }

  // 等待端口释放
  return new Promise((r) => setTimeout(r, 1000));
}

/** 主流程 */
async function main() {
  console.log(`▶ Clearing port ${port} before start...`);
  await killPortIfListening(port);

  // 确保数据目录存在（SQLite DB 父目录）
  const dataDir = resolve(projectRoot, 'data');
  if (!existsSync(dataDir)) {
    console.log(`▶ Creating data directory: ${dataDir}`);
    try {
      const { mkdirSync } = await import('node:fs');
      mkdirSync(dataDir, { recursive: true });
    } catch (e) {
      console.warn(`⚠ Failed to create data/ directory:`, e.message);
    }
  }

  console.log(`▶ Starting dev server on port ${port}...`);
  const { spawn } = await import('node:child_process');
  const child = spawn('pnpm', ['tsx', 'watch', 'src/server.ts'], {
    cwd: projectRoot,
    stdio: 'inherit',
    env: { ...process.env, PORT: String(port) },
    shell: process.platform === 'win32',
  });

  child.on('exit', (code) => {
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error('✗ Dev script failed:', err);
  process.exit(1);
});
