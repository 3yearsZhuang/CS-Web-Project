# 文档简化映射表（方向 A：收缩边界与瘦身）

> 状态：executed（2026-12-19 已执行；现行方案以本报告为准）｜ 生成日期：2026-12-19
> 范围：`FztbuCS-Project` 根仓 + `CS-Web-Backend` / `CS-Web-Frontend` / `CS-Mobile`
> 路线：先 A（收缩 + 瘦身）后 C（可派生内容改为自动生成）
> 基线：`artifacts/reports/docs-health-2026-12.md`（执行前：活跃 27 篇 / 9,336 行 / 归档 4 篇 → 执行后：活跃 25 篇 / 8,189 行 / 归档 6 篇）

## 0. 执行结果（2026-12-19）

| 项 | 结果 |
|---|---|
| 活跃文档 | 27 → **25 篇**（living 24 / generated 1）；归档 4 → **6 篇** |
| 活跃总行数 | 9,336 → **8,189 行**（-12.3%） |
| 门禁 | `make check-docs` 全部 PASS（死链 0 错误 0 警告 / 元数据 25 篇一致 / doc-facts OK） |
| 已完成 | CP-1 页眉统一（27 篇 1 行状态行、移除篇内 SSOT 声明与修订记录、校验日期更新至 2026-12-19）；CP-2 文档边界声明、`.workbuddy/output` → `.workbuddy/archive/output-2026-08/`；CP-3 `FrontDoc-05` 归档、`Workbench-ReviewPrompt` → `CS-Web-Frontend/.github/prompts/workbench-review.md` 并更新引用；CP-4 根 `README` 454→144、`Onboarding` §9 精简、`RootDoc-FEArch` §5/§6 改指针、`BackDoc-Infra` 附录 A 与 `FrontDoc-Ops` 附录 B 移除、过期指针/旧六行模板表述修正；CP-5 `CHANGELOG` 1.0.0 前版本拆至 `docs/archive/CHANGELOG-pre-1.0.md` 并更新索引，`plan.md` §11 增补 P6 行 |
| 未执行/偏离 | ① CS-Mobile 按既有冻结政策**未做任何修改**：`.workbuddy/output` 与 `arch/` 的差额仍保留于归档中间稿，`MobileDoc-*` 与 `arch/` 暂不合并（`docs/README` 已注明二者职责不同）；② 深水区交叉瘦身（三端 `-Conv` 450 级、`FrontDoc-UID` ≤650、`FrontDoc-Ops` ≤280、`RootDoc-Deploy` ≤480）未强行改写，仅做附录/章节级裁剪——重复度多为语义级而非逐字级，留待阶段 C 配合自动生成处理；③ 实测行数 8,189 高于原乐观目标 6,800–7,200 |
| 后续待办 | 阶段 C：ModuleMap/接口表/环境变量/目录树自动生成；新增 >500 行告警与重复段落检测 |

## 1. 目标

| 指标 | 现状 | A 完成后 | 来源 |
|---|---|---|---|
| 受治理活跃文档 | 27 篇 | 25 篇（可选进一步到 24） | 归档 1 篇 + 移出 1 篇 |
| 活跃文档总行数 | 9,336 | ~6,800–7,200 | 页眉压缩 + 交叉去重 |
| 篇内元信息 | 115 行模板 + 29 处 SSOT 声明 + 24 处修订记录 | 每篇 1 行标准状态行 | CP-1 |
| 同源副本 | 移动端 7 份重复稿 | 0 | CP-2 |
| 非文档混入统计 | 是 | 否（边界声明） | CP-2 |

## 2. 文档边界（什么算"正式文档"）

正式文档 = 现有 `make check-docs` 扫描范围：根 `docs/*.md`、根 `README.md` / `plan.md`、前后端 `tools/docs/*.md`，以及各 `archive/`。

以下**不算正式文档**，保留原位但不进文档地图、不纳入活跃统计与门禁：

- `.workbuddy/memory/`、`.workbuddy/archive/`（原 `output/` 交付中间稿）：工作日志与历史中间稿
- `.codebuddy/`（`memory/`、`Code-Wiki.md`、`brain/`、`design-lab/`）：旧工作记录与设计探索
- `.design_library/`、`CS-Web-Frontend/design-demos/`、`CS-Mobile/index.html`：设计资产与原型
- `artifacts/`：审计/报告快照（不是 SSOT）
- 子仓 `README.md`、`AGENTS.md`、`tools/tests/README.md`、`src/**/README.md`、`.github/*.md`：代码就近说明与模板，保留但不进 SSOT 统计
- `CHANGELOG.md`：历史记录（不纳入元数据门禁），按 CP-5 拆分旧版本

