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

## 模块化开发规范

> 详见 [Devdocs-architecture.md](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/tools/docs/Devdocs-architecture.md)，以下仅列出关键约束。

### 模块结构

每个模块：`server/`（业务逻辑）+ `types/`（类型定义）+ `ui/`（模块专属组件）。

### 模块间通信

| 交互方式 | 允许 | 禁止 |
|:---|:---:|:---:|
| 通过 `src/shared/` 导入类型/工具 | ✓ | - |
| 通过 `src/shared/db.ts` 导入数据库 | ✓ | - |
| 通过事件总线跨模块通信 | ✓ | - |
| 直接 import 另一个模块的 `server/` 代码 | - | ✗ |
| 直接 import 另一个模块的 `api/` 路由 | - | ✗ |

`admin` 模块作为聚合层例外，可通过事件总线 + 直接调用被管理模块的 `server/index.ts` 公开 API。

### 禁止事项（模块化）

1. **禁止跨模块直接 import server 代码** — 使用事件总线代替
2. **禁止模块间循环依赖** — 类型引用使用 `import type` 确保编译后无运行时依赖
3. **禁止在 types/index.ts 中引入运行时依赖** — 模块 types 文件只能包含纯类型定义和常量

---

## 模块协作规范

### 1. 跨模块通信决策树

当模块 A 需要模块 B 的数据或能力时，按以下顺序选择通信方式：

```
1. 只需类型？ → import type from '@/modules/B/types'（编译后无运行时依赖）
2. 只需通用工具/类型？ → import from '@/shared/...'
3. B 是 admin 聚合的被管理模块？ → 直接调用 B/server/index.ts 公开 API
4. 否则 → 通过事件总线 appBus 发布事件，B 监听处理
```

**关键原则**：业务模块之间（auth ↔ community ↔ events ↔ tools ↔ notification）禁止直接 import 对方的 `server/` 代码，必须走事件总线。

### 2. 事件总线使用规范

**发布方**：
```typescript
import { appBus } from '@/shared/events';
import type { TopicCreatedEvent } from '@/shared/events/event-types';

appBus.emit('topic.created', {
  topicId: topic.id,
  authorId: topic.author_id,
  title: topic.title,
} satisfies TopicCreatedEvent);
```

**订阅方**：
```typescript
import { appBus } from '@/shared/events';

appBus.on('topic.created', (payload) => {
  try {
    // 处理逻辑，失败不抛出
  } catch (err) {
    console.error('[notification] topic.created handler failed', err);
  }
});
```

**命名约定**：`<模块>.<动作>`，如 `topic.created`、`reply.created`、`admin.action.logged`、`user.registered`。

### 3. 依赖矩阵维护

新增模块或修改模块依赖时，必须同步更新 [Devdocs-architecture.md](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/tools/docs/Devdocs-architecture.md) 的「2.3 直接导入依赖矩阵」。该矩阵是架构不变量 FF1（依赖方向单向）的检查依据。

---

## ADR 引用规则

### 1. 何时创建 ADR

以下决策必须记录为 ADR（Architecture Decision Record）：

- 影响多个模块的架构变更
- 引入或移除关键技术依赖（如数据库、事件队列、日志库）
- 改变模块间通信方式
- 不可逆或高成本的决策（单向门）
- 安全相关的架构决策

### 2. ADR 格式

所有 ADR 记录在 [Devdocs-roadmap.md](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/tools/docs/Devdocs-roadmap.md) 的「五、架构决策记录」章节，格式：

```markdown
### ADR-XXX: <决策标题>

- **状态**: 已采纳 / 待决策 / 已废弃
- **上下文**: <为什么需要这个决策，当前问题是什么>
- **决策**: <选择了什么方案>
- **替代方案**: ① <方案A>（拒绝：<原因>）② <方案B>（拒绝：<原因>）
- **后果**: ✅ <正面> ⚠️ <负面>
- **可逆性**: 单向门 / 两向门
- **反转触发**: <什么条件下需要重新评估>（仅两向门需要）
```

### 3. 文档交叉引用

当某个文档需要引用 ADR 时，使用锚点链接：

```markdown
对应 [ADR-013](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/tools/docs/Devdocs-roadmap.md#adr-013-事件监听器显式初始化)
```

**锚点规则**：GitHub 风格锚点 = 标题转小写 + 空格转连字符 + 移除标点。中文保留。

### 4. ADR 编号分配

- 新增 ADR 使用连续递增编号（ADR-015, ADR-016, ADR-017...）
- 废弃的 ADR 编号不回收
- ADR 状态变更需在原条目更新，不删除历史
- 当前最新：ADR-017（跨模块日期格式比较审计与归一化，2026-07-31）

---

## 文档维护流程

### 1. 文档清单与职责

