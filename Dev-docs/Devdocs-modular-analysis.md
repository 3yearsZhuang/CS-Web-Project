# 模块化分离分析报告

> 最后更新：2026-07-27

---

## 一、业务模块识别

基于对项目路由、服务层代码和数据库表的分析，当前项目可划分为以下核心业务模块：

### 1.1 模块全景

```
┌─────────────────────────────────────────────────────────────────────┐
│                         业务模块地图                                  │
├──────────┬──────────┬──────────┬──────────┬──────────┬──────────────┤
│  认证模块 │ 用户模块  │ 论坛模块  │ 活动模块  │ 博客模块  │ 通知模块     │
│  (auth)  │ (user)   │ (forum)  │ (events) │ (blog)   │ (notify)     │
├──────────┼──────────┼──────────┼──────────┼──────────┼──────────────┤
│  工具集   │ 管理后台  │ 成员名录  │ 入社申请  │ 公告系统  │ 基础设施     │
│ (tools)  │ (admin)  │(members) │ (join)   │(announce)│ (infra)      │
└──────────┴──────────┴──────────┴──────────┴──────────┴──────────────┘
```

### 1.2 各模块详细定义

#### (1) 认证模块 (`auth`)

**职责**：用户注册、登录、登出、Session 管理、TOTP 双因素认证、GitHub OAuth、密码重置

**当前代码位置**：
- 服务层：`src/modules/auth/server/`（identity.ts、password-reset.ts、verification-code.ts、oauth.ts）
- API 路由：`src/app/api/auth/`、`src/app/api/auth/2fa/`
- 共享类型：`src/lib/shared/auth-constants.ts`、`src/lib/shared/types.ts`（User / UserRole）
- 前端组件：`src/components/user-menu.tsx`

**核心数据表**：`users`、`sessions`、`verification_codes`、`password_reset_requests`、`two_factor_auth`

**模块边界**：
- 输入：用户凭据（邮箱 + 密码）、验证码、OAuth state / code
- 输出：Session token（cookie）、SafeUser 对象
- 外部依赖：`src/shared/db.ts`（数据库）、`src/lib/security.ts`（速率限制、Origin 校验）

---

#### (2) 用户模块 (`user`)

**职责**：用户个人资料管理（displayName、bio、URL、邮箱、头像、技术标签）、用户主页数据聚合

**当前代码位置**：
- 服务层：`src/modules/user/server/profile.ts`（资料更新）、`src/modules/admin/server/users.ts`（管理员用户管理）
- API 路由：`src/app/api/profile/`、`src/app/api/users/`
- 页面路由：`src/app/profile/`、`src/app/users/[id]/`
- 共享类型：`src/lib/shared/user-fields.ts`（ProfileFields、校验函数）

**核心数据表**：`users`（读取/更新，但不拥有建表权）

**模块边界**：
- 输入：ProfileUpdate（displayName、bio、githubUrl、websiteUrl、techTags）
- 输出：SafeUser（更新后的用户摘要）
- 外部依赖：`src/shared/db.ts`、`src/lib/shared/user-fields.ts`

**问题**：
- 用户资料更新分散在 `profile.ts`（自身）和 `admin/users.ts`（管理员），类型和逻辑重复
- 用户主页需要聚合论坛发帖/回复数据，形成对 forum 模块的隐式依赖

---

#### (3) 论坛模块 (`forum`)

**职责**：版块管理、主题 CRUD、回复管理（含楼中楼）、点赞/收藏、@ 提及通知、论坛图片上传、内容审核（隐藏/恢复/删除）

**当前代码位置**：
- 服务层：`src/modules/forum/server/`（categories.ts、topics.ts、replies.ts、reactions.ts、moderation.ts、mentions.ts、user-data.ts、uploads.ts、shared.ts）
- API 路由：`src/app/api/forum/`
- 页面路由：`src/app/forum/`（5 个页面）
- 前端组件：`src/components/forum/`（9 个组件）
- 共享类型：`src/lib/shared/forum-types.ts`（ForumTopic、ForumReply、ForumCategory 等）

**核心数据表**：`forum_categories`、`forum_topics`、`forum_replies`、`forum_likes`、`forum_favorites`

**已有模块结构**：这是全项目中模块化程度最高的模块，已具备 barrel 导出和子模块拆分。

**模块边界**：
- 内部子模块：categories、topics、replies、reactions、moderation、mentions、user-data、uploads
- 输入：CreateTopicInput、CreateReplyInput、moderation 操作
- 输出：ForumTopic、ForumReply、ForumCategory、分页结果
- 外部依赖：`src/shared/db.ts`、`src/modules/notification/server/`（@ 提及通知）、`src/lib/shared/forum-types.ts`、`src/lib/shared/pagination.ts`

