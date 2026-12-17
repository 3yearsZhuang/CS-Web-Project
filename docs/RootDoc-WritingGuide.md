# RootDoc-WritingGuide｜文档编写规范总纲（Reference · 全项目文档写作 SSOT，优先级高于任何单文档旧约定）

> 状态：living ｜ 类型：Reference ｜ Owner：3yearsZ ｜ 校验日期：2026-12-18
> 更新人：3yearsZ
> 更新日：2026-12-18
> 版本：1.1.0（Diátaxis R 类规范，全项目文档写作 + Docs-as-Code 工程标准 SSOT）
> Diátaxis：R（Reference · 回答「是什么」，提供全项目文档的分类框架、行文规范、架构模板、术语表的精确权威定义；不包含可执行步骤）
> 适用读者：全仓贡献者 / 文档作者 / Reviewer / 发布负责人；已完成 Onboarding 并了解项目结构
> 变更触发：新增文档类型 / 规范层级调整 / 模板结构变更 / 术语表更新

> **SSOT 分工声明**：
> - 本文档是「**全项目文档写作规范的唯一权威（SSOT）**」——涵盖分类框架（Diátaxis）、行文质量（Google 中文落地）、架构模板（Arc42）、规范术语（RFC 2119）四个层级。
> - 本文档优先级高于任何单文档中的旧约定；其他文档中的写作约定若与本文冲突，以本文为准。
> - 单文档中的实例应用 → 各 `-01-Arch.md`（Arc42 模板实例）、`-02-Sec.md` / `-03-Conv.md`（RFC 2119 实例）、`RootDoc-EngConv.md`（跨仓约定实例）。
> - 文档健康度度量与治理行动 → [RootDoc-DocHealth.md](archive/RootDoc-DocHealth.md)（历史报告，已归档）。
> - 模块契约详情 → [RootDoc-ModuleMap.md](RootDoc-ModuleMap.md)（Reference）。
> - 文档即代码工程标准（生命周期 / DoD / 工具链 / CI 门禁 / 生成红线 / 度量）→ 本文 **§6**（2026-12-18 并入原 `RootDoc-DocsAsCode.md`）。

> **治理红线**：
> - MUST NOT 在未经 Diátaxis 分类标注的情况下创建新文档；所有文档 MUST 在头部声明 T/H/R/E 类型（+L3/L4 叠加标注）
> - MUST 在新建或重写文档时使用本文规定的 6 行元数据头部，顺序不可变
> - MUST NOT 在 Arch 类文档中混入 RFC 2119 约束；RFC 2119 仅用于 `-02-Sec` / `-03-Conv` / `RootDoc-EngConv`
> - MUST 在文档变更时同步更新本文档 §1.2 分类映射表

---

## 快速索引

| 章节 | 主题 | 概述 | 适用文档 | 代码位置 |
|------|------|------|----------|----------|
| **§0 规范层级** | 四层规范体系总览 | L1 Diátaxis + L2 Google + L3 Arc42 + L4 RFC 2119 | 全部文档 | — |
| **§1 Diátaxis 分类** | 四类文档定义 + 全文档映射 | T/H/R/E 定义、禁止混入项、全仓分类表 | 全部文档 | `docs/`、`CS-Web-Backend/tools/docs/`、`CS-Web-Frontend/tools/docs/`、`CS-Mobile/tools/docs/` |
| **§2 Google 写作规范** | 中文落地检查清单 | 句子/段落/用词/代码四大维度 | 全部文档 | — |
| **§3 Arc42 模板** | 架构文档 8 章结构 | 目标→上下文→构建块→运行时→部署→ADR→风险→术语 | 仅 `*-01-Arch.md`、`RootDoc-FEArch.md` | `CS-Web-Backend/tools/docs/BackDoc-01-Arch.md`、`CS-Web-Frontend/tools/docs/FrontDoc-01-Arch.md`、`CS-Mobile/tools/docs/MobileDoc-01-Arch.md`、`docs/RootDoc-FEArch.md` |
| **§4 RFC 2119** | 四级术语表 + 示例 | MUST/MUST NOT/SHOULD/SHOULD NOT/MAY + 规范类结构模板 | `*-02-Sec.md`、`*-03-Conv.md`、`RootDoc-EngConv.md` | `CS-Web-Backend/tools/docs/BackDoc-02-Sec.md`、`CS-Web-Frontend/tools/docs/FrontDoc-02-Sec.md`、`CS-Mobile/tools/docs/MobileDoc-02-Sec.md`、`docs/RootDoc-EngConv.md` |
| **§5 生效与例外** | 生效范围 + 例外声明 | 新建文档严格遵守；既有文档按 P1-P4 阶段重写 | 全部文档 | — |

