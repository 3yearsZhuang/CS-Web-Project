# 项目规则

## 禁止事项

### 1. 禁止引入 react-dev-inspector

- **原因**: react-dev-inspector 是 Webpack/Vite 时代的工具，与 Next.js 16 + Turbopack 不兼容。其 Inspector 组件会遍历整个 DOM 注入 data 属性，严重拖慢开发模式下的页面渲染（render 从毫秒级飙升到 16-24 秒）。
- **替代方案**: Next.js 本身已内置 React DevTools 集成，通过浏览器 React DevTools 扩展即可实现组件定位和调试。
- **注意**: 不仅要移除组件引用，还要从 package.json 中移除 `react-dev-inspector` 和 `@react-dev-inspector/babel-plugin` 依赖。

### 2. 禁止引入 Vite 相关依赖

- **原因**: 本项目使用 Next.js + Turbopack 作为构建工具，不兼容 Vite。引入任何 `@vite/client`、`vite`、`vite-plugin-*` 等包会导致浏览器请求 `/@vite/client` 并返回 404，污染控制台日志。
- **例外**: `vitest` 可以保留（仅用于测试，与 Next.js 构建隔离），但不要在页面或组件中 import vitest 的任何内容。

## 设计规范

所有前端开发必须严格遵守 `tools/docs/Devdocs-design-spec.md`（编辑式技术极简 & 悬浮胶囊导航设计规范）。新增页面、组件、视觉交互等均需对照设计规范 Checklist 逐项检查。

## 文档维护

完成代码修改后，必须同步更新以下文档：

- `tools/docs/Devdocs-roadmap.md` — 将已完成的功能/安全/架构项标注为 `✅`，记录完成日期
- `tools/docs/Devdocs-design-spec.md` — 如新增页面/组件，更新对应 Tab 配置表和参考文件清单
- `tools/docs/Devdocs-project-rules.md` — 如发现新的应禁止事项或工程约定，及时补充

## 编译检查

修改代码后必须运行类型检查：
```bash
pnpm run ts-check
```

## 启动项目

```bash
# 开发模式（端口 2333）
pnpm run dev

# 如果遇到端口占用或锁文件问题
lsof -i :2333 -t | xargs kill -9
rm -f .next/dev/lock
pnpm run dev
```

---

# 模块化开发规范

> 基于 `tools/docs/Devdocs-architecture.md` 设计。所有新增功能必须在对应业务模块内实现，禁止跨模块直接 import server 代码。

## 一、目录结构

