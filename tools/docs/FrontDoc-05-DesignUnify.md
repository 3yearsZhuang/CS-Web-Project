# FrontDoc-05｜前端设计统一方案（Design Unification Plan）

> 状态：living ｜ 类型：Explanation ｜ Owner：3yearsZ ｜ 校验日期：2026-12-18
> 分支：`feat/unified-frontend-design`（根仓 + CS-Web-Frontend 子模块同名分支）
> 日期：2026-10-13（2026-12-18 并入原 FrontDoc-Design-Unification-Plan.md 详细方案）
> 类型：P（Plan · 设计方案，验收后拆解为治理波次）
> 关联规范：[FrontDoc-UID.md](FrontDoc-UID.md)（§0 设计哲学 / §11 禁止清单 / §16 用法契约 / §17 Rhine 作用域）

---

## 1. 背景与目标

站点已有一套完整的设计语言 SSOT（FrontDoc-UID）：**编辑式技术极简**（杂志感 12 栏栅格 + 工业终端元数据 + 克制动效），外加两层受控扩展：

- **像素融合层（§15）**：像素字体元数据 + DNA 卡 + 像素按钮，opt-in 于 `.pixel-page`
- **Rhine 终端作用域（§17）**：`/lab` 专用的暖灰杏金视觉域，白名单豁免

但规范落地存在漂移：部分页面未走 primitives 契约、硬编码颜色/圆角/阴影散落、页面间视觉密度不一致。本方案目标是：

1. **收口**：全站视觉回到 UID 规范 + 两层受控扩展，无第三种方言
2. **可见**：用一个演示 demo（`/design-demo`）把「令牌 → 原语 → 页面模板 → 一致性现状」集中呈现，作为评审与回归基准
3. **可执行**：把审计结果拆成分级治理清单，每批可独立验收

## 2. 统一原则（不可妥协）

| # | 原则 | 落地手段 |
|---|------|---------|
| P1 | 颜色只走 CSS 变量（`--primary` 等 6 核心 token） | 清除硬编码十六进制；chart/emerald 等语义色令牌化 |
| P2 | 直角为默认，圆角/阴影只走白名单 token（§3.5/§11） | 清理 `rounded-xl/2xl`、`shadow-lg`、发光阴影 |
| P3 | 控件只用共享契约：`btn-*` / `badge*` / `tab-*` / `<Pagination>` / `<ModalShell>` | 消灭手写漂移实现 |
| P4 | 动效只用 `--ease-ark` + motion-primitives 原语 | 禁止 spring/ease-in-out/自造入场 |
| P5 | 像素层（§15）与 Rhine 层（§17）是唯一合法"方言"，且不得越界 | 作用域白名单评审制 |

## 3. 统一架构：三层模型

```
Layer 0  设计令牌     globals.css（颜色/字体/z-index/时长/缓动/圆角/阴影）— 唯一来源
Layer 1  原语组件     components/primitives + layout + effects + feedback — 唯一契约
Layer 2  页面模板     Hub 总览 / 列表流 / 详情 / 表单 — 四种版式收敛全部页面
          受控方言     .pixel-page（§15 元数据像素化）· .rhine-scope（§17 /lab 专用）
```

页面模板映射（现状 → 目标版式）：

| 版式 | 特征 | 覆盖页面 |
|------|------|---------|
| T-Hero 杂志版 | CollapsingHero + 章节标记 + 12 栏 | `/` `/about` `/events` |
| T-Hub 工作台版 | 问候 Hero + 指标条 + 卡片栅格 + 侧栏 | `/design-demo`（模板）`/tools` |
| T-List 信息流版 | FilterBar + border-b 内容行 + Pagination | `/community` `/notifications` `/search` |
| T-Form 表单版 | 居中窄栏 + Input 契约 + 四态 | `/login` `/join` `/community/new` |
| T-Admin 密度版 | 高密度表格（不接入 pixel-page） | `/admin` |

## 4. 治理波次（按 正确性 > 一致性 > 价值 排序）

> **落地状态（2026-10-13 全部完成，分支 feat/unified-frontend-design）**：
> U-1 ✅（hex 清零，--phase-* token 化）· U-2 ✅（圆角/阴影/发光/浮起清零）· U-3 ✅（原生表单控件清零 + 手写按钮漂移清零）· U-4 ✅（community 对齐 1600px + Hub 栅格）· U-5 ✅（check:design 门禁接入 validate 与 CI）。
> 另完成前置：react-grid-layout v2 迁移收尾（tsc 清零）。
> 验证链：tsc 0 error · lint:build 0 error · vitest 380 全绿 · check:design 0 违规。
> 跳过清单（合法原生保留）：checkbox/file/hidden input、日历格子、整行点击区、文本链按钮、tab-chip 触发器、btn-*/badge 共享类按钮。

