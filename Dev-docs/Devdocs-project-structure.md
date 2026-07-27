# 项目结构

> 最后更新：2026-07-27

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
| `/blog` | `blog/page.tsx` | 技术博客 — 文章列表 · 分类筛选 · 搜索 |
| `/blog/[slug]` | `blog/[slug]/page.tsx` | 博客详情 — Markdown 渲染 · 目录导航 · 点赞 |
| `/tools` | `tools/page.tsx` | 工具集首页 — 考试 · 资源 · 任务 · Auxilio |
| `/tools/exam` | `tools/exam/page.tsx` | 题库 — 按标签筛选 · 在线答题 |
| `/tools/exam/[id]` | `tools/exam/[id]/page.tsx` | 考试详情 — 答题 · 结果 · 排名 |
| `/tools/resource` | `tools/resource/page.tsx` | 资源库 — 上传 · 下载 · 审核 |
| `/tools/task` | `tools/task/page.tsx` | 任务发布板 — 认领 · 审核 · 积分 |
| `/tools/auxilio` | `tools/auxilio/page.tsx` | Auxilio 学习助手 — 薄弱点分析 · 资源推荐 |
| `/members` | `members/page.tsx` | 成员名录 — 技术方向 · 活跃度 |
| `/join` | `join/page.tsx` | 入社申请 — 技术方向 · 联系方式 |
| `/users/[id]` | `users/[id]/page.tsx` | 用户主页 — 个人信息 · 发帖 · 回复 |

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

### 双因素认证 (`api/auth/2fa/`)
- `route.ts` — GET 查询 2FA 状态
- `setup/route.ts` — POST 初始化 2FA（生成 secret + QR + backup codes）
- `verify/route.ts` — POST 验证码（设置确认 / 登录验证）
- `disable/route.ts` — POST 禁用 2FA
- `backup-codes/route.ts` — POST 重新生成备用码

### 博客 (`api/blog/`)
- `route.ts` — GET 已发布文章列表 / POST 创建草稿
- `[slug]/route.ts` — GET 详情 / PUT 编辑 / DELETE 删除
- `[slug]/like/route.ts` — POST 点赞/取消
- `series/route.ts` — GET 系列列表 / POST 创建系列

### 工具集 (`api/tools/`)
- `exam/route.ts` — GET 题库列表
- `exam/[id]/route.ts` — GET 考试详情
- `exam/[id]/submit/route.ts` — POST 提交答卷
- `exam/[id]/my-results/route.ts` — GET 我的成绩
- `resource/route.ts` — GET 资源列表
- `resource/upload/route.ts` — POST 上传资源
- `task/route.ts` — GET 任务列表
- `task/[id]/route.ts` — GET 任务详情
- `task/[id]/claim/route.ts` — POST 认领 / DELETE 取消认领
- `task/[id]/claims/route.ts` — GET 任务认领列表
- `task/claims/route.ts` — GET 我的认领
- `points/route.ts` — GET 个人积分
- `points/leaderboard/route.ts` — GET 排行榜
- `auxilio/route.ts` — GET 学习分析

### 成员与入社 (`api/members/`, `api/join/`)
- `members/route.ts` — GET 成员名录
- `join/route.ts` — POST 提交入社申请

### 会话管理 (`api/sessions/`)
- `route.ts` — GET 活跃会话列表 / DELETE 远程登出

### 公告 (`api/announcements/`)
- `route.ts` — GET 公告列表

### 管理后台扩展 (`api/admin/`)
- `blog/route.ts` — POST 博客管理操作（publish/archive/delete）
- `join/route.ts` — POST 审批入社申请
- `tools/exam/route.ts` — GET 考试列表（管理视图）/ POST 创建考试
- `tools/exam/[id]/route.ts` — PUT 编辑 / DELETE 删除
- `tools/exam/[id]/publish/route.ts` — POST 发布考试
- `tools/exam/[id]/end/route.ts` — POST 结束考试
- `tools/exam/[id]/questions/route.ts` — GET/POST 题目管理
- `tools/exam/[id]/questions/[qid]/route.ts` — PUT/DELETE 单题管理
- `tools/exam/[id]/ranking/route.ts` — GET 排名
- `tools/resource/route.ts` — POST 资源审核
- `tools/task/route.ts` — POST 任务管理操作（create/publish/close/claim 审核）
- `events/[id]/checkin/route.ts` — POST 活动签到核销
- `events/[id]/registrations/manage/route.ts` — POST 报名管理
- `events/batch/route.ts` — POST 批量操作
- `events/stats/route.ts` — GET 活动统计
- `announcements/route.ts` — GET/POST 公告管理
- `announcements/[id]/route.ts` — PUT/DELETE 单条公告

---

## 服务端模块（`src/server/`）

