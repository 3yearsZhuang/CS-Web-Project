# FZTBU CS — 计算机协会官网

编辑式技术极简美学的校园技术社区官网，融合明日方舟工业终端质感与粒子莫比乌斯环视觉元素。

---

## 快速开始

**环境要求**：Node.js 20+ · pnpm 9+

```bash
pnpm install          # 安装依赖
cp .env.example .env  # 复制环境变量模板
pnpm dev              # 启动开发服务器 → http://localhost:5100
```

生产部署：

```bash
pnpm build            # 构建生产版本
pnpm start            # 启动生产服务器
pnpm create-admin     # CLI 创建/提升管理员
```

---

## 页面

| 路由 | 说明 |
|------|------|
| `/` | 首页 — 极简单屏 Hero + 粒子莫比乌斯环 |
| `/about` | 关于 — 社团故事 · 信念 · 六大方向 |
| `/events` | 活动 — 年度计划 · 往期回顾（数据库驱动） |
| `/join` | 加入 — 入社条件与流程 |
| `/login` | 登录/注册 — 邮箱验证码注册 |
| `/profile` | 个人资料 — 头像 · 简介 · 改密（需登录） |
| `/admin` | 管理后台 — 用户 · 活动 · 通知 · 重置申请 · 审计（需 admin） |
| `/notifications` | 消息通知（需登录） |

---

## 技术栈

| 层 | 技术 |
|----|------|
| 框架 | Next.js 16 · App Router · React 19 |
| 样式 | Tailwind CSS v4 · CSS 变量双主题 |
| 动画 | Motion (Framer Motion 下一代) |
| 数据库 | better-sqlite3（同步，无外部依赖） |
| 认证 | scrypt 密码哈希 · 服务端 session · HMAC 验证码 |
| 邮件 | nodemailer（SMTP 未配置时输出到控制台） |
| 测试 | Vitest |
| 代码检查 | ESLint · TypeScript |

---

## 目录结构

```
fztbucs-projects/
├── src/
│   ├── app/                  # Next.js App Router
│   │   ├── page.tsx          # 首页
│   │   ├── layout.tsx        # 根布局（Navbar + Footer + Theme）
│   │   ├── template.tsx      # 路由模板（页面切换动画）
│   │   ├── globals.css       # 全局样式 + 双主题变量
│   │   ├── robots.ts         # robots.txt
│   │   ├── about/            # 关于页
│   │   ├── events/           # 活动列表 & 详情
│   │   ├── join/             # 加入页
│   │   ├── login/            # 登录/注册
│   │   ├── profile/          # 个人资料
│   │   ├── admin/            # 管理后台（用户/活动/通知）
│   │   ├── notifications/    # 消息通知
│   │   └── api/              # API 路由
│   │       ├── auth/         # 认证：登录/注册/验证码/忘记密码
│   │       ├── profile/      # 个人资料：更新/改密/头像
│   │       ├── admin/        # 管理员：用户/活动/通知/重置/审计
│   │       ├── events/       # 活动公开接口
│   │       ├── notifications/# 通知接口
│   │       └── avatars/      # 头像文件服务
│   ├── components/           # React 组件
│   │   ├── Navbar.tsx        # 顶部导航
│   │   ├── Footer.tsx        # 页脚
│   │   ├── MobiusRing.tsx    # 粒子莫比乌斯环
│   │   ├── avatar.tsx        # 头像组件
│   │   ├── user-menu.tsx     # 用户下拉菜单
│   │   ├── notification-bell.tsx  # 通知铃铛
│   │   ├── theme-toggle.tsx  # 主题切换
│   │   ├── theme-provider.tsx     # 主题 Provider
│   │   ├── page-transition.tsx    # 路由切换动画
│   │   ├── page-header-background.tsx  # 页首背景图层
│   │   ├── section-nav.tsx        # 章节导航
│   │   └── motion-primitives.tsx  # 动画原语
│   ├── server/               # 服务端业务层
│   │   ├── db.ts             # SQLite 单例 + schema 初始化
│   │   ├── auth.ts           # 认证：密码哈希 · session
│   │   ├── admin.ts          # 管理员：用户 CRUD · 审计日志
│   │   ├── profile.ts        # 个人资料更新
│   │   ├── events.ts         # 活动管理
│   │   ├── verification-code.ts  # 注册验证码
│   │   ├── password-reset.ts     # 密码重置申请-审批
│   │   ├── notifications.ts      # 消息通知
│   │   ├── oauth.ts              # OAuth（GitHub）
│   │   └── mail.ts               # 邮件发送
│   ├── lib/                  # 共享工具
│   │   ├── security.ts       # 速率限制 · Origin 校验 · 输入校验
│   │   ├── auth-constants.ts # 认证常量
│   │   ├── avatar-presets.ts # 预设头像
│   │   ├── admin-avatars.ts  # 管理员头像配置（彩蛋）
│   │   ├── header-images.ts  # 页首背景图专用配置
│   │   └── types.ts          # 共享类型
│   └── server.ts             # 自定义 HTTP 服务器入口
├── scripts/                  # Node.js 启动脚本
│   ├── dev.mjs               # 开发服务器
│   ├── build.mjs             # 构建
│   ├── start.mjs             # 生产启动
│   ├── prepare.mjs           # 仅装依赖
│   └── create-admin.mjs      # 管理员 CLI
├── docs/                     # 项目文档
│   └── iteration-roadmap.md  # 迭代路线图（功能/安全/架构）
├── deploy/                   # 部署配置
│   ├── Dockerfile            # 容器构建
│   ├── docker-compose.yml    # Caddy + 应用 一键部署
│   ├── Caddyfile             # Caddy 反向代理配置
│   ├── .dockerignore         # Docker 构建忽略
│   └── .env.example          # Docker 环境变量模板
├── public/                   # 静态资源
│   ├── logo.png              # 站点 Logo
│   ├── avatars/              # 默认 & 预设头像
│   └── headers/              # 页首背景图（通过 header-images.ts 配置）
├── data/                     # SQLite 数据库（gitignored）
├── .env.example              # 环境变量模板
├── next.config.ts            # Next.js 配置（安全头）
├── tsconfig.json             # TypeScript 配置
├── eslint.config.mjs         # ESLint 配置
├── vitest.config.ts          # Vitest 配置
├── postcss.config.mjs        # PostCSS 配置
├── .babelrc                  # Babel 配置（react-dev-inspector）
└── package.json
```

