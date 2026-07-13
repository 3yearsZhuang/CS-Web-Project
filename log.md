# 项目运行与修复日志

> 2026-07-14 会话记录。本次完成三项工作：项目启动与 `/login` 降级修复、扣子（Coze）残留清理、完整功能验证。

---

## 1. 项目启动与 /login 降级修复

### 问题

`/login` 页面因 Supabase 凭证未配置而完全不可用——仅显示红色"配置加载失败"文字，表单 UI 不渲染。根因链路：

1. 本地无 `.env`，环境变量缺失
2. [`api/supabase-config/route.ts`](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/api/supabase-config/route.ts) 调用 `getSupabaseCredentials()` 抛错，返回 HTTP 500
3. [`supabase-config-inject.tsx`](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/supabase-config-inject.tsx) 收到 500 后设置 `error` 状态
4. [`login/page.tsx`](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/login/page.tsx) 检测到 `configError` 后硬性 `return`，阻止渲染

其余 5 个页面（`/`、`/about`、`/directions`、`/events`、`/join`）不依赖 Supabase，UI 正常。

### 修复

让代码在凭证未配置时优雅降级，而非阻断 UI。修改 3 个文件：

| 文件 | 改动 |
|------|------|
| `api/supabase-config/route.ts` | 凭证缺失时返回 `200 + { configured: false }` 而非 `500`；成功时返回 `{ configured: true, url, anonKey }` |
| `lib/supabase-config-inject.tsx` | 识别 `configured` 字段：`true` 设置 config，`false` 设置 `error = 'not-configured'` |
| `app/login/page.tsx` | 移除硬性 `return`；新增 `configNotice` 提示横幅；提交按钮在 `configError` 时禁用 |

### 验证

- API 返回 `200 {"configured":false}`
- `/login` 完整渲染表单 UI + 琥珀色提示横幅 + 禁用提交按钮
- `pnpm run ts-check` 通过

---

## 2. 扣子（Coze）残留清理

### 背景

项目最初由扣子编程 CLI 创建，代码中残留大量 Coze 平台配置、依赖与环境变量。本次清理使其成为独立通用的 Next.js 项目。

### 清理内容

**删除文件**
- `.coze`（Coze 项目配置）

**移除 SDK 依赖**
- 从 [`package.json`](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/package.json) 移除 `coze-coding-dev-sdk`
- 重写 [`supabase-client.ts`](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/storage/database/supabase-client.ts)：移除 `getReportBuffer` / `createWrappedFetch`、移除 Python `coze_workload_identity` 加载逻辑、`loadEnv()` 简化为仅用 dotenv

**环境变量重命名**

| 旧名称 | 新名称 |
|--------|--------|
| `COZE_SUPABASE_URL` | `SUPABASE_URL` |
| `COZE_SUPABASE_ANON_KEY` | `SUPABASE_ANON_KEY` |
| `COZE_SUPABASE_SERVICE_ROLE_KEY` | `SUPABASE_SERVICE_ROLE_KEY` |

**运行环境变量**
- [`server.ts`](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/server.ts) 与 [`layout.tsx`](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/layout.tsx)：`COZE_PROJECT_ENV` → 标准 `NODE_ENV`

**配置与脚本**
- [`next.config.ts`](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/next.config.ts)：移除 `allowedDevOrigins: ['*.dev.coze.site']`
- 5 个 `scripts/*.sh`：移除 `COZE_WORKSPACE_PATH` 与 `coze check-bins` 逻辑
- [`.gitignore`](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/.gitignore)：移除 `.cozeproj/reduction`、`.coze-logs`

**文档合并**
- `README.md` + `DESIGN.md` + `AGENTS.md` → 单一 [`README.md`](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/README.md)，删除后两者
- 去除"扣子编程 CLI 创建"字样，运行命令统一为 `pnpm run dev/build/start`

---

## 3. 完整功能验证

### 背景

项目未配置任何测试套件（无测试文件、无测试框架依赖、无 `test` 脚本），改用三层等效验证。

### 验证结果

| 验证层 | 命令 | 结果 |
|--------|------|------|
| 静态分析 | `pnpm run validate`（`ts-check` + `lint:build`） | 通过 |
| 生产构建 | `pnpm next build` | 成功，11 个页面全部编译 |
| 运行时 | 6 页面 + API 实际请求 | 全部 HTTP 200 |

