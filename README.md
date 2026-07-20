# 计算机协会官方主页

> 一个采用编辑式技术极简美学的校园技术社区官网，融合明日方舟工业终端质感与粒子莫比乌斯环标志性视觉元素。

## 目录

- [快速开始](#快速开始)
- [项目结构](#项目结构)
- [页面结构](#页面结构)
- [认证系统](#认证系统)
- [视觉设计](#视觉设计)
- [动画系统](#动画系统)
- [开发规范](#开发规范)
- [常用命令](#常用命令)

## 快速开始

**环境要求**：Node.js 20+、pnpm 9+

```bash
pnpm install          # 安装依赖
pnpm dev              # 启动开发服务器（默认 http://localhost:5000）
pnpm build            # 构建生产版本
pnpm start            # 启动生产服务器
pnpm validate         # TypeScript 类型检查 + ESLint（并行）
pnpm test             # 运行 vitest 单元测试
```

> macOS AirPlay 可能占用端口 5000，此时请使用 `DEPLOY_RUN_PORT=5100 pnpm dev`。

## 项目结构

```
fztbucs-projects/
├── scripts/                # 跨平台 Node.js 启动脚本 (.mjs)
│   ├── dev.mjs             # 开发服务器（端口清理 + tsx watch）
│   ├── start.mjs           # 生产服务器
│   ├── build.mjs           # 构建（install + next build + tsup）
│   └── prepare.mjs         # 仅安装依赖
├── src/
│   ├── app/                # Next.js App Router 路由
│   │   ├── layout.tsx      # 根布局（ThemeProvider + Navbar + Footer）
│   │   ├── template.tsx    # 路由级 template（PageTransition 包裹）
│   │   ├── page.tsx        # 首页（极简单屏 Hero）
│   │   ├── globals.css     # 全局样式与双主题 CSS 变量
│   │   ├── {about,directions,events,join,login}/page.tsx
│   │   └── api/auth/       # 认证 API 路由（register/login/logout/me）
│   ├── components/
│   │   ├── Navbar.tsx      # 顶部导航（含主题切换 + 移动端抽屉）
│   │   ├── Footer.tsx      # 全局页脚
│   │   ├── MobiusRing.tsx  # 粒子莫比乌斯环（Canvas 2D 渲染）
│   │   ├── page-transition.tsx  # 路由级切换动画（明日方舟风格）
│   │   ├── motion-primitives.tsx # 通用动画原语（StaggerContainer 等）
│   │   ├── theme-provider.tsx    # next-themes 主题 Provider
│   │   ├── theme-toggle.tsx     # 深/浅色切换按钮
│   │   └── ui/             # shadcn/ui 基础组件（new-york 风格）
│   ├── lib/
│   │   ├── utils.ts        # cn() 等工具
│   │   ├── auth-constants.ts # 认证 cookie 名/邮箱正则等共享常量
│   │   └── utils.test.ts   # vitest 单元测试
│   ├── hooks/
│   │   └── use-mobile.ts   # 移动端检测 Hook
│   └── server/
│       ├── db.ts           # SQLite 单例 + schema 自动初始化
│       ├── auth.ts         # 认证服务（scryptSync 密码哈希 + session）
│       └── server.ts       # 自定义 Next.js HTTP 服务器入口
├── public/
│   └── logo.png            # 站点 Logo（同时作为 favicon）
├── data/                   # SQLite 数据库目录（git ignored）
│   └── app.db              # 用户与 sessions 表（首次启动自动创建）
├── .env.example            # 环境变量模板
└── package.json
```

## 页面结构

| 路由            | 说明                                  |
| --------------- | ------------------------------------- |
| `/`             | 首页 — 极简单屏 Hero（标题 + 副文案 + CTA） |
| `/about`        | 关于我们 — 社团故事、理念与特色            |
| `/directions`   | 技术方向 — 六大技术方向详情               |
| `/events`       | 活动 — 年度活动与往期精彩                |
| `/join`         | 加入我们 — 入社条件、流程与报名           |
| `/login`        | 登录/注册 — 邮箱登录 + 注册（SQLite Auth） |

## 认证系统

使用 SQLite + 自实现认证作为过渡方案，无需外部服务即可独立运行。

### 技术栈

- **数据库**：[better-sqlite3](https://github.com/WiseLibs/better-sqlite3) — 同步、高性能、纯 Node.js
- **密码哈希**：`crypto.scryptSync` + 16 字节随机 salt（Node 内置，无额外依赖）
- **会话管理**：服务端 sessions 表 + `auth_session` httpOnly cookie（7 天 TTL）
- **ID 生成**：`crypto.randomUUID()`

### API 端点

| 方法   | 路径                  | 说明                              |
| ------ | --------------------- | --------------------------------- |
| POST   | `/api/auth/register`  | 注册：创建用户 + 自动登录 + cookie  |
| POST   | `/api/auth/login`     | 登录：验证凭据 + cookie            |
| POST   | `/api/auth/logout`    | 登出：删除 session + 清除 cookie  |
| GET    | `/api/auth/me`        | 获取当前登录用户（401 未登录）     |

### 数据库表结构

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### 环境变量

在项目根目录创建 `.env` 文件（已在 `.gitignore` 中忽略）。所有变量均为可选，留空使用默认值：

```bash
# SQLite 数据库文件路径（可选，默认 data/app.db）
SQLITE_DB_PATH=data/app.db

# Session 密钥（用于签名 cookie，建议生产环境设置随机长字符串）
AUTH_SESSION_SECRET=

# 站点 URL（用于 metadata base URL）
NEXT_PUBLIC_SITE_URL=http://localhost:5100
```

数据库文件 `data/app.db` 会在首次启动时自动创建，schema 自动初始化。无需手动运行 migration。

### 安全设计

- 密码使用 `scryptSync` 哈希，参数：N=16384, r=8, p=1, keyLen=64
- 密码验证使用 `crypto.timingSafeEqual` 防止时序攻击
- cookie 设置 `httpOnly: true`（防 XSS）、`sameSite: 'lax'`（防 CSRF）、`path: '/'`、`maxAge: 7天`
- 错误提示泛化（"邮箱或密码错误"），不区分用户存在与否以防枚举攻击

## 视觉设计

### 设计理念

**编辑式技术极简（Editorial Tech Minimalism）** — 融合 DeepSeek 深邃感、Trae.cn 数字章节标记、明日方舟 ak.hypergryph.com 工业终端质感。

- **极简沉浸**：单屏 Hero 完成视觉表达，无冗余 Section
- **工业感**：12 栏栅格 + 数字章节标记 `[00]` + 工业双斜杠 `//` 分隔
- **影院级动效**：scale-blur-focus 焦点拉近 + 交错揭示 + 横向擦除
- **粒子莫比乌斯环**：logo 粉蓝渐变色调的标志性视觉元素，鼠标靠近自动散开

### 双主题

通过 `next-themes` + CSS 变量实现，localStorage 持久化：

| 主题 | 背景       | 文字      | 强调色           | 适用场景          |
| ---- | ---------- | --------- | ---------------- | ----------------- |
| 浅色 | 象牙白 `#fafaf7` | 深褐 `#1a1814` | 琥珀金 `#b8865a` | 编辑式纸质感      |
| 深色 | 纯黑 `#000000`   | 暖白 `#f5f5f4` | 琥珀金 `#d4a574` | 深邃技术感（默认） |

### 字体

| 用途     | 字体                     | 备注                          |
| -------- | ------------------------ | ----------------------------- |
| 英文展示 | Fraunces (variable serif) | 变体衬线，字重 300-900         |
| 中文展示 | Noto Serif SC            | 与 Fraunces 视觉对齐          |
| 英文正文 | Manrope                  | 几何人文 sans，比 Inter 有性格 |
| 中文正文 | PingFang SC / Noto Sans SC | 跨平台 fallback                |
| 等宽     | JetBrains Mono           | 元数据、代码、状态标记         |

### 明日方舟风格工具类（globals.css）

- `.ark-divider` — 工业双斜杠 `//` 分隔标签
- `.ark-corner-bracket` — 标题角标 `[ ]` 装饰
- `.ark-scanline` — 极淡水平扫描线纹理叠加
- `.ark-status-dot` — 呼吸脉冲圆点（活动状态标记）
- `.ark-cinematic-reveal` — 影院级 scale+blur+opacity 揭示
- `.ark-wipe-in` — 横向擦除揭示
- `.ark-link` — 工业感反向擦除下划线 hover

## 动画系统

基于 [motion](https://motion.dev/)（原 framer-motion）实现。

### 路由级切换动画

- **template.tsx** 包裹整个路由树
- **page-transition.tsx** 实现：
  - 黑色遮罩层（`var(--background)` 色）从底部向上 `clip-path` 擦除（0.8s 慢出）
  - 内容层进入：opacity + y + scale + blur（0.7s）
  - 内容层退出：opacity + y + blur（0.25s 快速消失）
- 缓动：`cubic-bezier(0.16, 1, 0.3, 1)` — 工业感慢出

### 通用动画原语（motion-primitives.tsx）

- `<StaggerContainer>` — 交错容器（stagger 0.08s, delay 0.1s）
- `<RevealItem>` — 通用揭示项（opacity + y + blur）
- `<RevealTitle>` — 大标题专用（scale + blur 焦点拉近）
- `<WipeLine>` — 横向擦除线（scaleX 0→1）

### 面包屑交错动画（ui/breadcrumb.tsx）

- BreadcrumbList 作为容器，子项 stagger 0.05s
- BreadcrumbItem 入场：opacity + y + blur
- BreadcrumbSeparator 入场：rotate -90deg → 0 + scale 0.5 → 1

### 粒子莫比乌斯环（MobiusRing.tsx）

- Canvas 2D 渲染 3D 粒子（莫比乌斯环参数方程 + 透视投影）
- 静态显示，鼠标靠近自动散开（弹簧回弹 lerp 0.12）
- 设备差异化尺寸：<sm 280px、sm-md 480px、md-lg 600px、≥lg 700px
- 支持 `prefers-reduced-motion`

## 开发规范

### 组件开发

优先使用 `src/components/ui/` 下的 shadcn/ui 组件：

```tsx
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
```

### 路由开发

在 `src/app/` 下创建文件夹即添加路由：`src/app/about/page.tsx` → `/about`；动态路由 `src/app/posts/[id]/page.tsx`；API 路由 `src/app/api/users/route.ts`。

### 服务端 / 客户端边界

- 客户端组件：`'use client';` 顶部声明（使用 hooks、浏览器 API、motion 等）
- 服务端组件：默认（数据库访问、敏感操作）

代码逻辑按 client/server 边界分离，**不进行物理前后端目录拆分**（遵循 Next.js App Router 约定）。

### 样式开发

使用 Tailwind CSS v4，主题变量在 `src/app/globals.css`：

```tsx
import { cn } from '@/lib/utils';
<div className={cn('base', condition && 'extra', className)} />
```

### 关键约定

1. **必须使用 pnpm**（已配置 `preinstall` 校验）
2. **优先用 shadcn/ui 组件**，避免从零开发
3. **正确区分服务端 / 客户端组件**
4. **使用 TypeScript 与 `@/` 路径别名**
5. **遵循双主题设计**，CSS 变量在 `:root` 和 `.dark` 中定义
6. **文件迁移用 `git mv`** 保留 blame 历史

## 常用命令

| 命令                       | 说明                                |
| -------------------------- | ----------------------------------- |
| `pnpm dev`                 | 启动开发服务器（端口 5000）           |
| `DEPLOY_RUN_PORT=5100 pnpm dev` | 指定端口启动                     |
| `pnpm build`              | 构建生产版本（install + next build + tsup） |
| `pnpm start`               | 启动生产服务器（需先 build）         |
| `pnpm validate`            | TypeScript + ESLint 并行检查         |
| `pnpm test`                | 运行 vitest 单元测试                 |
| `pnpm test:watch`          | vitest watch 模式                    |
| `pnpm lint`                | ESLint 检查                          |
| `pnpm ts-check`            | 仅 TypeScript 类型检查                |

## 参考文档

- [Next.js](https://nextjs.org/docs) · [shadcn/ui](https://ui.shadcn.com) · [Tailwind CSS](https://tailwindcss.com/docs)
- [Motion](https://motion.dev/docs) · [better-sqlite3](https://github.com/WiseLibs/better-sqlite3)
- [next-themes](https://github.com/pacocoursey/next-themes) · [React Hook Form](https://react-hook-form.com)
