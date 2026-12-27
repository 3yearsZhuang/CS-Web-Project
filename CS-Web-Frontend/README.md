# CS-Web-Frontend

> 计算机协会官网前端 — Next.js BFF 薄转发层
>
> 编辑式技术极简美学的校园技术社区官网，融合工业终端质感与粒子莫比乌斯环视觉元素。


## 快速开始

环境要求：Node.js 22+（与根仓 `CS-Web-Frontend/package.json` 的 `engines.node` 一致）· pnpm 9+

```bash
pnpm install          # 安装依赖
cp .env.example .env  # 复制环境变量模板
pnpm dev              # 启动开发服务器 → http://localhost:2333
```

> 前端为 BFF，需后端 FastAPI 运行才能完整工作。推荐在根仓库用 `make dev-up` 并行启动前后端（后端 :9000 / 前端 :2333）；或单独启动后端（见 [根 README](../README.md)）。需配置 `BACKEND_URL` 指向后端。

生产部署：

```bash
pnpm build            # 构建生产版本
pnpm start            # 启动生产服务器
```

`pnpm clean --dry-run` 预览 `.build`、`dist`、覆盖率和浏览器测试输出，`pnpm clean` 释放这些生成目录及 TypeScript 增量文件。依赖重装使用独立的 `pnpm install --frozen-lockfile`。先停止开发服务、生产服务及构建进程，macOS/Linux 清理入口会检查打开的输出文件，Windows 需自行确认进程已停止。任务验收后按需执行清理，并记录仍需保存的产物。

清理回归随 `pnpm test` 执行。测试工作进程显式关闭 Node 实验性 Web Storage，以兼容 jsdom。

管理员账号通过 CLI 创建，详见「常用命令」。

内网穿透（Cloudflare Tunnel）：

```bash
pnpm tunnel           # 一键启动内网穿透，自动更新 .env 中的公网地址
pnpm tunnel --port 3000  # 指定端口（默认 2333）
```

> 前置条件：需先启动本地服务器（`pnpm dev`）。运行 `pnpm tunnel` 会自动清理旧进程、启动 Cloudflare Tunnel、提取公网地址并更新 `.env` 中的 `ALLOWED_ORIGINS` 和 `NEXT_PUBLIC_SITE_URL`。


## 图片上传

头像和社区编辑器使用[图片预检规则](src/shared/utils/image-upload.ts)，允许 JPEG、PNG、WebP 和 GIF。文件名须带对应格式列表内的后缀。头像最大 2 MiB，社区最大 5 MiB。前端通过 `@3yearsz/media` 检查文件元数据，后端保留独立内容校验。安装时需保留仓库中的 `vendor/` 和锁文件。

## 资源提交

[资源弹窗](src/modules/tools/ui/submit-resource-modal.tsx) 分为链接和文件两种方式。链接表单保留标题、描述、分类与标签。选择文件时仅在本地使用 [Media 预检](src/modules/tools/ui/resource-upload.ts)，提交审核后才发送一次 multipart 请求。标题、描述、分类与技术标签随文件一次提交，标题留空时使用文件名。新上传的文件通过同源代理逐次检查审核状态后下载，禁止缓存。切换回链接方式会移除所选文件并保留之前填写的链接草稿。

文件后缀允许 PDF、DOC、DOCX、PPT、PPTX、ZIP 和 MD，最大 50 MiB。前端接受上传接口的 200 和 201，仍由后端校验并审核。提交成功表示记录已创建，文件地址由后端返回，不能据此判断下载是否可用。

## 活动月历

[月历组件](src/modules/events/ui/month-calendar.tsx) 使用仓内 `@3yearsz/calendar` 生成周一开始的 42 个日期格。活动日期按公历字段分组，今天按设备本地日期判断。通过 `TZ=Pacific/Apia pnpm exec vitest run --execArgv=--no-experimental-webstorage src/modules/events/ui/month-calendar.test.tsx` 检查闰日、跨年选择和跳日时区。

