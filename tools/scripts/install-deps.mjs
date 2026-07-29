#!/usr/bin/env node
/**
 * @file tools/scripts/install-deps.mjs — 跨平台依赖安装脚本
 *
 * 功能：
 *   1. 通过 pnpm install 安装依赖（frozen-lockfile + prefer-offline）
 *   2. 用于 CI/CD 流水线前的依赖准备
 *
 * 环境变量：
 *   无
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