> 审计明细见附录 A（由设计审计生成）。

| 波次 | 内容 | 验收标准 | 依赖 |
|------|------|---------|------|
| U-0 | 演示基准：`/design-demo` 扩展为 5 视图验收页（本分支交付物） | 页面可访问，令牌/原语/模板/审计四视图完整 | 无 |
| U-1 | 颜色收口：清除硬编码 hex，语义色（成功/警告/图表）令牌化 | grep 零命中（白名单外）；双主题切换无失色 | U-0 |
| U-2 | 形状收口：圆角/阴影白名单化 | §11 禁止清单 grep 零命中 | U-1 |
| U-3 | 控件收口：手写 button/tab/分页/Modal 迁移到 primitives | 每文件迁移后 eslint+vitest+tsc 全绿 | U-1 |
| U-4 | 版式对齐：偏离页面按 §3 模板表逐页对齐 | 每页过 §12 Checklist 15 项 | U-3 |
| U-5 | 守护：CI 加设计 lint（hex/rounded/shadow 黑名单 grep 门禁） | CI 阻断新漂移 | U-2 |

## 5. 演示 Demo 设计（本分支交付物）

路由 `/design-demo`，纯静态数据、零后端依赖，作为统一设计的**活文档 + 验收基准**：

| 视图 | 内容 | 验收点 |
|------|------|--------|
| 01 总览 | 既有 Member Hub 模板（问候 Hero / 指标 / DnaCard / Feed / 侧栏） | T-Hub 版式范式 |
| 02 动态 | 统一内容行信息流 | T-List 版式范式 |
| 03 令牌 | 6 色 token 双主题色板 / 字号阶梯 / z-index·时长·缓动·圆角·阴影 token 表 | Layer 0 可视化 |
| 04 组件 | Button 11 变体 / Badge 5 变体 / Input / InlineTabs / FilterBar / Pagination / ModalShell / ConfirmDialog / Loading / EmptyState / DnaCard / Title 实景 | Layer 1 全覆盖 |
| 05 审计 | 全站一致性评级表 + Top 治理清单（审计数据驱动） | 统一进度可追踪 |

交互约定：视图切换走既有编号 Tab（01/02/03/04/05）；令牌视图支持一键切换 .dark 预览；组件视图所有控件可真实交互。

## 6. 边界与非目标

- **不做**：不改后端；不动 `/lab` Rhine 作用域视觉（§17 另有上游裁决）；不动未提交的工作台 RGL 迁移改动
- **不破坏**：`/design-demo` 现有两视图保留为 01/02，在其上扩展
- **遵守**：`/admin` 不接入 pixel-page；演示页本身全量遵守 §11/§12

## 7. 验收方式

1. `pnpm dev` 后访问 `http://localhost:2333/design-demo`，五视图逐一核对
2. 浅色/深色双主题切换检查 token 一致性
3. 移动端（<md）单列堆叠 + 触控区检查
4. `pnpm validate`（tsc + eslint）零错误

### 7.1 复核记录（2026-10-21）

| 项 | 结论 |
|---|---|
| 设计门禁 `check:design` | 0 违规；已接入 `validate` 与 ci.yml |
| BFF 硬编码中文门禁 `check:bff-copy` | 基线外 4 文件 9 行 → 迁移 `apiError` 词条后 **无新增**；此前脚本未接入 CI 导致 PR #77~#80 漏检，现已加入 ci.yml |
| §12 清单（改动页） | design-demo / community 逐项通过；workbench 为子区块（pt-16 在 `/tools` 页 main），补 focus-ring 与 ≥44px 触控热区 |
| 双主题 | design-demo 五视图 + /tools、/community、/design-demo 真浅色抽查通过 |
| 移动端 | design-demo / tools / community 单列堆叠与触控区抽查通过 |
| RGL 默认布局偏挤 | 复现为**首帧测量瞬态**；稳定后实测 6 列栅格（1 列 196px / 2 列 408px）正常 |
| 已知残余（不阻断） | design-demo 文档字符串含 hex（演示数据，非样式）；community 等页面既有 `transition-colors` 未显式挂 `--ease-ark`（全站存量，另行治理） |