## 项目架构

前端为 **BFF（Backend-for-Frontend）薄转发层**，基于 Next.js 16 App Router；业务数据、认证、邮件均由后端 FastAPI + PostgreSQL 承载（前后端职责边界与架构图见根仓库 [README.md](../README.md) 的「架构」章节）。前端 API 路由（`src/app/api/**/route.ts`）统一通过 [`shared/backend-client.ts`](src/shared/backend-client.ts) 代理到后端（注入 JWT、401 静默刷新、snake_case→camelCase 翻译）。

- 业务模块：位于 `src/modules/`，按业务域拆分（admin / announcement / auth / community / events / join / notification / tools / user）。其中 `community` 已扁平化合并原 forum / blog / members 三个子域
- 共享基础设施：`src/shared/`（BFF 客户端 / 安全 / 配置 / hooks）。其中 `db/`、`utils/mail.ts`、`events/` 为迁移前单体遗留代码，**运行时不被任何 API 路由引用**，待清理
- 测试：`tools/tests/`（Vitest 单元 + Playwright E2E）

> 详细前端结构见 [架构文档](tools/docs/FrontDoc-01-Arch.md)；全栈部署见根仓库 [docs/RootDoc-Deploy.md](../docs/RootDoc-Deploy.md)。


## 页面

| 路由 | 说明 |
|------|------|
| `/` | 首页 — 极简单屏 Hero + 粒子莫比乌斯环 |
| `/about` | 关于 — 社团故事 · 信念 · 六大方向 · 流程 · 报名 |
| `/events` | 活动 — 年度计划 · 往期回顾 · 时间轴/月历双视图 |
| `/events/[id]` | 活动详情 |
| `/login` | 登录/注册 |
| `/profile` | 个人资料（需登录） |
| `/admin` | 管理后台（需 admin/root） |
| `/notifications` | 消息通知（需登录） |
| `/community` | 社区聚合页 — Feed 流 |
| `/community` | 社区首页 — 版块列表 · 最近主题 |
| `/community/[category]` | 版块详情 — 主题列表 |
| `/community/[category]/[topicId]` | 主题详情 — 主帖 · 回复 · 楼中楼 |
| `/community/new` | 发新内容 |
| `/community/series/[slug]` | 系列详情 — Markdown 渲染 |
| `/community/members` | 成员名录 |
| `/tools` | 工具集首页 |
| `/tools/exam` | 题库 |
| `/tools/exam/[id]` | 考试详情 |
| `/tools/resource` | 资源库 |
| `/tools/task` | 任务发布板 |
| `/tools/auxilio` | Auxilio 学习助手 |
| `/join` | 入社申请 |
| `/users/[id]` | 用户主页 |


## 技术栈

| 层 | 技术 |
|----|------|
| 框架 | Next.js 16 · App Router · React 19 |
| 样式 | Tailwind CSS v4 · CSS 变量双主题 |
| 动画 | Motion (Framer Motion 下一代) |
| 数据库 | 无本地业务库——前端为 BFF，业务数据由后端 PostgreSQL 承载（`better-sqlite3` 依赖已于 2026-08-07 移除，前端零 SQLite） |
| 认证 | BFF 以 HttpOnly Cookie 托管后端签发的 JWT 双 token · 401 静默刷新（签发/校验/轮换均由后端处理） |
| 邮件 | 由后端 aiosmtplib 承载（前端 `nodemailer` 为迁移前遗留，运行时未使用） |
| 测试 | Vitest（单元，441+）· Playwright（E2E） |
| 代码检查 | ESLint 9 · TypeScript 5 |
| 日志/监控 | pino 结构化日志（NDJSON）· 请求 ID 链路 · 健康检查 `/api/health`（转发后端）· 错误率监控 · 可选 Sentry（`SENTRY_DSN` 动态接入） |


## 认证与权限

### 角色