---

#### (4) 活动模块 (`events`)

**职责**：活动 CRUD（年度计划 + 往期回顾）、报名管理（用户报名/取消/管理员代报名）、签到系统（签到码生成 + 核销）、自动归档

**当前代码位置**：
- 服务层：`src/modules/events/server/`（crud.ts、registration.ts、archive.ts、checkin.ts 签到独立文件）
- API 路由：`src/app/api/events/`、`src/app/api/admin/events/`
- 页面路由：`src/app/events/`、`src/app/events/[id]/`
- 共享类型：`crud.ts` 中定义（EventItem、EventRegistration 等，无独立 shared 文件）

**核心数据表**：`events`、`event_registrations`、`event_checkins`

**模块边界**：
- 内部子模块：crud.ts、registration.ts、archive.ts（签到 checkin.ts 为独立文件）
- 输入：EventInput、报名数据、签到码
- 输出：EventItem、EventRegistration、EventCheckin、签到统计
- 外部依赖：`src/shared/db.ts`、`src/modules/admin/server/audit.ts`（logAdminAction 审计日志）、`src/modules/notification/server/`（报名/取消通知 + 新活动通知群发）

**问题**：
- `checkin.ts` 是独立的顶层文件，未被归入 `events/` 子目录
- `events.ts` 作为兼容入口，仅做 re-export，增加了引用层级
- 共享类型定义在 `crud.ts` 内部，缺乏独立的类型文件

---

#### (5) 博客模块 (`blog`)

**职责**：文章 CRUD（草稿、发布、归档）、系列管理、点赞、浏览计数、Markdown 目录提取

**当前代码位置**：
- 服务层：`src/modules/blog/server/`（全部逻辑集中在一个文件，~509 行）
- API 路由：`src/app/api/blog/`、`src/app/api/admin/blog/`
- 页面路由：`src/app/blog/`、`src/app/blog/[slug]/`

**核心数据表**：`blog_posts`、`blog_series`、`blog_likes`

**模块边界**：
- 输入：BlogPostInput、admin 操作（publish / archive / delete）
- 输出：BlogPost、BlogSeries、点赞状态
- 外部依赖：`src/shared/db.ts`

**问题**：
- 所有逻辑集中在单个 blog.ts 文件（509 行），应拆分为子模块
- 没有独立的 shared 类型文件
- 前后端共用类型未分离

---

#### (6) 工具集模块 (`tools`)

**职责**：考试系统（题库 CRUD、答题、自动判分、排名）、任务系统（发布、认领、审核、积分联动）、资源站（上传、下载、审核）、Auxilio 学习助手（薄弱点分析、资源推荐）

**当前代码位置**：
- 服务层：`src/modules/tools/server/`（exam/、task/、resource/、agent/）
- API 路由：`src/app/api/tools/`、`src/app/api/admin/tools/`
- 页面路由：`src/app/tools/`、`src/app/tools/exam/`、`src/app/tools/resource/`、`src/app/tools/task/`、`src/app/tools/auxilio/`
- 前端组件：`src/components/tools/`

**核心数据表**：`exams`、`exam_questions`、`exam_attempts`、`exam_answers`、`tasks`、`task_claims`、`resources`

**已有模块结构**：工具集子模块已较好拆分，每个子功能有独立目录。

**模块边界**：
- 四个子模块：exam、task、resource、agent
- 抽象共享：积分系统（`src/modules/tools/server/points.ts`）为跨模块共享服务
- 外部依赖：`src/shared/db.ts`、`src/modules/tools/server/points.ts`（任务认领、考试通过后联动积分）、`src/server/admin.ts`（审计日志）

**问题**：
- `points.ts` 被放在 server 顶层，未被归入 tools 模块，但它主要服务于工具集（任务奖励、考试奖励）
- 工具集子模块之间的类型没有统一导出

---

#### (7) 通知模块 (`notification`)

**职责**：站内通知 CRUD、已读/未读管理、群发通知、特定场景通知（注册欢迎、活动报名、@ 提及）

**当前代码位置**：
- 服务层：`src/modules/notification/server/`（~368 行，全部集中）
- API 路由：`src/app/api/notifications/`
- 页面路由：`src/app/notifications/`
- 前端组件：`src/components/notification-bell.tsx`

**核心数据表**：`notifications`

**模块边界**：
- 输入：通知类型 + 标题 + 内容 + 接收用户
- 输出：Notification、未读数、分页结果
- 外部依赖：`src/shared/db.ts`

**问题**：
- 被多个模块调用（events、forum/mentions、auth 注册），但没有定义严格的接口契约
- 通知的创建调用散布在论坛模块、活动模块、认证模块中

---

#### (8) 管理后台模块 (`admin`)

