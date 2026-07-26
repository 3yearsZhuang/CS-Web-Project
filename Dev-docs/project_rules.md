# 项目规则

## 禁止事项

### 1. 禁止引入 react-dev-inspector

- **原因**: react-dev-inspector 是 Webpack/Vite 时代的工具，与 Next.js 16 + Turbopack 不兼容。其 Inspector 组件会遍历整个 DOM 注入 data 属性，严重拖慢开发模式下的页面渲染（render 从毫秒级飙升到 16-24 秒）。
- **替代方案**: Next.js 本身已内置 React DevTools 集成，通过浏览器 React DevTools 扩展即可实现组件定位和调试。
- **注意**: 不仅要移除组件引用，还要从 package.json 中移除 `react-dev-inspector` 和 `@react-dev-inspector/babel-plugin` 依赖。

### 2. 禁止引入 Vite 相关依赖

- **原因**: 本项目使用 Next.js + Turbopack 作为构建工具，不兼容 Vite。引入任何 `@vite/client`、`vite`、`vite-plugin-*` 等包会导致浏览器请求 `/@vite/client` 并返回 404，污染控制台日志。
- **例外**: `vitest` 可以保留（仅用于测试，与 Next.js 构建隔离），但不要在页面或组件中 import vitest 的任何内容。

## 设计规范

所有前端开发必须严格遵守 `Dev-docs/design-spec.md`（编辑式技术极简 & 悬浮胶囊导航设计规范）。新增页面、组件、视觉交互等均需对照设计规范 Checklist 逐项检查。

## 文档维护

完成代码修改后，必须同步更新以下文档：

- `Dev-docs/iteration-roadmap.md` — 将已完成的功能/安全/架构项标注为 `✅`，记录完成日期
- `Dev-docs/design-spec.md` — 如新增页面/组件，更新对应 Tab 配置表和参考文件清单
- `Dev-docs/project_rules.md` — 如发现新的应禁止事项或工程约定，及时补充

## 编译检查

修改代码后必须运行类型检查：
```bash
pnpm run ts-check
```

## 启动项目

```bash
# 开发模式（端口 5100）
pnpm run dev

# 如果遇到端口占用或锁文件问题
lsof -i :5100 -t | xargs kill -9
rm -f .next/dev/lock
pnpm run dev
```