- `user` — 普通用户（默认）
- `admin` — 标准管理员（用户/活动/社区管理）
- `root` — 超级管理员（唯一，不可删除，拥有审计日志和角色管理权限）
- `content_moderator` — 内容审核员（社区审核）
- `exam_admin` — 考试管理员（题目/考试管理）
- `task_publisher` — 任务发布员（任务管理）

> 角色类型统一由 `src/shared/types/role-types.ts` 定义，确保单一来源。

### 权限矩阵

| 操作 | user | admin | root | 细粒度角色 |
|------|------|-------|------|------------|
| 浏览活动 | ✅ | ✅ | ✅ | ✅ |
| 报名活动 | ✅ | ✅ | ✅ | ✅ |
| 社区发帖/回复 | ✅ | ✅ | ✅ | ✅ |
| 管理用户（禁用/启用/编辑） | ❌ | ✅（不能操作管理员） | ✅ | ❌ |
| 管理活动（创建/编辑/删除） | ❌ | ✅ | ✅ | ❌ |
| 管理社区（版块/主题审核） | ❌ | ✅ | ✅ | ❌ |
| 管理社区（审核/置精/删除） | ❌ | ✅ | ✅ | ✅(content_moderator) |
| 管理考试（创建/发布/结束） | ❌ | ✅ | ✅ | ✅(exam_admin) |
| 管理任务（创建/发布/关闭） | ❌ | ✅ | ✅ | ✅(task_publisher) |
| 角色权限管理 | ❌ | ❌ | ✅ | ❌ |
| 社区发文 | ✅ | ✅ | ✅ | ✅ |
| 任务认领 | ✅ | ✅ | ✅ | ✅ |
| 群发通知 | ❌ | ✅ | ✅ | ❌ |
| 审批密码重置 | ❌ | ✅（不能审批自己） | ✅ | ❌ |
| 审计日志（查看/删除） | ❌ | ❌ | ✅ | ❌ |
| 自定义重置密码 | ❌ | ❌ | ✅ | ❌ |
| 删除管理员 | ❌ | ❌ | ✅ | ❌ |

### 保护机制

| 保护 | 说明 |
|------|------|
| SELF_DEMOTE | 管理员不能降级自己 |
| SELF_DISABLE | 管理员不能禁用自己 |
| SELF_DELETE | 管理员不能删除自己 |
| SELF_APPROVE | 管理员不能批准自己的密码重置申请 |
| LAST_ADMIN | 禁止降级/禁用/删除最后一个活跃管理员 |
| ADMIN_CROSS_PROTECT | 管理员不能禁用/重置其他管理员的密码 |


## 环境变量

> 跨端必填密钥（`SECRET_KEY` / `DATABASE_PASSWORD` / `TOTP_ENCRYPTION_KEY` / `AUTH_SESSION_SECRET` 等）的生成与全量清单见仓库根 README「安装 · 生成必填密钥」，以根仓为唯一事实源。下表仅列前端侧变量。

| 变量 | 说明 | 默认 |
|------|------|------|
| `BACKEND_URL` | BFF 转发的后端 FastAPI 地址 | `http://localhost:9000` |
| `NEXT_PUBLIC_SITE_URL` | 站点 URL（metadata base URL） | `http://localhost:2333` |
| `ALLOWED_ORIGINS` | Origin 白名单（逗号分隔，POST 端点防 Login CSRF） | `http://localhost:2333,http://localhost:3000` |
| `TRUST_PROXY` | 是否信任反向代理头（Caddy/Nginx 后须 true） | `false` |
| `SENTRY_DSN` | Sentry 错误监控（可选，运行时动态导入，留空不启用） | 未启用 |

> 以下为迁移前单体遗留变量，运行时**不被任何 API 路由引用**（认证/邮件/OAuth 已由后端承载），待后续清理：`AUTH_SESSION_SECRET`、`SMTP_HOST/PORT/USER/PASS/FROM`、`PASSWORD_RESET_DEFAULT`、`GITHUB_CLIENT_ID/SECRET/CALLBACK_URL`（`SQLITE_DB_PATH` 已随 SQLite 清理于 2026-08-07 移除）。