```
src/
├── modules/                           # 业务模块（按领域拆分）
│   ├── auth/                          # 认证模块
│   │   ├── server/                    # 服务层（仅 server 端可用）
│   │   │   ├── identity.ts
│   │   │   ├── password-reset.ts
│   │   │   ├── verification-code.ts
│   │   │   ├── oauth.ts
│   │   │   └── index.ts              # barrel: 公开 API
│   │   ├── api/                       # API 路由
│   │   │   ├── login/route.ts
│   │   │   ├── register/route.ts
│   │   │   ├── logout/route.ts
│   │   │   ├── me/route.ts
│   │   │   ├── send-code/route.ts
│   │   │   ├── forgot-password/route.ts
│   │   │   ├── oauth/github/route.ts
│   │   │   ├── oauth/github/callback/route.ts
│   │   │   └── 2fa/
│   │   ├── types/                     # 模块共享类型（前后端共用）
│   │   │   ├── index.ts              # UserRole、SafeUser、SessionData
│   │   │   └── constants.ts          # AUTH_COOKIE_NAME、PASSWORD_MIN_LENGTH 等
│   │   └── README.md                 # 模块文档（必须）
│   │
│   ├── user/                          # 用户模块
│   │   ├── server/
│   │   │   ├── profile.ts
│   │   │   ├── user-queries.ts
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   ├── profile/
│   │   │   │   ├── route.ts
│   │   │   │   ├── password/route.ts
│   │   │   │   ├── avatar/upload/route.ts
│   │   │   │   └── avatar/preset/route.ts
│   │   │   └── users/
│   │   │       └── [id]/route.ts
│   │   ├── types/
│   │   │   └── index.ts              # User、ProfileFields、USER_LIMITS
│   │   └── README.md
│   │
│   ├── forum/                         # 论坛模块
│   │   ├── server/
│   │   │   ├── categories.ts
│   │   │   ├── topics.ts
│   │   │   ├── replies.ts
│   │   │   ├── reactions.ts
│   │   │   ├── moderation.ts
│   │   │   ├── mentions.ts
│   │   │   ├── user-data.ts
│   │   │   ├── uploads.ts
│   │   │   ├── shared.ts
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   ├── categories/route.ts
│   │   │   ├── topics/
│   │   │   ├── like/route.ts
│   │   │   ├── favorite/route.ts
│   │   │   ├── favorites/route.ts
│   │   │   ├── upload/route.ts
│   │   │   └── ...
│   │   ├── types/
│   │   │   └── index.ts              # ForumTopic、ForumReply、ForumCategory
│   │   └── README.md
│   │
│   ├── events/                        # 活动模块
│   │   ├── server/
│   │   │   ├── crud.ts
│   │   │   ├── registration.ts
│   │   │   ├── checkin.ts
│   │   │   ├── archive.ts
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   ├── events/
│   │   │   └── admin/events/
│   │   ├── types/
│   │   │   └── index.ts              # EventItem、EventRegistration、EventCheckin
│   │   └── README.md
│   │
│   ├── blog/                          # 博客模块
│   │   ├── server/
│   │   │   ├── posts.ts              # 文章 CRUD
│   │   │   ├── series.ts             # 系列管理
│   │   │   ├── likes.ts              # 点赞逻辑
│   │   │   ├── utils.ts              # extractTOC、generateSlug
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   ├── blog/
│   │   │   └── admin/community/community/blog/
│   │   ├── types/
│   │   │   └── index.ts              # BlogPost、BlogSeries
│   │   └── README.md
│   │
│   ├── tools/                         # 工具集模块
│   │   ├── server/
│   │   │   ├── exam/
│   │   │   ├── task/
│   │   │   ├── resource/
│   │   │   ├── agent/
│   │   │   ├── points.ts             # 积分系统
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   ├── tools/
│   │   │   │   ├── exam/
│   │   │   │   ├── resource/
│   │   │   │   ├── task/
│   │   │   │   └── points/
│   │   │   └── admin/tools/
│   │   │       ├── exam/
│   │   │       ├── resource/
│   │   │       └── task/
│   │   ├── types/
│   │   │   └── index.ts              # Exam、Task、Resource、Points 类型
│   │   └── README.md
│   │
│   ├── notification/                  # 通知模块
│   │   ├── server/
│   │   │   ├── notification-service.ts  # 核心 CRUD + 标记已读
│   │   │   ├── notification-events.ts   # 事件驱动的场景通知
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   └── notifications/
│   │   ├── types/
│   │   │   └── index.ts              # Notification、PaginatedNotifications
│   │   └── README.md
│   │
│   ├── announcement/                  # 公告模块
│   │   ├── server/
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   ├── announcements/
│   │   │   └── admin/announcements/
│   │   ├── types/
│   │   │   └── index.ts              # Announcement
│   │   └── README.md
│   │
│   ├── members/                       # 成员名录模块
│   │   ├── server/
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   └── members/
│   │   ├── types/
│   │   │   └── index.ts              # MemberItem
│   │   └── README.md
│   │
│   ├── join/                          # 入社申请模块
│   │   ├── server/
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   ├── join/
│   │   │   └── admin/join/
│   │   ├── types/
│   │   │   └── index.ts              # JoinApplication
│   │   └── README.md
│   │
│   └── admin/                         # 管理后台模块（聚合层）
│       ├── server/
│       │   ├── users.ts
│       │   ├── audit.ts
│       │   ├── require.ts            # 权限守卫
│       │   ├── password-reset.ts
│       │   └── index.ts
│       ├── api/
│       │   ├── users/
│       │   ├── actions/
│       │   ├── password-resets/
│       │   ├── notifications/
│       │   └── ...
│       ├── types/
│       │   └── index.ts              # AdminUserUpdate、AdminAction
│       └── README.md
│
├── shared/                            # 全局共享（所有模块可用）
│   ├── db.ts                          # 数据库单例 + schema + migrations
│   ├── db/
│   │   ├── schema.ts
│   │   ├── seeds.ts
│   │   └── cleanup.ts
│   ├── security.ts                    # 安全工具（速率限制、Origin 校验）
│   ├── utils.ts                       # 日期格式化等通用工具
│   ├── image-utils.ts
│   ├── monitoring.ts
│   ├── mail.ts                        # 邮件服务
│   ├── totp.ts                        # TOTP 2FA
│   ├── types/
│   │   ├── pagination.ts             # 分页工具
│   │   └── tech-tags.ts              # 技术标签常量
│   └── events/                        # 全局事件总线
│       ├── event-bus.ts              # EventEmitter 封装
│       └── event-types.ts            # 事件类型定义
│
├── app/                               # Next.js App Router（页面路由）
│   ├── layout.tsx
│   ├── page.tsx                      # 首页
│   ├── forum/                        # 论坛页面
│   ├── events/                       # 活动页面
│   ├── blog/                         # 博客页面
│   ├── tools/                        # 工具页面
│   ├── admin/                        # 管理后台页面
│   ├── profile/                      # 个人资料页面
│   ├── users/[id]/                   # 用户主页
│   ├── members/                      # 成员名录页面
│   ├── join/                         # 入社申请页面
│   ├── notifications/                # 通知页面
│   ├── login/                        # 登录页面
│   └── about/                        # 关于页面
│
├── components/                        # 前端组件（按模块组织）
│   ├── ui/                           # 通用 UI 组件
│   ├── forum/                        # 论坛组件
│   ├── admin/                        # 管理组件
│   └── tools/                        # 工具组件
│
└── config/                            # 配置
    ├── avatar-presets.ts
    └── header-images.ts
```

