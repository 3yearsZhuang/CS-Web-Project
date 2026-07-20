#!/usr/bin/env node
/**
 * @file scripts/build.mjs — 跨平台构建脚本（Node.js 版）
 *
 * 替代原 build.sh，使用 Node.js 内置模块实现跨平台兼容。
 *
 * 流程：
 *   1. pnpm install --prefer-frozen-lockfile --prefer-offline
 *   2. pnpm next build — 构建 Next.js 生产版本
 *   3. pnpm tsup src/server.ts — 打包自定义服务器到 dist/server.js
 *
 * 用法：
 *   pnpm build
 */
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const projectRoot = resolve(__dirname, '..');

/** 在项目根目录执行命令，继承 stdio */
function run(cmd) {
  console.log(`▶ ${cmd}`);
  execSync(cmd, {
    cwd: projectRoot,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
}

/** 主流程 */
function main() {
  console.log('▶ Installing dependencies...');
  run('pnpm install --prefer-frozen-lockfile --prefer-offline');

  console.log('▶ Building Next.js project...');
  run('pnpm next build');

  console.log('▶ Bundling custom server with tsup...');
  run(
    'pnpm tsup src/server.ts --format cjs --platform node --target node20 --outDir dist --no-splitting --no-minify',
  );

  console.log('✓ Build completed successfully!');
}

try {
  main();
} catch (err) {
  console.error('✗ Build failed:', err.message);
  process.exit(1);
}
