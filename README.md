# FZTBU CS — 计算机协会官网

编辑式技术极简美学的校园技术社区官网，融合明日方舟工业终端质感与粒子莫比乌斯环视觉元素。

---

## 快速开始

**环境要求**：Node.js 20+ · pnpm 9+

```bash
pnpm install          # 安装依赖
cp .env.example .env  # 复制环境变量模板
pnpm dev              # 启动开发服务器 → http://localhost:2333
```

生产部署：

```bash
pnpm build            # 构建生产版本
pnpm start            # 启动生产服务器
pnpm create-user --role admin   # CLI 创建/提升管理员
pnpm create-user --role root    # CLI 创建超级管理员
```

内网穿透（Cloudflare Tunnel）：

```bash
pnpm tunnel           # 一键启动内网穿透，自动更新 .env 中的公网地址
pnpm tunnel --port 3000  # 指定端口（默认 2333）
```

> 前置条件：需先启动本地服务器（`pnpm dev`），运行 `pnpm tunnel` 后会自动清理旧进程、启动 Cloudflare Tunnel、提取公网地址并更新 `.env` 中的 `ALLOWED_ORIGINS` 和 `NEXT_PUBLIC_SITE_URL`。

---

## 项目架构

基于 Next.js 16 App Router 的全栈应用，采用**模块化单体架构**：

- **业务模块**：12 个独立模块位于 `src/modules/`（admin/auth/blog/events/forum/join/members/notification/announcement/tools/user/profile）
- **API 路由**：`src/app/api/` 仅作 re-export 层，实际实现位于各模块 `api/` 目录
- **共享基础设施**：`src/shared/`（数据库/邮件/迁移/角色类型）
- **测试**：`tools/tests/`（Vitest 单元 + Playwright E2E）

详细结构见 [项目结构文档](tools/docs/Devdocs-project-structure.md)。

---

## 页面

| 路由 | 说明 |
|------|------|
| `/` | 首页 — 极简单屏 Hero + 粒子莫比乌斯环 |
| `/about` | 关于 — 社团故事 · 信念 · 六大方向 · 流程 · 报名 |
| `/events` | 活动 — 年度计划 · 往期回顾（数据库驱动） |
| `/events/[id]` | 活动详情 — Markdown 详情区 + 报名 |
| `/login` | 登录/注册 — 邮箱验证码注册 |
| `/profile` | 个人资料 — 头像 · 简介 · 改密（需登录） |
| `/admin` | 管理后台 — 9 个 Tab：角色/用户/活动/通知/论坛/工具/入社/公告/审计（需 admin/root） |
| `/notifications` | 消息通知（需登录） |
| `/forum` | 论坛首页 — 版块列表 · 最近主题 |
| `/forum/[category]` | 版块详情 — 主题列表 · 发帖入口 |
| `/forum/[category]/[topicId]` | 主题详情 — 主帖 · 回复 · 楼中楼 |
| `/forum/new` | 发新帖 — 版块选择 · Markdown 编辑器 |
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

---

## 技术栈

| 层 | 技术 |
|----|------|
| 框架 | Next.js 16 · App Router · React 19 |
| 样式 | Tailwind CSS v4 · CSS 变量双主题 |
| 动画 | Motion (Framer Motion 下一代) |
| 数据库 | better-sqlite3（同步，无外部依赖） |
| 认证 | scrypt 密码哈希 · 服务端 session · HMAC 验证码 |
| 邮件 | nodemailer |
| 双因素认证 | TOTP (RFC 6238) · 自实现 · AES-256-GCM 加密 |
| 二维码 | qrcode |
| 测试 | Vitest（单元）· Playwright（E2E） |
| 代码检查 | ESLint 9 · TypeScript 5 |
| 错误监控 | Sentry（可选，降级 console.error） |

---

## 认证与权限

### 角色

- **user** — 普通用户（默认）
- **admin** — 标准管理员（用户/活动/论坛管理）
- **root** — 超级管理员（唯一，不可删除，拥有审计日志和角色管理权限）
- **content_moderator** — 内容审核员（论坛审核）
- **exam_admin** — 考试管理员（题目/考试管理）
- **task_publisher** — 任务发布员（任务管理）

> 角色类型统一由 `src/shared/role-types.ts` 定义，确保单一来源。

### 权限矩阵

