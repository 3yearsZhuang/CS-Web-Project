# 侧边栏（胶囊导航）设计文档

## 一、概述

项目中 [01] [02] … 编号式导航已从传统 12 栏栅格左侧竖向 Tab 方案，统一升级为**悬浮折叠胶囊（Floating Capsule Sidebar）**。该方案以独立的悬浮胶囊形态固定在内容区左侧，完全脱离文档流，折叠时仅显示编号 + active 圆点指示器，hover 时平滑展开显示完整标签。

### 核心设计理念

- **最大化内容宽度** — 胶囊脱离文档流，不占用 12 栏栅格中的任何一栏
- **即时可达** — 始终悬浮可见，不受页面滚动影响
- **极简美学** — 折叠态仅编号，展开态才显示完整标签，符合"编辑式技术极简"设计语言

---

## 二、选定方案：Scheme B — 悬浮折叠胶囊（Floating Capsule）

### 2.1 组件位置

`src/components/floating-capsule-sidebar.tsx`

### 2.2 视觉特征

| 特性 | 折叠态 | 展开态（hover） |
|------|--------|----------------|
| 容器圆角 | `rounded-[28px]` | `rounded-[16px]` |
| 标签宽度 | `max-w-0 opacity-0` | `max-w-[140px] opacity-100` |
| 编号 | 11px 等宽，始终可见 | 同左 |
| active 指示 | 顶部 5px 圆点（primary 色） | `primary-dim` 背景（`rgba(212,167,116,0.12)`） |
| 背景材质 | `hero-acrylic` 亚克力毛玻璃 | 同左 |
| 阴影 | `0 4px 24px rgba(0,0,0,0.04)` | 同左 |

### 2.3 亚克力材质

胶囊背景使用 `hero-acrylic` 类，与彩蛋背景采用同款亚克力材质：

```css
.hero-acrylic {
  background: color-mix(in srgb, var(--background) 60%, transparent);
  backdrop-filter: blur(24px) saturate(150%);
  -webkit-backdrop-filter: blur(24px) saturate(150%);
  border-bottom: 1px solid var(--border);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.04);
}
```

### 2.4 内容留白

功能页面与胶囊重合的位置通过 max-w 约束 + padding 留白，避免内容被胶囊遮挡：

```tsx
<div className="relative max-w-4xl mx-auto pb-32 md:pl-24">
  {/* 内容区 — md:pl-24 为胶囊展开态预留空间 */}
</div>
```

### 2.5 组件接口

```typescript
import { FloatingCapsuleSidebar, type CapsuleTab } from '@/components/floating-capsule-sidebar';

interface CapsuleTab {
  key: string;    // 唯一标识
  num: string;    // 编号显示，如 "01"
  label: string;  // 标签文字，如 "用户 / Users"
}

interface FloatingCapsuleSidebarProps {
  tabs: CapsuleTab[];
  activeKey: string;
  onTabChange: (key: string) => void;
  visible?: boolean;   // 控制淡入/淡出动画，默认 true
}
```

### 2.6 与 useCollapsingHero 的协作

所有带 Hero 区域的页面（forum、about、events、profile）中，胶囊的显示/隐藏与 Hero 折叠态联动：

```
Hero 展开 → 胶囊不可见 → 用户向下滚动 → Hero 折叠为 sticky 悬浮态
→ 800ms 后（CSS transition 结束）→ capsuleVisible=true → 胶囊淡入

点击折叠态 Hero 标题 → capsuleVisible=false → 胶囊淡出
→ 平滑回顶 → Hero 展开 → 重新挂载 scroll listener
```

通过 `use-collapsing-hero.ts` hook 统一管理 `capsuleVisible` 状态，通过 `AnimatePresence` + `motion.div` 实现淡入/淡出动画。

### 2.7 移动端降级

- **桌面端（`md+`）** — 悬浮胶囊固定在左侧
- **移动端（`<md`）** — 自动退化为水平滚动的 section-marker 风格 Tab 条，固定在页面顶部

---

## 三、接入页面

### 3.1 所有使用胶囊的页面

| 路由 | 页面 | Tab 数量 | Hero 联动 |
|------|------|---------|-----------|
| `/forum` | 论坛首页 | 2 | ✅ |
| `/forum/[category]` | 版块详情 | 3 | ✅ |
| `/forum/[category]/[topicId]` | 主题详情 | 2 | ✅ |
| `/about` | 关于 / 加入 | 5 | ✅ |
| `/events` | 活动 | 3 | ✅ |
| `/profile` | 个人主页 | 4 | ✅ |
| `/admin` | 管理后台 | 4 | ❌ 始终可见 |

### 3.2 各页面 Tab 配置

**`/forum`** — 论坛首页：
```typescript
const forumTabs: CapsuleTab[] = [
  { key: 'latest', num: '01', label: '最近 / Latest' },
  { key: 'discover', num: '02', label: '发现 / Discover' },
];
```

**`/forum/[category]`** — 版块详情：
```typescript
const categoryTabs: CapsuleTab[] = [
  { key: 'topics', num: '01', label: '主题 / Topics' },
  { key: 'rules', num: '02', label: '规则 / Rules' },
  { key: 'next', num: '03', label: '下一步 / Next' },
];
```

