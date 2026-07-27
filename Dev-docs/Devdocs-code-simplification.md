# 代码简化分析报告

> 分析范围：`src/` 目录下关键文件
> 分析日期：2026-07-27

---

## 🔴 Top 5 问题一览

| # | 严重度 | 类别 | 问题 | 涉及文件 |
|---|--------|------|------|----------|
| 1 | 🔴 高 | 冗余代码 | `forum-types.ts` 与 `shared.ts` 中 ForumTopic/ForumReply 等类型重复定义（2 份完整副本） | `lib/shared/forum-types.ts:47-131` ↔ `server/forum/shared.ts:69-130` |
| 2 | 🔴 高 | 冗余代码 | `events/page.tsx` 中 `EventItem` 与 `server/events/crud.ts` 中 `EventItem` 字段不一致的重复定义 | `app/events/page.tsx:39-52` ↔ `server/events/crud.ts:55-73` |
| 3 | 🔴 高 | 复杂度 | TopicDetail 页面组件 812 行，12 个 handler 函数，状态爆炸（14 个 useState） | `app/forum/[category]/[topicId]/page.tsx` |
| 4 | 🟡 中 | 冗余代码 | `EASE` 缓动常量在 4 个文件中重复定义 | `motion-primitives.tsx`, `page-transition.tsx`, `floating-capsule-sidebar.tsx`, `app/page.tsx` |
| 5 | 🟡 中 | 不一致 | 错误处理模式不统一 — `blog.ts` 用 `Error.name`，forum 用 `Error.name`，但无统一的错误工厂函数 | `server/blog.ts`, `server/forum/topics.ts`, `server/forum/replies.ts` |

---

## 1. 冗余代码

### 1.1 Forum 类型定义完全重复（高）