| 操作 | user | admin | root | 细粒度角色 |
|------|------|-------|------|------------|
| 浏览活动 | ✅ | ✅ | ✅ | ✅ |
| 报名活动 | ✅ | ✅ | ✅ | ✅ |
| 论坛发帖/回复 | ✅ | ✅ | ✅ | ✅ |
| 管理用户（禁用/启用/编辑） | ❌ | ✅（不能操作管理员） | ✅ | ❌ |
| 管理活动（创建/编辑/删除） | ❌ | ✅ | ✅ | ❌ |
| 管理论坛（版块/主题审核） | ❌ | ✅ | ✅ | ❌ |
| 管理论坛（审核/置精/删除） | ❌ | ✅ | ✅ | ✅(content_moderator) |
| 管理考试（创建/发布/结束） | ❌ | ✅ | ✅ | ✅(exam_admin) |
| 管理任务（创建/发布/关闭） | ❌ | ✅ | ✅ | ✅(task_publisher) |
| 角色权限管理 [00] | ❌ | ❌ | ✅ | ❌ |
| 博客发文 | ✅ | ✅ | ✅ | ✅ |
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

---

## 环境变量

| 变量 | 说明 | 默认 |
|------|------|------|
| `SQLITE_DB_PATH` | SQLite 数据库路径 | `data/app.db` |
| `AUTH_SESSION_SECRET` | Session 签名密钥（≥32字节，生产必填） | 随机 |
| `NEXT_PUBLIC_SITE_URL` | 站点 URL | `http://localhost:2333` |
| `ALLOWED_ORIGINS` | Origin 白名单（逗号分隔） | `http://localhost:2333,http://localhost:3000` |
| `SMTP_HOST/PORT/USER/PASS/FROM` | 邮件服务配置 | 控制台输出验证码 |
| `PASSWORD_RESET_DEFAULT` | 重置后的默认密码 | `FZTBU_CS` |
| `TRUST_PROXY` | 是否信任反向代理头 | `false` |
| `TOTP_ENCRYPTION_KEY` | TOTP 密钥加密密钥（生产必填） | 随机 |
| `NEXT_PUBLIC_SENTRY_DSN` | Sentry 错误监控 DSN（可选） | 未启用 |
| `SENTRY_RELEASE` | Sentry 发布版本标识 | `dev` |
| `GITHUB_CLIENT_ID/SECRET` | GitHub OAuth 配置 | 未启用 |

---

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
| `pnpm test` | 运行单元测试（Vitest，71 用例） |
| `pnpm lint` | ESLint 检查 |
| `pnpm ts-check` | TypeScript 类型检查 |

---

## 测试

```
tools/tests/
├── e2e/
│   └── core-flows.spec.ts      # Playwright E2E
├── blog-points.test.ts         # 博客积分逻辑
├── permissions.hunt.test.ts   # 角色权限漏洞修复验证（V1-V8）
└── totp.test.ts                # TOTP 双因素认证
```

- 单元测试：`pnpm test`（Vitest，71 用例）
- E2E 测试：`pnpm e2e`（Playwright）
- 配置：`vitest.config.ts` include `{src,tools/tests}/**/*.{test,spec}`；`playwright.config.ts` testDir `./tools/tests/e2e`

---

## 文档

所有开发文档位于 `tools/docs/`，统一 `Devdocs-xxx-xxx.md` 命名规范。

| 文档 | 说明 |
|------|------|
| [项目结构](tools/docs/Devdocs-project-structure.md) | 完整目录结构与模块说明 |
| [API 接口参考](tools/docs/Devdocs-api-reference.md) | 完整 API 端点与契约 |
| [部署指南](tools/docs/Devdocs-deployment-guide.md) | 部署到生产环境 |
| [迭代路线图](tools/docs/Devdocs-iteration-roadmap.md) | 功能、安全、架构三大维度的迭代方向 |
| [角色权限设计](tools/docs/Devdocs-role-permissions.md) | 角色权限矩阵与保护机制 |
| [设计规范](tools/docs/Devdocs-design-spec.md) | 设计哲学、视觉规范、组件系统 |
| [论坛功能规划](tools/docs/Devdocs-forum-plan.md) | 论坛功能设计文档 |
| [Markdown 编辑器](tools/docs/Devdocs-markdown-editor.md) | 编辑器使用指南与场景说明 |
| [项目规则](tools/docs/Devdocs-project-rules.md) | 项目开发约定与工程规范 |
| [模块化分析](tools/docs/Devdocs-modular-analysis.md) | 12 个业务模块边界与迁移方案 |
| [代码简化分析](tools/docs/Devdocs-code-simplification.md) | 5 大维度 16 项行动清单 |
| [安全审计](tools/docs/Devdocs-security-audit.md) | OWASP Top 10 安全审计报告 |
| [入职指南](tools/docs/Devdocs-onboarding-guide.md) | 新开发者第一天快速上手 |
| [重构总结](tools/docs/Devdocs-restructuring-summary.md) | 重构规划总结报告 |

各业务模块也包含独立的 `README.md`（位于 `src/modules/*/README.md`）。

---

## 许可证

私有项目，未经授权不得用于商业用途。
