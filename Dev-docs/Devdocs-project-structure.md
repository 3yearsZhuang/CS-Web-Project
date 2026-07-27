# 项目结构

> 最后更新：2026-07-27（反映方案 D 重构：取消 modules/api 中间层 + 组件共置 + lib 收敛到 shared）

---

## 顶层目录

```
fztbucs-projects/
├── Dev-docs/                # 14 份设计与开发文档（统一 Devdocs-xxx-xxx.md 命名）
├── deploy/                  # 部署配置（Docker + Caddy + Litestream）
├── public/                  # 静态资源（头像预设、logo）
├── scripts/                 # Node.js 工具脚本（dev/start/build/create-user 等）
├── src/                     # 源代码
│   ├── app/                 # Next.js App Router（页面 + API 路由直接实现）
│   ├── components/          # 全局 React 组件（仅跨模块共享的 16 个）
│   ├── modules/             # 12 个业务模块（server/types/ui 三层自洽）
│   ├── shared/              # 全局共享基础设施（db/mail/security/utils/config/client）
│   └── server.ts            # 自定义 Node.js 服务器入口
├── tests/                   # 所有测试
│   ├── e2e/                 # Playwright E2E 测试
│   └── *.test.ts            # Vitest 单元测试
├── .env.example             # 环境变量模板
├── next.config.ts           # Next.js 配置（安全头、x-powered-by 关闭）
├── tsconfig.json            # TypeScript 配置
├── eslint.config.mjs        # ESLint 配置
├── vitest.config.ts         # Vitest 配置（include: {src,tests}/**/*.{test,spec}）
├── playwright.config.ts     # Playwright 配置（testDir: ./tests/e2e）
├── postcss.config.mjs       # PostCSS 配置
└── package.json
```

**隐藏目录**：`.github/workflows/`（CI）、`.tailtest/`（测试会话）

---

## 源代码结构（`src/`）

### app/ — Next.js App Router

包含页面路由和 API 路由。API 路由直接在 `route.ts` 中实现，调用 `@/modules/*/server` 中的业务逻辑。

**页面路由**（共 23 个）：

| 路由 | 说明 |
|------|------|
| `/` | 首页 — 极简单屏 Hero + 粒子莫比乌斯环 |
| `/about` | 关于页 — 社团故事/信念/方向/流程/报名 |
| `/events` | 活动 — 年度计划 + 往期回顾 |
| `/events/[id]` | 活动详情 |
| `/login` | 登录/注册 |
| `/profile` | 个人资料 |
| `/admin` | 管理后台（9 个 Tab） |
| `/notifications` | 消息通知 |
| `/forum` | 论坛首页 — 版块列表 + 最近主题 |
| `/forum/[category]` | 版块详情 — 主题列表 |
| `/forum/[category]/[topicId]` | 主题详情 — 主帖 + 回复 |
| `/forum/new` | 发新帖 |
| `/blog` | 技术博客 — 文章列表 · 分类筛选 · 搜索 |
| `/blog/[slug]` | 博客详情 — Markdown 渲染 · 目录导航 · 点赞 |
| `/tools` | 工具集首页 — 考试 · 资源 · 任务 · Auxilio |
| `/tools/exam` | 题库 — 按标签筛选 · 在线答题 |
| `/tools/exam/[id]` | 考试详情 — 答题 · 结果 · 排名 |
| `/tools/resource` | 资源库 — 上传 · 下载 · 审核 |
| `/tools/task` | 任务发布板 — 认领 · 审核 · 积分 |
| `/tools/auxilio` | Auxilio 学习助手 — 薄弱点分析 · 资源推荐 |
| `/members` | 成员名录 — 技术方向 · 活跃度 |
| `/join` | 入社申请 — 技术方向 · 联系方式 |
| `/users/[id]` | 用户主页 — 个人信息 · 发帖 · 回复 |

全局文件：`layout.tsx`、`template.tsx`、`globals.css`、`robots.ts`、`error.tsx`、`loading.tsx`

### components/ — 全局 React 组件（16 个）

仅保留跨模块共享的全局组件。模块专属组件已共置到 `src/modules/*/ui/`。

| 文件 | 说明 |
|------|------|
| `Navbar.tsx` | 顶部导航（桌面端 + 移动端汉堡菜单） |
| `Footer.tsx` | 页脚 |
| `MobiusRing.tsx` | 粒子莫比乌斯环（Canvas 2D） |
| `avatar.tsx` | 头像组件 |
| `user-menu.tsx` | 用户下拉菜单 |
| `notification-bell.tsx` | 通知铃铛 + 未读数 |
| `theme-toggle.tsx` | 主题切换按钮 |
| `theme-provider.tsx` | next-themes Provider |
| `page-transition.tsx` | 路由切换动画 |
| `page-header-background.tsx` | 页首背景图层 |
| `section-nav.tsx` | 章节导航 |
| `motion-primitives.tsx` | 动画原语（StaggerContainer/RevealTitle/RevealItem） |
| `toast.tsx` | Toast 通知（Provider + useToast Hook） |
| `floating-capsule-sidebar.tsx` | 悬浮折叠胶囊侧边栏 |
| `announcement-banner.tsx` | 全站公告横幅 |
| `tech-tag-selector.tsx` | 技术方向标签选择器（跨 user/join 模块使用） |

> **已共置到模块的组件**：`modules/admin/ui/`（8 个管理面板）、`modules/forum/ui/`（11 个论坛组件）、`modules/events/ui/`（3 个活动组件）、`modules/community/ui/`（feed-item-card）、`modules/tools/ui/`（admin-tools-panel）、`modules/announcement/ui/`（admin-announcements-panel）、`modules/auth/ui/`（two-factor-settings）

### shared/ — 全局共享基础设施

