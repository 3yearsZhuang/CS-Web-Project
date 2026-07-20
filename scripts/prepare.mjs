#!/usr/bin/env node
/**
 * @file scripts/prepare.mjs — 跨平台依赖安装脚本（Node.js 版）
 *
 * 替代原 prepare.sh，用于 CI/CD 流水线前的依赖准备。
 *
 * 用法：
 *   pnpm prepare
 */
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const projectRoot = resolve(__dirname, '..');

console.log('▶ Installing dependencies...');
execSync('pnpm install --prefer-frozen-lockfile --prefer-offline', {
  cwd: projectRoot,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
console.log('✓ Prepare completed!');
