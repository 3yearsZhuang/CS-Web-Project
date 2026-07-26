# UI 开发规范 — 编辑式技术极简

> 本文档是本项目前端开发的唯一视觉与交互依据。所有新页面、组件、改动都必须遵循以下规范。
>
> 最后更新：2026-07-26

---

## 0. 设计哲学

**编辑式技术极简** — 把页面当成杂志版面 + 工业终端的混合体：

- **杂志感**：12 栏栅格、衬线大标题、数字章节标记、发丝线分割
- **工业感**：等宽元数据、`//` 双斜杠、`[ NN ]` 角标、扫描线、毛玻璃
- **克制**：直角无圆角（radius 0.25rem 仅用于输入）、动效慢出无弹跳、颜色低饱和

**三条不可妥协的原则**：

1. 不发光、不浮起、不渐变背景 — 卡片只有边框色 + 微透明叠加
2. 数字优先 — 章节用 `[ 00 ]` 标记，元数据用等宽小字
3. 动效克制 — 统一 `cubic-bezier(0.16, 1, 0.3, 1)`，无 spring 弹跳

---

## 1. 颜色系统

所有颜色必须通过 CSS 变量引用，禁止硬编码十六进制值。

| 变量 | 浅色模式 | 深色模式 | 用途 |
|------|---------|---------|------|
| `--primary` | `#1e40af` 深蓝 | `#d4a574` 琥珀金 | 强调色：链接、active、章节标记 |
| `--background` | `#fdf5f7` 浅粉底 | `#000000` 纯黑 | 页面底色 |
| `--foreground` | `#1e1233` 深黑紫 | `#f5f5f4` 暖白 | 正文文字 |
| `--muted-foreground` | `#6b5572` 紫灰 | `#8a8a85` 中灰 | 次级文字、元数据 |
| `--border` | `rgba(30,18,51,0.08)` | `rgba(255,255,255,0.06)` | 1px 发丝线 |
| `--card` | `#ffffff` | `#0a0a0a` | 卡片背景 |

**用色规则**：
- 强调色仅用于关键交互：active 状态、CTA 按钮、focus 描边、章节标记数字
- 正文永远用 `--foreground`，次级信息用 `--muted-foreground`
- 深色模式不是浅色反色 — 强调色从深蓝切到琥珀金，是两套独立设计

---

## 2. 字体系统

| 语义 | 字体栈 | 用途 |
|------|--------|------|
| 展示衬线 | Fraunces + Noto Serif SC | 大标题、Hero、章节标题 |
| 正文无衬线 | Manrope + Noto Sans SC | 正文、表单、UI |
| 等宽 | JetBrains Mono | 元数据、数字、代码 |

### 工具类

```tsx
<h1 className="display-serif">大标题</h1>
<span className="serif-italic">/ 斜体注释</span>
<span className="meta-mono">[ 00 ] Section</span>
<span className="section-marker">[ 00 ]</span>
```

### 字号阶梯（全部 clamp 自适应）

| 场景 | 类名 |
|------|------|
| Hero 主标题（展开） | `text-[clamp(36px,9vw,120px)]` |
| Hero 主标题（折叠） | `text-[clamp(22px,4vw,36px)]` |
| 次级页 Hero | `text-[clamp(36px,7vw,88px)]` |
| 详情页 Hero | `text-[clamp(28px,5vw,56px)]` |
| 章节大标题 | `text-[clamp(28px,5vw,56px)]` |
| 正文 | `text-[15px]` 或 `text-[14px]` |
| 元数据 | `text-[10px]` / `text-[11px]` |

---

## 3. 布局系统

### 12 栏栅格

所有页面主体使用 12 栏栅格，左侧 2 栏放章节标记，右侧 10 栏放内容：

```tsx
<div className="grid grid-cols-12 gap-0">
  <div className="col-span-12 md:col-span-2">
    <div className="section-marker">[ 01 ]</div>
  </div>
  <div className="col-span-12 md:col-span-10">
    {/* 内容 */}
  </div>
</div>
```

### 页面宽度与边距

- 最大宽度：`max-w-[1600px] mx-auto`
- 水平边距：`px-4 sm:px-6 md:px-8`
- 顶部留白：所有页面 `<main>` 必须有 `pt-16`（避开 fixed Navbar 64px）
- 章节垂直留白：`py-16 sm:py-24`，章节间用 `border-t border-[var(--border)]` 分割

### Navbar