```
src/shared/
├── db.ts                       # SQLite 单例 + schema 初始化 + seed 数据
├── mail.ts                     # 邮件发送（nodemailer）
├── migrations.ts               # 数据库迁移工具
├── role-types.ts               # UserRole / AdminRole 单一定义来源
├── utils.ts                    # 日期格式化（formatDate/formatDateTime/formatRelativeTime）
├── security.ts                 # 速率限制 · Origin 校验 · 输入校验
├── image-utils.ts              # 图片魔数校验
├── monitoring.ts               # 错误监控封装
├── app-error.ts                # 应用错误类
├── security.test.ts            # security 模块单元测试
├── forum-types.ts              # 论坛类型定义
├── schemas.ts                  # zod 校验 schema
├── permissions.ts              # 权限定义
├── tech-tags.ts                # 技术方向标签常量
├── pagination.ts               # 分页工具
├── ui-constants.ts             # UI 常量（INPUT_CLASS 等）
├── client/                     # 客户端 hooks
│   ├── use-auth.ts             # 认证状态 hook
│   ├── use-collapsing-hero.ts  # Hero 收缩动画 hook
│   ├── use-debounce.ts         # 防抖 hook
│   └── use-topic-detail.ts     # 主题详情 hook
├── config/                     # 配置
│   ├── avatar-presets.ts       # 预设头像列表
│   ├── admin-avatars.ts        # 管理员头像彩蛋
│   └── header-images.ts        # 页首背景图配置
├── db/                         # 数据库子模块
│   ├── schema.ts               # 表结构定义 + 初始化
│   ├── seeds.ts                # 种子数据
│   ├── seed-events-data.ts     # 活动种子数据
│   └── cleanup.ts              # 过期数据清理
└── events/                     # 事件总线
    ├── event-bus.ts            # 进程内事件总线
    └── event-types.ts          # 事件类型定义
```

### modules/ — 业务模块（12 个）

每个模块统一结构：`server/`（业务逻辑）+ `types/`（类型定义）+ `ui/`（模块专属组件）+ `README.md`。API 路由直接在 `src/app/api/` 中实现，调用 `@/modules/*/server`。

| 模块 | 说明 | server 文件数 |
|------|------|:---:|
| `admin/` | 管理后台（用户/角色/审计/权限/密码重置） | 6 |
| `auth/` | 认证（登录/注册/2FA/OAuth/密码重置） | 6 |
| `blog/` | 博客（文章/系列/点赞） | 5 |
| `events/` | 活动（CRUD/报名/签到/归档） | 5 |
| `forum/` | 论坛（主题/回复/版块/审核/上传） | 10 |
| `join/` | 入社申请 | 1 |
| `members/` | 成员名录 | 1 |
| `notification/` | 通知（含事件总线 notification-events.ts） | 2 |
| `announcement/` | 公告 | 1 |
| `tools/` | 工具集（考试/资源/任务） | 7 |
| `user/` | 用户资料（profile server 逻辑） | 2 |

### server.ts — 自定义服务器入口

Node.js 自定义服务器入口，用于生产环境启动（tsup 打包为 `dist/server.js`）。

---

## 测试（`tests/`）

| 路径 | 框架 | 说明 |
|------|------|------|
| `tests/blog-points.test.ts` | Vitest | 博客积分逻辑 |
| `tests/permissions.hunt.test.ts` | Vitest | 角色权限漏洞修复验证（V1-V8） |
| `tests/totp.test.ts` | Vitest | TOTP 双因素认证 |
| `tests/e2e/core-flows.spec.ts` | Playwright | 核心流程 E2E |

运行：
- `pnpm test` — Vitest（71 用例）
- `pnpm exec playwright test` — Playwright E2E

---

## 脚本（`scripts/`）

| 文件 | 说明 |
|------|------|
| `dev.mjs` | 开发服务器启动（端口 2333） |
| `build.mjs` | 构建脚本（tsup 打包 server.ts） |
| `start.mjs` | 生产服务器启动 |
| `prepare.mjs` | 仅安装依赖 |
| `create-user.mjs` | CLI 创建/提升特权账号 (root / admin) |
| `seed-tools.mjs` | 填充工具集种子数据 |
| `tunnel.mjs` | Cloudflare Tunnel 内网穿透 |
| `setup-litestream.sh` | Litestream 配置脚本 |

---

## 部署配置（`deploy/`）

| 文件 | 说明 |
|------|------|
| `Dockerfile` | 两阶段构建（builder + runner），node:20-slim |
| `docker-compose.yml` | Caddy + 应用 + Litestream 一键部署 |
| `Caddyfile` | Caddy 反向代理（自动 HTTPS + 安全头） |
| `litestream.yml` | Litestream 实时备份 SQLite 配置 |
| `.dockerignore` | Docker 构建忽略 |
| `.env.example` | Docker 环境变量模板 |
| `docker-entrypoint.sh` | 容器入口脚本 |

---

## 静态资源（`public/`）

| 目录/文件 | 说明 |
|------|------|
| `logo.png` | 站点 Logo |
| `avatars/default.svg` | 默认头像 |
| `avatars/presets/preset-{1-6}.svg` | 6 个预设头像 |

---

## 数据库

数据库文件位于 `data/app.db`（gitignored），首次启动自动创建并初始化 schema 和 seed 数据。
用户上传的头像和论坛图片也存储在 `data/`（avatars/、forum-images/）。

详细表结构见 [Devdocs-api-reference.md](Devdocs-api-reference.md)。

---

## 文档（`Dev-docs/`）

所有文档统一 `Devdocs-xxx-xxx.md` 命名（详见 [Devdocs-restructuring-summary.md](Devdocs-restructuring-summary.md) 文档索引）。