## 附录 A：设计审计摘要

> 2026-10-13 全量审计。范围：`src/app` + `src/modules`（排除 rhine/lab 豁免域与测试文件）。

### A.1 违规统计总表

| 类别 | 命中数 | 文件数 | 代表文件 | 波次 |
|---|---|---|---|---|
| 硬编码 hex 颜色 | 4 | 2 | workbench/widgets/pomodoro/constants.ts ×3、workbench/schema/schema-widget-renderer.tsx ×1 | U-1 |
| 白名单外圆角 | ~16 | ~10 | tools/auxilio/page.tsx ×5、assistant-chat.tsx、workbench.tsx | U-2 |
| 违规阴影/发光 | 6 | 3 | workbench.tsx ×3、assistant-chat.tsx、events ×2 | U-2 |
| hover 浮起/弹跳 | 3 | 2 | workbench.tsx（scale/wiggle）、event-card.tsx | U-2 |
| 原生 `<button>` 未走原语 | 228 | ~40 | admin/user-list-view ×16、two-factor-settings ×9、month-calendar ×8 | U-3 |
| 原生 `<input>` 未走原语 | ~60 | ~20 | community/categories-manager ×10、admin/event-modals ×7、about ×5 | U-3 |

> 合法不计：globals.css 的 99 处 hex 为 token 定义本身；.btn-pixel/.dna-card 硬阴影为 §15 白名单例外。

### A.2 页面风格评级

| 评级 | 页面 |
|---|---|
| ✅ 符合（7） | / /about /events /tools /profile /login |
| ⚠️ 轻微偏离（3） | /community（页宽 1320≠1600、gap-8≠gap-0、原生按钮）· /admin（原生控件密度最高）· /tools/auxilio（圆角+下拉阴影） |
| ❌ 重度偏离（1） | workbench（阴影+圆角+动效三项集中违规，且与未提交的 RGL 迁移改动交织，治理时须先合流） |
| — 豁免 | /lab（§17 Rhine 作用域） |

### A.3 总体结论

骨架层（CollapsingHero / pt-16 / 章节标记 / CSS 变量颜色 / 像素融合层）执行良好；漂移集中在 **workbench 编辑模式视觉** 与 **admin/auxilio 原生控件** 两个治理域，按 U-1 → U-5 波次逐批收口即可收敛。演示 demo（/design-demo 视图 05）内置本表，作为治理进度追踪基准。

---

## 8. 设计统一详细方案（2026-12-18 并入原 `FrontDoc-Design-Unification-Plan.md`）

> 合并说明：原 `FrontDoc-Design-Unification-Plan.md`（Explanation）的全部正文并入本节；实施路线与待评审决策项已迁移至根 `plan.md` §6.1。

### 1. 背景与动机：为什么需要设计统一

#### 1.1 现状评估

项目已有成熟的"编辑式技术极简"视觉语言：

| 已有优势 | 说明 |
|---|---|
| 颜色/字体/圆角/阴影/层级/动效 | 已有集中 token |
| 基础组件体系 | Button / Badge / Title / DnaCard / CollapsingHero 已形成复用体系 |
| 品牌辨识度 | 12 栏栅格、数字章节标记、衬线标题、等宽元数据、发丝线、深蓝/琥珀主题 |
| 工程基础 | 深浅主题、响应式、键盘可达性与反馈状态已有工程基础 |

#### 1.2 当前问题

问题不在缺少风格，而在**页面装配层的密度、层级和交互节奏尚未完全统一**：

| # | 问题 | 影响 |
|---|---|---|
| 1 | **首屏模式偏重** | 多个业务页复用大型折叠 Hero，用户进入高频任务时需要先经过较强的视觉叙事 |
| 2 | **页面结构不同构** | 首页、社区、活动、工具、后台各自形成局部布局，导航到新页面时认知模型会变化 |
| 3 | **视觉语汇叠加较多** | 编辑式、工业终端、像素融合、粒子特效同时出现时，信息优先级容易被装饰稀释 |
| 4 | **卡片语义不足** | 强调卡、普通内容卡、数据卡和操作卡有时使用相近皮肤，用户不易从外形预判用途 |
| 5 | **操作层级不稳定** | 同一页面可能并列出现多个高强调按钮，主任务不够聚焦 |
| 6 | **内容宽度不稳定** | 桌面端内容很宽但缺少稳定阅读列宽；移动端容易堆成长页面 |

---

### 2. 统一目标