---

## 认证与权限

### 角色

- **user** — 普通用户（默认）
- **admin** — 管理员

### 核心机制

- **实时权限校验**：每次请求从数据库读取 `role` 和 `is_active`，不缓存
- **禁用立即失效**：禁用账号时同步删除其所有 session
- **管理员引导**：仅通过 `pnpm create-admin` CLI 创建，不暴露 HTTP 接口

### 保护机制

| 保护 | 说明 |
|------|------|
| SELF_DEMOTE | 管理员不能降级自己 |
| SELF_DISABLE | 管理员不能禁用自己 |
| SELF_DELETE | 管理员不能删除自己 |
| SELF_APPROVE | 管理员不能批准自己的密码重置申请 |
| LAST_ADMIN | 禁止降级/禁用/删除最后一个活跃管理员 |

### 注册与重置

- **注册**：邮箱 + 密码 + 6 位邮箱验证码（10 分钟有效，HMAC-SHA256 存储）
- **忘记密码**：用户提交申请 → 管理员审批 → 密码重置为 `PASSWORD_RESET_DEFAULT` → 所有 session 失效
- **超时过期**：pending 申请超过 24 小时自动标记为 rejected

---

## 安全设计

### 密码与凭证
- scrypt 密码哈希（N=16384, r=8, p=1）+ 16 字节随机 salt
- 密码长度上限 1024 字符，防 scrypt DoS
- `crypto.timingSafeEqual` 防时序攻击
- 登录 dummy hash 防邮箱枚举
- 验证码 HMAC-SHA256（O(1)，避免 scrypt DoS 放大）

### Cookie 与会话
- httpOnly + sameSite=lax + maxAge=7天
- 生产环境自动启用 Secure 标志
- 禁用/改密时删除所有 session

### 请求校验
- POST 端点校验 `Content-Type: application/json`
- 写端点校验 `Origin` / `Referer` 白名单
- 认证端点：IP+email 限 10 次/分钟
- 管理端点：30 次/分钟
- 默认不信任 `X-Forwarded-For`（防 IP 伪造绕过限流），反向代理部署时设 `TRUST_PROXY=true`

### 安全响应头
- Content-Security-Policy
- X-Content-Type-Options: nosniff
- X-Frame-Options: DENY
- Strict-Transport-Security
- Referrer-Policy / Permissions-Policy
- 禁用 X-Powered-By

---

## 数据库

首次启动自动创建 `data/app.db`，schema 自动初始化（幂等），无需手动迁移。

### 核心表

| 表 | 说明 |
|----|------|
| `users` | 用户（邮箱 · 密码哈希 · 资料 · 角色 · 状态） |
| `sessions` | 会话（token · 过期时间 · 外键级联） |
| `events` | 活动（category 区分 plan/archive · content_markdown 详情） |
| `admin_actions` | 管理员操作审计（admin_id SET NULL） |
| `verification_codes` | 注册验证码（HMAC 哈希 · 10 分钟） |
| `password_reset_requests` | 密码重置申请（管理员审批制） |
| `activity_participations` | 活动参与记录 |
| `notifications` | 消息通知（system / admin / activity 三类） |