---

## 0. 规范层级与适用范围

本规范为**全项目文档写作的 SSOT**，优先级高于任何单文档中的旧约定。

| 层级 | 规范 | 适用文档 |
|------|------|---------|
| L1 分类框架 | **Diátaxis**（按读者目的分四类） | 全部文档 MUST 在头部标注类型 |
| L2 行文质量 | **Google 技术写作规范**（中文落地版） | 全部文档 MUST 遵守检查清单 |
| L3 架构模板 | **Arc42 精简版**（8 章结构） | 仅 `*-01-Arch.md` 和 `RootDoc-FEArch.md` |
| L4 规范术语 | **RFC 2119**（四级关键词） | `*-02-Sec.md`、`*-03-Conv.md`、`RootDoc-EngConv.md` |

---

## 1. Diátaxis 分类映射（全文档 SSOT）

### 1.1 四类文档定义与禁止事项

| 类型 | 缩写 | 读者心态 | 文档承诺 | **禁止混入** |
|------|------|----------|----------|-------------|
| **教程 Tutorial** | T | "我想学，手把手带我走" | 读完 = 做成一件可验证的事 | API 参数表、设计背景、替代方案 |
| **操作指南 How-to** | H | "我要解决一个具体问题" | 读完 = 解决该问题 | 概念解释、入门说明、通用原理 |
| **参考 Reference** | R | "我要查某个事实" | 准确、完整、结构化 | 步骤教程、主观评价、决策理由 |
| **解释 Explanation** | E | "我想理解为什么" | 讲清背景、决策、权衡 | 操作步骤、详细参数列表 |

### 1.2 全文档分类映射表

#### 根仓 `docs/`

| 文档 | 类型 | 说明 |
|------|------|------|
| [Onboarding.md](./Onboarding.md) | **T** 教程 | 新成员 30 分钟跑通全栈 |
| [README.md](./README.md) | R+E | 参考（文档索引）+ 解释（治理规则） |
| [RootDoc-ADR.md](./RootDoc-ADR.md) | **E** 解释 | 架构决策记录（讲为什么） |
| [RootDoc-Deploy.md](./RootDoc-Deploy.md) | **H** 操作 | 生产部署步骤 |
| [RootDoc-DocHealth.md](./archive/RootDoc-DocHealth.md) | E | 文档健康度历史报告（已归档） |
| [RootDoc-EngConv.md](./RootDoc-EngConv.md) | R+L4 | 跨仓工程约定（启用 RFC 2119） |
| [RootDoc-FEArch.md](./RootDoc-FEArch.md) | E+L3 | 前端架构解释（叠加 Arc42） |
| [RootDoc-ICP-Filing.md](./RootDoc-ICP-Filing.md) | H | ICP 备案操作指南 |
| [RootDoc-MigEval.md](./archive/RootDoc-MigEval.md) | E | 迁移评估解释（历史归档） |
| [RootDoc-ModuleMap.md](./RootDoc-ModuleMap.md) | R | 模块-契约映射表（纯参考） |
| [api-reference.md](./api-reference.md) | R | OpenAPI 参考文档 |
| [plan.md](../plan.md) | R | 全项目计划唯一账本（待办 / 演进 / 债务 / 发布计划） |