## 3. 现行 27 篇逐篇映射

动作：**保留** / **瘦身**（正文去重）/ **归档**（移入 archive）/ **移出**（不再算文档）

### 3.1 根级（13 篇）

| 文档 | 行数 | 动作 | 说明 / 目标 |
|---|---|---|---|
| `docs/README.md` | 98 | 保留·改写 | 只留文档索引 + 所有权矩阵 + 文档边界声明；治理细则指向 WritingGuide |
| `docs/Onboarding.md` | 497 | 保留·瘦身 | 第 9 步 PR 自检清单改链接模板/EngConv；目标 ≤420 |
| `docs/RootDoc-ADR.md` | 196 | 保留 | 仅压页眉；完整历史已在 CHANGELOG |
| `docs/RootDoc-AgentEval.md` | 92 | 保留 | 低优先级，仅压页眉 |
| `docs/RootDoc-Deploy.md` | 565 | 保留·瘦身 | 保留 7 场景；与 FrontDoc-Ops 重叠步骤改指针；目标 ≤480 |
| `docs/RootDoc-EngConv.md` | 427 | 保留（SSOT） | 跨仓规范唯一权威，不搬不删；仅压页眉 |
| `docs/RootDoc-FEArch.md` | 366 | 保留·瘦身 | 删与 FrontDoc-01 重复的结构罗列，只留原则 + 指针；目标 ≤260 |
| `docs/RootDoc-ICP-Filing.md` | 213 | 保留 | 低频合规参考 |
| `docs/RootDoc-ModuleMap.md` | 145 | 保留 | C 阶段改为从路由/契约自动生成 |
| `docs/RootDoc-WritingGuide.md` | 409 | 保留·补充 | 吸收统一页眉模板与"精简规则"，成为模板唯一出处 |
| `docs/api-reference.md` | 80 | 保留（generated） | 与 `api-reference.html` 同步生成，禁止手改 |
| `README.md` | 454 | 保留·瘦身 | 快速开始/API 长示例改为链接 Onboarding / api-reference；目标 ≤250 |
| `plan.md` | 300 | 保留 | CP-5 将已完成段落归档到 `docs/archive/plan-done-2026.md` |

### 3.2 CS-Web-Backend `tools/docs/`（6 篇）

| 文档 | 行数 | 动作 | 说明 / 目标 |
|---|---|---|---|
| `README.md` | 104 | 保留 | 索引同步；模板段指向 WritingGuide |
| `BackDoc-01-Arch.md` | 380 | 保留·瘦身 | §6 ADR 摘要/§8 术语表压缩为表或链接；目标 ≤320 |
| `BackDoc-02-Sec.md` | 360 | 保留 | 仅压页眉 |
| `BackDoc-03-Conv.md` | 582 | 瘦身（重点） | 删与 RootDoc-EngConv 重复的通用红线/命名/提交/测试约定，只留后端实现约定；目标 ≤420 |
| `BackDoc-Infra.md` | 438 | 保留·瘦身 | 附录 A 迁移验证（迁移已完成）移 archive 或删；目标 ≤380 |
| `BackDoc-ModuleContracts.md` | 534 | 保留（SSOT） | C 阶段接口表由 OpenAPI/代码派生；手写只留不变量、配置、测试 |

### 3.3 CS-Web-Frontend `tools/docs/`（8 篇）

| 文档 | 行数 | 动作 | 说明 / 目标 |
|---|---|---|---|
| `README.md` | 41 | 保留 | 索引同步 |
| `FrontDoc-01-Arch.md` | 348 | 保留·瘦身 | 目录分层/组件方法论引用 FEArch，不复述；目标 ≤300 |
| `FrontDoc-02-Sec.md` | 364 | 保留 | 仅压页眉 |
| `FrontDoc-03-Conv.md` | 581 | 瘦身（重点） | 删与 EngConv 重复的通用条款；目标 ≤430 |
| `FrontDoc-05-DesignUnify.md` | 260 | **归档** | 设计统一已落地，规范条款已在 UID §0/§11/§16/§17；移 `archive/` 标 ARCHIVED，更新 3 处引用 |
| `FrontDoc-Ops.md` | 500 | 保留·瘦身 | 与 RootDoc-Deploy 重叠的部署/回滚/备份改链接，只留 BFF 专属场景与故障卡；目标 ≤280 |
| `FrontDoc-UID.md` | 814 | 保留·瘦身 | 与 `.design_library` 重复的令牌/颜色表改链接，保留 §0/§11/§16；目标 ≤650 |
| `FrontDoc-Workbench-ReviewPrompt.md` | 180 | **移出** | prompt 模板移至 `.github/prompts/workbench-review.md`（或 archive）；更新 5 处引用 |