---

## 通知系统

站内通知分为三类，统一存储在 `notifications` 表，用户可在 `/notifications` 查看。

| 类型 | 触发方式 | 说明 |
|------|----------|------|
| `system` | 系统自动 | 注册欢迎通知等 |
| `admin` | 管理员群发 | `/admin` → [ 03 ] 通知设置 → Broadcast |
| `activity` | 新活动自动同步 | 管理员创建活动时自动向所有活跃用户发送 |

### 管理员群发

进入 `/admin` → [ 03 ] Notifications 标签，填写标题（必填）和正文（可选）即可向所有未禁用用户群发通知。历史记录按标题+内容去重展示，包含收件人数量。

### 活动自动同步

管理员创建新活动时（POST /api/admin/events），`createEvent` 会自动调用 `notifyNewEventForAll` 向所有活跃用户发送一条 `activity` 类型通知，无需手动触发。通知发送失败不影响活动创建。

---

## 页首背景图定制

每个页面的 `[ 00 ]` Hero 区预留了背景图层，通过 `src/lib/header-images.ts` 配置文件定制。

### 使用方式

1. 将背景图放入 `public/headers/` 目录（推荐 1920px+ 宽，< 300KB）
2. 编辑 `src/lib/header-images.ts`，在 `HEADER_IMAGES` 中添加对应页面的配置：

```typescript
export const HEADER_IMAGES: Record<string, HeaderImageConfig> = {
  about: {
    src: '/headers/about.jpg',
    alt: '关于我们',
    opacity: 0.22,        // 透明度 0~1，默认 0.25
    position: 'center',   // background-position
  },
  // 其他页面...
};
```

3. 页面组件中插入 `<PageHeaderBackground pageKey="about" />` 即可（已预置在各页面 Hero 区）

未配置的页面将渲染默认栅格装饰背景。首页使用粒子莫比乌斯环，默认不替换。

---

## 环境变量

复制 `.env.example` 为 `.env` 并按需修改：

| 变量 | 说明 | 默认 |
|------|------|------|
| `SQLITE_DB_PATH` | SQLite 数据库路径 | `data/app.db` |
| `AUTH_SESSION_SECRET` | Session 签名密钥（≥32字节，生产必填） | 随机 |
| `NEXT_PUBLIC_SITE_URL` | 站点 URL | `http://localhost:5100` |
| `ALLOWED_ORIGINS` | Origin 白名单（逗号分隔） | `http://localhost:5100,http://localhost:3000` |
| `SMTP_HOST/PORT/USER/PASS/FROM` | 邮件服务配置 | 控制台输出验证码 |
| `PASSWORD_RESET_DEFAULT` | 重置后的默认密码 | `FZTBU_CS` |
| `TRUST_PROXY` | 是否信任反向代理头 | `false` |
| `GITHUB_CLIENT_ID/SECRET` | GitHub OAuth 配置 | 未启用 |

---

## 设计风格

**编辑式技术极简** — 融合 DeepSeek 深邃感、数字章节标记、明日方舟工业终端质感。

- **12 栏栅格** + 数字章节标记 `[01]` + 工业双斜杠 `//`
- **双主题**：浅色（象牙白 · 琥珀金）/ 深色（纯黑 · 琥珀金）
- **字体**：Fraunces (衬线展示) · Manrope (正文) · JetBrains Mono (等宽)
- **动效**：Stagger 交错揭示 · Scale-blur 焦点拉近 · 横向擦除 · 粒子莫比乌斯环

---

## 常用命令

| 命令 | 说明 |
|------|------|
| `pnpm dev` | 启动开发服务器（端口 5100） |
| `pnpm build` | 构建生产版本 |
| `pnpm start` | 启动生产服务器 |
| `pnpm create-admin` | CLI 创建/提升管理员 |
| `pnpm validate` | TS 类型检查 + ESLint（并行） |
| `pnpm test` | 运行单元测试 |
| `pnpm lint` | ESLint 检查 |
| `pnpm ts-check` | TypeScript 类型检查 |

---

## 部署

### Docker + Caddy（推荐）

```bash
cd deploy
cp .env.example .env    # 填写环境变量
docker compose up -d
```

Caddy 自动申请 HTTPS 证书，反向代理到应用容器。

### 直接运行

```bash
pnpm install
pnpm build
pnpm start
```

配合 Nginx / Caddy / Cloudflare Tunnel 等反向代理使用时，需设置 `TRUST_PROXY=true` 以正确获取客户端 IP。

---

## 延伸阅读

| 文档 | 说明 |
|------|------|
| [迭代路线图](docs/iteration-roadmap.md) | 功能、安全、架构三大维度的 56 个迭代方向 + 优先级排序 |

---

## 许可证

私有项目，未经授权不得用于商业用途。