#### 后端 `CS-Web-Backend/tools/docs/`

| 文档 | 类型 | 说明 |
|------|------|------|
| [BackDoc-01-Arch.md](../CS-Web-Backend/tools/docs/BackDoc-01-Arch.md) | **E+L3** | 后端架构（Arc42） |
| [BackDoc-02-Sec.md](../CS-Web-Backend/tools/docs/BackDoc-02-Sec.md) | **R+L4** | 安全规范（RFC 2119） |
| [BackDoc-03-Conv.md](../CS-Web-Backend/tools/docs/BackDoc-03-Conv.md) | **R+L4** | 编码规范（RFC 2119） |
| [BackDoc-Infra.md](../CS-Web-Backend/tools/docs/BackDoc-Infra.md) | H | 基础设施操作指南 |
| [BackDoc-Refactor-CommunityService.md](../CS-Web-Backend/tools/docs/archive/BackDoc-Refactor-CommunityService.md) | E | 重构方案解释（历史归档） |
| [README.md](../CS-Web-Backend/tools/docs/README.md) | R | 文档索引 |

#### 前端 `CS-Web-Frontend/tools/docs/`

| 文档 | 类型 | 说明 |
|------|------|------|
| [FrontDoc-01-Arch.md](../CS-Web-Frontend/tools/docs/FrontDoc-01-Arch.md) | **E+L3** | 前端架构（Arc42） |
| [FrontDoc-02-Sec.md](../CS-Web-Frontend/tools/docs/FrontDoc-02-Sec.md) | **R+L4** | 安全规范（RFC 2119） |
| [FrontDoc-03-Conv.md](../CS-Web-Frontend/tools/docs/FrontDoc-03-Conv.md) | **R+L4** | 编码规范（RFC 2119） |
| [FrontDoc-UID.md](../CS-Web-Frontend/tools/docs/FrontDoc-UID.md) | R | UI 设计参考 |
| [FrontDoc-Ops.md](../CS-Web-Frontend/tools/docs/FrontDoc-Ops.md) | H | 运维操作指南 |
| [FrontDoc-Workbench-ReviewPrompt.md](../CS-Web-Frontend/tools/docs/FrontDoc-Workbench-ReviewPrompt.md) | R | Review Prompt 参考 |
| [README.md](../CS-Web-Frontend/tools/docs/README.md) | R | 文档索引 |

#### 移动端 `CS-Mobile/tools/docs/`

| 文档 | 类型 | 说明 |
|------|------|------|
| [MobileDoc-01-Arch.md](../CS-Mobile/tools/docs/MobileDoc-01-Arch.md) | **E+L3** | 移动架构（Arc42） |
| [MobileDoc-02-Sec.md](../CS-Mobile/tools/docs/MobileDoc-02-Sec.md) | **R+L4** | 安全规范（RFC 2119） |
| [MobileDoc-03-Conv.md](../CS-Mobile/tools/docs/MobileDoc-03-Conv.md) | **R+L4** | 编码规范（RFC 2119） |
| `arch/*.md`（6 篇） | E | 早期设计解释（逐步收敛到 Arch） |
| [README.md](../CS-Mobile/tools/docs/README.md) | R | 文档索引 |

### 1.3 文档头部元数据强制格式

```markdown
# 文档名｜简短副标题

> 状态：living ｜ 类型：Reference ｜ Owner：3yearsZ ｜ 校验日期：YYYY-MM-DD
> 更新人：3yearsZ
> 更新日：YYYY-MM-DD
> 版本：X.Y.Z
> Diátaxis：[T/H/R/E]（+L3=Arc42，+L4=RFC2119）
> 适用读者：<例如：后端开发者 / 新成员 / 运维>
```