#### 2.1 核心目标

| 目标 | 说明 |
|---|---|
| **保留品牌 DNA** | 衬线大标题、像素/等宽元数据、数字章节、发丝线、深蓝/琥珀主题 |
| **建立稳定应用壳** | 全站统一顶栏、页面上下文、主内容区和辅助信息区 |
| **首屏先回答"三个问题"** | 我在哪里、现在有什么、下一步做什么 |
| **差异化首屏策略** | 高频任务页减少全屏 Hero；品牌页保留沉浸式 Hero |
| **组件外形表达语义** | 组件外形表达语义，而不仅表达风格 |
| **跨端一致信息顺序** | 桌面、平板、移动端保持相同信息顺序，只改变布局方式 |

#### 2.2 设计原则

1. **语义优先于风格**：组件的视觉外形首先传达语义（这是什么类型的内容），其次才是风格
2. **密度优先于装饰**：高频任务页优先保证信息密度和操作效率，装饰性元素让位
3. **一致性优先于多样性**：同类内容在不同页面使用相同组件语义，不追求每页独特
4. **渐进增强**：从全局壳开始，逐页迁移，不做全量重构

---

### 3. 建议设计系统

#### 3.1 三种页面模板

| 模板 | 使用场景 | 结构 |
|---|---|---|
| **Brand** | 首页、关于、招新 | 沉浸 Hero + 品牌叙事 + 单一 CTA |
| **Hub** | 社区、活动、工具、个人中心 | 紧凑 Page Header + 状态概览 + 主内容/侧栏 |
| **Task** | 编辑、考试、资源提交、后台 | 面包屑/返回 + 任务标题 + 固定操作区 + 聚焦内容 |

#### 3.2 页面骨架

```text
Global Navbar
└─ Page Context Bar：章节编号 / 页面名 / 状态 / 主操作
   └─ Content Grid
      ├─ Main（8–9 栏）
      └─ Aside（3–4 栏，可折叠）
```

移动端顺序固定为：上下文 → 主操作 → 状态摘要 → 主内容 → 辅助信息。

#### 3.3 组件语义体系

| 组件类型 | 语义 | 使用规则 |
|---|---|---|
| **Metric Tile** | 只展示关键数字 | 无大面积装饰 |
| **Action Card** | 可点击入口 | 保留 DNA 角标与硬阴影 |
| **Content Row** | 高密度信息列表 | 使用发丝线列表，不全部卡片化 |
| **Focus Panel** | 当前任务/推荐内容 | 允许主色底/主色边框，但每屏最多一个 |
| **Status Badge** | 状态标识 | 状态色只表达状态，不用作普通分类标签 |

#### 3.4 视觉配额（硬性约束）

| 配额 | 规则 |
|---|---|
| 衬线大标题 | 每个首屏最多一个 |
| 硬阴影重点卡 | 每屏最多一个 |
| 主按钮 | 每屏最多一个；其他操作降为 outline 或文字链接 |
| 像素字体 | 仅用于编号、状态、标签和短按钮，不用于正文段落 |
| 装饰效果 | 粒子、扫描线、标题虚影仅用于 Brand 模板或关键空状态 |

---

### 4. 验收标准

| # | 验收项 | 标准 |
|---|---|---|
| 1 | **首屏识别时间** | 进入任一 Hub 页面后，3 秒内能识别页面名称、当前状态和主操作 |
| 2 | **组件语义一致** | 同类内容在不同页面使用相同组件语义 |
| 3 | **响应式合规** | 360px、768px、1280px 三档无横向滚动和信息顺序变化 |
| 4 | **可达性** | 键盘焦点可见，交互目标不小于 44px |
| 5 | **主题兼容** | 深浅主题均满足正文与状态可读性 |
| 6 | **无新增硬编码** | 不新增硬编码品牌色、不新增第三套字体、不绕开现有基础组件 |
| 7 | **业务逻辑不变** | 页面迁移不改变 BFF/API、权限和业务状态逻辑 |

---

### 5. 结论与展望

#### 5.1 一句话结论

> **项目已有成熟的视觉语言和组件体系，问题不在缺少风格而在页面装配层。通过建立三种页面模板（Brand/Hub/Task）、统一组件语义（Metric Tile/Action Card/Content Row/Focus Panel/Status Badge）和视觉配额（每屏最多一个主按钮/硬阴影卡/衬线标题），可以在保留品牌 DNA 的前提下提升信息密度、操作效率和跨端一致性。**

---