| 文档 | 职责 | 更新触发 |
|------|------|---------|
| `Devdocs-architecture.md` | 项目结构、模块化分析、代码质量 | 目录结构调整、新增模块、依赖矩阵变更 |
| `Devdocs-roadmap.md` | 路线图、ADR、风险登记、健壮函数、里程碑 | 架构决策、风险识别、里程碑推进 |
| `Devdocs-security.md` | 安全审计、角色权限、事件驱动安全、运行时监测 | 安全发现、2FA/权限变更、ADR-013/014 推进 |
| `Devdocs-project-rules.md` | 项目规则、模块协作规范、ADR 引用规则 | 新增禁止事项、协作流程变更 |
| `Devdocs-api-reference.md` | API 端点、鉴权、速率限制、状态码 | 新增/修改 API、安全措施变更 |
| `Devdocs-design-spec.md` | 设计规范、视觉交互 | 新增页面/组件、视觉变更 |
| `Devdocs-deployment-guide.md` | 部署配置、环境变量 | 部署流程变更、新增环境变量 |
| `Devdocs-onboarding-guide.md` | 新人上手指南 | 开发环境变更、启动流程变更 |
| `Devdocs-markdown-editor.md` | Markdown 编辑器使用 | 编辑器功能变更 |

### 2. 变更同步检查清单

完成代码修改后，逐项确认：

- [ ] `pnpm run ts-check` 通过（类型检查）
- [ ] 如调整目录结构 → 更新 `Devdocs-architecture.md`
- [ ] 如新增/修改 API → 更新 `Devdocs-api-reference.md`
- [ ] 如新增/修改管理员权限 → 更新 `Devdocs-security.md` Part 2
- [ ] 如做出架构决策 → 在 `Devdocs-roadmap.md` 新增 ADR
- [ ] 如新增禁止事项 → 更新本文档
- [ ] 如新增页面/组件 → 更新 `Devdocs-design-spec.md`
- [ ] 如新增环境变量 → 更新 `Devdocs-deployment-guide.md` 与 `README.md` 环境变量表
- [ ] 如完成路线图项 → 在 `Devdocs-roadmap.md` 标注 `✅` + 完成日期
- [ ] 如修改 2FA/OAuth/密码重置/限流 → 更新 `Devdocs-security.md` 对应发现项 + roadmap ADR
- [ ] 如修改 events.date 格式或归档逻辑 → 同步前后端解析（SQL REPLACE + regex），补充回归测试
- [ ] 如修改 `expires_at` / `created_at` 等日期字段的比较逻辑 → 用 `datetime(col)` 归一化两侧格式（ISO 与 SQLite datetime 混用时 `T` > 空格致字典序错乱），补充 ISO 格式回归测试（参见 ADR-017）
- [ ] 如修改 server-only 边界 → 同步 `tsconfig.json` paths + `vitest.config.ts` alias + 本文档 server-only 章节

### 3. 文档一致性检查

每月或每个里程碑结束时执行：

1. **交叉引用可达性**：所有 `file://` 链接指向的文件存在
2. **ADR 锚点一致性**：文档中引用的 ADR 锚点在 roadmap 中存在
3. **依赖矩阵同步**：架构文档的依赖矩阵与实际 import 一致（可用 grep 抽查）
4. **安全发现状态**：security 文档的发现清单与代码现状一致（已修复的标注 `✅ 已修复`）

---

## 编码规范补充

### 1. 文件命名

- 所有文件使用 `kebab-case`（小写 + 连字符）：`event-bus.ts`、`floating-capsule-sidebar.tsx`
- 组件文件名与默认导出名一致：`floating-capsule-sidebar.tsx` → `FloatingCapsuleSidebar`
- barrel 文件统一命名 `index.ts`

### 2. 导入顺序

```typescript
// 1. React/Next.js 官方
import { NextResponse } from 'next/server';

// 2. 第三方库
import { z } from 'zod';

// 3. shared 基础设施
import { db } from '@/shared/db';
import { appBus } from '@/shared/events';

// 4. 其他模块（仅类型）
import type { ForumTopic } from '@/modules/community/types';

// 5. 本模块内部
import { createTopic } from '../server/topic-service';
```

### 3. server-only 边界（详见 ADR-010）

- 任何 import 了 `better-sqlite3`、`nodemailer`、`crypto`、`fs`、`pino` 的文件必须在首行添加 `import 'server-only';`
- 客户端组件（含 `'use client'`）禁止 import 这些文件
- barrel 文件 `index.ts` 如导出 server-only 内容，自身也需标记 `server-only`
- **自定义 dev server 兼容**：项目使用 `src/server.ts` 自定义服务器，Next.js 的 `server-only` 包模块解析不生效。已新增 `src/shared/server-only.ts` 本地空实现 + `tsconfig.json` paths 别名 + `vitest.config.ts` alias 同步映射
- **类型下沉**：`AuditContext` 类型已下沉至 `src/shared/types/audit-types.ts`，斩断 `admin/types` → `shared/security/audit` 的 server-only 依赖链；模块 types 文件禁止引入运行时依赖
- **hooks 边界**：`shared/hooks/` 全部补齐 `'use client';` 首行标注，保留原位不迁移
- **logger 例外**：`shared/logger.ts` 被 `shared/utils/monitoring.ts` 引用，而 monitoring 被客户端间接依赖，故 logger.ts **不**加 `server-only`（pino 本身为同构库）