## 二、模块规范要求

### 2.1 模块必须包含的文件

每个模块目录必须包含以下文件：

```
modules/<name>/
├── server/
│   └── index.ts          # barrel 导出，定义模块公开 API
├── types/
│   └── index.ts          # 模块共享类型（前后端共用）
├── api/                   # API 路由（如模块有 HTTP 端点）
└── README.md             # 模块文档（必须）
```

### 2.2 server/index.ts 规范

- 仅导出模块的公开 API（查询函数、类型）
- 写操作函数（create/update/delete）不应在 barrel 中导出，由本模块 API 路由直接 import 子文件
- 格式示例：

```typescript
// modules/events/server/index.ts — 活动模块公开 API

// ====== 公开查询（任何模块可调用） ======
export { listEvents, getEventById, type EventItem, type PaginatedEvents } from './crud';

// ====== 内部函数（仅本模块 API 路由使用） ======
// createEvent / updateEvent / deleteEvent 仅由 api/admin/events 路由调用
// 不在此处导出，由路由直接 import './crud'
```

### 2.3 types/index.ts 规范

- 定义模块的前后端共享类型（API 响应类型、输入 schema、常量）
- 类型文件不依赖 React / 浏览器 API，仅包含纯类型和常量
- 前端组件通过 `import type { X } from '@/modules/<name>/types'` 引用

### 2.4 README.md 规范

每个模块的 README.md 必须包含以下内容：

```markdown
# <模块名称>

## 职责
- 一句话描述模块的核心职责

## 数据表
- 列出模块拥有的数据库表

## 公开 API
- 列出 server/index.ts 导出的函数和类型

## 事件
- 列出模块 emit 的事件（如果有）
- 列出模块 subscribe 的事件（如果有）

## 依赖
- 列出模块的外部依赖（shared 基础设施、其他模块）
```

**示例**（`modules/events/README.md`）：
```markdown
# 活动模块

## 职责
活动 CRUD、报名管理、签到系统、自动归档

## 数据表
- events
- event_registrations
- event_checkins

## 公开 API
- listEvents()
- getEventById()
- EventItem、EventRegistration、EventCheckin 类型

## 事件
- emit: event.created、event.registered、event.cancelled、event.checkin.generated
- subscribe: 无

## 依赖
- shared/db.ts — 数据库
- shared/events/event-bus.ts — 全局事件总线
```

## 三、模块间通信规范

### 3.1 允许的交互方式

| 交互方式 | 允许 | 禁止 |
|:---|:---:|:---:|
| 通过 `src/shared/` 导入类型/工具 | ✓ | - |
| 通过 `src/shared/db.ts` 导入数据库 | ✓ | - |
| 通过事件总线跨模块通信 | ✓ | - |
| 直接 import 另一个模块的 `server/` 代码 | - | ✗ |
| 直接 import 另一个模块的 `api/` 路由 | - | ✗ |

### 3.2 例外

`admin` 模块作为聚合层，可以通过事件总线 + 直接调用被管理模块的 `server/index.ts` 公开 API 进行管理操作。

### 3.3 全局事件总线

```
                    ┌──────────────────────────────┐
                    │     全局事件总线 (event-bus)     │
                    │  event.created                 │
                    │  event.registered              │
                    │  event.cancelled               │
                    │  reply.created (含 @mentions)  │
                    │  user.registered               │
                    │  task.claimed.approved         │
                    │  exam.passed                   │
                    │  points.earned                 │
                    └──────┬─────────────┬───────────┘
                           │             │
                    ┌──────▼──┐    ┌─────▼──────┐
                    │ 通知模块  │    │  积分模块   │
                    │subscribe │    │ subscribe  │
                    └──────────┘    └────────────┘
```