## 常用命令

| 命令 | 说明 |
|------|------|
| `pnpm dev` | 启动开发服务器（端口 2333） |
| `pnpm build` | 构建生产版本 |
| `pnpm start` | 启动生产服务器 |
| `pnpm tunnel` | 一键启动 Cloudflare Tunnel 内网穿透 |
| `pnpm create-user --role admin` | CLI 创建/提升管理员 |
| `pnpm create-user --role root` | CLI 创建超级管理员 |
| `pnpm seed` | 填充工具集种子数据 |
| `pnpm e2e` | 运行 E2E 测试（Playwright） |
| `pnpm validate` | TS 类型检查 + ESLint（并行） |
| `pnpm test` | 运行单元测试（Vitest） |
| `pnpm lint` | ESLint 检查 |
| `pnpm ts-check` | TypeScript 类型检查 |
| `pnpm deploy:build` | 构建部署镜像（Docker Compose，tools/deploy） |
| `pnpm deploy:up` | 启动部署（应用 + Caddy 反向代理） |
| `pnpm deploy:down` | 停止部署 |
| `pnpm deploy:logs` | 跟踪部署日志 |


## 测试

```
tools/tests/
├── e2e/                         # Playwright E2E（auth/core-flows/events/exam/community + global-setup）
├── announcement.test.ts         # 公告模块
├── community-points.test.ts     # 社区积分逻辑
├── events.test.ts               # 活动 CRUD/报名/归档日期兼容
├── exam.test.ts                 # 考试模块
├── join.test.ts                 # 入社申请
├── mask.test.ts                 # 数据脱敏
├── password-policy.test.ts      # 密码策略与历史复用
├── permissions-hunt.test.ts     # 角色权限漏洞修复验证
├── proxy-headers.test.ts        # 反向代理头清理
├── resource.test.ts             # 资源站
├── security.test.ts             # 安全工具单元测试
├── task.test.ts                 # 任务发布板
└── totp.test.ts                 # TOTP 双因素认证
```


## 文档

所有开发文档位于 `tools/docs/`。

| 文档 | 说明 |
|------|------|
| [架构 + API 文档](tools/docs/FrontDoc-01-Arch.md) | 目录结构、路由、模块分析、完整 API 端点与契约 |
| [安全文档](tools/docs/FrontDoc-02-Sec.md) | 安全审计（OWASP）+ 角色体系、权限矩阵与不变量 |
| [运维文档](tools/docs/FrontDoc-Ops.md) | 部署指南 + SLO 与错误预算 + 运维 Runbook（回滚/故障处置） |
| [演进与 ADR](../docs/RootDoc-ADR.md) | 已完成功能 + 未来迭代规划 + 架构决策记录（ADR-001~019） |
| [Markdown 编辑器](tools/docs/FrontDoc-01-Arch.md) | 编辑器与统一渲染契约（见前端架构文档） |
| [入职指南 + 项目规则](../docs/Onboarding.md) | 新开发者快速上手 + 开发约定、模块协作规范、防再犯清单（根级手册，含附录 A 前端工程规则） |
| [PG 数据迁移](../docs/archive/RootDoc-MigEval.md) | SQLite → PostgreSQL 迁移历史记录（已归档：迁移完成，脚本已删除） |
| [国际化 i18n](tools/docs/FrontDoc-03-Conv.md) | next-intl 无路由模式 + 三处同步 + 标准迁移流程 |
| [变更日志](../CHANGELOG.md) | 版本变更记录（根仓唯一权威，前端不再维护独立 CHANGELOG） |


## 全站搜索

全站搜索使用 `@3yearsz/search` 管理 300 毫秒防抖。查询不足两个字符、切换范围、关闭面板或卸载会取消旧请求。接口与分组规则不变。

## 许可证

私有项目，未经授权不得用于商业用途。
