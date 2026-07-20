# Code Wiki — 计算机协会官方主页

> 本文档为「计算机协会官方主页」项目的结构化代码 Wiki，覆盖项目整体架构、主要模块职责、关键类与函数说明、依赖关系与项目运行方式等关键信息。
>
> - 项目名称：`projects`（计算机协会官方主页）
> - 版本：`0.1.0`
> - 技术栈：Next.js 16.1.1 + React 19.2.3 + TypeScript 5 + Tailwind CSS v4 + shadcn/ui (new-york) + Supabase
> - 包管理器：pnpm 9+（强制）

---

## 目录

- [1. 项目概览](#1-项目概览)
- [2. 项目结构总览](#2-项目结构总览)
- [3. 技术栈](#3-技术栈)
- [4. 整体架构](#4-整体架构)
- [5. 主要模块职责](#5-主要模块职责)
- [6. 关键类与函数说明](#6-关键类与函数说明)
- [7. 依赖关系](#7-依赖关系)
- [8. 认证系统流程](#8-认证系统流程)
- [9. 配置文件说明](#9-配置文件说明)
- [10. 项目运行方式](#10-项目运行方式)
- [11. 设计规范与约定](#11-设计规范与约定)

---

## 1. 项目概览

### 1.1 项目定位

「计算机协会官方主页」是大学计算机协会的对外门户站点，采用**深色极简科技美学**与**暖色调配色**（琥珀金 / 翡翠绿 / 珊瑚 / 紫红渐变）。整体气质被定义为"克制的热情"——不张扬、不浮夸，每一处细节都传递专业与温度。

### 1.2 核心能力

| 能力 | 说明 |
|------|------|
| 静态信息展示 | 关于、技术方向、活动、加入流程等页面 |
| 用户认证 | 基于 Supabase Auth 的邮箱登录与注册 |
| 凭证降级 | Supabase 凭证未配置时，前端以降级模式渲染表单 UI |
| 响应式 | 桌面端水平导航 + 移动端全屏抽屉式导航 |
| SEO | `metadata`、`openGraph`、`robots.txt` 自动生成 |

### 1.3 关键约束

- **必须使用 pnpm**（已配置 `preinstall` 校验）
- **服务端 / 客户端组件需严格区分**（`'use client'`）
- **使用 TypeScript 与 `@/` 路径别名**
- **遵循深色暖色调设计规范**，避免高饱和纯色块与廉价蓝紫渐变

---

## 2. 项目结构总览

```
fztbucs-projects/
├── public/
│   └── logo.png                    # 站点 Logo
├── scripts/                        # 构建/运行脚本
│   ├── build.sh                    # 构建（next build + tsup 打包 server）
│   ├── dev.sh                     # 开发启动（端口清理 + tsx watch）
│   ├── start.sh                   # 生产启动（node dist/server.js）
│   ├── prepare.sh                 # 仅安装依赖
│   └── validate.sh                # 调用 pnpm validate
├── src/
│   ├── app/                        # Next.js App Router 路由层
│   ├── components/                 # 业务组件 + shadcn/ui 基础组件
│   ├── hooks/                      # React Hooks
│   ├── lib/                        # 通用工具库（含 Supabase 浏览器客户端）
│   ├── storage/                    # 数据访问层
│   │   └── database/
│   │       ├── shared/
│   │       │   ├── schema.ts       # Drizzle ORM 表结构定义
│   │       │   └── relations.ts    # Drizzle ORM 关系定义
│   │       └── supabase-client.ts  # 服务端 Supabase 客户端
│   └── server.ts                   # 自定义 Next.js HTTP 服务器入口
├── .babelrc                        # Babel 配置（含 react-dev-inspector）
├── .gitignore                      # Git 忽略规则
├── .npmrc                          # pnpm 配置（npmmirror 源）
├── README.md                       # 项目说明文档
├── components.json                 # shadcn/ui 配置
├── eslint.config.mjs               # ESLint 配置
├── log.md                          # 项目运行与修复日志
├── next-env.d.ts                   # Next.js 类型声明
├── next.config.ts                  # Next.js 配置
├── package.json                    # npm/pnpm 依赖与脚本
├── postcss.config.mjs              # PostCSS 配置（Tailwind v4）
├── tsconfig.json                   # TypeScript 配置
└── pnpm-lock.yaml                  # pnpm 锁文件
```

### 2.1 目录约定

| 目录 | 角色 | 说明 |
|------|------|------|
| `src/app/` | 路由层 | App Router 约定式路由，每个文件夹对应一个路由段 |
| `src/components/ui/` | 基础组件 | shadcn/ui (new-york style) 生成的可定制组件 |
| `src/components/` 根目录 | 业务组件 | Navbar、Footer 等业务组件 |
| `src/lib/` | 通用库 | `cn()`、Supabase 浏览器客户端、配置注入 Provider |
| `src/hooks/` | 自定义 Hook | `useIsMobile` 等通用 Hook |
| `src/storage/` | 数据访问层 | 服务端 Supabase 客户端、Drizzle ORM schema |
| `src/server.ts` | 服务入口 | 自定义 HTTP 服务器（替代默认 next start） |
| `scripts/` | 工程脚本 | dev/build/start/prepare/validate |

---

## 3. 技术栈

### 3.1 核心框架

| 类别 | 选型 | 版本 |
|------|------|------|
| React 框架 | Next.js | `16.1.1` |
| UI 库 | React | `19.2.3` |
| 语言 | TypeScript | `^5` |
| 样式 | Tailwind CSS | `^4`（PostCSS 模式） |
| 组件库 | shadcn/ui (new-york) | `latest` |
| 图标 | lucide-react | `^0.468.0` |
| 主题切换 | next-themes | `^0.4.6` |

### 3.2 后端与数据

| 类别 | 选型 | 版本 |
|------|------|------|
| BaaS / Auth | @supabase/supabase-js | `2.95.3` |
| ORM | drizzle-orm | `^0.45.1` |
| ORM CLI | drizzle-kit | `^0.31.8` |
| Schema 校验 | zod | `^4.3.5` |
| Schema ↔ Zod | drizzle-zod | `^0.8.3` |
| PostgreSQL 驱动 | pg | `^8.16.3` |
| 环境变量加载 | dotenv | `^17.2.3` |
| S3 SDK | @aws-sdk/client-s3, @aws-sdk/lib-storage | `^3.958.0` |

### 3.3 表单与交互

| 类别 | 选型 | 版本 |
|------|------|------|
| 表单状态 | react-hook-form | `^7.70.0` |
| 表单校验 resolver | @hookform/resolvers | `^5.2.2` |
| 命令面板 | cmdk | `^1.1.1` |
| 日期选择 | react-day-picker | `^9.13.0` |
| 日期工具 | date-fns | `^4.1.0` |
| 轮播 | embla-carousel-react | `^8.6.0` |
| 抽屉 | vaul | `^1.1.2` |
| 可调面板 | react-resizable-panels | `^4.2.0` |
| 图表 | recharts | `2.15.4` |
| Toast | sonner | `^2.0.7` |
| OTP 输入 | input-otp | `^1.4.2` |

### 3.4 工程与构建

| 类别 | 选型 | 版本 |
|------|------|------|
| 包管理器 | pnpm | `>=9.0.0` |
| Lint | eslint + eslint-config-next | `^9 / 16.1.1` |
| TS Node 执行 | tsx | `^4.19.2` |
| 服务端打包 | tsup | `^8.3.5` |
| Babel 插件 | @react-dev-inspector/babel-plugin | `^2.0.1` |
| Dev 工具 | react-dev-inspector | `^2.0.1` |
| Tailwind 工具 | tailwind-merge, clsx, tw-animate-css | `^2.6.0 / ^2.1.1 / ^1.4.0` |
| 类型变体 | class-variance-authority | `^0.7.1` |

> 完整依赖列表详见 [package.json](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/package.json)。

---

## 4. 整体架构

### 4.1 架构分层

项目采用 **Next.js App Router 单体全栈架构**，自定义 HTTP 服务器作为入口。整体可划分为五层：

```
┌────────────────────────────────────────────────────────────────────┐
│  HTTP 入口层  →  src/server.ts  (custom Node http.Server + Next)  │
└─────────────────────────────┬──────────────────────────────────────┘
                              │
        ┌─────────────────────┴──────────────────────┐
        │  Next.js 运行时（dev = tsx watch, prod = dist/server.js）│
        └─────────────────────┬──────────────────────┘
                              │
   ┌──────────────────────────┴───────────────────────────┐
   │                                                       │
┌──┴─────────────────┐                            ┌────────┴───────────────┐
│  App Router 路由层 │                            │  API Route 层         │
│  src/app/{page}.tsx │                            │  src/app/api/**/route │
│  - /  /about        │                            │  - /api/supabase-config│
│  - /directions      │   请求凭证                  └────────┬───────────────┘
│  - /events  /join    │ ◀──────────────────────────────────┘
│  - /login (client)   │
└──┬───────────────────┘
   │ 渲染时挂载
   │
┌──┴──────────────────────────────────────────────────────────┐
│  组件层  src/components/                                     │
│  ├── Navbar / Footer  (业务组件，全局挂载于 layout)         │
│  └── ui/*  (shadcn/ui 基础组件，48 个)                      │
└──┬──────────────────────────────────────────────────────────┘
   │ 通过 React Context / window 全局变量获取配置
   │
┌──┴──────────────────────────────────────────────────────────┐
│  状态与配置层  src/lib/                                      │
│  ├── supabase-config-inject.tsx  (Provider + useSupabaseConfig) │
│  ├── supabase-browser.ts        (浏览器端 Supabase 单例客户端) │
│  └── utils.ts                    (cn 等工具)                 │
└──────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│  数据访问层  src/storage/database/                           │
│  ├── supabase-client.ts  (服务端 Supabase 客户端 + 凭证管理) │
│  └── shared/             (Drizzle ORM schema + relations)   │
└──────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    外部：Supabase (Auth + Postgres)
```

### 4.2 渲染模式

| 模式 | 适用范围 | 说明 |
|------|---------|------|
| Server Component (默认) | `layout.tsx`、`about/directions/events/join/page.tsx` | 默认 SSR/RSC，零客户端 JS |
| Client Component (`'use client'`) | `page.tsx` (首页鼠标视差)、`login/page.tsx`、`Navbar.tsx`、`supabase-config-inject.tsx`、所有 `ui/*` | 需要 hooks、浏览器 API、事件 |

### 4.3 关键架构决策

1. **自定义 HTTP 服务器**：通过 [src/server.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/server.ts) 替代 `next start`，支持 `PORT` 环境变量指定端口（默认 5000），由 [scripts/dev.sh](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/scripts/dev.sh) 与 [scripts/start.sh](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/scripts/start.sh) 调用。
2. **凭证运行时注入**：Supabase 凭证不在构建时硬编码，而是在运行时通过 `/api/supabase-config` 端点提供给客户端，避免泄露 service role key。
3. **降级模式**：凭证未配置时，所有依赖 Supabase 的功能优雅降级，其余页面不受影响。
4. **单例客户端**：浏览器端 Supabase Client 为单例，首次创建后复用。

---

## 5. 主要模块职责

### 5.1 `src/app/` — App Router 路由层

遵循 Next.js App Router 约定，每个文件夹对应一个路由段。

| 路径 | 路由 | 渲染模式 | 职责 |
|------|------|---------|------|
| [layout.tsx](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/layout.tsx) | 全局 | Server | 根布局：HTML 骨架、SEO metadata、挂载 `Navbar` + `Footer` + `SupabaseConfigProvider`；dev 模式启用 `react-dev-inspector` |
| [page.tsx](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/page.tsx) | `/` | Client | 首页 Hero：渐变光晕背景跟随鼠标视差、招新标签、主标题、CTA 按钮 |
| [about/page.tsx](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/about/page.tsx) | `/about` | Server | 关于我们：社团故事、三大特色（技术驱动 / 开放社区 / 成果导向） |
| [directions/page.tsx](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/directions/page.tsx) | `/directions` | Server | 技术方向：六大方向（Web 开发、算法竞赛、人工智能、系统与安全、开源贡献、创意编程） |
| [events/page.tsx](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/events/page.tsx) | `/events` | Server | 活动：年度活动列表（日期 / 状态 / 详情）+ 往期回顾 |
| [join/page.tsx](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/join/page.tsx) | `/join` | Server | 加入我们：入社条件 + 四步报名流程 + CTA |
| [login/page.tsx](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/login/page.tsx) | `/login` | Client | 登录/注册：基于 Supabase Auth 的邮箱登录注册，支持降级模式 |
| [api/supabase-config/route.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/api/supabase-config/route.ts) | `/api/supabase-config` | Server | API：向客户端返回 Supabase 配置（`configured/url/anonKey`） |
| [robots.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/robots.ts) | `/robots.txt` | Server | SEO robots.txt：允许爬虫访问页面，禁止 `/api/`、`/_next/`、`/static/` |
| [globals.css](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/globals.css) | 全局 | — | 全局样式与主题变量（深色暖色调设计系统） |

### 5.2 `src/components/` — 组件层

#### 5.2.1 业务组件

| 文件 | 职责 |
|------|------|
| [Navbar.tsx](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/components/Navbar.tsx) | 全局导航：固定顶部，滚动 > 40px 切换毛玻璃背景；路由变化自动收起移动端菜单；含桌面端水平链接 + 移动端全屏抽屉式导航 |
| [Footer.tsx](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/components/Footer.tsx) | 全局页脚：Logo、版权、四个导航链接 |

#### 5.2.2 shadcn/ui 基础组件（48 个）

位于 [src/components/ui/](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/components/ui/)，按用途分组：

| 分组 | 组件 |
|------|------|
| 表单输入 | `button` `input` `textarea` `select` `checkbox` `radio-group` `switch` `slider` `toggle` `toggle-group` `label` `field` `form` `input-otp` `input-group` `calendar` |
| 布局容器 | `card` `separator` `tabs` `accordion` `collapsible` `scroll-area` `resizable` `aspect-ratio` `sidebar` `sheet` `drawer` |
| 反馈 | `alert` `alert-dialog` `dialog` `sonner` `progress` `spinner` `skeleton` `empty` |
| 导航 | `dropdown-menu` `navigation-menu` `popover` `tooltip` `hover-card` `menubar` `context-menu` `command` `breadcrumb` `pagination` `tabs` |
| 数据展示 | `table` `avatar` `badge` `chart` `carousel` |
| 其他 | `kbd` `button-group` |

**配置**：`style: "new-york"`，`baseColor: "neutral"`，`cssVariables: true`，`rsc: true`，`iconLibrary: "lucide"`（见 [components.json](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/components.json)）。

### 5.3 `src/lib/` — 通用库

| 文件 | 职责 |
|------|------|
| [utils.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/utils.ts) | `cn()` 工具：合并 Tailwind 类名（clsx + tailwind-merge） |
| [supabase-config-inject.tsx](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/supabase-config-inject.tsx) | 配置注入 Provider：通过 `/api/supabase-config` 获取凭证，写入 `window.__SUPABASE_CONFIG__` 并派发就绪事件 |
| [supabase-browser.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/supabase-browser.ts) | 浏览器端 Supabase 客户端单例，提供三种获取方式（同步 / 重试 / 异步等待） |

### 5.4 `src/hooks/` — 自定义 Hook

| 文件 | 职责 |
|------|------|
| [use-mobile.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/hooks/use-mobile.ts) | `useIsMobile()`：通过 `matchMedia` 监听 768px 断点，SSR 安全（初始 `false`） |

### 5.5 `src/storage/database/` — 数据访问层

| 文件 | 职责 |
|------|------|
| [supabase-client.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/storage/database/supabase-client.ts) | 服务端 Supabase 客户端与凭证管理：dotenv 加载、用户身份 / service role 双模式客户端创建 |
| [shared/schema.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/storage/database/shared/schema.ts) | Drizzle ORM 表结构定义（当前仅 `health_check` 表） |
| [shared/relations.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/storage/database/shared/relations.ts) | Drizzle ORM 关系定义（当前无跨表关系） |

### 5.6 `src/server.ts` — 自定义 HTTP 服务器

替代 `next start`，提供以下能力：
- 通过 `PORT` 环境变量指定端口（默认 5000）
- 通过 `HOSTNAME` 指定主机（默认 localhost）
- dev 模式由 `tsx watch` 热更新
- 生产模式由 `tsup` 打包为 `dist/server.js`

### 5.7 `scripts/` — 工程脚本

| 脚本 | 命令 | 职责 |
|------|------|------|
| [dev.sh](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/scripts/dev.sh) | `pnpm dev` | 端口清理（5000 默认）+ `tsx watch src/server.ts` |
| [build.sh](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/scripts/build.sh) | `pnpm build` | `pnpm install` + `next build` + `tsup` 打包 `server.ts` |
| [start.sh](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/scripts/start.sh) | `pnpm start` | `node dist/server.js` 启动生产服务 |
| [prepare.sh](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/scripts/prepare.sh) | — | 仅安装依赖 |
| [validate.sh](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/scripts/validate.sh) | — | 调用 `pnpm validate` |

---

## 6. 关键类与函数说明

### 6.1 配置注入（`src/lib/supabase-config-inject.tsx`）

#### `SupabaseConfigProvider`

```tsx
function SupabaseConfigProvider({ children }: SupabaseConfigProviderProps)
```

- **职责**：在客户端通过 `fetch('/api/supabase-config')` 获取 Supabase 凭证，写入 `window.__SUPABASE_CONFIG__` 并派发 `supabase-config-ready` 事件。
- **状态**：`config` / `isLoading` / `error`（取值 `'not-configured'` 或错误信息字符串）。
- **挂载位置**：根布局 [layout.tsx](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/layout.tsx) 中包裹整个应用。

#### `useSupabaseConfig()`

```tsx
function useSupabaseConfig(): SupabaseConfigContextType
```

- **返回**：`{ config, isLoading, error }`
- **用途**：组件中读取 Supabase 配置状态。

#### `SUPABASE_CONFIG_READY_EVENT`

- **值**：`'supabase-config-ready'`
- **用途**：供 `waitForConfig` 等非 React 代码监听。

### 6.2 浏览器端 Supabase 客户端（`src/lib/supabase-browser.ts`）

#### `getSupabaseBrowserClient()` — 同步获取

```ts
function getSupabaseBrowserClient(): SupabaseClient
```

- **职责**：从 `window.__SUPABASE_CONFIG__` 读取配置创建 Supabase 客户端单例。
- **配置**：`autoRefreshToken: true`、`persistSession: true`、`db.timeout: 60000`。
- **抛错**：配置未就绪时抛 `Error`。

#### `getSupabaseBrowserClientWithRetry(maxRetries?, retryInterval?)` — 重试获取

```ts
async function getSupabaseBrowserClientWithRetry(
  maxRetries = 5,
  retryInterval = 1000
): Promise<SupabaseClient>
```

- **职责**：固定间隔轮询重试，适用于不方便 `await` 的场景。
- **默认**：最多 5 次，每次间隔 1000ms。

#### `getSupabaseBrowserClientAsync()` — 异步等待获取

```ts
async function getSupabaseBrowserClientAsync(): Promise<SupabaseClient>
```

- **职责**：通过 `waitForConfig()` 监听事件，事件驱动比轮询更高效。

#### `waitForConfig(maxWait?)`

```ts
function waitForConfig(maxWait = 5000): Promise<boolean>
```

- **职责**：监听 `supabase-config-ready` 事件，超时后回退到检查 `window.__SUPABASE_CONFIG__`。

#### `isConfigReady()`

```ts
function isConfigReady(): boolean
```

- **职责**：同步检查 `window.__SUPABASE_CONFIG__` 是否已写入。

### 6.3 服务端 Supabase 客户端（`src/storage/database/supabase-client.ts`）

#### `loadEnv()`

```ts
function loadEnv(): void
```

- **职责**：首次调用时通过 `dotenv.config()` 加载 `.env`。若 `process.env.SUPABASE_URL` 与 `SUPABASE_ANON_KEY` 已存在则跳过。

#### `getSupabaseCredentials()`

```ts
function getSupabaseCredentials(): SupabaseCredentials  // { url, anonKey }
```

- **职责**：返回 Supabase URL + anonKey。
- **抛错**：`SUPABASE_URL` 或 `SUPABASE_ANON_KEY` 未设置时抛 `Error`。

#### `getSupabaseServiceRoleKey()`

```ts
function getSupabaseServiceRoleKey(): string | undefined
```

- **职责**：返回 service role key（未配置时 `undefined`）。

#### `getSupabaseClient(token?)`

```ts
function getSupabaseClient(token?: string): SupabaseClient
```

- **职责**：创建服务端 Supabase 客户端。
- **密钥策略**：
  - 传 `token`：使用 `anonKey` + `Authorization: Bearer ${token}` header，**受 RLS 约束**。
  - 未传 `token`：优先使用 `service role key`（**绕过 RLS**），回退到 `anonKey`。
- **配置**：`autoRefreshToken: false`、`persistSession: false`、`db.timeout: 60000`。

### 6.4 数据库 Schema（`src/storage/database/shared/schema.ts`）

#### `healthCheck` 表

```ts
export const healthCheck = pgTable("health_check", {
  id: serial().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});
```

- **用途**：仅用于验证数据库连接可用性，无业务数据。

### 6.5 API 路由（`src/app/api/supabase-config/route.ts`）

#### `GET /api/supabase-config`

```ts
export async function GET(): Promise<NextResponse>
```

- **返回**：
  - 凭证已配置：`{ configured: true, url, anonKey }`
  - 凭证未配置或加载失败：`{ configured: false }`（HTTP 200，不阻断前端 UI）

### 6.6 工具函数

#### `cn(...inputs)` — `src/lib/utils.ts`

```ts
function cn(...inputs: ClassValue[]): string
```

- **职责**：合并 Tailwind CSS 类名（clsx 展平 + tailwind-merge 去重）。
- **示例**：`cn('px-2', 'px-4')` → `'px-4'`

#### `useIsMobile()` — `src/hooks/use-mobile.ts`

```ts
function useIsMobile(): boolean
```

- **职责**：通过 `matchMedia` 监听 768px 断点。
- **SSR 安全**：初始 `false`，effect 执行后返回真实值。

### 6.7 根布局 `RootLayout`（`src/app/layout.tsx`）

```tsx
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>)
```

- **结构**：`html[lang=zh_CN].dark[data-scroll-behavior=smooth] > body > [Inspector(仅 dev)] > SupabaseConfigProvider > Navbar + children + Footer`
- **metadata**：默认标题 `计算机协会 | 探索技术的无限可能`，含 `openGraph`、`keywords`、`robots`。

### 6.8 登录页 `LoginPage`（`src/app/login/page.tsx`）

```tsx
export default function LoginPage()
```

- **状态**：`isLogin`、`email`、`password`、`confirmPassword`、`showPassword`、`showConfirmPassword`、`loading`、`error`。
- **核心方法**：`handleSubmit(e)` — 根据 `isLogin` 执行登录或注册。
  - 登录：`signInWithPassword` → 成功跳转 `/`
  - 注册：校验密码一致性与长度（≥6） → `signUp` → 有 session 直接跳转，无 session 尝试自动登录

### 6.9 导航 `Navbar`（`src/components/Navbar.tsx`）

```tsx
export function Navbar()
```

- **状态**：`scrolled`、`mobileOpen`。
- **副作用**：滚动监听（>40px 切换毛玻璃）、路由变化自动收起菜单。
- **链接**：关于 / 方向 / 活动 / 加入 + 「立即加入」CTA。

---

## 7. 依赖关系

### 7.1 模块间依赖图

```
src/app/layout.tsx
  ├─ src/components/Navbar.tsx
  ├─ src/components/Footer.tsx
  └─ src/lib/supabase-config-inject.tsx  ← Provider
        └─ fetch /api/supabase-config
              └─ src/storage/database/supabase-client.ts  ← getSupabaseCredentials
                    └─ dotenv (.env)

src/app/page.tsx (首页, Client)
  └─ 仅依赖 React / Next.js (Link, Image)

src/app/login/page.tsx (Client)
  ├─ src/lib/supabase-config-inject.tsx  ← useSupabaseConfig
  └─ src/lib/supabase-browser.ts         ← getSupabaseBrowserClientWithRetry
        └─ window.__SUPABASE_CONFIG__  (由 Provider 写入)

src/app/{about,directions,events,join}/page.tsx
  └─ 纯静态内容，无外部依赖

src/components/ui/*  (shadcn/ui)
  ├─ @radix-ui/react-*  (底层 Primitives)
  ├─ class-variance-authority  (cva 变体)
  ├─ clsx + tailwind-merge      (经 @/lib/utils.cn)
  └─ lucide-react              (图标)

src/components/ui/sidebar.tsx
  └─ src/hooks/use-mobile.ts  ← useIsMobile

src/storage/database/shared/relations.ts
  └─ src/storage/database/shared/schema.ts  ← healthCheck
```

### 7.2 外部服务依赖

| 服务 | 用途 | 配置 |
|------|------|------|
| Supabase Auth | 用户登录注册（邮箱+密码） | `SUPABASE_URL` + `SUPABASE_ANON_KEY` |
| Supabase Postgres | 业务数据库（当前仅 health_check） | 同上，可选 `SUPABASE_SERVICE_ROLE_KEY` 用于特权操作 |

### 7.3 关键配置依赖

| 来源 | 注入方 | 消费方 |
|------|--------|--------|
| `.env` 文件 | `dotenv.config()`（服务端） | `getSupabaseCredentials()` → API 路由 |
| API 路由响应 | `SupabaseConfigProvider`（fetch） | `window.__SUPABASE_CONFIG__` |
| `window.__SUPABASE_CONFIG__` | `Provider` 写入 | `getSupabaseBrowserClient()` |

### 7.4 ESLint 关键规则

来自 [eslint.config.mjs](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/eslint.config.mjs)：

- `import/no-cycle: error`（禁止循环依赖，忽略外部包）
- `react-hooks/set-state-in-effect: off`
- 禁止使用 `<head>` 标签（强制用 `metadata`）
- `next.config.ts` 中禁止硬编码绝对路径

---

## 8. 认证系统流程

### 8.1 凭证传递链路

```
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│  .env 文件       │     │  服务端          │     │  客户端          │
│  (SUPABASE_URL)  │ ──> │  supabase-client │ ──> │  /api/supabase-  │
│  (SUPABASE_      │     │  getSupabase-    │     │  config 路由     │
│   ANON_KEY)      │     │  Credentials()   │     │  返回 anonKey    │
└──────────────────┘     └──────────────────┘     └────────┬─────────┘
                                                           │
                                  ┌────────────────────────┘
                                  ▼
                  ┌──────────────────────────────────────┐
                  │  SupabaseConfigProvider (客户端)     │
                  │  fetch('/api/supabase-config')        │
                  │  写入 window.__SUPABASE_CONFIG__     │
                  │  派发 supabase-config-ready 事件     │
                  └────────────────┬──────────────────────┘
                                   │
                                   ▼
                  ┌──────────────────────────────────────┐
                  │  supabase-browser.ts                 │
                  │  getSupabaseBrowserClient() 单例     │
                  │  autoRefreshToken + persistSession  │
                  └──────────────────────────────────────┘
```

### 8.2 登录流程

```
用户输入邮箱密码 → handleSubmit
  │
  ├─ isLogin=true
  │    └─ signInWithPassword({ email, password })
  │         ├─ 成功 + session → router.push('/')
  │         └─ 失败 → setError('邮箱或密码错误')
  │
  └─ isLogin=false
       ├─ 校验 password === confirmPassword
       ├─ 校验 password.length >= 6
       └─ signUp({ email, password })
            ├─ 返回 session → router.push('/')
            ├─ 无 session → 尝试 signInWithPassword
            │    ├─ 成功 → router.push('/')
            │    └─ 失败 → 切换到登录模式 + setError('注册成功，请登录')
            └─ error.message 含 'already registered' → setError('该邮箱已被注册')
```

### 8.3 降级模式触发条件

- `.env` 未配置 `SUPABASE_URL` 或 `SUPABASE_ANON_KEY`
- `/api/supabase-config` 返回 `{ configured: false }`
- `SupabaseConfigProvider` 设置 `error = 'not-configured'`
- `/login` 页面渲染表单 UI + 琥珀色提示横幅，禁用提交按钮
- 其余 5 个页面不受影响

---

## 9. 配置文件说明

### 9.1 [package.json](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/package.json)

| 字段 | 值 / 说明 |
|------|----------|
| `name` | `projects` |
| `version` | `0.1.0` |
| `private` | `true` |
| `packageManager` | `pnpm@9.0.0` |
| `engines.pnpm` | `>=9.0.0` |
| `preinstall` | `npx only-allow pnpm`（强制 pnpm） |

**Scripts**：

| 脚本 | 等价命令 |
|------|---------|
| `dev` | `bash ./scripts/dev.sh` |
| `build` | `bash ./scripts/build.sh` |
| `start` | `bash ./scripts/start.sh` |
| `lint` | `eslint` |
| `lint:build` | `eslint . --quiet` |
| `ts-check` | `tsc -p tsconfig.json` |
| `validate` | `pnpm run --parallel '/^(ts-check\|lint:build)$/'` |

### 9.2 [tsconfig.json](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/tsconfig.json)

| 字段 | 值 |
|------|----|
| `target` | `ES2017` |
| `module` / `moduleResolution` | `esnext` / `bundler` |
| `strict` | `true` |
| `jsx` | `react-jsx` |
| `isolatedModules` | `true` |
| `incremental` | `true` |
| `paths.@/*` | `./src/*` |
| `exclude` | `node_modules`, `dist` |

### 9.3 [next.config.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/next.config.ts)

仅配置 `images.remotePatterns`：允许任意 HTTPS 主机的图片（`protocol: 'https', hostname: '*', pathname: '/**'`）。

### 9.4 [components.json](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/components.json)（shadcn/ui）

| 字段 | 值 |
|------|----|
| `style` | `new-york` |
| `rsc` | `true`（支持 React Server Components） |
| `tsx` | `true` |
| `tailwind.css` | `src/app/globals.css` |
| `tailwind.baseColor` | `neutral` |
| `tailwind.cssVariables` | `true` |
| `aliases` | `@/components`, `@/lib/utils`, `@/components/ui`, `@/lib`, `@/hooks` |
| `iconLibrary` | `lucide` |

### 9.5 [postcss.config.mjs](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/postcss.config.mjs)

仅启用 `@tailwindcss/postcss` 插件（Tailwind CSS v4 模式）。

### 9.6 [.babelrc](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/.babelrc)

- `next/babel` preset + `preset-react.development: true`
- 插件：`@react-dev-inspector/babel-plugin`（开发环境 Inspector）

### 9.7 [eslint.config.mjs](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/eslint.config.mjs)

- 基于 `eslint-config-next/core-web-vitals` + `/typescript`
- 全局忽略：`.next/**`、`out/**`、`build/**`、`next-env.d.ts`、`server.js`、`dist/**`、`scripts/**/*.js`

### 9.8 [.npmrc](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/.npmrc)

- `registry=https://registry.npmmirror.com`（国内镜像加速）
- `auto-install-peers=true`、`prefer-frozen-lockfile=true`
- `network-concurrency=16`、`fetch-timeout=60000`

### 9.9 环境变量（`.env`，已 gitignore）

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key  # 可选，用于服务端管理操作
```

### 9.10 运行时环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `PORT` | `5000` | HTTP 服务监听端口 |
| `HOSTNAME` | `localhost` | HTTP 服务监听主机 |
| `NODE_ENV` | — | `production` 触发生产模式 |
| `DEPLOY_RUN_PORT` | `5000` | 部署时覆盖 `PORT`（脚本支持） |

---

## 10. 项目运行方式

### 10.1 环境要求

- Node.js 20+
- pnpm 9+

### 10.2 快速开始

```bash
pnpm install          # 安装依赖（强制 pnpm）
pnpm run dev          # 启动开发服务器（默认 http://localhost:5000）
pnpm run build        # 构建生产版本
pnpm run start        # 启动生产服务器
pnpm run validate     # 类型检查 + ESLint（并行）
```

### 10.3 开发模式

```bash
pnpm run dev
```

执行 [scripts/dev.sh](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/scripts/dev.sh)：

1. 默认端口 5000（可通过 `DEPLOY_RUN_PORT` 或 `PORT` 覆盖）
2. `kill_port_if_listening` 清理占用进程（SIGKILL）
3. `PORT=${DEPLOY_RUN_PORT} pnpm tsx watch src/server.ts` 启动开发服务（热更新）

> **macOS 注意**：端口 5000 被 AirPlay 接收器占用时，使用 `PORT=5100 pnpm run dev`。

### 10.4 构建流程

```bash
pnpm run build
```

执行 [scripts/build.sh](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/scripts/build.sh)：

1. `pnpm install --prefer-frozen-lockfile --prefer-offline`
2. `pnpm next build`（Next.js 构建，输出到 `.next/`）
3. `pnpm tsup src/server.ts --format cjs --platform node --target node20 --outDir dist --no-splitting --no-minify`（打包自定义 server 到 `dist/server.js`）

### 10.5 生产启动

```bash
pnpm run start
```

执行 [scripts/start.sh](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/scripts/start.sh)：

- `PORT=${DEPLOY_RUN_PORT} node dist/server.js`

### 10.6 验证

```bash
pnpm run validate
```

并行执行：
- `tsc -p tsconfig.json`（类型检查）
- `eslint . --quiet`（代码检查）

### 10.7 访问路由

| 路由 | 说明 |
|------|------|
| `/` | 首页 — Hero + CTA |
| `/about` | 关于我们 |
| `/directions` | 技术方向 |
| `/events` | 活动 |
| `/join` | 加入我们 |
| `/login` | 登录/注册 |
| `/api/supabase-config` | Supabase 配置 API |
| `/robots.txt` | SEO robots 规则 |

---

## 11. 设计规范与约定

### 11.1 设计系统（深色暖色调）

定义在 [src/app/globals.css](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/globals.css)。

#### 配色方案

| 用途 | 色值 |
|------|------|
| 背景主色 | `#0f0f13`（暖调深灰） |
| 背景次色 | `#1a1a1f`（区块区分） |
| 主强调色 | `#d4a574`（琥珀金，`--primary`） |
| 辅助强调色 | `#5bc9c5`（翡翠绿，`--chart-2`） |
| 珊瑚 | `#e88565`（`--chart-3`） |
| 紫红 | `#c77dba`（`--chart-4`） |
| 文字主色 | `#f0f0f0`（柔白） |
| 文字次色 | `#a0a0a8`（中灰） |
| 边框色 | `rgba(255, 255, 255, 0.08)` |
| 渐变点缀 | `linear-gradient(135deg, #d4a574, #e88565, #c77dba)` |

#### 字体

| 用途 | 字体 |
|------|------|
| Sans | `'Inter', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, ...` |
| Mono | `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, ...` |
| Serif | `'Noto Serif SC', 'Songti SC', 'SimSun', ui-serif, Georgia, ...` |

#### 自定义工具类

| 类名 | 作用 |
|------|------|
| `.gradient-text` | 琥珀→珊瑚→紫红渐变文字 |
| `.gradient-text-alt` | 翡翠绿→蓝灰渐变文字 |
| `.glow-blob` | 模糊光晕（`blur(140px)` + `opacity: 0.12`） |
| `.noise-overlay` | SVG 噪点纹理覆盖层（`opacity: 0.015`） |
| `.card-hover` | 卡片 hover：上浮 6px + 琥珀色边框 + 微发光 |
| `.btn-glow` | 按钮 hover：高光横扫动画 |
| `.tag-badge` | 等宽字体的标签徽章 |
| `.section-divider` | 多色横向分割线 |
| `.animate-fade-up` | 上滑淡入（`cubic-bezier(0.16, 1, 0.3, 1)`，0.9s） |
| `.animate-fade-in` | 淡入（1s） |
| `.animate-delay-{100..700}` | 动画延迟 |

### 11.2 开发约定

#### 组件开发

- **优先使用** `src/components/ui/` 下的 shadcn/ui 组件，而非从零开发
- 业务组件放在 `src/components/` 根目录
- 所有 UI 组件使用 TypeScript 定义 Props

#### 路由开发

- 页面：在 `src/app/` 下创建文件夹与 `page.tsx`
- 动态路由：`src/app/posts/[id]/page.tsx`
- API 路由：`src/app/api/users/route.ts`

#### 样式开发

- 使用 Tailwind CSS v4，主题变量在 `globals.css`
- 通过 `cn()` 合并类名

#### 表单开发

- 推荐 `react-hook-form` + `zod` + `@hookform/resolvers/zod`

#### 关键约定

1. 必须使用 pnpm
2. 优先用 shadcn/ui 组件
3. 正确区分服务端 / 客户端组件（`'use client'`）
4. 使用 TypeScript 与 `@/` 路径别名
5. 遵循设计规范，保持深色暖色调一致性

### 11.3 设计禁忌

- 不用高饱和纯色块、廉价蓝紫渐变（避免 AI 感）
- 不用厚重阴影，改用微妙发光 / 边框
- 不用过大圆角（保持 8-16px）、花哨背景图案
- 不堆砌图标，保持克制

---

## 附录：参考资源

- [Next.js 文档](https://nextjs.org/docs)
- [shadcn/ui 文档](https://ui.shadcn.com)
- [Tailwind CSS 文档](https://tailwindcss.com/docs)
- [React Hook Form](https://react-hook-form.com)
- [Supabase 文档](https://supabase.com/docs)
- [Drizzle ORM](https://orm.drizzle.team)
- 项目运行与修复日志：[log.md](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/log.md)
- 项目说明文档：[README.md](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/README.md)