**运行时明细**

```
/                     -> HTTP 200 | 43383 bytes
/about                -> HTTP 200 | 72542 bytes
/directions           -> HTTP 200 | 116011 bytes
/events               -> HTTP 200 | 108304 bytes
/join                 -> HTTP 200 | 86610 bytes
/login                -> HTTP 200 | 40969 bytes
/api/supabase-config  -> HTTP 200 | {"configured":false}
```

### 验证中修复的 lint 问题

[`supabase-client.ts`](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/storage/database/supabase-client.ts) 存在 2 个原代码遗留的 lint 错误，已一并修复：

| 问题 | 修复 |
|------|------|
| `require('dotenv').config()` 触发 `no-require-imports` | 改为 `import dotenv from 'dotenv'` + `dotenv.config()` |
| `Record<string, any>` 触发 `no-explicit-any` | 改为 `{ headers?: Record<string, string> }` |

### 结论

通过静态分析、生产编译、运行时请求三层验证，确认移除 `coze-coding-dev-sdk` 后无悬空 import、无编译错误，所有页面正常渲染，降级逻辑正常工作。

---

## 最终环境变量配置

在项目根目录创建 `.env`（已在 `.gitignore` 中忽略）：

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key  # 可选，用于服务端管理操作
```

配置后重启开发服务器，`/login` 页面提示横幅将自动消失，登录/注册功能即可使用。

---

## 4. 文件系统清理与组织

### 背景

在 Coze 残留清理基础上，进一步删除冗余、过时与未引用文件，修复遗留代码问题，并文档化文件组织结构。项目源码结构本身已符合 Next.js App Router 标准约定，不做破坏性目录重构。

### 清理清单

**删除构建产物与缓存**（均在 `.gitignore` 中，可自动重建）

| 路径 | 类型 |
|------|------|
| `.next/` | Next.js 编译输出 |
| `tsconfig.tsbuildinfo` | TypeScript 增量编译缓存 |
| `.DS_Store` | macOS 系统元数据 |

**删除未引用资源**（经全项目 Grep 验证零引用）

| 路径 | 说明 |
|------|------|
| `assets/logo001.png` | 孤立资源，项目实际使用 `public/logo.png` |
| `assets/` 目录 | 删除上述文件后为空 |
| `public/next.svg` | Next.js 模板默认文件 |
| `public/vercel.svg` | Next.js 模板默认文件 |
| `public/window.svg` | Next.js 模板默认文件 |
| `public/globe.svg` | Next.js 模板默认文件 |
| `public/file.svg` | Next.js 模板默认文件 |

### 代码修复

[`storage/database/shared/relations.ts`](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/storage/database/shared/relations.ts) 第 2 行空导入 `import { } from "./schema"` 修复为 `import { healthCheck } from "./schema"`，与 `schema.ts` 导出的 `healthCheck` 表对应。

### 保留项

- **44 个 shadcn/ui 组件**（`src/components/ui/`）：当前业务页面未引用，但作为项目约定的开发基础设施保留
- **Drizzle ORM 文件与依赖**：作为数据库 schema 管理基础设施保留
- **`hooks/use-mobile.ts`**：被 `sidebar.tsx` 引用

### 文件组织结构

项目采用按职责分层的标准 Next.js 结构：

| 层级 | 目录 | 职责 | 命名规范 |
|------|------|------|----------|
| 路由层 | `src/app/` | 页面路由、API、布局 | Next.js 约定 `page.tsx`/`layout.tsx`/`route.ts` |
| 组件层 | `src/components/` | 可复用 React 组件 | 业务组件 PascalCase；UI 组件 kebab-case |
| 工具层 | `src/lib/` | 纯函数工具与配置 | kebab-case |
| Hook 层 | `src/hooks/` | 自定义 React Hooks | `use-*.ts` |
| 数据层 | `src/storage/` | 数据库客户端与 schema | 按数据库实例分子目录 |
| 静态资源 | `public/` | 直接对外提供的文件 | 小写，按用途命名 |
| 运维脚本 | `scripts/` | 构建/启动/校验脚本 | `*.sh`，动词命名 |
