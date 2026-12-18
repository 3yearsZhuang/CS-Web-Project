# FZTBUCS-前端工具文档索引（tools/docs）

> 状态：living ｜ 类型：Index ｜ Owner：3yearsZ ｜ 校验日期：2026-12-19
> 本目录是前端工程文档的统一入口与命名约束（SSOT）。

## 命名约束

- 文件名固定前缀 `FrontDoc-`，后缀用 `-<主题>` 表意（如 `-Ops`、`-Sec`、`-Arch`）；既有编号文件（01~05）保留，新增文档优先 `FrontDoc-<主题>.md`。
- 每个文档头部只保留 1 行标准状态行（格式见根 `RootDoc-WritingGuide.md` §1.3）；模板、读者、变更触发等说明由 WritingGuide 统一约定，不在单篇重复。
- 通用规范（跨仓库）以根级 `docs/RootDoc-*` 为准，本文档**不重复**，仅以链接引用（避免分叉）。
- 后端职责（PG 备份、Alembic、后端运维端点等）不在此目录展开，指向 `CS-Web-Backend/tools/docs/`。

## 文档清单

| 文件 | 主题 | 类型 | 说明 |
|------|------|------|------|
| [FrontDoc-01-Arch.md](FrontDoc-01-Arch.md) | 架构 + 业务模块契约 | reference | 前端 BFF 架构（Part A）+ 业务模块契约与前后端联动（Part B，统一模板：概述/接口/配置/安全要点/测试/联动） |
| [FrontDoc-02-Sec.md](FrontDoc-02-Sec.md) | 安全 | reference | 前端安全约束、CSP、Origin 校验 |
| [FrontDoc-03-Conv.md](FrontDoc-03-Conv.md) | 前端编码规范 | reference | TS/React/Next.js 约定、React Compiler 红线、样式令牌、JSDoc、组件复用契约、widget 注册表、**§9 i18n 约定**、测试、Git、编码侧禁止项（对标后端 BackDoc-03-Conv.md） |
| [FrontDoc-Ops.md](FrontDoc-Ops.md) | 运维 / SLO | reference + how-to | BFF 部署、故障处置 Runbook |
| [FrontDoc-UID.md](FrontDoc-UID.md) | UI 设计规范 + 组件用法统一契约 | reference | 颜色/字体/布局/组件/动效/交互规范 + **§16 组件用法统一契约（SSOT）** + §4.8 胶囊 Tab 配置；编码规范见 FrontDoc-03-Conv.md；Markdown 编辑器契约见 Arch §2.5.7 |

> 历史归档：[archive/FrontDoc-05-DesignUnify.md](archive/FrontDoc-05-DesignUnify.md)（设计统一方案，已归档）· [archive/FrontDoc-04-Migration-Vue.md](archive/FrontDoc-04-Migration-Vue.md)（Vue 迁移提案，已归档）
> 工作台代码审查模板已移出文档目录：[.github/prompts/workbench-review.md](../../.github/prompts/workbench-review.md)
> 关联入口：[docs/README.md](../../../docs/README.md) · [RootDoc-ADR.md](../../../docs/RootDoc-ADR.md) · [plan.md](../../../plan.md) · [CHANGELOG.md](../../../CHANGELOG.md)
> PG 迁移归档已于 2026-08-09 归入根 `docs/archive/RootDoc-MigEval.md`。

## 如何新增文档

1. 以 `FrontDoc-<主题>.md` 命名，放本目录。
2. 复制任一现有文档头部元信息并填空。
3. 在本索引"文档清单"追加一行。
4. 若内容涉及跨仓库通用规范，改为链根级 `RootDoc-*` / 后端 `BackDoc-*`，不要在此复制。
5. 涉及计划 / 待办的内容不要写入文档，统一登记到根 [plan.md](../../../plan.md)。
