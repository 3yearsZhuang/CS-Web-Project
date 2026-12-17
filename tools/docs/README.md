# FZTBUCS-前端工具文档索引（tools/docs）

> 最后更新：2026-12-18｜类型：index / map
> 更新人：3yearsZ
> 受众：前端贡献者 / reviewer / oncall
> Source of truth：本目录（`CS-Web-Frontend/tools/docs/`）下所有前端工程文档的**统一入口与命名约束**唯一权威位置。
> 关联：全栈部署/编排见根 [docs/RootDoc-Deploy.md](../../../docs/RootDoc-Deploy.md)；工程规则见根级 [docs/RootDoc-EngConv.md](../../../docs/RootDoc-EngConv.md)；全项目计划见根 [plan.md](../../../plan.md)；后端文档入口见 [BackDoc README](../../../CS-Web-Backend/tools/docs/README.md)
> 变更触发：新增/重命名/废弃本目录下任一文档时，须同步更新本索引。
> Stale 信号：本索引列出的文件不存在 / 存在未列出的 `.md` / 文档"类型"标签与实际不符。

## 命名约束

- 文件名固定前缀 `FrontDoc-`，后缀用 `-<主题>` 表意（如 `-Ops`、`-Sec`、`-Arch`）；既有编号文件（01~05）保留，新增文档优先 `FrontDoc-<主题>.md`。
- 每个文档头部须含更新人、更新日、类型（Diátaxis）、Source of truth、关联、变更触发、Stale 信号等元信息（参考现有文档）。
- 通用规范（跨仓库）以根级 `docs/RootDoc-*` 为准，本文档**不重复**，仅以链接引用（避免分叉）。
- 后端职责（PG 备份、Alembic、后端运维端点等）不在此目录展开，指向 `CS-Web-Backend/tools/docs/`。

## 文档清单

| 文件 | 主题 | 类型 | 说明 |
|------|------|------|------|
| [FrontDoc-01-Arch.md](FrontDoc-01-Arch.md) | 架构 + 业务模块契约 | reference | 前端 BFF 架构（Part A）+ 业务模块契约与前后端联动（Part B，统一模板：概述/接口/配置/安全要点/测试/联动） |
| [FrontDoc-02-Sec.md](FrontDoc-02-Sec.md) | 安全 | reference | 前端安全约束、CSP、Origin 校验 |
| [FrontDoc-03-Conv.md](FrontDoc-03-Conv.md) | 前端编码规范 | reference | TS/React/Next.js 约定、React Compiler 红线、样式令牌、JSDoc、组件复用契约、widget 注册表、**§9 i18n 约定**、测试、Git、编码侧禁止项（对标后端 BackDoc-03-Conv.md） |
| [FrontDoc-04-Migration-Vue.md](FrontDoc-04-Migration-Vue.md) | Vue / Nuxt 迁移参考 | reference | 迁移可行性、共享包形态与约束（历史迁移评估参考） |
| [FrontDoc-05-DesignUnify.md](FrontDoc-05-DesignUnify.md) | 设计统一方案与落地 | explanation | 三层模型（令牌/原语/模板）、U-0~U-5 治理波次、演示验收基准与复核记录（2026-10-13 完成） |
| [FrontDoc-Design-Unification-Plan.md](FrontDoc-Design-Unification-Plan.md) | 设计统一决策方案 | explanation | 设计统一的背景、原则、组件语义与验收标准（实施路线与待评审项已迁移至根 plan.md） |
| [FrontDoc-Ops.md](FrontDoc-Ops.md) | 运维 / SLO | reference + how-to | BFF 部署、故障处置 Runbook |
| [FrontDoc-UID.md](FrontDoc-UID.md) | UI 设计规范 + 组件用法统一契约 | reference | 颜色/字体/布局/组件/动效/交互规范 + **§16 组件用法统一契约（SSOT）** + §4.8 胶囊 Tab 配置；编码规范见 FrontDoc-03-Conv.md；Markdown 编辑器契约见 Arch §2.5.7 |
| [FrontDoc-Workbench-ReviewPrompt.md](FrontDoc-Workbench-ReviewPrompt.md) | 工作台代码审查 prompt | how-to | 工作台（Workbench）全链路代码审查模板（前端 React/BFF + 后端 FastAPI 检查点、输出格式、优先级约定） |

> 关联根级入口：[docs/README.md](../../../docs/README.md) · [RootDoc-ADR.md](../../../docs/RootDoc-ADR.md) · [plan.md](../../../plan.md) · [CHANGELOG.md](../../../CHANGELOG.md)
> PG 迁移归档已于 2026-08-09 归入根 `docs/RootDoc-MigEval.md` §八。

## 如何新增文档

1. 以 `FrontDoc-<主题>.md` 命名，放本目录。
2. 复制任一现有文档头部元信息并填空。
3. 在本索引"文档清单"追加一行。
4. 若内容涉及跨仓库通用规范，改为链根级 `RootDoc-*` / 后端 `BackDoc-*`，不要在此复制。
5. 涉及计划 / 待办的内容不要写入文档，统一登记到根 [plan.md](../../../plan.md)。