**MUST** 包含标准状态行（`状态` 取值 `living` / `generated` / `frozen`；`类型` 取 Diátaxis 类别或 Index / Plan）+ 全部 6 行，顺序不可变。该行由 `make check-docs-metadata` 门禁校验；归档文档置于各 `archive/` 目录并在前 15 行含 `ARCHIVED` 标记。

---

## 2. Google 技术写作规范 · 中文落地检查清单

**提交文档前 MUST 自检，全部打勾。**

### 2.1 句子与段落
- [ ] 单句 ≤ 25 个中文字（超过则拆成两句）
- [ ] 单段 ≤ 3 句话（超过则拆分或用列表）
- [ ] 使用主动语态：用"你 + 动词"，不用"可以被执行""将被处理"
- [ ] 每个"它 / 这 / 其 / 该"都能一眼找到先行词（找不到则重复名词）
- [ ] 不使用双重否定（"并非不允许" → "允许"）

### 2.2 用词与术语
- [ ] 全文术语统一（例：不说"接口"又说"API"，二选一一以贯之）
- [ ] 缩写首次出现时标注全称（例：BFF = Backend for Frontend）
- [ ] 不用模糊词："大概""可能""尽量""基本" → 改成精确表述或删除
- [ ] 数字用阿拉伯数字（"3 个"不是"三个"；"第 2 步"不是"第二步"）
- [ ] 代码、命令、配置项 MUST 用反引号包裹（`` `uv sync` `` 不是 uv sync）

### 2.3 列表与结构
- [ ] 能用列表就不用段落（操作步骤 MUST 用有序列表）
- [ ] 列表项对称：要么全是名词短语，要么全是完整句子，不混用
- [ ] 章节层级不超过 4 级（# → ## → ### → ####，不使用 #####）
- [ ] 每篇文档开头 MUST 有「一句话承诺」：告诉读者"读完本文你能____"
- [ ] 指路式引用 ≤ 2 个 / 篇（超过则说明本文定位不清，需要重构）

### 2.4 代码与示例
- [ ] 每个代码块 MUST 有语言标注（```python 不是 ```）
- [ ] 代码块下方 MUST 有 1 句话解释：「这段代码在做什么」
- [ ] 示例 MUST 可复制运行（不含占位符 `your-token-here`，除非明确标注）
- [ ] 命令行示例前不加 `$`（直接写命令，方便复制）

---

## 3. Arc42 精简版 · 架构文档模板（仅 Arch 类使用）

`*-01-Arch.md` 和 `RootDoc-FEArch.md` **MUST** 使用以下 8 章结构，章名不可改、顺序不可变。不需要的章节写「本节不适用」并说明原因。

```markdown
# XxxDoc-01-Arch｜Xxx 架构设计

> （元数据 6 行，见 §1.3）

---

## 1. 目标与约束
- 业务目标：该子系统要解决什么问题
- 技术约束：语言 / 框架 / 部署方式 / 不可变的外部依赖
- 质量目标：性能 / 安全 / 可维护性的优先级排序

## 2. 上下文与范围
- 上游：谁调用我（列出系统 / 模块名）
- 下游：我调用谁（DB / Cache / 第三方 API）
- 不在范围内：明确列出本架构 **不负责** 的内容

## 3. 构建块视图（核心）
- 模块划分：一级模块列表 + 各自职责（1 模块 ≤ 1 句话）
- 模块依赖图：用 Mermaid 画出依赖关系（禁止循环依赖）
- 关键接口：模块之间的核心契约（函数 / 类 / API 路由）

## 4. 运行时视图
- 典型场景 1：<例如：用户注册流程> 用时序图
- 典型场景 2：<例如：异常处理流程> 用时序图
- 只画最关键的 2-3 个场景，不超过 3 个

## 5. 部署视图
- 部署拓扑：各组件部署位置（容器 / 虚拟机 / Serverless）
- 配置管理：敏感配置 / 环境变量的来源与注入方式
- 扩缩容策略：水平 / 垂直扩展的触发条件

## 6. 架构决策（ADR 摘要）
| 编号 | 决策 | 选项 | 理由 |
|------|------|------|------|
| ADR-01 | <选了什么> | <替代方案 A/B> | <为什么选这个> |

- 只列 **已不可逆** 的决策，实验性内容不算
- 详细内容链接到 RootDoc-ADR.md

## 7. 风险与技术债务
- 已知风险：<列出 + 缓解措施>
- 技术债务：<列出 + 计划偿还时间>

## 8. 术语表
| 术语 | 定义 |
|------|------|
|  |  |

- 仅列本系统特有的、可能产生歧义的术语
```