**职责**：用户管理（列表、详情、禁用、启用、删除、角色分配、密码重置）、审计日志、论坛内容审核（隐藏/恢复）、活动管理、通知群发、博客审核发布、权限校验守卫

**当前代码位置**：
- 服务层：`src/modules/admin/server/`（users.ts、audit.ts、require.ts、password-reset.ts、roles.ts）
- API 路由：`src/app/api/admin/`（大量路由，~30+ 端点）
- 页面路由：`src/app/admin/`
- 前端组件：`src/components/admin/`

**核心数据表**：`admin_actions`（审计）、跨表操作（users、events、forum_topics 等）

**模块边界**：
- 管理后台是跨模块的聚合层，每个操作都是对其他模块的特权调用
- 权限校验守卫（requireAdmin、requireRoot）被所有管理 API 路由引用
- 审计日志（logAdminAction）被多个模块调用（events、forum moderation、join、checkin）

**问题**：
- 权限守卫放在 `admin/` 下，但被 admin 外的模块引用（events/crud.ts 引用了 `logAdminAction`）
- 越多的管理操作意味着越多的跨模块耦合
- 管理后台 API 路由与公开 API 路由混在同一文件系统下，缺乏隔离

---

#### (9) 公告模块 (`announcement`)

**职责**：全站公告 CRUD、角色定向展示、激活/过期管理

**当前代码位置**：
- 服务层：`src/modules/announcement/server/`（~191 行）
- API 路由：`src/app/api/announcements/`（公开）、`src/app/api/admin/announcements/`（管理）
- 前端组件：`src/components/announcement-banner.tsx`

**核心数据表**：`announcements`

**模块边界**：
- 输入：AnnouncementInput
- 输出：Announcement（按 role 过滤）
- 外部依赖：`src/shared/db.ts`

---

#### (10) 成员名录模块 (`members`)

**职责**：活跃成员列表查询、按技术标签筛选、标签聚合

**当前代码位置**：
- 服务层：`src/modules/members/server/`（~106 行）
- API 路由：`src/app/api/members/`
- 页面路由：`src/app/members/`

**核心数据表**：`users`（只读）

**模块边界**：
- 输入：tag（可选筛选）
- 输出：MemberItem[]（脱敏后的用户列表）
- 外部依赖：`src/shared/db.ts`

---

#### (11) 入社申请模块 (`join`)

**职责**：入社申请提交（公开，无需登录）、审批（管理员）、状态管理

**当前代码位置**：
- 服务层：`src/modules/join/server/`（~194 行）
- API 路由：`src/app/api/join/`、`src/app/api/admin/join/`
- 页面路由：`src/app/join/`

**核心数据表**：`join_applications`

**模块边界**：
- 输入：JoinApplicationInput
- 输出：JoinApplication
- 外部依赖：`src/shared/db.ts`、`src/modules/admin/server/audit.ts`（logAdminAction）

---

#### (12) 基础设施模块 (`infra`)

**职责**：数据库连接与迁移、安全工具（速率限制、Origin 校验、输入校验）、邮件发送、图片处理、监控

**当前代码位置**：
- `src/shared/db.ts`、`src/shared/db/`（schema.ts、seeds.ts、seed-events-data.ts、cleanup.ts）
- `src/shared/migrations.ts`
- `src/lib/security.ts`（速率限制、Origin 校验、输入校验）
- `src/lib/utils.ts`（日期格式化）
- `src/lib/image-utils.ts`（图片魔数校验）
- `src/lib/monitoring.ts`（Sentry 封装）
- `src/shared/mail.ts`（邮件发送）
- `src/modules/auth/server/totp.ts`（TOTP 双因素认证）

**跨模块共享**：
- `src/lib/shared/` 目录（types、forum-types、auth-constants、user-fields、pagination、permissions、schemas、tech-tags、ui-constants）
- 数据库单例 `getDb()` 被所有服务层模块引用

---

### 1.3 模块层级关系

```
基础设施层（infra） — 被所有模块依赖
    ├── db.ts / db/ — 数据库单例
    ├── lib/security.ts — 安全工具
    ├── lib/shared/ — 共享类型与常量
    └── lib/utils.ts — 工具函数
          ↓
    核心业务模块
    ├── auth — 注册 / 登录 / OAuth / 2FA / Session
    ├── user — 个人资料 / 用户主页
    ├── forum — 版块 / 主题 / 回复 / 点赞 / 审核
    ├── events — 活动 CRUD / 报名 / 签到
    ├── blog — 文章 / 系列 / 点赞
    ├── tools — 考试 / 任务 / 资源 / Auxilio
    ├── notification — 站内通知
    ├── announcement — 全站公告
    ├── members — 成员名录
    └── join — 入社申请
          ↓
    跨模块聚合层
    └── admin — 管理后台（聚合所有模块的管理操作 + 审计日志）
          ↓
    跨模块公共服务
    └── points — 积分系统（被 tools、events 联动调用）
```

