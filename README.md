# 计算机协会官方主页

> 一个采用编辑式技术极简美学的校园技术社区官网，融合明日方舟工业终端质感与粒子莫比乌斯环标志性视觉元素。

## 目录

- [快速开始](#快速开始)
- [项目结构](#项目结构)
- [页面结构](#页面结构)
- [认证与权限系统](#认证与权限系统)
- [API 端点](#api-端点)
- [数据库 Schema](#数据库-schema)
- [环境变量](#环境变量)
- [安全设计](#安全设计)
- [视觉与动画系统](#视觉与动画系统)
- [代码规范](#代码规范)
- [常用命令](#常用命令)

## 快速开始

**环境要求**：Node.js 20+、pnpm 9+

```bash
pnpm install          # 安装依赖（preinstall 校验必须使用 pnpm）
cp .env.example .env  # 复制环境变量模板并按需修改
pnpm dev              # 启动开发服务器（默认 http://localhost:5100）
pnpm build            # 构建生产版本（install + next build + tsup 编译 server.ts）
pnpm start            # 启动生产服务器（需先 build）
pnpm validate         # TypeScript 类型检查 + ESLint（并行）
pnpm test             # 运行 vitest 单元测试
```

> 默认端口为 **5100**（macOS AirPlay 会占用 5000，故项目不使用 5000）。
> 可通过 `DEPLOY_RUN_PORT=3000 pnpm dev` 指定其他端口。

## 项目结构

```
fztbucs-projects/
├── scripts/                       # 跨平台 Node.js 启动脚本（.mjs，替代 .sh）
│   ├── dev.mjs                    # 开发服务器（端口清理 + tsx watch src/server.ts）
│   ├── start.mjs                  # 生产服务器（启动编译后的 server.js）
│   ├── build.mjs                  # 构建（pnpm install + next build + tsup）
│   ├── prepare.mjs                # 仅安装依赖
│   └── create-admin.mjs           # 管理员引导脚本（CLI 创建/提升管理员，不暴露 HTTP）
├── src/
│   ├── app/                       # Next.js App Router
│   │   ├── layout.tsx             # 根布局（ThemeProvider + Navbar + Footer）
│   │   ├── template.tsx           # 路由级 template（PageTransition 包裹）
│   │   ├── page.tsx               # 首页（极简单屏 Hero + MobiusRing）
│   │   ├── globals.css            # 全局样式 + 双主题 CSS 变量 + 明日方舟工具类
│   │   ├── robots.ts              # robots.txt 生成
│   │   ├── about/page.tsx         # 关于我们
│   │   ├── events/page.tsx        # 活动列表（从 DB 读取）
│   │   ├── join/page.tsx          # 加入我们
│   │   ├── login/page.tsx         # 登录 / 注册（无错误时不显示任何提示横幅）
│   │   ├── profile/page.tsx       # 个人资料（需登录）
│   │   ├── admin/page.tsx         # 管理后台（需 admin 角色）
│   │   └── api/                   # API 路由（见下方「API 端点」）
│   ├── components/
│   │   ├── Navbar.tsx             # 顶部导航（含主题切换 + 移动端抽屉 + 用户菜单）
│   │   ├── Footer.tsx             # 全局页脚
│   │   ├── MobiusRing.tsx         # 粒子莫比乌斯环（Canvas 2D + 鼠标排斥）
│   │   ├── page-transition.tsx    # 路由级切换动画（明日方舟风格擦除）
│   │   ├── motion-primitives.tsx  # 通用动画原语（StaggerContainer / RevealItem 等）
│   │   ├── theme-provider.tsx     # next-themes 主题 Provider（非视觉组件）
│   │   ├── theme-toggle.tsx       # 深 / 浅色切换按钮
│   │   ├── avatar.tsx             # 头像组件（initial / preset / uploaded）
│   │   └── user-menu.tsx          # 登录态用户下拉菜单
│   ├── lib/
│   │   ├── auth-constants.ts      # cookie 名 / 密码边界 / 邮箱正则 / ALLOWED_ORIGINS
│   │   ├── security.ts            # 速率限制 + Origin 校验 + Content-Type 校验 + cookie 工具
│   │   ├── security.test.ts       # security 模块单元测试
│   │   ├── avatar-presets.ts      # 预设头像清单
│   │   └── types.ts               # 跨模块共享类型
│   ├── server/                    # 服务端业务层（不进行物理前后端拆分，遵循 App Router 约定）
│   │   ├── db.ts                  # SQLite 单例 + schema 自动初始化 + 过期数据清理
│   │   ├── auth.ts                # 认证服务（scrypt 密码哈希 + session + requireAdmin 复用源）
│   │   ├── admin.ts               # 管理员服务（用户 CRUD + 审计日志 + 自我/最后管理员保护）
│   │   ├── profile.ts             # 个人资料更新（显示名 / 简介 / 链接 / 头像 / 密码）
│   │   ├── verification-code.ts   # 注册验证码（HMAC-SHA256 哈希 + 10 分钟有效期）
│   │   ├── password-reset.ts      # 忘记密码申请-审批工作流（管理员审批 + 默认密码）
│   │   ├── events.ts              # 活动管理（plan / archive 统一表，管理员 CRUD）
│   │   ├── mail.ts                # 邮件发送（nodemailer，SMTP 未配置时回退到控制台日志）
│   │   └── permissions.hunt.test.ts  # 权限保护测试（自我/最后管理员/审批边界）
│   └── server.ts                  # 自定义 HTTP 服务器入口（手动加载 .env + next start handler，tsup 编译目标）
├── public/
│   ├── logo.png                   # 站点 Logo（同时作为 favicon）
│   └── avatars/
│       ├── default.svg            # 默认头像
│       └── presets/preset-{1..6}.svg  # 6 个预设头像
├── data/                          # SQLite 数据库目录（git ignored，首次启动自动创建）
│   └── app.db
├── .env.example                   # 环境变量模板
├── next.config.ts                 # Next.js 配置（安全响应头 + poweredByHeader: false）
├── Dockerfile / docker-compose.yml / Caddyfile  # 容器化与反代部署（可选）
└── package.json
```

## 页面结构

| 路由       | 说明                                            |
| ---------- | ----------------------------------------------- |
| `/`        | 首页 — 极简单屏 Hero（标题 + 副文案 + CTA + 粒子莫比乌斯环） |
| `/about`   | 关于我们 — 社团故事、理念与特色                  |
| `/events`  | 活动 — 年度计划与往期回顾（从 DB 读取，管理员可改） |
| `/join`    | 加入我们 — 入社条件、流程与报名                  |
| `/login`   | 登录 / 注册 — 邮箱登录 + 注册（邮箱验证码）      |
| `/profile` | 个人资料 — 显示名 / 简介 / 链接 / 头像 / 改密（需登录） |
| `/admin`   | 管理后台 — 用户管理 + 活动 CRUD + 重置申请审批 + 审计日志（需 admin） |

## 认证与权限系统

使用 SQLite + 自实现认证作为过渡方案，无需外部服务即可独立运行。

### 技术栈

- **数据库**：[better-sqlite3](https://github.com/WiseLibs/better-sqlite3) — 同步、高性能、纯 Node.js
- **密码哈希**：`crypto.scryptSync` + 16 字节随机 salt（Node 内置，无额外依赖）
- **验证码哈希**：HMAC-SHA256（O(1) 运算，避免 scrypt 被 DoS 放大）
- **会话管理**：服务端 sessions 表 + `auth_session` httpOnly cookie（7 天 TTL）
- **ID 生成**：`crypto.randomUUID()`
- **邮件**：[nodemailer](https://nodemailer.com)（SMTP 未配置时回退到控制台日志）

### 角色与访问控制

- **角色**：`user`（默认） / `admin`
- **启用状态**：`is_active`（1=启用，0=禁用，软删除）
- **角色与状态实时读取**：每次请求从 DB 实时读取 role 与 is_active，不依赖 session 缓存
- **禁用用户立即失效**：禁用账户时同步删除其所有 session
- **管理员引导**：仅通过 `pnpm create-admin` CLI 脚本，**绝不暴露 HTTP 接口**

### 自我保护与最后管理员保护

- 管理员不能降级、禁用、删除自己（`SELF_DEMOTE` / `SELF_DISABLE` / `SELF_DELETE`）
- 系统至少保留一个 active admin，禁止降级 / 禁用 / 删除最后一个管理员（`LAST_ADMIN`）
- 管理员不能批准自己的密码重置申请（`SELF_APPROVE`，防账户接管）

### 注册与密码重置工作流

- **注册**：邮箱 + 密码 + 6 位邮箱验证码（10 分钟有效，校验成功后立即撤销防重放）
- **忘记密码**：用户提交申请（仅需邮箱）→ 管理员审批 → 密码重置为 `PASSWORD_RESET_DEFAULT`（默认 `FZTBU_CS`）→ 该用户所有 session 失效
- **超时自动过期**：pending 重置申请超过 24 小时自动标记为 rejected

## API 端点

所有 POST 端点校验 `Content-Type: application/json` 与 `Origin`（白名单见 `ALLOWED_ORIGINS`）。

### 认证（公开，IP+email 速率限制 10/min）

| 方法 | 路径                       | 说明                                      |
| ---- | -------------------------- | ----------------------------------------- |
| POST | `/api/auth/register`       | 注册：校验验证码 + 创建用户 + 自动登录      |
| POST | `/api/auth/login`          | 登录：验证凭据 + cookie（含 dummy hash 防枚举） |
| POST | `/api/auth/logout`         | 登出：删除 session + 清除 cookie           |
| GET  | `/api/auth/me`             | 获取当前登录用户（401 未登录）             |
| POST | `/api/auth/send-code`      | 发送注册验证码（已注册邮箱不发送，防枚举）  |
| POST | `/api/auth/forgot-password`| 提交忘记密码申请（仅需邮箱，不需登录）     |

### 管理员（需 admin 角色，Origin 白名单 + 速率限制 30/min）

| 方法   | 路径                                           | 说明                              |
| ------ | ---------------------------------------------- | --------------------------------- |
| GET    | `/api/admin/users`                             | 用户列表（分页 + 搜索 + 筛选）     |
| GET    | `/api/admin/users/[id]`                        | 获取单个用户                      |
| PATCH  | `/api/admin/users/[id]`                        | 更新用户（角色 / 启用 / 资料）     |
| DELETE | `/api/admin/users/[id]`                        | 删除用户（硬删除 + 级联清理）      |
| POST   | `/api/admin/users/[id]/reset-password`         | 管理员重置用户密码                |
| GET    | `/api/admin/events`                            | 活动列表                          |
| POST   | `/api/admin/events`                            | 创建活动                          |
| PATCH  | `/api/admin/events/[id]`                       | 更新活动                          |
| DELETE | `/api/admin/events/[id]`                       | 删除活动                          |
| GET    | `/api/admin/password-resets`                   | 重置申请列表（可按状态筛选）       |
| POST   | `/api/admin/password-resets/[id]/approve`      | 批准重置申请                       |
| POST   | `/api/admin/password-resets/[id]/reject`       | 拒绝重置申请                       |
| GET    | `/api/admin/actions`                           | 管理员操作审计日志                |

### 个人资料（需登录）

| 方法   | 路径                              | 说明                              |
| ------ | --------------------------------- | --------------------------------- |
| GET    | `/api/profile`                    | 获取当前用户资料                  |
| PATCH  | `/api/profile`                    | 更新显示名 / 简介 / 链接          |
| PATCH  | `/api/profile/password`           | 修改密码（需验证旧密码）          |
| POST   | `/api/profile/avatar/preset`      | 选择预设头像                      |
| POST   | `/api/profile/avatar/upload`      | 上传自定义头像                    |

### 活动 / 头像（公开）

| 方法 | 路径                  | 说明                          |
| ---- | --------------------- | ----------------------------- |
| GET  | `/api/events`         | 活动列表（plan + archive）    |
| GET  | `/api/avatars/[filename]` | 静态头像文件（预设 + 上传） |

## 数据库 Schema

数据库文件 `data/app.db` 在首次启动时自动创建，schema 自动初始化（`CREATE TABLE IF NOT EXISTS`，幂等）。无需手动运行 migration。

```sql
-- 用户表（含个人资料列 + 角色 + 启用状态，增量迁移自动补列）
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT,                     -- 显示名
  bio TEXT,                              -- 个人简介
  avatar_url TEXT,                       -- 头像 URL
  avatar_type TEXT DEFAULT 'initial',    -- 'initial' | 'preset' | 'uploaded'
  github_url TEXT,
  website_url TEXT,
  role TEXT NOT NULL DEFAULT 'user',     -- 'user' | 'admin'
  is_active INTEGER NOT NULL DEFAULT 1,  -- 1=启用 0=禁用（软删除）
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 会话表
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 活动参与记录
CREATE TABLE activity_participations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  activity_title TEXT NOT NULL,
  activity_date TEXT NOT NULL,
  role TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 管理员操作审计日志（admin_id 可空 + ON DELETE SET NULL，删除 admin 后审计记录保留防销毁证据）
CREATE TABLE admin_actions (
  id TEXT PRIMARY KEY,
  admin_id TEXT,                         -- 可空（admin 被删除后置 NULL）
  action TEXT NOT NULL,
  target_user_id TEXT,
  details TEXT,                          -- JSON 字符串
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 注册验证码（HMAC-SHA256 哈希存储，10 分钟有效，使用后标记 used 防重放）
CREATE TABLE verification_codes (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

-- 忘记密码申请（管理员审批制，pending 超 24h 自动标记 rejected）
CREATE TABLE password_reset_requests (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',  -- 'pending' | 'approved' | 'rejected'
  admin_id TEXT,
  admin_note TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  resolved_at TEXT,
  FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 活动表（统一存储 plan / archive，category 区分）
CREATE TABLE events (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,                -- 'plan' | 'archive'
  month TEXT,                             -- plan 用
  date TEXT,                              -- plan 用
  title TEXT NOT NULL,
  description TEXT,
  status TEXT,                            -- plan 用：'upcoming' | 'ended'
  year TEXT,                              -- archive 用
  topics TEXT,                            -- JSON 数组（plan）
  tags TEXT,                              -- JSON 数组（archive）
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

## 环境变量

在项目根目录创建 `.env` 文件（已在 `.gitignore` 中忽略）。模板见 `.env.example`：

```bash
# SQLite 数据库文件路径（可选，默认 data/app.db）
SQLITE_DB_PATH=data/app.db

# Session 密钥（HMAC 签名 session token + 验证码 HMAC，生产环境必须设置随机长字符串 ≥ 32 字节）
# 生成示例：openssl rand -hex 32
# 留空时开发环境使用进程级随机密钥（重启后所有 session 失效），生产环境会打印警告
AUTH_SESSION_SECRET=

# 站点 URL（用于 metadata base URL）
NEXT_PUBLIC_SITE_URL=http://localhost:5100

# 允许的请求来源白名单（逗号分隔，用于 POST 端点的 Origin/Referer 校验，防 Login CSRF）
# 开发环境默认：http://localhost:5100,http://localhost:3000
# 生产环境必须配置为实际域名，例如：https://example.com,https://www.example.com
ALLOWED_ORIGINS=http://localhost:5100,http://localhost:3000

# SMTP 邮件配置（用于注册验证码发送）
# 开发环境留空时，验证码会输出到服务器控制台而非真正发送邮件
# 生产环境必须配置真实 SMTP 服务（QQ / 163 / Gmail 等）
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=noreply@localhost

# 忘记密码重置后的默认密码（管理员批准后统一重置为此密码）
PASSWORD_RESET_DEFAULT=FZTBU_CS
```

> **注意**：自定义 HTTP 服务器（`src/server.ts`）会在启动时手动加载 `.env` 文件，因此生产环境也需确保 `.env` 可访问（或通过容器环境变量注入）。

## 安全设计

### 密码与凭证

- 密码使用 `scryptSync` 哈希（N=16384, r=8, p=1, keyLen=64）+ 16 字节随机 salt
- 密码长度上限 1024 字符，防止 scryptSync 同步阻塞 DoS
- 密码验证使用 `crypto.timingSafeEqual` 防止时序攻击
- 登录对不存在邮箱执行 dummy hash，防止时序枚举
- 验证码使用 HMAC-SHA256（而非 scrypt）哈希，避免 6 位数字码被 DoS 放大
- `SESSION_SECRET` 与 `CODE_HMAC_SECRET` 使用 `globalThis` 进程级缓存，确保 dev mode 模块重载后密钥一致

### Cookie 与会话

- cookie 设置 `httpOnly: true`（防 XSS）、`sameSite: 'lax'`（防 CSRF）、`path: '/'`、`maxAge: 7天`
- 生产环境（`NODE_ENV=production`）自动启用 `Secure` 标志
- 禁用用户、重置密码时同步删除其所有 session，强制重新登录

### 请求校验

- 所有 POST `/api/auth/*` 与 `/api/admin/*` 端点校验 `Content-Type: application/json`
- 所有写端点校验 `Origin` / `Referer` 是否在 `ALLOWED_ORIGINS` 白名单（防 Login CSRF）
- 认证端点速率限制：IP+email 键，10 次/分钟
- 管理员端点速率限制：30 次/分钟
- 发送验证码前检查邮箱是否已注册，已注册邮箱不发送（防枚举）

### 权限与审计

- `/api/admin/*` 必须通过 `requireAdmin()` 守卫（实时从 DB 读取 role 与 is_active）
- 自我保护：管理员不能降级 / 禁用 / 删除自己、不能批准自己的重置申请
- 最后管理员保护：禁止降级 / 禁用 / 删除最后一个 active admin
- 所有管理员写操作记录到 `admin_actions` 审计表
- `admin_actions.admin_id` 外键为 `ON DELETE SET NULL`，删除管理员后审计记录保留（防销毁证据）

### 安全响应头（`next.config.ts`）

全站强制以下响应头：

- `Content-Security-Policy` — 限制资源加载源（img-src 仅 self/data/blob，无外部图源）
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()`
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- 禁用 `X-Powered-By` 头（`poweredByHeader: false`）

### 错误提示

- 登录失败统一返回「邮箱或密码错误」，不区分用户存在与否
- 登录页在无错误时不显示任何提示横幅
- 验证码错误不区分「验证码错误」与「邮箱未注册」（防枚举）

## 视觉与动画系统

### 设计理念

**编辑式技术极简（Editorial Tech Minimalism）** — 融合 DeepSeek 深邃感、Trae.cn 数字章节标记、明日方舟 ak.hypergryph.com 工业终端质感。

- **极简沉浸**：单屏 Hero 完成视觉表达，无冗余 Section
- **工业感**：12 栏栅格 + 数字章节标记 `[00]` + 工业双斜杠 `//` 分隔
- **影院级动效**：scale-blur-focus 焦点拉近 + 交错揭示 + 横向擦除
- **粒子莫比乌斯环**：logo 粉蓝渐变色调的标志性视觉元素，鼠标靠近自动散开

### 双主题

通过 `next-themes` + CSS 变量实现，localStorage 持久化：

| 主题 | 背景           | 文字      | 强调色           | 适用场景          |
| ---- | -------------- | --------- | ---------------- | ----------------- |
| 浅色 | 象牙白 `#fafaf7` | 深褐 `#1a1814` | 琥珀金 `#b8865a` | 编辑式纸质感      |
| 深色 | 纯黑 `#000000`   | 暖白 `#f5f5f4` | 琥珀金 `#d4a574` | 深邃技术感（默认） |

### 字体

| 用途     | 字体                       | 备注                          |
| -------- | -------------------------- | ----------------------------- |
| 英文展示 | Fraunces (variable serif)  | 变体衬线，字重 300-900        |
| 中文展示 | Noto Serif SC              | 与 Fraunces 视觉对齐          |
| 英文正文 | Manrope                    | 几何人文 sans，比 Inter 有性格 |
| 中文正文 | PingFang SC / Noto Sans SC | 跨平台 fallback               |
| 等宽     | JetBrains Mono             | 元数据、代码、状态标记         |

### 明日方舟风格工具类（`globals.css`）

- `.ark-divider` — 工业双斜杠 `//` 分隔标签
- `.ark-corner-bracket` — 标题角标 `[ ]` 装饰
- `.ark-scanline` — 极淡水平扫描线纹理叠加
- `.ark-status-dot` — 呼吸脉冲圆点（活动状态标记）
- `.ark-cinematic-reveal` — 影院级 scale+blur+opacity 揭示
- `.ark-wipe-in` — 横向擦除揭示
- `.ark-link` — 工业感反向擦除下划线 hover

### 动画系统（基于 [motion](https://motion.dev/)）

**路由级切换动画**（`template.tsx` + `page-transition.tsx`）：

- 黑色遮罩层从底部向上 `clip-path` 擦除（0.8s 慢出）
- 内容层进入：opacity + y + scale + blur（0.7s）
- 内容层退出：opacity + y + blur（0.25s 快速消失）
- 缓动：`cubic-bezier(0.16, 1, 0.3, 1)` — 工业感慢出

**通用动画原语**（`motion-primitives.tsx`）：

- `<StaggerContainer>` — 交错容器（stagger 0.08s, delay 0.1s）
- `<RevealItem>` — 通用揭示项（opacity + y + blur）
- `<RevealTitle>` — 大标题专用（scale + blur 焦点拉近）
- `<WipeLine>` — 横向擦除线（scaleX 0→1）

**粒子莫比乌斯环**（`MobiusRing.tsx`）：

- Canvas 2D 渲染 3D 粒子（莫比乌斯环参数方程 + 透视投影）
- 静态显示，鼠标靠近自动散开（弹簧回弹 lerp 0.12）
- 设备差异化尺寸：<sm 280px、sm-md 480px、md-lg 600px、≥lg 700px
- 支持 `prefers-reduced-motion`

## 代码规范

### 客户端 / 服务端边界

- 客户端组件：顶部声明 `'use client';`（使用 hooks、浏览器 API、motion 等）
- 服务端组件：默认（数据库访问、敏感操作）
- 代码逻辑按 client/server 边界分离，**不进行物理前后端目录拆分**（遵循 Next.js App Router 约定）

### 前端组件注释规范

所有视觉前端组件文件顶部必须包含四段式注释：

- **设计参考**：视觉灵感来源（如 logo 配色、明日方舟工业终端质感）
- **设计原则**：交互与渲染策略（如静止 + 鼠标排斥、prefers-reduced-motion）
- **视觉层次**：透视、辉光、尺寸等视觉层级控制
- **移动端兼容**：触控监听、断点差异化尺寸等

非视觉组件（如 `theme-provider.tsx`）在文件头注明「非视觉组件，无四段式注释」。

### 服务端文件注释规范

服务端文件（`src/server/*.ts`）使用散文式 JSDoc 注释，**不使用 `@param` / `@returns` / `@throws` 标签**。错误类型直接融入首行描述：

```ts
/**
 * 管理员更新用户 — 校验失败抛 Error('VALIDATION_ERROR' | 'NOT_FOUND' | 'SELF_DEMOTE')
 *
 * 自我保护：
 *   - 不能降级自己
 *   - 不能禁用自己
 */
export function updateUserByAdmin(...) { ... }
```

### 样式开发

使用 Tailwind CSS v4，主题变量在 `src/app/globals.css` 的 `:root` 与 `.dark` 中定义。项目不使用 `cn()` 工具，className 通过模板字符串拼接：

```tsx
<div className={`base ${condition ? 'extra-a' : 'extra-b'} ${className}`} />
```

颜色与间距优先使用 CSS 变量（如 `bg-[var(--primary)]`、`text-[var(--muted-foreground)]`），确保双主题自动切换。

### 关键约定

1. **必须使用 pnpm**（已配置 `preinstall` 校验，`only-allow pnpm`）
2. **正确区分服务端 / 客户端组件**
3. **使用 TypeScript 与 `@/` 路径别名**
4. **遵循双主题设计**，CSS 变量在 `:root` 和 `.dark` 中定义
5. **文件迁移用 `git mv`** 保留 blame 历史
6. **管理员引导仅通过 CLI**（`pnpm create-admin`），不暴露 HTTP 接口
7. **POST 端点必须校验 Content-Type 与 Origin**
8. **密码长度上限 1024**，验证码哈希用 HMAC-SHA256

## 常用命令

| 命令                          | 说明                                          |
| ----------------------------- | --------------------------------------------- |
| `pnpm dev`                    | 启动开发服务器（默认端口 5100）                |
| `DEPLOY_RUN_PORT=3000 pnpm dev` | 指定端口启动                                |
| `pnpm build`                  | 构建生产版本（install + next build + tsup）   |
| `pnpm start`                  | 启动生产服务器（需先 build）                  |
| `pnpm create-admin`           | CLI 创建 / 提升管理员（支持 `--reset-password`）|
| `pnpm validate`               | TypeScript + ESLint 并行检查                  |
| `pnpm ts-check`               | 仅 TypeScript 类型检查（`tsc -p tsconfig.json`）|
| `pnpm lint`                   | ESLint 检查                                   |
| `pnpm lint:build`             | ESLint 检查（`--quiet`，CI 用）               |
| `pnpm test`                   | 运行 vitest 单元测试                          |
| `pnpm test:watch`             | vitest watch 模式                             |
| `pnpm prepare`                | 仅安装依赖                                    |

## 参考文档

- [Next.js](https://nextjs.org/docs) · [Tailwind CSS v4](https://tailwindcss.com/docs)
- [Motion](https://motion.dev/docs) · [better-sqlite3](https://github.com/WiseLibs/better-sqlite3)
- [next-themes](https://github.com/pacocoursey/next-themes) · [nodemailer](https://nodemailer.com)