---

## 4. RFC 2119 · 规范类文档强制术语表（仅 Sec/Conv/EngConv 使用）

`*-02-Sec.md`、`*-03-Conv.md`、`RootDoc-EngConv.md` 中的 **每条规则 MUST 使用以下四级关键词**，禁止使用"应该""建议""最好"等模糊表述。

| 关键词（英文大写） | 中文对应 | 含义 | 违反严重度 |
|-------------------|----------|------|-----------|
| **MUST** | 必须 | 绝对要求，不满足就是错误 | P0 阻塞 |
| **MUST NOT** | 禁止 | 绝对禁止，出现就是错误 | P0 阻塞 |
| **SHOULD** | 应当 | 推荐做法，有充分理由可以不做，但 MUST 说明理由 | P1 建议 |
| **SHOULD NOT** | 不应当 | 不推荐做法，有充分理由可以做，但 MUST 说明理由 | P1 建议 |
| **MAY** | 可以 | 可选，随作者或团队决定 | P2 可选 |

### 4.1 使用示例

```markdown
### §3.1 数据库访问
- **MUST** 使用 SQLAlchemy ORM，**MUST NOT** 拼接原始 SQL 字符串。
- **SHOULD** 为所有查询添加索引提示，除非经压测确认无需索引。
- **MAY** 使用 Redis 缓存热点数据，缓存过期时间由业务方决定。
```

### 4.2 规范类文档结构强制

```markdown
# XxxDoc-03-Conv｜Xxx 编码规范

> （元数据 6 行）

---

## 0. 适用范围
- 适用：<哪些代码 / 哪些模块>
- 不适用：<明确列出例外>

## 1. <主题 1>
### 1.1 <规则分组>
- 每条规则 MUST 以 RFC 2119 关键词开头
- 每条规则一行，不嵌套多层列表

## 2. <主题 2>
...

## N. 检查清单（提交前 MUST 打勾）
- [ ] <自动检查命令>（例：`pnpm lint` 全通过）
- [ ] <人工检查点 1>
- [ ] <人工检查点 2>
```

---

## 5. 生效与例外

1. 本规范自 2026-08-20 起生效，所有 **新建文档** MUST 严格遵守。
2. 既有文档在 P1-P4 阶段按计划重写，重写前按旧约定，重写后按本规范。
3. 例外 MUST 在对应文档头部元数据下方增加「例外声明」块，说明：
   - 违反了本规范哪一条
   - 为什么必须违反（技术理由、业务紧急度等）
   - 计划修复时间

---

## 自检清单（文档变更时 MUST 逐项核对）

| 检查项 | 说明 |
|--------|------|
| [ ] 头部 6 行元数据完整且顺序正确 | 更新人 / 更新日 / 版本 / Diátaxis / 适用读者 / 变更触发 |
| [ ] Diátaxis 分类标注正确 | T / H / R / E （+L3 Arc42 / +L4 RFC 2119 叠加标注） |
| [ ] 快速索引表与正文章节对齐 | 章节 / 主题 / 概述 / 代码位置准确 |
| [ ] SSOT 分工声明无冲突 | 权威归属清晰，不与其他文档职责重叠 |
| [ ] 治理红线以 RFC 2119 关键词标记 | MUST / MUST NOT / SHOULD 明确 |
| [ ] 代码位置索引可定位 | 文件路径精确，符号名准确 |
| [ ] §1.2 分类映射表已同步 | 新增/删除文档 MUST 更新分类表 |
| [ ] 无指路式引用 > 2 个 / 篇 | 超过则说明文档定位不清 |


