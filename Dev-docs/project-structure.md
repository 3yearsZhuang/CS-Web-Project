# 项目结构

> 最后更新：2026-07-26

---

## 顶层目录

```
fztbucs-projects/
├── src/                     # 源代码
├── scripts/                 # Node.js 启动脚本
├── Dev-docs/                # 项目文档（开发用）
├── deploy/                  # 部署配置（Docker + Caddy）
├── public/                  # 静态资源
├── data/                    # SQLite 数据库（gitignored）
├── .env.example             # 环境变量模板
├── next.config.ts           # Next.js 配置（安全头）
├── tsconfig.json            # TypeScript 配置
├── eslint.config.mjs        # ESLint 配置
├── vitest.config.ts         # Vitest 配置
├── postcss.config.mjs       # PostCSS 配置
├── .babelrc                 # Babel 配置（react-dev-inspector）
└── package.json
```

---

## 页面路由（`src/app/`）

| 路由 | 文件 | 说明 |
|------|------|------|
| `/` | `page.tsx` | 首页 — 极简单屏 Hero + 粒子莫比乌斯环 |
| `/about` | `about/page.tsx` | 关于页 — 社团故事/信念/方向/流程/报名 |
| `/events` | `events/page.tsx` | 活动 — 年度计划 + 往期回顾 |
| `/events/[id]` | `events/[id]/page.tsx` | 活动详情 |
| `/login` | `login/page.tsx` | 登录/注册 |
| `/profile` | `profile/page.tsx` | 个人资料 |
| `/admin` | `admin/page.tsx` | 管理后台 |
| `/notifications` | `notifications/page.tsx` | 消息通知 |
| `/forum` | `forum/page.tsx` | 论坛首页 — 版块列表 + 最近主题 |
| `/forum/[category]` | `forum/[category]/page.tsx` | 版块详情 — 主题列表 |
| `/forum/[category]/[topicId]` | `forum/[category]/[topicId]/page.tsx` | 主题详情 — 主帖 + 回复 |
| `/forum/new` | `forum/new/page.tsx` | 发新帖 |

全局布局文件：
- `layout.tsx` — 根布局（Navbar + Footer + Theme）
- `template.tsx` — 路由模板（页面切换动画）
- `globals.css` — 全局样式 + 双主题 CSS 变量
- `robots.ts` — robots.txt

---

## API 路由（`src/app/api/`）

### 认证 (`api/auth/`)
- `login/route.ts` — POST 登录
- `register/route.ts` — POST 注册
- `logout/route.ts` — POST 登出
- `me/route.ts` — GET 当前用户
- `send-code/route.ts` — POST 发送验证码
- `forgot-password/route.ts` — POST 忘记密码
- `oauth/github/route.ts` — GET GitHub OAuth 入口
- `oauth/github/callback/route.ts` — GET GitHub OAuth 回调

### 个人资料 (`api/profile/`)
- `route.ts` — PUT 更新资料
- `password/route.ts` — PUT 修改密码
- `avatar/upload/route.ts` — POST 上传头像
- `avatar/preset/route.ts` — POST 设置预设头像

### 管理后台 (`api/admin/`)
- `users/route.ts` — GET 用户列表 / POST 创建用户
- `users/[id]/route.ts` — GET 用户详情 / PUT 编辑 / DELETE 删除
- `users/[id]/disable/route.ts` — POST 禁用用户
- `users/[id]/enable/route.ts` — POST 启用用户
- `users/[id]/reset-password/route.ts` — POST 自定义重置密码 (root only)
- `users/[id]/reset-password-default/route.ts` — POST 重置为默认密码
- `events/route.ts` — GET 活动列表 / POST 创建活动
- `events/[id]/route.ts` — PUT 编辑 / DELETE 删除活动
- `notifications/route.ts` — POST 群发通知
- `password-resets/route.ts` — GET 重置申请列表
- `password-resets/[id]/approve/route.ts` — POST 批准重置
- `password-resets/[id]/reject/route.ts` — POST 拒绝重置
- `actions/route.ts` — GET 审计日志 (root only)
- `actions/[id]/route.ts` — DELETE 删除日志 (root only)
- `forum/categories/route.ts` — POST 创建版块
- `forum/categories/[id]/route.ts` — PUT 编辑 / DELETE 删除版块
- `forum/topics/route.ts` — GET 主题列表 / POST 管理操作
- `forum/topics/[id]/route.ts` — DELETE 硬删除
- `forum/topics/[id]/hide/route.ts` — POST 隐藏
- `forum/topics/[id]/restore/route.ts` — POST 恢复
- `forum/topics/[id]/pin/route.ts` — POST 置顶
- `forum/topics/[id]/feature/route.ts` — POST 加精
- `forum/replies/[id]/route.ts` — PUT 编辑 / DELETE 删除
- `forum/replies/[id]/hide/route.ts` — POST 隐藏
- `forum/replies/[id]/restore/route.ts` — POST 恢复

### 活动公开接口 (`api/events/`)
- `route.ts` — GET 活动列表
- `[id]/route.ts` — GET 活动详情
- `[id]/register/route.ts` — POST 报名活动
- `[id]/registration/route.ts` — GET 报名状态
- `me/registered/route.ts` — GET 我的报名

