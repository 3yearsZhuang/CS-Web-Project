# 项目重构规划总结报告

> 生成日期：2026-07-27（最近更新：2026-07-27，反映模块化重构和根目录精简）
> 范围：全量代码审查 + 架构分析 + 安全审计 + 代码简化分析

---

## 一、项目概况

**fztbucs-projects** — 高校计算机协会门户网站，基于 Next.js 16 App Router 的全栈应用。

| 指标 | 数值 |
|------|------|
| 总文件数（src/） | ~220 个 |
| 页面路由 | 23 个 |
| API 端点 | ~100 个（已迁移到 modules，app/api 仅 re-export） |
| React 组件 | ~38 个 |
| Server 模块 | ~40 个文件（全部位于 src/modules/*/server/） |
| 数据库表 | 18 张 |
| 代码总行数（估算） | ~15,000+ |
| 业务模块 | 12 个（admin/auth/blog/events/forum/join/members/notification/tools/announcement） |
| 测试 | 71 单元测试（tests/）+ E2E（tests/e2e/） |

### 根目录结构（精简后）

```
.
├── Dev-docs/              # 14 份设计与开发文档（统一 Devdocs-xxx-xxx.md 命名）
├── deploy/                # Docker / Caddy / Litestream 部署配置
├── public/                # 静态资源（头像预设、logo）
├── scripts/               # Node.js 工具脚本（dev/start/build/create-user 等）
├── src/                   # 源代码
│   ├── app/               # Next.js App Router（页面 + API re-export 层）
│   ├── components/        # React 组件
│   ├── lib/               # 通用工具（security/utils/shared/config/client）
│   ├── modules/           # 12 个业务模块（api/server/types）
│   ├── shared/            # 全局共享基础设施（db.ts、mail.ts、migrations.ts、role-types.ts、db/）
│   └── server.ts          # 自定义 Node.js 服务器入口
├── tests/                 # 所有测试
│   ├── e2e/               # Playwright E2E 测试
│   ├── blog-points.test.ts
│   ├── permissions.hunt.test.ts
│   └── totp.test.ts
├── README.md
├── package.json
├── next.config.ts
├── tsconfig.json
├── vitest.config.ts
├── playwright.config.ts
├── eslint.config.mjs
├── postcss.config.mjs
└── .env.example
```

---

## 二、配套文档索引

| 文档 | 路径 | 说明 |
|------|------|------|
| **新开发者入职指南** | [Devdocs-onboarding-guide.md](Devdocs-onboarding-guide.md) | 第一天快速上手 |
| **模块化分离分析** | [Devdocs-modular-analysis.md](Devdocs-modular-analysis.md) | 12 个业务模块 · 10 个耦合问题 · 4 阶段迁移方案 |
| **代码简化分析** | [Devdocs-code-simplification.md](Devdocs-code-simplification.md) | 5 大维度 · 16 项行动清单 |
| **安全审计报告** | [Devdocs-security-audit.md](Devdocs-security-audit.md) | OWASP Top 10 · 4 高 7 中 5 低 · 16 项加固清单 |
| 项目结构文档 | [Devdocs-project-structure.md](Devdocs-project-structure.md) | 目录结构速查 |
| API 接口参考 | [Devdocs-api-reference.md](Devdocs-api-reference.md) | 全部端点 + 速率限制 |
| 部署指南 | [Devdocs-deployment-guide.md](Devdocs-deployment-guide.md) | Docker + Caddy + Litestream |
| 设计规范 | [Devdocs-design-spec.md](Devdocs-design-spec.md) | 编辑式技术极简设计系统 |
| 角色权限 | [Devdocs-role-permissions.md](Devdocs-role-permissions.md) | RBAC 权限矩阵 |
| 迭代路线图 | [Devdocs-iteration-roadmap.md](Devdocs-iteration-roadmap.md) | 4 阶段路线图 + ADR |
| Markdown 编辑器 | [Devdocs-markdown-editor.md](Devdocs-markdown-editor.md) | 编辑器使用场景说明 |
| Forum 规划 | [Devdocs-forum-plan.md](Devdocs-forum-plan.md) | 论坛功能规划 |
| 项目规则 | [Devdocs-project-rules.md](Devdocs-project-rules.md) | 工程约束与规范 |
| 本报告 | [Devdocs-restructuring-summary.md](Devdocs-restructuring-summary.md) | 重构总结 |

---

## 三、已完成的模块化重构成果

### 3.1 模块迁移（2026-07-27 完成）

将 `src/server/` 下的业务实现按归属迁移到 `src/modules/*/server/`：

| 模块 | server 文件数 | 关键文件 |
|------|:---:|------|
| admin | 6 | audit.ts、users.ts、roles.ts、password-reset.ts、require.ts |
| auth | 6 | identity.ts、oauth.ts、totp.ts、verification-code.ts、password-reset.ts |
| blog | 5 | posts.ts、likes.ts、series.ts、utils.ts |
| events | 5 | crud.ts、registration.ts、checkin.ts、archive.ts |
| forum | 10 | topics.ts、replies.ts、categories.ts、moderation.ts、reactions.ts、uploads.ts、mentions.ts、user-data.ts |
| notification | 2 | index.ts、notification-events.ts（事件总线） |
| announcement/join/members | 3 | index.ts |
| tools | — | API 路由实现位于 modules/tools/api/ |

### 3.2 基础设施迁移

- `src/server/db.ts` → `src/shared/db.ts`
- `src/server/db/` → `src/shared/db/`（schema、seeds、cleanup、seed-events-data）
- `src/server/mail.ts` → `src/shared/mail.ts`
- `src/server/migrations.ts` → `src/shared/migrations.ts`
- `src/shared/role-types.ts` 新增（UserRole / AdminRole 单一来源）

### 3.3 API 路由 re-export 模式

所有 `src/app/api/**/route.ts` 已转为 re-export 模式，实际实现位于 `src/modules/*/api/`：

```typescript
// src/app/api/admin/users/route.ts
export { GET } from '@/modules/admin/api/users/route';
export const runtime = 'nodejs';
```

### 3.4 类型统一

- `UserRole` 统一到 `src/shared/role-types.ts`（6 角色：user/admin/root/content_moderator/exam_admin/task_publisher）
- `auth/types` 和 `user/types` 均改为 re-export 共享定义
- `SafeUser` 合并为 `type SafeUser = User`（指向 user/types 的单一接口）

### 3.5 测试目录统一

- 单元测试：`tests/*.test.ts`（3 个文件，71 个用例）
- E2E 测试：`tests/e2e/*.spec.ts`（Playwright）
- `vitest.config.ts` include: `{src,tests}/**/*.{test,spec}.{ts,tsx}`
- `playwright.config.ts` testDir: `./tests/e2e`

---

## 四、架构健康度评分（更新后）

| 维度 | 评分 | 说明 |
|------|:----:|------|
| **安全性** | ⭐⭐⭐⭐⭐ 9/10 | scrypt + 参数化查询 + 安全头 + 审计日志；CSRF/速率限制全覆盖 |
| **模块化** | ⭐⭐⭐⭐⭐ 9/10 | 12 个业务模块独立，API re-export，事件总线解耦通知 |
| **代码质量** | ⭐⭐⭐⭐☆ 8/10 | TypeScript 全覆盖、Zod 校验、单一类型来源 |
| **可维护性** | ⭐⭐⭐⭐⭐ 9/10 | 模块边界清晰、文档完善（14 份）、根目录精简 |
| **可扩展性** | ⭐⭐⭐⭐☆ 8/10 | 模块化结构便于新增功能，re-export 层降低耦合 |

---

## 五、已修复问题清单

### 安全（已完成）

1. ✅ **2FA verify endpoint Origin CSRF 防护** — `assertAllowedOrigin` 已加
2. ✅ **2FA 端点速率限制** — `twoFactorLimiter` 5次/分钟
3. ✅ **ALLOWED_ORIGINS 生产硬失效** — 不再回退 localhost
4. ✅ **2FA 登录模式** — TOTP 验证不重传密码

### 代码简化（已完成）

5. ✅ **Forum 类型定义统一** — 移至 `modules/forum/types/`
6. ✅ **EventItem 类型归位** — 移至 `modules/events/types/`
7. ✅ **EASE 常量集中** — `lib/shared/ui-constants.ts`
8. ✅ **删除 6 个未使用组件** — field/modal-shell/empty-state/loading-state/pagination/collapsing-hero
9. ✅ **删除未使用依赖** — highlight.js（仅 rehype-highlight 传递依赖）

### 模块化（已完成）

10. ✅ **通知模块事件总线解耦** — `notification-events.ts` 处理 event.created/event.registered/user.registered
11. ✅ **审计模块隔离** — `logAdminAction` 仅在 admin 模块内
12. ✅ **admin API 分层** — 管理路由在 app/api/admin/，实现在 modules/admin/api/
13. ✅ **认证模块独立** — 完整迁移到 `src/modules/auth/`

---

## 六、后续建议

1. **文档同步**：每次重大变更后更新 `Devdocs-project-structure.md` 和 `README.md`
2. **模块 README 维护**：各模块 README.md 已就位，新增功能时同步更新
3. **测试覆盖扩展**：目前 71 个单元测试覆盖核心安全逻辑，可扩展到 forum/events 业务逻辑
4. **E2E 测试扩充**：当前仅 1 个 core-flows.spec.ts，可按模块增加

---

*本报告与以下文档配套使用：[Devdocs-onboarding-guide.md](Devdocs-onboarding-guide.md) · [Devdocs-modular-analysis.md](Devdocs-modular-analysis.md) · [Devdocs-code-simplification.md](Devdocs-code-simplification.md) · [Devdocs-security-audit.md](Devdocs-security-audit.md)*