---

## 6. Docs-as-Code 工程标准（2026-12-18 并入原 `RootDoc-DocsAsCode.md`）

> 合并说明：原 `docs/RootDoc-DocsAsCode.md`（v1.1.0）全部内容并入本节，作为文档工程治理的唯一权威。

### 6.1 核心原则

| # | 原则 | 事实定义 | 对应机制 |
|---|------|----------|----------|
| P1 | 文档是代码 | 文档与源码同库、同 PR、同评审、同 CI、同发布节奏 | 根仓 + 子仓 Git 管理、PR 流程 |
| P2 | 单一事实源 | 每类事实仅一份权威；其余文档只引用不重述 | 本文 §1、[README.md](README.md) 所有权矩阵 |
| P3 | 生成优先 | 可派生事实 MUST 由脚本生成，MUST NOT 手写维护 | `gen_doc_facts.py`、OpenAPI 导出、`make gen-api-docs` |
| P4 | 可自动检查 | 每条规范 MUST 可被脚本或清单检查，禁止「仅靠自觉」 | `scripts/check/*`、根 CI workflow |
| P5 | 度量驱动 | 文档健康度可量化，防止回归 | `make check-docs`、月度健康检查 |
| P6 | 结构一致 | 元数据头 / Diátaxis / Arc42 / RFC 2119 强制统一 | 本文 §1、§3、§4 |

### 6.2 文档生命周期

| 阶段 | 动作 | 强制检查项（MUST / SHOULD） |
|------|------|------------------------------|
| 1. 创建 | 确定 Diátaxis 类型 + 6 行元数据头 + 位置 | 元数据 6 行完整且顺序正确；归位正确目录（根 `docs/` 或子仓 `tools/docs/`）；§1.2 分类映射表登记 |
| 2. 本地检查 | 跑文档自检命令 | `make check-docs` 0 失败；`make gen-doc-facts --dry-run` 派生事实 0 报告项；版本四源一致 |
| 3. PR 评审 | 提交 PR 并附自检清单 | 自检清单打钩；Owner review 通过；跨仓变更回答「影响 3 问」（[RootDoc-EngConv.md](RootDoc-EngConv.md) §5.3） |
| 4. CI 门禁 | 根 CI + 子仓 CI 自动执行 | 见 §6.5；门禁失败 MUST 本地复现修复后重推，MUST NOT 绕过 |
| 5. 合并 | 门禁全绿后合并 | 无「先合并后续修」；单 PR 单逻辑单元 |
| 6. 发布 | 版本 / CHANGELOG / 派生事实同步 | 版本升级仅改后端 `pyproject.toml`，其余脚本派生；CHANGELOG 补发布块 |
| 7. 度量 | 每月文档健康检查 | 版本锚定 / 死链 / 引用密度 / 内容重复四项指标复核 |

### 6.3 Definition of Done（DoD）

一篇文档达到「完成」MUST 满足以下全部可检查项：

- [ ] 6 行元数据头完整且顺序正确（本文 §1.3）
- [ ] Diátaxis 类型标注正确（T/H/R/E，含 +L3 Arc42 / +L4 RFC 2119 叠加标注）
- [ ] 已登记到 `docs/README.md`（或子仓文档索引）+ 本文 §1.2 分类映射表
- [ ] 头部引用 ≤ 2；无「指路式引用」连环跳转
- [ ] 未手改任何生成类内容（`<!-- FACT: -->` 块、`api-reference.*`、契约快照）
- [ ] `make check-docs` 本地 0 失败
- [ ] 提交消息符合 Conventional Commits（`docs(...)` type，[RootDoc-EngConv.md](RootDoc-EngConv.md) §4.2.2）
- [ ] 对应 Owner review 通过；跨仓变更已回答「影响 3 问」