---

## 二、模块耦合问题分析

### 2.1 直接导入依赖矩阵

下表展示当前服务层文件的 import 依赖关系：

| 模块 \ 被依赖 | db | admin | notify | points | forum | auth | events | pagination | shared |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **auth/** | ✓ | - | - | - | - | - | - | - | ✓ |
| **profile.ts** | ✓ | - | - | - | - | - | - | - | ✓ |
| **forum/** | ✓ | ✓ | ✓ | - | - | - | - | ✓ | ✓ |
| **events/** | ✓ | ✓ | ✓ | - | - | - | - | ✓ | - |
| **blog.ts** | ✓ | - | - | - | - | - | - | - | - |
| **notifications.ts** | ✓ | - | - | - | - | - | - | ✓ | - |
| **tools/exam/** | ✓ | ✓ | - | ✓ | - | - | - | - | - |
| **tools/task/** | ✓ | - | - | ✓ | - | - | - | - | - |
| **tools/resource/** | ✓ | - | - | - | - | - | - | - | - |
| **tools/agent/** | ✓ | - | - | - | - | - | - | - | - |
| **members.ts** | ✓ | - | - | - | - | - | - | - | - |
| **join.ts** | ✓ | ✓ | - | - | - | - | - | - | - |
| **checkin.ts** | ✓ | ✓ | - | - | - | - | - | - | - |
| **announcements.ts** | ✓ | - | - | - | - | - | - | - | - |
| **admin/users.ts** | ✓ | ✓ | - | - | - | - | - | ✓ | ✓ |
| **admin/audit.ts** | ✓ | - | - | - | - | - | - | ✓ | - |

### 2.2 关键耦合问题

#### 问题 1：通知模块被多处侵入式调用

通知模块（`notifications.ts`）是基础设施级的公共服务，但当前被多个业务模块直接 import 调用，形成了紧密耦合：

```
events/crud.ts       ──→  notifyNewEventForAll()
events/registration.ts ──→ notifyEventRegistered() / notifyEventCancelled()
forum/replies.ts     ──→  notifyMentionsForContent()
auth/identity.ts     ──→  notifyWelcome()
```

**影响**：通知模块的任何接口变更需要修改所有调用方；通知模块不能独立部署或替换。

**示例代码**（[events/crud.ts:L427-L430](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/events/server/crud.ts#L427-L430)）：
```typescript
// 同步站内通知：向所有活跃用户发送新活动通知
// 失败不影响活动创建，仅记录日志
try {
    notifyNewEventForAll(eventItem.title, eventItem.description, adminId);
} catch (err) {
    console.error('[Events] 新活动通知发送失败:', err);
}
```

同样，论坛回复中的 @ 提及通知（[forum/replies.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/replies.ts)）：
```typescript
// @ 提及通知（失败不影响回复）
try {
    notifyMentionsForContent(input.contentMarkdown, 'reply', id, authorId, undefined);
} catch (err) {
    console.error('[Forum] 回复 @ 提及通知失败:', err);
}
```

**建议**：引入事件总线（Event Emitter）模式，业务模块 emit 事件（`event.created`、`reply.created`），通知模块 subscribe 事件，实现解耦。

---

#### 问题 2：审计日志（admin/audit.ts）被非 admin 模块引用

`logAdminAction()` 在代码设计上属于管理后台模块，但实际被以下业务模块直接 import：

```
events/crud.ts    ──→  logAdminAction()
events/registration.ts ──→ logAdminAction()
checkin.ts        ──→  logAdminAction()
join.ts           ──→  logAdminAction()
```

**示例代码**（[checkin.ts:L15](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/events/server/checkin.ts#L15)）：
```typescript
import { logAdminAction } from './admin';
```

**影响**：如果 admin 模块发生变化（如审计日志的表结构变更、API 签名调整），所有调用方需要同步修改。

**建议**：将审计日志抽象为独立的 cross-cutting concern，通过装饰器或中间件模式注入，而非直接 import。

---

#### 问题 3：积分系统（points.ts）的模块归属模糊

`src/modules/tools/server/points.ts` 被放在顶层，但它主要服务于 tools 模块：

```
tools/task/index.ts  ──→  addPoints() / deductPoints()
tools/exam/attempts.ts ──→ addPoints()
```

同时积分也与活动模块有关联（活动签到获得积分）。

**问题**：`points.ts` 不属于任何单一业务模块，但也没有被明确归类。作为跨模块共享服务，它的位置和接口设计需要重新考量。

---

#### 问题 4：共享类型缺乏版本化管理

`src/lib/shared/` 目录被前后端共用，但如果前后端分离部署：
- 改动 `types.ts` 中的 `User` 接口会影响所有消费方
- 论坛类型 `forum-types.ts` 与前端组件强绑定，但与后端 DB 行结构不完全一致
- `permissions.ts` 既定义了 UI 展示用的权限分组，又定义了后端校验用的权限集合

**示例**：`UserRole` 类型在 [types.ts:L8](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/shared/types.ts#L8) 定义为：
```typescript
export type UserRole = 'user' | 'admin' | 'root' | 'content_moderator' | 'exam_admin' | 'task_publisher';
```
但在 [permissions.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/shared/permissions.ts) 中也定义了 `BUILTIN_ROLE_KEYS`，两者需要保持同步。

---

#### 问题 5：数据库单例（db.ts）的全局耦合

`getDb()` 被所有服务层文件直接引用（见依赖矩阵第一列）。虽然这在单体应用中合理，但如果需要将某个模块拆分为独立微服务，每个修改数据库表结构的行为都会影响所有模块。

**影响**：所有模块共享同一数据库连接和 schema，无法独立演进。

---

#### 问题 6：管理 API 与公开 API 混放

管理后台的 API 路由（如 `admin/forum/topics/`、`admin/events/`）与公开 API（如 `forum/topics/`、`events/`）放在同一文件系统下，共约 100 个路由端点。这导致：
- 安全审计困难（无法快速区分哪些端点需要管理员权限）
- 路由组织混乱（同一资源的公开和管理端点分布在两个路径下）
- 如果未来需要将管理 API 部署到独立实例，拆分会非常困难

---

#### 问题 7：活动签到模块位置不当

`checkin.ts` 功能上属于活动模块，但作为独立的顶层文件存在。它有独立的 import：

```typescript
// checkin.ts
import { logAdminAction } from './admin';
import { getDb } from './db';
```

它应该归入 `events/checkin.ts`。

---

#### 问题 8：博客模块代码过于集中

`blog.ts` 为单文件 509 行，包含文章 CRUD、系列管理、点赞、浏览计数、目录提取等多种职责。对比论坛模块的 8 个子文件拆分，博客模块的粒度明显过粗。

---

#### 问题 9：前端组件对服务层类型的隐式依赖

前端组件通过 `@/lib/shared/forum-types` 引用类型，但如果后端返回的字段发生变化（如新增 `deletedBy` 字段），前端需要同步更新。缺乏 API 响应类型的版本化契约。

---

#### 问题 10：`events.ts` 作为兼容入口造成的双重引用路径

```
src/server/events.ts  ← 兼容入口，仅做 re-export
    └── src/server/events/crud.ts
    └── src/server/events/registration.ts
    └── src/server/events/archive.ts
```

API 路由中两种 import 风格并存：
```typescript
import { listEvents } from '@/server/events';     // 通过兼容入口
import { listEvents } from '@/server/events/crud'; // 直接引用
```

这种不一致增加了重构时的风险。

---

## 三、拆分方案

### 3.1 目标目录结构

```
src/
├── modules/                           # 业务模块（按领域拆分）
│   ├── auth/                          # 认证模块
│   │   ├── server/                    # 服务层（仅 server 可用）
│   │   │   ├── identity.ts
│   │   │   ├── password-reset.ts
│   │   │   ├── verification-code.ts
│   │   │   ├── oauth.ts
│   │   │   └── index.ts              # barrel: public API
│   │   ├── api/                       # API 路由（迁移自 app/api/auth/）
│   │   │   ├── login/route.ts
│   │   │   ├── register/route.ts
│   │   │   ├── logout/route.ts
│   │   │   ├── me/route.ts
│   │   │   ├── send-code/route.ts
│   │   │   ├── forgot-password/route.ts
│   │   │   ├── oauth/github/route.ts
│   │   │   ├── oauth/github/callback/route.ts
│   │   │   └── 2fa/                   # 2FA 子路由
│   │   ├── types/                     # 模块共享类型（前后端共用）
│   │   │   ├── index.ts              # UserRole、SafeUser、SessionData
│   │   │   └── constants.ts          # AUTH_COOKIE_NAME、PASSWORD_MIN_LENGTH
│   │   └── README.md                 # 模块文档（可选）
│   │
│   ├── user/                          # 用户模块
│   │   ├── server/
│   │   │   ├── profile.ts            # 个人资料更新
│   │   │   ├── user-queries.ts       # 用户查询（getUserById 等共享查询）
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   ├── profile/
│   │   │   │   ├── route.ts          # PUT 更新资料
│   │   │   │   ├── password/route.ts
│   │   │   │   ├── avatar/upload/route.ts
│   │   │   │   └── avatar/preset/route.ts
│   │   │   └── users/
│   │   │       └── [id]/route.ts     # GET 用户主页
│   │   └── types/
│   │       └── index.ts              # User、ProfileFields、USER_LIMITS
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
│   │   │   ├── shared.ts             # IP HMAC、内部常量
│   │   │   └── index.ts
│   │   ├── api/                       # 迁移自 app/api/forum/
│   │   │   ├── categories/route.ts
│   │   │   ├── topics/
│   │   │   ├── like/route.ts
│   │   │   ├── favorite/route.ts
│   │   │   ├── favorites/route.ts
│   │   │   ├── upload/route.ts
│   │   │   └── ...
│   │   └── types/
│   │       └── index.ts              # ForumTopic、ForumReply、ForumCategory
│   │
│   ├── events/                        # 活动模块
│   │   ├── server/
│   │   │   ├── crud.ts
│   │   │   ├── registration.ts
│   │   │   ├── checkin.ts            # ← 从顶层迁入
│   │   │   ├── archive.ts
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   ├── events/               # 公开
│   │   │   └── admin/events/         # 管理
│   │   └── types/
│   │       └── index.ts              # EventItem、EventRegistration、EventCheckin
│   │
│   ├── blog/                          # 博客模块
│   │   ├── server/
│   │   │   ├── posts.ts              # 文章 CRUD（从 blog.ts 拆分）
│   │   │   ├── series.ts             # 系列管理
│   │   │   ├── likes.ts              # 点赞逻辑
│   │   │   ├── utils.ts              # extractTOC、generateSlug
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   ├── blog/                 # 公开
│   │   │   └── admin/blog/           # 管理
│   │   └── types/
│   │       └── index.ts              # BlogPost、BlogSeries
│   │
│   ├── tools/                         # 工具集模块
│   │   ├── server/
│   │   │   ├── exam/
│   │   │   ├── task/
│   │   │   ├── resource/
│   │   │   ├── agent/
│   │   │   ├── points.ts             # ← 积分系统归入 tools
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   ├── tools/                # 公开
│   │   │   │   ├── exam/
│   │   │   │   ├── resource/
│   │   │   │   ├── task/
│   │   │   │   └── points/
│   │   │   └── admin/tools/          # 管理
│   │   │       ├── exam/
│   │   │       ├── resource/
│   │   │       └── task/
│   │   └── types/
│   │       └── index.ts              # Exam、Task、Resource、Points 类型
│   │
│   ├── notification/                  # 通知模块
│   │   ├── server/
│   │   │   ├── notification-service.ts  # 核心 CRUD + 标记已读
│   │   │   ├── notification-events.ts   # 事件驱动的场景通知
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   └── notifications/
│   │   └── types/
│   │       └── index.ts              # Notification、PaginatedNotifications
│   │
│   ├── announcement/                  # 公告模块
│   │   ├── server/
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   ├── announcements/        # 公开
│   │   │   └── admin/announcements/  # 管理
│   │   └── types/
│   │       └── index.ts              # Announcement
│   │
│   ├── members/                       # 成员名录模块
│   │   ├── server/
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   └── members/
│   │   └── types/
│   │       └── index.ts              # MemberItem
│   │
│   ├── join/                          # 入社申请模块
│   │   ├── server/
│   │   │   └── index.ts
│   │   ├── api/
│   │   │   ├── join/                 # 公开
│   │   │   └── admin/join/           # 管理
│   │   └── types/
│   │       └── index.ts              # JoinApplication
│   │
│   └── admin/                         # 管理后台模块（聚合层）
│       ├── server/
│       │   ├── users.ts
│       │   ├── audit.ts              # 审计日志
│       │   ├── require.ts            # 权限守卫（requireAuth/requireAdmin/requireRoot）
│       │   ├── password-reset.ts
│       │   └── index.ts
│       ├── api/                       # 仅 admin/ 下的端点
│       │   ├── users/
│       │   ├── actions/              # 审计日志
│       │   ├── password-resets/
│       │   ├── notifications/
│       │   └── ...
│       └── types/
│           └── index.ts              # AdminUserUpdate、AdminAction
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
│   │   ├── Navbar.tsx
│   │   ├── Footer.tsx
│   │   ├── avatar.tsx
│   │   ├── toast.tsx
│   │   ├── pagination.tsx
│   │   └── ...
│   ├── forum/                        # 论坛组件
│   ├── admin/                        # 管理组件
│   └── tools/                        # 工具组件
│
└── config/                            # 配置
    ├── avatar-presets.ts
    └── header-images.ts
```

### 3.2 模块边界接口定义

每个模块通过 `types/index.ts`（模块共享类型）和 `server/index.ts`（服务层公开 API）定义清晰的边界：

#### 模块 to 模块通信规范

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

#### 模块间允许的交互方式

| 交互方式 | 允许 | 禁止 |
|:---|:---:|:---:|
| 通过 `src/shared/` 导入类型 | ✓ | - |
| 通过 `src/shared/db.ts` 导入数据库 | ✓ | - |
| 通过事件总线跨模块通信 | ✓ | - |
| 直接 import 另一个模块的 `server/` 代码 | - | ✗ |
| 直接 import 另一个模块的 `api/` 路由 | - | ✗ |

**例外**：`admin` 模块作为聚合层，可以通过事件总线 + 直接调用被管理模块的 `server/index.ts` 公开 API 进行管理操作。

#### 模块 server/index.ts barrel 规范

每个模块的 `server/index.ts` 应明确导出公开 API：

```typescript
// modules/events/server/index.ts — 活动模块公开 API

// ====== 公开查询（任何模块可调用） ======
export { listEvents, getEventById, type EventItem, type PaginatedEvents } from './crud';

// ====== 内部函数（仅本模块 API 路由使用） ======
// createEvent / updateEvent / deleteEvent 仅由 api/admin/events 路由调用
// 不在此处导出，由路由直接 import './crud'
```

### 3.3 逐步迁移路径

#### 阶段 0：准备工作（1-2 天）

**目标**：建立新目录结构，不影响现有代码

1. 创建 `src/modules/` 和 `src/shared/events/` 目录骨架
2. 实现事件总线基础设施：
   ```typescript
   // src/shared/events/event-bus.ts
   import { EventEmitter } from 'node:events';
   
   class TypedEventBus extends EventEmitter {
     emit<K extends keyof AppEventMap>(event: K, data: AppEventMap[K]): boolean {
       return super.emit(event, data);
     }
     on<K extends keyof AppEventMap>(event: K, listener: (data: AppEventMap[K]) => void): this {
       return super.on(event, listener);
     }
   }
   
   export const appBus = new TypedEventBus();
   ```
3. 编写模块迁移 checklist，确保每个模块的测试用例覆盖

---

#### 阶段 1：低风险模块先行（3-5 天）

**迁移顺序**（按耦合度从低到高）：

| 优先级 | 模块 | 原因 |
|:---:|:---|:---|
| 1 | `announcement` | 几乎无外部依赖，仅依赖 db |
| 2 | `members` | 仅依赖 db，读操作 |
| 3 | `join` | 低耦合，仅依赖 db + admin/audit |
| 4 | `notification` | 从`src/server/notifications.ts`整体迁入，保持接口不变 |
| 5 | `blog` | 先拆分 blog.ts 为子模块，再迁入 |

**每步操作**：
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

---

#### 阶段 2：核心模块解耦迁移（5-7 天）

**迁移 forums + events + tools**

1. **forum 模块迁移**：
   - 整体迁入 `modules/forum/`
   - 将通知调用 `notifyMentionsForContent` 改为 emit 事件
   - 将 `logAdminAction` 调用改为通过事件总线（审计模块 subscribe）
   - 迁移 API 路由 + 页面路由引用

2. **events 模块迁移**：
   - 迁入 `modules/events/`，将 `checkin.ts` 归入 `server/checkin.ts`
   - 将 `notifyNewEventForAll`、`notifyEventRegistered`、`notifyEventCancelled` 改为 emit 事件
   - 删除 `src/server/events.ts` 兼容入口

3. **tools 模块迁移**：
   - 迁入 `modules/tools/`，将 `points.ts` 归入 `server/points.ts`
   - 将积分联动逻辑改为事件驱动（`task.claim.approved` → 积分模块 + 通知模块）

---

#### 阶段 3：认证与用户模块迁移（3-4 天）

**迁移 auth + user + admin**

1. **auth 模块迁移**：迁入 `modules/auth/`
2. **user 模块迁移**：迁入 `modules/user/`，合并 profile.ts 和 admin/users.ts 中的共享逻辑
3. **admin 模块迁移**：迁入 `modules/admin/`，权限守卫保留在 admin 下，审计日志通过事件总线消费

**特别注意**：auth 模块是全站基础依赖，迁移时需确保 Session 读取路径不变。

---

#### 阶段 4：清理与收尾（2-3 天）

1. 删除 `src/server/` 下的旧文件（仅保留 `src/shared/db.ts` 等基础设施）
2. 删除兼容层 re-export
3. 统一 import 风格，使用 `@/modules/xxx` 路径别名
4. 运行全量测试，确保无回归
5. 更新 Dev-docs 项目结构文档

---

#### 迁移检查清单

```
□ 阶段 0：事件总线基础设施就绪
□ 阶段 1：announcement 模块迁移完成
□ 阶段 1：members 模块迁移完成
□ 阶段 1：join 模块迁移完成
□ 阶段 1：notification 模块迁移完成，提供事件监听
□ 阶段 1：blog 模块拆分并迁移完成
□ 阶段 2：forum 模块迁移完成，通知调用改为事件
□ 阶段 2：events 模块迁移完成，checkin.ts 归入
□ 阶段 2：tools 模块迁移完成，points.ts 归入
□ 阶段 3：auth 模块迁移完成
□ 阶段 3：user 模块迁移完成
□ 阶段 3：admin 模块迁移完成，审计日志事件化
□ 阶段 4：旧 server/ 文件清理
□ 阶段 4：兼容层删除
□ 阶段 4：全量测试通过
```

---

## 四、关键风险与对策

| 风险 | 影响 | 对策 |
|:---|:---|:---|
| 迁移过程中 API 不可用 | 线上服务中断 | 每个阶段部署验证后合入主分支；兼容层保证新旧路径同时工作 |
| 共享类型变更导致前端编译失败 | CI 红 | 类型迁移与前端 import 更新保持同步，分 PR 提交 |
| 数据库 schema 与多模块耦合 | 改表困难 | 保持数据库统一管理（`src/shared/db/`），但通过模块隔离 DAO 层 |
| Next.js App Router 不支持模块路由 | 无法按模块组织路由 | 利用 Next.js Route Groups `(route-group)` 或保留现有 `app/api/` 结构，仅 server 层模块化 |
| 事件总线引入异步复杂性 | 通知丢失或重复 | 事件总线采用同步 emit（Node.js EventEmitter 默认同步），保证事务一致性 |
| admin 模块的跨模块管理操作 | 循环依赖 | admin 管理操作通过 API 调用而非直接 import 被管理模块的 server 代码 |

---

## 五、附录

### A. 当前服务层文件清单与建议归属

> 此表为当时迁移规划，已执行的部分见 [Devdocs-restructuring-summary.md](Devdocs-restructuring-summary.md)。
> 当前实际目录结构以 [Devdocs-project-structure.md](Devdocs-project-structure.md) 为准。
> 注：`src/lib/shared/` 下 6 个文件（forum-types/permissions/pagination/schemas/tech-tags/ui-constants）经评估后保留原位，未迁移；`totp.ts` 实际位于 `src/modules/auth/server/totp.ts`。

| 当前路径 | 建议迁移至 |
|:---|:---|
| `src/server/auth/` | `src/modules/auth/server/` |
| `src/server/profile.ts` | `src/modules/user/server/profile.ts` |
| `src/server/forum/` | `src/modules/forum/server/` |
| `src/server/events/` | `src/modules/events/server/` |
| `src/server/events.ts` | **删除**（兼容入口） |
| `src/server/checkin.ts` | `src/modules/events/server/checkin.ts` |
| `src/server/blog.ts` | `src/modules/blog/server/`（拆分为 posts.ts、series.ts、likes.ts、utils.ts） |
| `src/server/tools/` | `src/modules/tools/server/` |
| `src/server/notifications.ts` | `src/modules/notification/server/` |
| `src/server/announcements.ts` | `src/modules/announcement/server/` |
| `src/server/members.ts` | `src/modules/members/server/` |
| `src/server/join.ts` | `src/modules/join/server/` |
| `src/server/points.ts` | `src/modules/tools/server/points.ts` |
| `src/server/admin/` | `src/modules/admin/server/` |
| `src/server/admin.ts` | **删除**（兼容入口已迁移） |
| `src/server/db.ts` | `src/shared/db.ts` |
| `src/server/db/` | `src/shared/db/` |
| `src/server/migrations.ts` | `src/shared/migrations.ts` |
| `src/server/mail.ts` | `src/shared/mail.ts` |
| `src/server/totp.ts` | `src/shared/totp.ts` |
| `src/lib/shared/types.ts` | 拆分到各模块 `types/`；User 归 user，UserRole 归 auth |
| `src/lib/shared/forum-types.ts` | `src/modules/forum/types/index.ts` |
| `src/lib/shared/auth-constants.ts` | `src/modules/auth/types/constants.ts` |
| `src/lib/shared/user-fields.ts` | `src/modules/user/types/index.ts` |
| `src/lib/shared/permissions.ts` | `src/modules/admin/types/permissions.ts` |
| `src/lib/shared/pagination.ts` | `src/shared/types/pagination.ts` |
| `src/lib/shared/schemas.ts` | 拆分到各模块 `types/` |
| `src/lib/shared/tech-tags.ts` | `src/shared/types/tech-tags.ts` |
| `src/lib/shared/ui-constants.ts` | `src/components/ui/constants.ts` |