**事件类型定义**（`src/shared/events/event-types.ts`）：
```typescript
export interface AppEventMap {
  'event.created': { eventId: string; title: string; description: string | null; adminId: string };
  'event.registered': { userId: string; eventId: string; eventTitle: string };
  'event.cancelled': { userId: string; eventId: string; eventTitle: string };
  'event.checkin.generated': { eventId: string; adminId: string; generated: number };
  'reply.created': { replyId: string; topicId: string; authorId: string; contentMarkdown: string; mentionedUserIds: string[] };
  'user.registered': { userId: string };
  'task.claim.approved': { userId: string; taskId: string; taskTitle: string; points: number };
  'exam.passed': { userId: string; examId: string; examTitle: string; score: number; points: number };
}
```

**实现**（`src/shared/events/event-bus.ts`）：
```typescript
import { EventEmitter } from 'node:events';
import type { AppEventMap } from './event-types';

class TypedEventBus extends EventEmitter {
  emit<K extends keyof AppEventMap>(event: K, data: AppEventMap[K]): boolean {
    return super.emit(event, data);
  }
  on<K extends keyof AppEventMap>(event: K, listener: (data: AppEventMap[K]) => void): this {
    return super.on(event, listener);
  }
  off<K extends keyof AppEventMap>(event: K, listener: (data: AppEventMap[K]) => void): this {
    return super.off(event, listener);
  }
}

export const appBus = new TypedEventBus();
```

**使用示例**：
```typescript
// 发布事件（events 模块）
import { appBus } from '@/shared/events/event-bus';
appBus.emit('event.created', { eventId, title, description, adminId });

// 订阅事件（notification 模块）
import { appBus } from '@/shared/events/event-bus';
appBus.on('event.created', (data) => {
  notifyNewEventForAll(data.title, data.description, data.adminId);
});
```

## 四、迁移顺序

### 阶段 0：事件总线基础设施

1. 创建 `src/shared/events/event-bus.ts` 和 `src/shared/events/event-types.ts`
2. 创建 `src/modules/` 目录骨架

### 阶段 1：低风险模块先行

| 优先级 | 模块 | 原因 |
|:---:|:---|:---|
| 1 | `announcement` | 几乎无外部依赖，仅依赖 db |
| 2 | `members` | 仅依赖 db，读操作 |
| 3 | `join` | 低耦合，仅依赖 db + admin/audit |
| 4 | `notification` | 从 `src/server/notifications.ts` 整体迁入，保持接口不变 |
| 5 | `blog` | 先拆分 blog.ts 为子模块，再迁入 |

### 阶段 2：核心模块解耦迁移

1. **forum 模块迁移** — 将通知调用 `notifyMentionsForContent` 改为 emit 事件
2. **events 模块迁移** — 将 `checkin.ts` 归入 `server/checkin.ts`，通知调用改为事件
3. **tools 模块迁移** — 将 `points.ts` 归入 `server/points.ts`，积分联动改为事件驱动

### 阶段 3：认证与用户模块迁移

1. **auth 模块迁移**
2. **user 模块迁移** — 合并 profile.ts 和 admin/users.ts 中的共享逻辑
3. **admin 模块迁移** — 审计日志通过事件总线消费

### 阶段 4：清理与收尾

1. 删除 `src/server/` 下的旧文件（仅保留 `src/shared/db.ts` 等基础设施）
2. 删除兼容层 re-export
3. 统一 import 风格，使用 `@/modules/xxx` 路径别名
4. 运行全量测试，确保无回归
5. 更新 tools/docs 项目结构文档

### 每步操作

```
1. 复制 server 代码到 modules/<name>/server/，保持原有 barrel 签名
2. 迁移 API 路由到 modules/<name>/api/
3. 迁移 shared types 到 modules/<name>/types/
4. 在 src/app/api/<name>/route.ts 中添加 re-export 指向新位置
5. 验证所有现有路由正常工作
6. 更新 import 路径（分阶段，不一次性改完）
```

**兼容层**：迁移期间在每个 API 路由原位置保留 re-export：
```typescript
// src/app/api/announcements/route.ts（兼容层）
export { GET, POST } from '@/modules/announcement/api/announcements/route';
```

## 五、禁止事项（模块化）

### 1. 禁止跨模块直接 import server 代码

```typescript
// ❌ 禁止
import { notifyNewEventForAll } from '@/server/notifications';  // 或 @/modules/notification/server

// ✅ 允许 — 使用事件总线
import { appBus } from '@/shared/events/event-bus';
appBus.emit('event.created', { ... });
```

### 2. 禁止模块间循环依赖

如果模块 A import 模块 B 的类型，模块 B 不能 import 模块 A 的 server 代码。类型引用使用 `import type` 确保编译后无运行时依赖。

### 3. 禁止在 types/index.ts 中引入运行时依赖

模块 types 文件只能包含纯类型定义和常量，不能 import React、数据库驱动等运行时模块。