**`/forum/[category]/[topicId]`** — 主题详情：
```typescript
const topicTabs: CapsuleTab[] = [
  { key: 'replies', num: '01', label: '回复 / Replies' },
  { key: 'reply', num: '02', label: '你的回复 / Reply' },
];
```

**`/about`** — 关于 / 加入：
```typescript
const aboutTabs: CapsuleTab[] = [
  { key: 'belief', num: '01', label: '信念 / Belief' },
  { key: 'directions', num: '02', label: '方向 / Directions' },
  { key: 'expectation', num: '03', label: '期望 / Expectation' },
  { key: 'process', num: '04', label: '流程 / Process' },
  { key: 'join', num: '05', label: '加入 / Join' },
];
```

**`/events`** — 活动：
```typescript
const eventsTabs: CapsuleTab[] = [
  { key: 'timeline', num: '01', label: '时间线 / Timeline' },
  { key: 'archive', num: '02', label: '归档 / Archive' },
  { key: 'next', num: '03', label: '下一步 / Next' },
];
```

**`/profile`** — 个人主页：
```typescript
const profileTabs: CapsuleTab[] = [
  { key: 'profile', num: '01', label: '资料 / Profile' },
  { key: 'security', num: '02', label: '安全 / Security' },
  { key: 'activity', num: '03', label: '活动 / Activity' },
  { key: 'forum', num: '04', label: '论坛 / Forum' },
];
```

**`/admin`** — 管理后台：
```typescript
const adminTabs: CapsuleTab[] = [
  { key: 'users', num: '01', label: '用户 / Users' },
  { key: 'events', num: '02', label: '活动 / Activities' },
  { key: 'notifications', num: '03', label: '通知 / Notifications' },
  { key: 'forum', num: '04', label: '论坛 / Forum' },
];
```

---

## 四、备选方案（未采用）

### 4.1 Scheme A — 可伸缩抽屉式（Sliding Drawer）

**核心思路**：左侧保留固定窄条（56px），hover 时宽度平滑展开到 200px。

```
折叠态：┌────┐
        │ 01 │
        │ 02 │  ← 仅编号，56px 宽
        │ 03 │
        └────┘

展开态：┌──────────────────┐
        │ 01 用户 / Users  │  ← hover，200px 宽
        │ 02 活动 / Act..  │
        │ 03 通知 / Not..  │
        └──────────────────┘
```

- **优点**：实现极简（纯 CSS `transition: width`），直觉性强，不破坏 12 栏栅格
- **缺点**：仍占用布局空间（56px），hover 触发展开在移动端无效
- **适用场景**：Tab 较多（≥5 项）、需要快速识别当前区域的场景

### 4.2 Scheme C — 磁吸边缘标签（Magnetic Edge Tabs）

**核心思路**：标签吸附在左边缘，仅露出半截编号 pill（~28px）。Hover 时标签向外弹出显示完整名称。

```
折叠态：┌┐
        │01
        │02   ← 仅露出编号 pill 右半
        │03
        └┘

展开态：┌──────────────────────┐
        │01│ 资料 / Profile    │  ← hover，label 弹出
        │02│ 安全 / Security   │
        │03│ 活动 / Activity   │
        └──────────────────────┘
```

- **优点**：极致节省空间，与"编辑式技术极简"设计语言高度契合
- **缺点**：标签太小（28px），移动端几乎无法触控；弹出 label 遮挡内容边缘
- **适用场景**：极简主义工具型页面，桌面端为主

---

## 五、实现文件清单

| 文件 | 用途 |
|------|------|
| `src/components/floating-capsule-sidebar.tsx` | 悬浮胶囊侧边栏组件 |
| `src/lib/client/use-collapsing-hero.ts` | Hero 折叠与胶囊显隐联动 hook |
| `src/app/globals.css` | `hero-acrylic` 亚克力材质样式 |
| `src/app/admin/page.tsx` | 管理后台 — 胶囊导航 |
| `src/app/about/page.tsx` | 关于 / 加入 — 胶囊导航 |
| `src/app/events/page.tsx` | 活动 — 胶囊导航 |
| `src/app/profile/page.tsx` | 个人主页 — 胶囊导航 |
| `src/app/forum/page.tsx` | 论坛首页 — 胶囊导航 |
| `src/app/forum/[category]/page.tsx` | 版块详情 — 胶囊导航 |
| `src/app/forum/[category]/[topicId]/page.tsx` | 主题详情 — 胶囊导航 |

---

## 六、变更记录

| 日期 | 变更 |
|------|------|
| 2026-07-26 | 初始实现：FloatingCapsuleSidebar 组件 + admin/profile/events 三个页面接入 |
| 2026-07-26 | 添加亚克力材质（`hero-acrylic`）作为胶囊背景 |
| 2026-07-26 | 功能页与胶囊重合位置添加 `md:pl-24` 留白 |
| 2026-07-26 | 接入 `/about`、`/forum`、`/forum/[category]`、`/forum/[category]/[topicId]` 页面 |
| 2026-07-26 | 实现与 `use-collapsing-hero` 的联动淡入/淡出动画 |
