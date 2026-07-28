/**
 * @file 组件注册表页面（/tools/component-registry）
 *
 * 设计原则（方案 1 — 左侧列表 + 右侧详情）：
 *   - 消除三模式切换，所有信息集中在一个页面
 *   - 左侧：组件列表（名称 + 分类 + 状态圆点），支持分类/状态筛选
 *   - 右侧：选中组件的详情面板（变体预览 + 迁移操作 + 使用规范）
 *   - 编辑抽屉：点击「编辑全部变体」打开全量 27 变体编辑
 *
 * 视觉层次：
 *   [ 00 ] — 组件注册表 / Component Registry   →  Hero
 *   ─────────────────────────────────────────
 *   [ 01 ] — 主内容区                            →  筛选栏 + 双栏布局
 */

'use client';

import { ComponentRegistryShell } from '@/modules/tools/ui/component-registry-shell';

export default function ComponentRegistryPage() {
  return <ComponentRegistryShell />;
}