**位置：**
- [forum-types.ts:L47-L131](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/shared/forum-types.ts#L47-L131)
- [shared.ts:L69-L130](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/shared.ts#L69-L130)

**描述：**
`ForumTopic`、`ForumTopicDetail`、`ForumReply`、`ForumReplyDetail`、`ForumStatus` 等类型在两个文件中各自定义了一份近乎完整的副本。前端版（`forum-types.ts`）省略了 `hiddenBy/hiddenAt/hiddenReason`，后端版（`shared.ts`）包含更多内部字段，但 90% 字段重复。

**修复建议：**
将共享的基础类型（`ForumTopic`、`ForumReply`、`ForumStatus`、`ForumAuthorSummary`、`ForumCategory`、`PaginatedTopics`、`PaginatedReplies`、`NestedRepliesResult` 等）统一定义在 `forum-types.ts` 中。后端 `shared.ts` 只需额外导出内部专用的 row 类型（`ForumTopicRow`、`ForumReplyRow`）和转换函数，不再重复定义公开类型。

---

### 1.2 EventItem 类型两端重复定义（高）

**位置：**
- [events/page.tsx:L39-L52](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/events/page.tsx#L39-L52)
- [events/crud.ts:L55-L73](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/events/server/crud.ts#L55-L73)

**描述：**
`EventItem` 在前端页面中手写了一份，注释说"与后端 EventItem 一致"，但前端版本缺少 `capacity`、`contentMarkdown`、`registrationFields`、`createdBy`、`registeredCount` 字段。这种分散定义容易在 API 变更时导致字段遗漏。

**修复建议：**
将 `EventItem` 定义提取到 `lib/shared/event-types.ts` 中，前端页面直接 import 使用。或至少在前端页面中使用 `Pick<>` / `Omit<>` 从后端类型派生。

---

### 1.3 EASE 缓动常量重复（中）

**位置：**
- [motion-primitives.tsx:L36](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/components/motion-primitives.tsx#L36)
- [page-transition.tsx:L23](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/components/page-transition.tsx#L23)
- [floating-capsule-sidebar.tsx:L39](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/components/floating-capsule-sidebar.tsx#L39)
- [app/page.tsx:L38](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/page.tsx#L38)

**描述：**
`const EASE = [0.16, 1, 0.3, 1] as const` 在 4 个文件中各自定义了一次，完全相同的值。

**修复建议：**
放在 `motion-primitives.tsx` 中作为唯一的导出，其他文件从 `@/components/motion-primitives` 导入。`use-collapsing-hero.ts` 已经导出了 `HERO_TIMING`，可将 `EASE` 也一并导出 or 放在 `lib/client/animation-constants.ts` 中。

---

### 1.4 useDebounce Hook 内联定义（中）

**位置：** [events/page.tsx:L191-L204](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/events/page.tsx#L191-L204)

**描述：** `useDebounce` 是通用 hook，直接内联在页面组件中。如果其他页面需要防抖，会导致重复定义。

**修复建议：** 提取到 `lib/client/use-debounce.ts` 中作为共享 hook。

---

### 1.5 isAdmin 参数传递模式重复（中）

**位置：**
- [posts.ts:L48](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/blog/server/posts.ts#L48) (`updatePost`)
- [posts.ts:L137](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/blog/server/posts.ts#L137) (`deletePost`)
- [series.ts:L69](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/blog/server/series.ts#L69) (`deleteSeries`)
- [forum/topics.ts:L258](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/topics.ts#L258) (`updateTopic`)
- [forum/topics.ts:L319](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/topics.ts#L319) (`deleteTopic`)
- [forum/replies.ts:L307](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/replies.ts#L307) (`updateReply`)
- [forum/replies.ts:L361](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/replies.ts#L361) (`deleteReply`)

**描述：** 每个需要权限校验的写操作都接受 `isAdmin: boolean` 参数，然后在函数内部做 `if (!isAdmin && existing.author_id !== userId)` 校验。这种模式在 7 个函数中以几乎相同的代码重复出现。

**修复建议：** 抽取一个 `assertOwnership(userId, targetAuthorId, isAdmin, resourceName)` 工具函数，用于统一处理"非作者且非管理员则抛错"的逻辑。

---

### 1.7 错误抛出模式重复（中）

**位置：**
- [posts.ts:L7-L12](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/blog/server/posts.ts#L7-L12) (VALIDATION_ERROR)
- [posts.ts:L70-L74](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/blog/server/posts.ts#L70-L74) (NOT_FOUND)
- [posts.ts:L76-L80](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/blog/server/posts.ts#L76-L80) (FORBIDDEN)
- [forum/replies.ts:L167-L172](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/replies.ts#L167-L172) (VALIDATION_ERROR)
- [forum/replies.ts:L316-L323](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/replies.ts#L316-L323) (NOT_FOUND / NOT_OWNER)
- 以及 topics.ts 中多处的同样模式

**描述：** `const e = new Error(msg); e.name = 'XXX'; throw e;` 这个模式在 blog.ts、topics.ts、replies.ts 中大量重复，保守估计有 30+ 处。

**修复建议：** 创建一个 `lib/server/app-error.ts`：

```typescript
export class AppError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = code;
  }
}
```

然后用 `throw new AppError('主题不存在', 'NOT_FOUND')` 替代三行模式。

---

### 1.8 Row → Model 转换函数模式重复（低）

**位置：**
- [utils.ts:L36](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/blog/server/utils.ts#L36) (`toPost`)
- [forum/shared.ts:L256-L270](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/shared.ts#L256-L270) (`toCategory`)
- [forum/shared.ts:L330-L354](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/shared.ts#L330-L354) (`topicRowToBase`)
- [forum/replies.ts:L113-L157](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/replies.ts#L113-L157) (`buildReplyDetails`)

**描述：** 每个模块都有自己的 snake_case → camelCase 转换逻辑，虽然字段不同，但模式高度一致。纯手动维护容易遗漏新增字段。

**修复建议：** 考虑引入一个通用的 `mapRow<T, U>(row: T, mapping: Record<keyof U, keyof T>)` 工具函数（OR 接受这种做法，因为类型安全的手动映射确实是最可靠的做法）。如果选择保持现状，至少确保 forum 模块的转换集中在 `shared.ts` 中（当前 `buildReplyDetails` 在 `replies.ts` 中手动展开，应该调用 `shared.ts` 中的 helper）。

---

## 2. 过度设计

### 2.1 Barrel Export 中间层（中）

**位置：** [events/crud.ts:L18-L56](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/events/server/crud.ts#L18-L56)

**描述：** `server/events.ts` 是一个纯 re-export barrel 文件，将 `events/crud.ts`、`events/registration.ts`、`events/archive.ts` 的导出合并。如果外部引用只用到 CRUD 操作，也需要加载所有模块的导出声明。

**修复建议：** 考虑到模块已经被拆分成 3 个文件（对于 events 模块来说是合理的），保持 barrel 更好 — 但如果某处只用到 `listEvents`，`import { listEvents } from '@/modules/events/server/crud'` 比 `from '@/modules/events/server'` 更精确。权衡：barrel 对 API 消费者友好，但引入了过度抽象。建议保留但标记为"已足够"。

---

### 2.2 CollapsingHero 组件的 children 与 heroChildren 双重插槽（低）

**位置：** [collapsing-hero.tsx:L49](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/components/collapsing-hero.tsx#L49)

**描述：** `CollapsingHero` 同时提供 `children` 和 `heroChildren` 两个插槽。`children` 放在 `RevealTitle` 下方，`heroChildren` 放在 `StaggerContainer` 外部。这增加了理解成本 — 消费者需要知道哪个内容放哪个插槽。从当前代码来看，没有任何地方同时使用两个插槽。

**修复建议：** 如果 `heroChildren` 尚未被使用 → 删除。如果未来需要 → 等需要时再加。当前统一用 `children` 就够了。

---

### 2.3 PaginatedReplies 接口在 replies.ts 和 forum-types.ts 中重复定义（中）

**位置：**
- [replies.ts:L34-L40](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/replies.ts#L34-L40)
- [forum-types.ts:L114-L120](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/shared/forum-types.ts#L114-L120)

**描述：** `PaginatedReplies` 在前端类型文件和后端 service 文件中各定义了一份，字段完全一致。

**修复建议：** 统一到 `forum-types.ts`，后端 `replies.ts` 从前端类型导入（或反之，导出到共享类型文件）。

---

## 3. 复杂度

### 3.1 TopicDetail 页面超长 + 状态爆炸（高）

**位置：** [app/forum/[category]/[topicId]/page.tsx](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/forum/[category]/[topicId]/page.tsx)

**描述：**
- **文件长度：** 812 行
- **useState 数量：** 14 个（`topic`, `replies`, `replyPage`, `replyTotalPages`, `replyTotal`, `loading`, `error`, `currentUser`, `replyContent`, `replyParentId`, `submittingReply`, `replyError`, `editingTopic`, `editTitle`, `editContent`, `savingTopic`, `topicEditError`）
- **useCallback 数量：** 9 个 handler + 2 个 loader
- **条件渲染分支：** 多层嵌套（loading/error/topic 不存在 / editingTopic / replyParentId / isLoggedIn）

**修复建议（分步）：**
1. 将回复编辑器逻辑抽取为 `TopicReplyEditor` 组件（handleSubmitReply / handleCancelReply / replyContent / replyError 等）
2. 将回复列表逻辑抽取为 `TopicReplies` 组件（replies 状态 + 分页 + 楼中楼 loader + 点赞 handler）
3. 将主题编辑模态抽取为 `TopicEditForm` 组件
4. 使用 `useReducer` 替代多个 useState（将 loading/error/topic 组合为一个状态机）
5. 自定义 hook `useTopicDetail(topicId)` 聚合数据加载逻辑

预期减少到 ~250 行。

---

### 3.2 Events 页面超长（中）

**位置：** [app/events/page.tsx](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/events/page.tsx)

**描述：** 635 行，包含 `EventCard` 内联组件（80 行），复杂的 Hero 折叠 JSX（~80 行），筛选区域（~70 行），年份手风琴时间轴（~120 行）。

**修复建议：**
1. 将 `EventCard` 提取为独立组件 `components/events/event-card.tsx`
2. 将筛选区域提取为 `components/events/event-filter-bar.tsx`
3. 将年份手风琴逻辑提取为 `components/events/year-accordion-timeline.tsx` 或自定义 hook `useYearGroups`
4. 将 `useDebounce` 提取到 `lib/client/`

预期减少到 ~250 行页面容器。

---

### 3.3 论坛 Category 页面复杂度（中）

**位置：** [app/forum/[category]/page.tsx](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/forum/[category]/page.tsx)

**描述：** 475 行，内联了完整的筛选区、分页区、规则区。分页按钮样式与 topicId 页面的分页按钮样式几乎相同（又是重复 UI 模式）。

**修复建议：**
1. 抽取 `ForumPagination` 为共享组件
2. 将"版块规则"内容提取为数据配置（`lib/shared/forum-rules.ts`）
3. 抽取 `FilterBar` 组件

---

### 3.4 blog.ts 中 updatePost 的合并逻辑复杂（低）

**位置：** [posts.ts:L82-L91](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/blog/server/posts.ts#L82-L91)

**描述：** `merged` 对象的构建逻辑中，tags 字段的内联 IIFE `(() => { try { return JSON.parse(existing.tags); } catch { return []; } })()` 可读性差。

**修复建议：** 提取 `parseTagsJson(tagsStr: string): string[]` 工具函数，在 `toPost` 和 `merged` 中复用。

---

## 4. 死代码

### 4.1 ForumAuthorWithFallback — 未使用的类型别名（中）

**位置：** [forum-types.ts:L23](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/shared/forum-types.ts#L23)

```typescript
export type ForumAuthorWithFallback = ForumAuthorSummary;
```

**描述：** `ForumAuthorWithFallback` 只是一个 `ForumAuthorSummary` 的别名，没有任何额外字段。在整个代码库中没有任何引用（除了它自己的定义行）。

**修复建议：** 直接删除。

---

### 4.2 topicRowWithRelations — 未被使用（中）

**位置：** [forum/shared.ts:L357-L367](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/shared.ts#L357-L367)

**描述：** `topicRowWithRelations` 函数被导出，但在 topics.ts 的 `listTopics`（L118-L122）中，调用方没有使用它，而是手动 `topicRowToBase(row) + { ...author, category }`。搜索整个代码库，该函数没有被引用。

**修复建议：**
- 如果确实不需要 → 删除
- 如果需要 → 更新 `listTopics` 使用它（减少手动 spread 代码）

---

### 4.3 topicRowWithRelations — 实际未使用，listTopics 手动展开（中）

**位置：** [forum/topics.ts:L118-L122](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/topics.ts#L118-L122)

**描述：** `shared.ts` 导出了 `topicRowWithRelations`，但在 `listTopics` 中并没有用它，而是手动 `{...topicRowToBase(row), author, category}`。要么使用该函数，要么删除。

**修复建议：** 在 `listTopics` 中使用 `topicRowWithRelations` 替代手动展开。

---

## 5. 不一致

### 5.1 错误处理模式：blog 用 'FORBIDDEN'，forum 用 'NOT_OWNER'（中）

**位置：**
- [posts.ts:L80](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/blog/server/posts.ts#L80) — `e.name = 'FORBIDDEN'`
- [forum/replies.ts:L321](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/replies.ts#L321) — `e.name = 'NOT_OWNER'`
- [forum/topics.ts:L272](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/topics.ts#L272) — `e.name = 'NOT_OWNER'`

**描述：** blog.ts 对"非作者/无权限"的场景使用 `FORBIDDEN`，forum 模块使用 `NOT_OWNER`。语义相近但名称不同。

**修复建议：** 统一使用 `FORBIDDEN`（符合 HTTP 403 语义），或将两套系统统一到 `AppError` 类中并统一错误码。

---

### 5.2 校验函数返回类型不一致（低）

**位置：**
- [posts.ts:L7](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/blog/server/posts.ts#L7) — `validateInput` 返回 `string | null`
- [events/crud.ts:L201](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/events/server/crud.ts#L201) — `validateInput` 返回 `string | null`
- [forum/replies.ts:L167](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/replies.ts#L167) — `validateReplyInput` 直接 throw，返回 `void`
- [forum/topics.ts:L183](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/forum/server/topics.ts#L183) — `validateTopicInput` 直接 throw，返回 `void`

**描述：** 有的校验函数返回错误消息让调用方决定是否 throw（blog、events），有的校验函数直接 throw（forum）。forum 的调用方不能再做额外处理。

**修复建议：** 统一为"校验函数直接 throw `AppError`"模式（forum 的做法更简洁），避免调用方还要写 `if (err) throw ...` 样板。

---

### 5.3 LIMITS 常量命名不一致（低）

**位置：**
- `server/forum/shared.ts:135` → `FORUM_LIMITS`
- `server/events/crud.ts:126` → `LIMITS`（无模块前缀）
- `components/admin/types.ts:152` → `LIMITS`
- `lib/shared/ui-constants.ts:28` → `FORM_LIMITS`

**描述：** forum 用了 `FORUM_LIMITS` 前缀，events 仅用 `LIMITS`。如果两个 `LIMITS` 同名导入会冲突。

**修复建议：** 统一为 `{MODULE}_LIMITS`（如 `EVENT_LIMITS`、`FORUM_LIMITS`、`FORM_LIMITS`）。

---

### 5.4 加载/错误状态 UI 模式重复但细节不一致（中）

**位置：**
- [events/page.tsx:L285-L307](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/events/page.tsx#L285-L307)
- [topicId page.tsx:L422-L444](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/forum/[category]/[topicId]/page.tsx#L422-L444)
- [category page.tsx:L156-L175](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/forum/[category]/page.tsx#L156-L175)

**描述：** 三个页面都有几乎相同的 loading/error 渲染结构，但 class 细节略有不一致（有的用 `border-t` 有的不用，有的用 `focus-amber` 有的不用）。

**修复建议：** 抽取 `PageLoading` / `PageError` 两个小组件（或使用现有的 `loading-state.tsx` / `empty-state.tsx`）。

---

### 5.5 Hero 折叠结构在各页面中手动复制（高）

**位置：**
- [events/page.tsx:L311-L390](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/events/page.tsx#L311-L390) (~80 行)
- [topicId page.tsx:L455-L585](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/forum/[category]/[topicId]/page.tsx#L455-L585) (~130 行)
- [category page.tsx:L179-L289](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/forum/[category]/page.tsx#L179-L289) (~110 行)

**描述：** `CollapsingHero` 组件已存在（[collapsing-hero.tsx](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/components/collapsing-hero.tsx)），但 events/page.tsx、category/page.tsx、topicId/page.tsx 都没有使用它，而是各自内联实现了几乎相同的 Hero 折叠 JSX。这些页面都手动写了 `heroCollapsed ? sticky ... : py-20...`、`section-marker [ XX ]`、`RevealTitle`、`h1` 中的 `text-[clamp(22px,4vw,36px)]` 和斜杠英文注释等完全相同的模式。

**修复建议：** 要么：
1. 让这些页面改为使用 `CollapsingHero` 组件（需要它能接受更复杂的内容结构，当前它只支持一个 title + en + children）
2. 或者如果各页面的 Hero 差异太大无法统一，则提取一个 `useHeroStyles` hook 统一管理 className 的生成，避免每次都在页面中手写 `transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)]`。

---

## 简化优先级行动清单

### 立即执行（高优先级，预计 2-3 天）

| 序号 | 行动 | 影响范围 | 预期收益 |
|------|------|----------|----------|
| 1 | 统一 Forum 类型定义到 `forum-types.ts`，删除 `shared.ts` 中的重复 | `forum-types.ts`, `shared.ts`, `replies.ts`, `topics.ts` | 消除 2 份 ~80 行的重复类型定义 |
| 2 | 创建 `AppError` 类，替换所有 `const e = new Error(); e.name = 'XXX'; throw e` 模式 | `blog.ts`, `topics.ts`, `replies.ts` | 减少 ~30+ 处 3 行样板为 1 行 |
| 3 | 拆分 TopicDetail 页面（14 个 useState + 812 行） | 新增 ~3 个子组件 | 可维护性大幅提升 |
| 4 | 统一各校验函数为直接 throw 模式（与 forum 一致） | `blog.ts`, `events/crud.ts` | 消除 blog.ts 中的 `const err = validateInput(input); if (err) throw...` 样板 |

### 近期执行（中优先级，预计 1-2 天）

| 序号 | 行动 | 影响范围 | 预期收益 |
|------|------|----------|----------|
| 5 | 提取 `useDebounce` 到 `lib/client/` | `events/page.tsx` | 通用工具化 |
| 6 | 提取 `EASE` 常量到单一位置 | 4 个文件 | 消除 4 处重复 |
| 7 | 创建 `assertOwnership` 工具函数 | `blog.ts`, `topics.ts`, `replies.ts` | 统一权限校验模式 |
| 8 | 拆分 Events 页面提取子组件 | `events/page.tsx` | 635 行 → ~250 行 |
| 9 | 各页面统一使用 `CollapsingHero` 组件 | `events/page.tsx`, `category/page.tsx`, `topicId/page.tsx` | 消除 ~300 行重复 Hero JSX |
| 10 | 统一 `LIMITS` 常量命名为 `{MODULE}_LIMITS` | `events/crud.ts`, `admin/types.ts` | 消除命名冲突风险 |

### 择机执行（低优先级，可穿插）

| 序号 | 行动 | 影响范围 | 预期收益 |
|------|------|----------|----------|
| 11 | 删除 `ForumAuthorWithFallback` 死代码 | `forum-types.ts` | 1 行 |
| 12 | 使用 or 删除 `topicRowWithRelations` | `shared.ts`, `topics.ts` | 清理死代码 |
| 13 | 抽取 `ForumPagination` 共享组件 | category、topicId 页面 | 消除重复分页 UI |
| 14 | 抽取 `PageLoading` / `PageError` 通用组件 | 3+ 页面 | 统一加载/错误态 UI |
| 15 | 提取 `parseTagsJson` 工具函数 | `blog.ts` | 消除内联 IIFE |
| 16 | 删除 `heroChildren` 插槽（如未使用） | `collapsing-hero.tsx` | 减少 API 表面积 |

---
*报告结束*