### 3.4 归档（4 篇，保持不动）

`docs/archive/RootDoc-DocHealth.md`、`docs/archive/RootDoc-MigEval.md`、`CS-Web-Backend/tools/docs/archive/BackDoc-Refactor-CommunityService.md`、`CS-Web-Frontend/tools/docs/archive/FrontDoc-04-Migration-Vue.md`。

## 4. 非活跃文档处置

| 范围 | 现状 | 动作 |
|---|---|---|
| `.workbuddy/output/`（8 篇） | 与 `CS-Mobile/tools/docs/arch/` 同源，3 篇完全一致、4 篇为旧版 | `overview.md` 移 `CS-Mobile/tools/docs/archive/`；其余 7 篇删除（git 历史保留） |
| `CS-Mobile/tools/docs/MobileDoc-*`（3 篇）/ `arch/`（7 篇） | 同一子仓两套规范，且子仓已冻结 | **二选一（需确认）**：建议留 MobileDoc 3 篇（1,341 行），`arch/` 7 篇移 `archive/` 并在 README 注明为设计裁决来源；或反之 |
| `.design_library/`、`.codebuddy/design-lab/`、`CS-Web-Frontend/design-demos/` | 设计资产/原型 | 原位保留，移出文档统计；UID 引用 `.design_library` |
| `.workbuddy/memory/`、`.codebuddy/memory/`、`Code-Wiki.md`、`brain/` | 内部工作记录 | 原位保留，移出文档统计（不删） |
| `artifacts/` | 审计/健康报告 | 原位保留为报告，不入文档地图 |
| `CHANGELOG.md` | 459 行 / 126 KB / 189 条 | 主文件只留 `[Unreleased]` + `1.0.x`；更早版本移 `docs/archive/CHANGELOG-pre-1.0.md` |

## 5. 执行序列（每步独立可回滚，完成即暂停确认）

| 步骤 | 内容 | 涉及文件 | 验证 |
|---|---|---|---|
| **CP-0** | 本映射表（当前） | 仅新增本报告 | — |
| **CP-1** | 统一页眉：保留标准状态行（门禁依赖）+ 1 行模板指针；删除重复的 更新人/更新日/版本/Diátaxis/适用读者/变更触发/修订记录；SSOT 声明压成 1 行 | 27 篇活跃文档 | `make check-docs`、`make docs-health-report` |
| **CP-2** | 写文档边界声明；清理 `.workbuddy/output/`；裁定 MobileDoc / arch 二选一 | `docs/README.md`、上述目录 | `make check-docs`、引用检索 |
| **CP-3** | 归档 `FrontDoc-05`、移出 `FrontDoc-Workbench-ReviewPrompt` 并更新引用 | 2 篇 + 3 个索引/引用文件 | `make check-docs`（死链必过） |
| **CP-4a** | 根 README / Onboarding 瘦身 | `README.md`、`docs/Onboarding.md` | `make check-docs` |
| **CP-4b** | 三端 `-Conv` 与 EngConv、FEArch 与 FrontDoc-01 去重 | 5 篇 | `make check-docs` |
| **CP-4c** | Deploy/Ops/UID 去重 | 3 篇 | `make check-docs` |
| **CP-5** | CHANGELOG / plan 旧内容归档；根 README 最终收口 | `CHANGELOG.md`、`plan.md`、README | `make check-docs` |

回滚：每步单独提交；异常时 `git revert <commit>` 或 `git checkout -- <路径>`。

## 6. 阶段 C 预告（A 收敛后再做）

1. 自动生成：ModuleMap、ModuleContracts 接口表、环境变量表、目录树、版本/契约计数（API 参考已自动生成）。
2. 新增门禁：单篇 >500 行告警；跨文档同义段落/重复标题检测；文档地图自动校验。
3. 人工只写：决策与动机（Explanation）、操作步骤（How-to）、不可派生的约束（Sec/Conv 红线）。

## 7. 成功判据

- `make check-docs` 与 `make docs-health-report` 全绿；
- 活跃文档 ≤25 篇、总行数 ≤7,200；页眉模板行数 ≤2 行/篇；
- 同源重复稿 0；`.workbuddy` / `.codebuddy` / `.design_library` / `artifacts` 不再计入文档统计；
- 每个事实只有一处权威，其余位置为链接。
