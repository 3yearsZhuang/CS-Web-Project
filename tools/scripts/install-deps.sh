#!/bin/bash
# @file tools/scripts/install-deps.sh — 依赖安装脚本
#
# 功能：
#   1. 通过 pnpm install 安装依赖（frozen-lockfile + prefer-offline）
#   2. 用于 CI/CD 流水线前的依赖准备
#
# 用法：
#   pnpm prepare

set -e

echo "▶ Installing dependencies..."
pnpm install --prefer-frozen-lockfile --prefer-offline --ignore-scripts
echo "✓ Prepare completed!"