### 6.4 工具链全景

| 脚本 / 目标 | 检查内容 | 调用方式 | 门禁级别 |
|-------------|----------|----------|----------|
| `scripts/doc/gen_doc_facts.py` | 派生事实：Alembic head（按迁移模块属性建图，多 head/解析失败即失败）/ 版本四源 / 契约规模（路由数·资源数）/ 三端模块↔契约 / 测试存在 | `make gen-doc-facts`（同步）/ `make check-doc-facts`（只查，漂移即失败） | 发布门禁 + 根 CI 门禁 |
| `scripts/check/check_dead_links.py` | 全仓文档内部链接死链审计（ER-09）：根 `docs/` + 根级 md + 前后端 `tools/docs` + 子仓 README/AGENTS；`file://` 绝对链接直接判错 | `make check-docs-links` | CI 门禁 |
| `scripts/check/check_docs_metadata.py` | 活跃文档标准状态行（状态/类型/Owner/校验日期）、归档文档 `ARCHIVED` 页眉、孤儿文档（未登记所属目录 README） | `make check-docs-metadata` | CI 门禁 |
| `scripts/doc/gen_doc_health_report.py` | 月度文档健康报告：活跃/归档数量、体量 Top10、死链/元数据/派生事实门禁结果、CHANGELOG 规模（写入 `artifacts/reports/docs-health-YYYY-MM.md`） | `make docs-health-report`（GitHub Actions 每月自动运行，见 `.github/workflows/docs-health.yml`） | 月度报告 |
| `scripts/check/check_version_sync.py` | 版本四源一致：`pyproject.toml` / `__init__.py` / `package.json` / `uv.lock`（ER-33） | `make check-version` | CI 门禁 |
| `scripts/check/check_module_naming.py` | 三端业务模块名 ⊆ 契约资源名 ∪ 域合并映射 `DOMAIN_ALIASES`（P2-9）；映射值须真实存在于契约 | `make check-module-naming` | CI 门禁 |
| `scripts/check/check_gitignore_sync.py` | `.gitignore` 公共段一致性（C-8 / N-04） | `make check-gitignore-sync` | 自检 |
| `CS-Web-Backend/tools/scripts/contract/export_openapi.py` | API 契约冻结 / 基线比对（G3 / ER-04） | `make contract-check` / `make contract-baseline` | CI 门禁 |
| 前端契约快照比对 | 前端内嵌 `openapi.baseline.json` 与根基线逐字节一致 | 根 CI diff 步骤 | CI 门禁 |
| `make check` | 全量自检聚合（契约 + 文档 + 边界 + 版本 + 命名 + gitignore） | `make check` | 发布门禁 |

### 6.5 CI 文档门禁

根 `.github/workflows/ci.yml` 的 `cross-repo-gates` job 承载的文档相关门禁：

| 门禁 | 检查内容 | 来源编号 |
|------|----------|----------|
| API 契约冻结 | 后端当前 `/api/v1` 契约 vs 根基线，差异即失败 | G3 / ER-04 |
| 前端契约快照同步 | 前端快照 vs 根基线逐字节一致 | G3 |
| 版本四源一致 | `pyproject.toml` / `__init__.py` / `package.json` / `uv.lock` | ER-33 |
| 文档死链 | 内部链接指向不存在文件即失败（含前后端活跃文档与 `file://` 检查） | ER-09 |
| 模块命名对齐 | 模块名 ⊆ 契约资源名 ∪ 域合并映射 | P2-9 |
| 派生事实漂移 | Alembic head / 契约规模与文档不一致即失败 | 本文 §6.7 |

### 6.6 生成 vs 手写