- fixed 顶栏 `h-16`（64px），`z-50`
- 移动端全屏菜单 `z-40`，`pt-16`

---

## 4. 组件规范

### 4.1 卡片

```tsx
<div className="border border-[var(--border)] card-minimal p-6">
  {/* 内容 */}
</div>
```

禁止：`shadow-lg`、`hover:shadow-xl`、`hover:-translate-y-1`、渐变背景

### 4.2 按钮

6 种统一按钮类，定义在 `src/app/globals.css`：

```css
.btn-primary          /* 主按钮 — primary 纯色背景 */
.btn-primary-sm       /* 主按钮（小号）— 行内操作 */
.btn-danger           /* 危险操作 — destructive 纯色背景 */
.btn-outline          /* 描边按钮 — 透明背景 + 边框 hover */
.btn-outline-sm       /* 描边按钮（小号）— 行内次要操作 */
```

规格：`font-mono text-[12px] uppercase tracking-wider`，大按钮 `py-3 px-6`，小按钮 `py-1.5 px-3`，`transition-opacity/colors`，`disabled:opacity-30`，必须追加 `focus-amber`

```tsx
<button className="btn-primary focus-amber">Save Changes →</button>
<button className="btn-primary-sm focus-amber">+ New Event</button>
<button className="btn-danger focus-amber">Delete</button>
<button className="btn-outline focus-amber">Cancel</button>
<button className="btn-outline-sm focus-amber">Pin</button>
```

**不变的部分**：文字按钮（`underline-grow`、`meta-mono` 文字链接）、主题切换、通知铃铛、分页按钮、筛选标签、悬浮胶囊 Tab 保持原有设计。

### 4.3 输入框

```tsx
const INPUT_CLASS =
  'w-full px-4 py-3 bg-transparent border border-[var(--border)] text-[var(--foreground)] text-[14px] font-mono placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)] focus-amber transition-colors';
```

### 4.4 头像

- 直角方形（无 `border-radius`）
- Navbar 32 / 移动端汉堡菜单 56 / Profile 128
- 默认首字母回退（`--primary` 底色）

### 4.5 下拉菜单

- 暗色背景 + 发丝线边框 + 交错展开动画
- 菜单项格式：`[序号] 标签 → 英文`

---

## 5. 动效系统

### 5.1 统一缓动

所有动效使用 `cubic-bezier(0.16, 1, 0.3, 1)`（慢出，无回弹）。禁止 `ease-in-out`、`linear`、spring 弹跳。

### 5.2 Hero 入场时序

所有带 Hero 的页面使用 `useCollapsingHero` + `StaggerContainer`：

```tsx
const { collapsed, onRevealComplete, onTitleClick } = useCollapsingHero();

<StaggerContainer onComplete={onRevealComplete}>
  <RevealTitle><h1>标题</h1></RevealTitle>
  <RevealItem><p>描述</p></RevealItem>
</StaggerContainer>
```

时序链路（事件驱动）：
```
挂载 + 锁滚
  → LOAD_DELAY 500ms 缓冲
  → 字体浮现（StaggerContainer 子项逐个完成）
  → onComplete → 解锁滚动 + 挂载 scroll listener
  → 用户首次滚动（scrollY > 4px）→ 折叠为 sticky 悬浮态
  → 用户点击标题 → 平滑回顶 → 展开
```

### 5.3 动画原语

| 组件 | 用途 | 参数 |
|------|------|------|
| `StaggerContainer` | 交错容器，控制子项时序 | `onComplete`、`delay`、`stagger` |
| `RevealTitle` | 大标题入场（scale 1.015 + blur 12px） | `duration` 默认 1.1s |
| `RevealItem` | 通用项入场（y 16 + blur 6px） | `duration` 默认 0.7s |

禁止自行实现入场动画，必须复用这三个原语。

### 5.4 CSS 动画类

| 类名 | 用途 | 时长 |
|------|------|------|
| `ark-cinematic-reveal` | 影院级焦点拉近 | 1.8s |
| `ark-wipe-in` | 横向擦除揭示 | 1s |
| `char-reveal` | 字符级 clip-path 升起 | 0.8s |
| `underline-grow` | 链接下划线从左滑出 | 0.4s hover |

---

## 6. 视觉装饰

- **章节标记**：`<div className="section-marker">[ 00 ]</div>`，从 00 递增
- **工业双斜杠**：`<span className="ark-divider">3yearsZ Design</span>`
- **角标**：`<div className="ark-corner-bracket">内容</div>`
- **扫描线**：`.ark-scanline` — `opacity 0.04`，`z-9998`
- **噪点**：`.noise-overlay` — `opacity 0.008`，`z-9999`