```
src/server/
├── db.ts                       # SQLite 单例 + schema 初始化 + seed 数据
├── admin.ts                    # 管理员：用户 CRUD · 审计日志（兼容入口）
├── profile.ts                  # 个人资料更新
├── events.ts                   # 活动管理（兼容入口，逻辑在 events/）
├── notifications.ts            # 消息通知
├── mail.ts                     # 邮件发送
├── announcements.ts            # 全站公告/置顶
├── blog.ts                     # 博客服务（文章 CRUD · 系列 · 点赞）
├── totp.ts                     # TOTP 双因素认证（RFC 6238 · AES-256-GCM 加密）
├── points.ts                   # 积分系统（任务 · 考试 · 活动联动）
├── checkin.ts                  # 活动签到系统
├── join.ts                     # 入社申请（提交 · 审批）
├── members.ts                  # 成员名录（按技术方向筛选）
├── migrations.ts               # 数据库迁移工具（schema 版本管理）
├── db/                         # 数据库子模块
│   ├── schema.ts               # 表结构定义 + 初始化
│   ├── seeds.ts                # 种子数据
│   ├── seed-events-data.ts     # 活动种子数据
│   └── cleanup.ts              # 数据清理
├── admin/                      # 管理子模块
│   ├── users.ts                # 用户管理 CRUD
│   ├── audit.ts                # 审计日志
│   ├── require.ts              # 权限守卫（requireAuth/requireAdmin/requireRoot/requireRole）
│   └── password-reset.ts       # 密码重置审批
├── events/                     # 活动子模块
│   ├── crud.ts                 # 活动 CRUD
│   ├── registration.ts         # 报名管理
│   └── archive.ts              # 自动归档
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
├── tools/                      # 工具集模块
│   ├── exam/                   # 考试子模块
│   │   ├── crud.ts             # 试卷 CRUD · 发布/结束
│   │   ├── questions.ts        # 题库管理
│   │   ├── attempts.ts         # 答题 · 自动判分 · 排名
│   │   └── index.ts            # barrel re-export
│   ├── task/                   # 任务服务（发布 · 认领 · 审核 · 积分）
│   │   └── index.ts            # barrel re-export
│   ├── resource/               # 资源服务（上传 · 下载 · 审核）
│   │   └── index.ts            # barrel re-export
│   ├── agent/                  # Auxilio 学习助手（薄弱点分析 · 资源推荐）
│   │   └── index.ts            # barrel re-export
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
| `collapsing-hero.tsx` | Hero 折叠组件（滚动收缩 + 标题渐隐） |
| `loading-state.tsx` | 加载状态骨架屏 |
| `empty-state.tsx` | 空状态占位 |
| `pagination.tsx` | 分页组件 |
| `modal-shell.tsx` | 模态框外壳（可访问性 + 动画） |
| `field.tsx` | 表单字段（Label + 输入框 + 错误提示） |
| `two-factor-settings.tsx` | 2FA 设置面板（QR + 验证码 + 备用码） |
| `announcement-banner.tsx` | 全站公告横幅 |
| `tech-tag-selector.tsx` | 技术方向标签选择器 |

### 管理后台组件（`src/components/admin/`）
| 文件 | 说明 |
|------|------|
| `admin-users-panel.tsx` | 用户管理面板 |
| `admin-events-panel.tsx` | 活动管理面板 |
| `admin-notifications-panel.tsx` | 通知管理面板 |
| `admin-logs-panel.tsx` | 审计日志面板 |
| `shared.tsx` | 管理面板共享组件 |
| `types.ts` | 管理后台类型定义 |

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

### 工具集组件（`src/components/tools/`）
| 文件 | 说明 |
|------|------|
| `admin-tools-panel.tsx` | 工具集管理面板（考试/资源/任务） |

---

## 工具模块（`src/lib/`）

```
src/lib/
├── utils.ts                    # 日期格式化（formatDate/formatDateTime/formatRelativeTime）
├── security.ts                 # 速率限制 · Origin 校验 · 输入校验
├── image-utils.ts              # 图片魔数校验
├── monitoring.ts               # Sentry 错误监控封装（可选，降级 console.error）
├── shared/                     # 前后端共享模块
│   ├── types.ts                # 共享类型（User, ActivityParticipation）
│   ├── forum-types.ts          # 论坛类型定义
│   ├── auth-constants.ts       # 认证常量
│   ├── user-fields.ts          # 用户字段校验 + 长度限制
│   ├── schemas.ts              # zod 校验 schema（统一输入验证框架）
│   ├── tech-tags.ts            # 技术方向标签常量
│   ├── pagination.ts           # 分页工具
│   ├── ui-constants.ts         # UI 常量（INPUT_CLASS 等）
│   └── index.ts                # barrel re-export
├── client/                     # 客户端 hooks
│   ├── use-collapsing-hero.ts  # Hero 收缩动画 hook
│   ├── use-auth.ts             # 认证状态 hook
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
| `seed-tools.mjs` | 填充工具集种子数据（考试/资源/任务） |
| `tunnel.mjs` | Cloudflare Tunnel 内网穿透启动 |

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

详细表结构见 [API 接口参考](Devdocs-api-reference.md#数据库表)。