| 生成产物 | 生成命令 | 输入源 | 手改红线 |
|----------|----------|--------|----------|
| `docs/api-reference.html` / `api-reference.md` | `make gen-api-docs` | `openapi.baseline.json` | MUST NOT 手改，需更新基线后重生成 |
| 文档内 Alembic head / 版本号锚定 | `make gen-doc-facts` | Alembic 迁移文件 / 后端 `pyproject.toml` | MUST NOT 手改，修改输入源后重跑 |
| 前端 `openapi.baseline.json` 快照 | 根仓基线复制 + `pnpm gen:api-types` | 根基线 | MUST NOT 手改，契约变更走 `contract-baseline` 评审流程 |
| 文档内 `<!-- FACT: ... -->` 派生事实块 | `make gen-doc-facts` | 对应权威输入源 | MUST NOT 手改 |

### 6.7 质量度量

| 指标 | 口径 | 检查命令 | 目标阈值 |
|------|------|----------|----------|
| 死链数 | 指向不存在文件 / 无效锚点的内链 | `make check-docs-links` | 0 |
| 版本四源漂移 | 四处版本号不一致项 | `make check-version` | 0 |
| 契约漂移 | 当前 OpenAPI vs 冻结基线差异 | `make contract-check` | 0 diff |
| 契约快照漂移 | 根基线 vs 前端快照差异 | 根 CI diff 步骤 | 0 |
| 模块命名越界 | 模块名 ∉ 契约资源名 ∪ 域合并映射（`DOMAIN_ALIASES`） | `make check-module-naming` | 0 |
| 派生事实漂移 | `gen_doc_facts --dry-run` 报告项（head / 版本 / 契约规模）；解析失败或迁移链分叉同样计失败 | `make check-doc-facts` | 0 |
| 文档健康度 | 版本锚定 / 引用密度 / 内容重复 | 每月人工 + 脚本复核 | 见 `docs/archive/RootDoc-DocHealth.md` 历史基线 |

### 6.8 职责与例外

- 文档 Owner 矩阵：L0/L1/L2 文档、关键模块、CI/发布的 Owner 归属以 `docs/README.md` 所有权矩阵与 [RootDoc-EngConv.md](RootDoc-EngConv.md) §5 为权威（本节不重述）。
- 变更门禁：涉及本节 §6.1–§6.7 任一 MUST / MUST NOT 的变更，MUST 同步更新约束文字并走对应 Owner 评审。
- 例外声明：违反本文任一条 MUST，MUST 在文档头部元数据下方增加「例外声明」块，说明违反条款、技术理由、计划修复时间（本文 §5.3）。

> **CHANGELOG 条目规范**：新增变更记录 MUST 为一行摘要（≲200 字），只写「做了什么 + 关键验证」；背景、表格、长步骤等细节落对应专题文档/ADR，MUST NOT 在 CHANGELOG 中堆叠长段落。

### 6.9 自检清单（文档变更时 MUST 逐项核对）

| 检查项 | 说明 |
|--------|------|
| [ ] 6 行元数据头完整且顺序正确 | 更新人 / 更新日 / 版本 / Diátaxis / 适用读者 / 变更触发 |
| [ ] Diátaxis 分类标注正确 | T / H / R / E（+L3 Arc42 / +L4 RFC 2119 叠加） |
| [ ] `docs/README.md` 索引 + 本文 §1.2 分类映射表已登记 | 新增/删除文档 MUST 同步 |
| [ ] 头部引用 ≤ 2；无指路式引用 | 超过则说明文档定位不清 |
| [ ] 无生成类内容手改 | `<!-- FACT: -->` 块、api-reference、契约快照均为只读 |
| [ ] `make check-docs` 本地 0 失败 | 死链 / 派生事实 / 版本四源全绿 |
| [ ] 提交消息 Conventional Commits | `docs(...)` type，subject ≤ 72 字符 |
| [ ] 对应 Owner review 通过 | 跨仓变更已答「影响 3 问」 |