---

## 7. 移动端适配

| 断点 | 用途 |
|------|------|
| 默认 <640px | 移动端基础样式 |
| `sm:` ≥640px | 大手机/小平板 |
| `md:` ≥768px | 平板/桌面端分界（Navbar 切换、栅格切换） |
| `lg:` ≥1024px | 桌面端 |

规则：Navbar `<md` 显示汉堡按钮；栅格 `<md` 单列堆叠；字号全部 `clamp()`；触控区 ≥40px

---

## 8. 交互规范

- 导航链接 active 态：`--primary` 色 + 1px 底部下划线
- 普通链接 hover：用 `underline-grow` 或 `ark-link`
- 下拉/浮层：点击外部关闭 + Esc 键关闭
- 表单提交中显示 `disabled` + 文字变"提交中..."
- 所有可交互元素必须有 `focus-amber` 类

---

## 9. 代码规范

### 文件头注释

每个组件/页面必须有 JSDoc 头注释：

```tsx
/**
 * @file 组件/页面名称 — 一句话描述
 *
 * 设计原则：
 *   - 原则 1
 *   - 原则 2
 *
 * 视觉层次：
 *   [ 00 ] — SectionName → 描述
 *   [ 01 ] — SectionName → 描述
 *
 * 数据流：
 *   - GET /api/xxx → 数据
 *
 * 移动端兼容：
 *   - 适配说明
 */
```

### 样式实现

- 必须用 Tailwind 工具类，禁止内联 `style`（动态计算例外）
- CSS 变量通过 `var(--xxx)` 在 Tailwind 任意值中引用
- 动态 className 用模板字符串 + 三元，不引入 `clsx`/`classnames`

### 客户端/服务端边界

- `'use client'` 仅用于需要 hooks/交互的组件
- 数据获取在客户端 `useEffect` 中用 `fetch`
- API 路由遵循 Next.js App Router 约定

### 中文文本规则

- 汉字之间不留空格
- 中英文之间留空格
- 中文与数字之间留空格

---

## 10. 禁止清单

| 禁止 | 原因 |
|------|------|
| 硬编码颜色十六进制值 | 破坏主题切换 |
| `shadow-lg` / `hover:shadow-xl` | 违背极简原则 |
| `rounded-xl` / `rounded-full`（头像例外） | 编辑式风格用直角 |
| `ease-in-out` / spring 弹跳动画 | 统一用慢出缓动 |
| `hover:-translate-y-1` 浮起 | 卡片只有边框变色 |
| 渐变背景（logo 装饰例外） | 违背极简原则 |
| 自行实现入场动画 | 必须复用 motion-primitives |
| `console.log` 留在生产代码 | 用专门日志或删除 |
| 中文之间加空格 | 排版规范 |
| 不写文件头 JSDoc | 工程规范 |
| 用 `.sh` 脚本 | 用 `.mjs` Node 脚本 |

---

## 11. 新增页面 Checklist

- [ ] `<main className="relative pt-16">` 顶部留白
- [ ] `max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8`
- [ ] 12 栏栅格 + `[ 00 ]` 章节标记
- [ ] Hero 区用 `useCollapsingHero` + `StaggerContainer` + `RevealTitle`
- [ ] 折叠态 sticky + `hero-acrylic` + `cursor-pointer`
- [ ] 所有颜色用 `var(--xxx)`
- [ ] 所有标题用 `clamp()` 自适应
- [ ] 所有动效用 `cubic-bezier(0.16, 1, 0.3, 1)`
- [ ] 文件头 JSDoc 完整
- [ ] 移动端 `<md` 单列堆叠，触控区 ≥40px
- [ ] `tsc --noEmit` + `eslint` 0 错误

---

## 12. 参考文件

| 文件 | 内容 |
|------|------|
| `src/app/globals.css` | 颜色变量、字体、工具类、动画 keyframes |
| `src/components/motion-primitives.tsx` | StaggerContainer / RevealTitle / RevealItem |
| `src/lib/client/use-collapsing-hero.ts` | Hero 折叠 hook |
| `src/components/Navbar.tsx` | 全局导航 |
| `src/app/page.tsx` | 首页（Hero 折叠参考实现） |
| `src/app/about/page.tsx` | 关于页（章节标记参考） |