### 论坛接口 (`api/forum/`)
- `categories/route.ts` — GET 版块列表
- `topics/route.ts` — GET 主题列表 / POST 创建主题
- `topics/[id]/route.ts` — GET 主题详情
- `topics/[id]/replies/route.ts` — GET 回复列表
- `like/route.ts` — POST 点赞/取消
- `favorite/route.ts` — POST 收藏/取消
- `favorites/route.ts` — GET 收藏列表
- `upload/route.ts` — POST 图片上传
- `users/[id]/topics/route.ts` — GET 用户主题
- `users/[id]/replies/route.ts` — GET 用户回复
- `replies/[id]/route.ts` — PUT 编辑 / DELETE 删除
- `replies/[id]/nested/route.ts` — GET 楼中楼
- `images/[filename]/route.ts` — GET 论坛图片

### 通知 (`api/notifications/`)
- `route.ts` — GET 通知列表
- `unread-count/route.ts` — GET 未读数
- `[id]/read/route.ts` — POST 标记已读
- `read-all/route.ts` — POST 全部已读

### 头像 (`api/avatars/`)
- `[filename]/route.ts` — GET 头像文件

---

## 服务端模块（`src/server/`）

```
src/server/
├── db.ts                       # SQLite 单例 + schema 初始化 + seed 数据
├── admin.ts                    # 管理员：用户 CRUD · 审计日志
├── profile.ts                  # 个人资料更新
├── events.ts                   # 活动管理 + 自动归档
├── notifications.ts            # 消息通知
├── mail.ts                     # 邮件发送
├── auth/                       # 认证模块
│   ├── identity.ts             # 密码哈希 · 用户 CRUD · session 管理
│   ├── verification-code.ts    # 注册验证码
│   ├── password-reset.ts       # 密码重置申请-审批
│   ├── oauth.ts                # GitHub OAuth
│   └── index.ts                # barrel re-export
├── forum/                      # 论坛模块
│   ├── shared.ts               # 类型定义 · 常量 · IP HMAC
│   ├── categories.ts           # 版块 CRUD
│   ├── topics.ts               # 主题 CRUD · 浏览计数
│   ├── replies.ts              # 回复 CRUD · 楼中楼
│   ├── reactions.ts            # 点赞 · 收藏
│   ├── moderation.ts           # 管理员审核
│   ├── mentions.ts             # @ 提及扫描与通知
│   ├── user-data.ts            # 用户主页论坛数据
│   ├── uploads.ts              # 论坛图片上传/读取
│   └── index.ts                # barrel re-export
└── ...
```

---

## 前端组件（`src/components/`）

### 全局组件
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

### 论坛组件（`src/components/forum/`）
| 文件 | 说明 |
|------|------|
| `markdown-editor-base.tsx` | Markdown 编辑器基础版 |
| `markdown-editor.tsx` | Markdown 编辑器完整版 |
| `markdown-renderer.tsx` | Markdown 渲染器 |
| `topic-item.tsx` | 主题列表项 |
| `reply-item.tsx` | 回复项（含楼中楼） |
| `forum-actions.tsx` | 论坛操作栏（点赞/回复/编辑/删除） |
| `admin-forum-panel.tsx` | 管理员论坛面板 |
| `profile-forum-tab.tsx` | 个人主页论坛 Tab |
| `category-card.tsx` | 版块卡片 |

---

## 工具模块（`src/lib/`）

```
src/lib/
├── utils.ts                    # 日期格式化（formatDate/formatDateTime/formatRelativeTime）
├── security.ts                 # 速率限制 · Origin 校验 · 输入校验
├── image-utils.ts              # 图片魔数校验
├── shared/                     # 前后端共享模块
│   ├── types.ts                # 共享类型（User, ActivityParticipation）
│   ├── forum-types.ts          # 论坛类型定义
│   ├── auth-constants.ts       # 认证常量
│   ├── user-fields.ts          # 用户字段校验 + 长度限制
│   ├── pagination.ts           # 分页工具
│   ├── ui-constants.ts         # UI 常量（INPUT_CLASS 等）
│   └── index.ts                # barrel re-export
├── client/                     # 客户端 hooks
│   ├── use-collapsing-hero.ts  # Hero 收缩动画 hook
│   └── index.ts                # barrel re-export
└── config/                     # 配置
    ├── avatar-presets.ts       # 预设头像列表
    ├── admin-avatars.ts        # 管理员头像彩蛋
    ├── header-images.ts        # 页首背景图配置
    └── index.ts                # barrel re-export
```

---

## 脚本（`scripts/`）

| 文件 | 说明 |
|------|------|
| `dev.mjs` | 开发服务器启动 |
| `build.mjs` | 构建脚本 |
| `start.mjs` | 生产服务器启动 |
| `prepare.mjs` | 仅安装依赖 |
| `create-admin.mjs` | CLI 创建/提升管理员 (admin) |
| `create-root.mjs` | CLI 创建超级管理员 (root) |

---

## 部署配置（`deploy/`）

| 文件 | 说明 |
|------|------|
| `Dockerfile` | 两阶段构建（builder + runner），node:20-slim |
| `docker-compose.yml` | Caddy + 应用一键部署 |
| `Caddyfile` | Caddy 反向代理（自动 HTTPS + 安全头） |
| `.dockerignore` | Docker 构建忽略 |
| `.env.example` | Docker 环境变量模板 |

---

## 静态资源（`public/`）

| 目录/文件 | 说明 |
|------|------|
| `logo.png` | 站点 Logo |
| `avatars/` | 默认 & 预设头像文件 |
| `headers/` | 页首背景图（通过 header-images.ts 配置） |

---

## 数据库

数据库文件位于 `data/app.db`，首次启动自动创建并初始化 schema 和 seed 数据。

详细表结构见 [API 接口参考](api-reference.md#数据库表)。