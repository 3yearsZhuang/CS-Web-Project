# plan.md — FztbuCS-Project 计划唯一账本（Plan SSOT）

> 状态：living ｜ 类型：Plan ｜ Owner：3yearsZ ｜ 校验日期：2026-12-19
> **范围**：全项目所有计划性内容——待办事项、架构演进方向、Agent 路线落地路径、前端设计统一遗留、技术债务偿还、发布/运维/合规计划、用户反馈与开放 issue。
> **整合来源（原位置已删除）**：`docs/项目待办v2.md`、`RootDoc-ADR.md §5.2`、`RootDoc-AgentEval.md §5`、`RootDoc-FEArch.md §7.2`、`FrontDoc-01-Arch.md §7.2`、`BackDoc-01-Arch.md §7.2`、`BackDoc-ModuleContracts.md` 测试缺口行、`FrontDoc-Design-Unification-Plan.md §4/§6/§7.2`。
> **归口规则**：新计划只写入本文件；已完成项移入 `CHANGELOG.md` 并在此删除或仅在「已完成摘要」保留一行；变更记录见 `CHANGELOG.md`，架构决策见 `docs/RootDoc-ADR.md`。

## 0. 状态与优先级约定

| 状态 | 含义 |
| --- | --- |
| 未开始 | 尚未进入当前实施波次 |
| 设计中 | 契约/模型正在确定，尚未修改生产路径 |
| 进行中 | 已开始实现，本轮应持续更新 |
| 已阻塞 | 存在明确外部依赖，并须注明解除条件 |
| 观察 | 需数据规模或真实使用反馈后再决定 |
| 远期 | 1.x 路线图之外的长期方向 |

优先级依据：**正确性 > 发布就绪 > 价值 > 依赖**。`C-16/C-17/C-18` 查询层治理已于 2026-10-14 收口。

---

## 1. 近期执行波次（P1）

| 编号 | 待办 | 大致实现 | 状态 |
| --- | --- | --- | --- |
| D10 | 功能边界执行跟踪（Wiki / 活动评价） | 推进规划、随模块补 | 进行中 |
| CS-02 | 前端单测扩覆盖 | primitives + hooks → 动效组件 | 进行中 |
| AR-ACT1 | 活动并入工作台 | 方案 A，D10 解锁后实施 | 未开始 |
| AG-P3-06 | arq 调度接入余项 | 已登记三项 cron（`agent_inbox_sweep_cron` 每 15 分钟、`event_auto_archive_cron` 每日 00:10、`agent_trigger_cron` 每 30 分钟，`AGENT_SWEEPS_ENABLED` 总开关）；余项：简报/周复盘当前为读路径 `get_or_generate` 按需生成，是否转定时调度待定；执行拆 job / 失败退避 / 人工重跑未评估 | 进行中 |

---

## 2. Agent 工作台专项（Auxilio 全量学习助理路线）

### 2.1 目标与边界

将 Auxilio 从「工作台内的流式问答组件」演进为贯穿学习、项目和社区的个人 Agent：

1. **学习闭环**：考试结果 → 薄弱点 → 资源/练习推荐 → 学习计划 → 专注执行 → 复盘调度。
2. **项目闭环**：GitHub 活动 → 变更理解 → 风险/停滞识别 → 小步迭代建议 → 经确认创建任务或草稿。
3. **社区闭环**：社区新内容 → 订阅过滤 → 摘要/去重 → 个性化推荐 → 经确认参与讨论或联系成员。
4. **工作台闭环**：Agent 不只存在于聊天卡，而是通过建议收件箱、每日简报、上下文入口和自动化规则连接所有 widget。

执行边界：

- 读取、分析、总结类能力可在用户授权的数据域内自动执行。
- 修改站内个人数据必须可预览、可撤销并写审计日志。
- 创建 Issue、发布社区内容、发送消息等外部或代表用户发声的行为必须逐次确认。
- 不允许模型直接访问 ORM、数据库或任意 Service；所有能力必须经过有 schema、权限和审计的 Skill。
- 外部网页、社区正文、仓库内容均视为不可信输入，不能提升为系统指令。

**设计输入声明（2026-09-14 首版；2026-10-05 依上游 v0.7.6 修订）**：同作者姊妹项目 Aervox-harness（思隅，AVX-HAR-001 v0.7.6）已将 AG-P3/P5 多数规划项实现并写成规范（建议收件箱、防打扰裁决器 CR-032、审批 argsHash 账本、CAP-033 授权修订链、Skills 渐进披露、工具 Prompt 约束登记、diary 简报域、记忆图检索等）。AG-P3/P5 各条目设计时 MUST 以 `docs/RootDoc-AgentEval.md` 逐项映射表为设计输入；结合方式为「规范移植 + MCP 互联」（AG-P5-08），禁止应用层代码级深度合并（许可证经 ADR-021 双许可分层后，`@aervox/core` 内核为 Apache-2.0，其余仍按 AGPL 护栏执行）。

### 2.2 总体架构目标

| 层 | 目标组件 | 责任 | 关键约束 |
| --- | --- | --- | --- |
| 用户上下文 | Learning Profile / Goals / Preferences / Memory | 汇总考试、专注、项目、社区偏好与明确记忆 | 原始事实与模型推断分离；用户可查看/纠正/删除 |
| Agent Runtime | AgentRun / RunStep / Context Snapshot | 一次请求或后台任务的生命周期、成本、状态与轨迹 | 幂等、可重试、可回放；事件序号按 run 隔离 |
| Skills | Exam / Resource / GitHub / Community / Task / Notification | 对 Agent 暴露结构化、最小权限工具 | schema 校验；读写分级；禁止绕过 service/repository |
| Automation | Rule / Schedule / Trigger / Delivery | 定时简报、事件触发建议、后台同步 | arq 单点调度；失败退避；用户级开关和静默时段 |
| Approval | Proposal / Approval / Execution | 高影响动作的预览、确认和执行 | 默认拒绝；一次性授权；执行结果与副作用可追踪 |
| Experience | Chat Tree / Agent Inbox / Context Entry | 会话分支、建议中心、页面内上下文助手 | 移动端可用；来源、置信度、预计耗时清晰可见 |

### 2.3 Agent 专项剩余计划

#### AG-P2 剩余项（统一学习画像与自适应学习闭环）

| 编号 | 待办 | 实现要点 | 验收标准 | 状态 |
| --- | --- | --- | --- | --- |
| AG-P2-06 | 推荐解释与反馈 | 每条资源展示原因、对应知识点、难度、预计耗时；支持有用/不相关反馈 | 推荐可解释，反馈进入排序而非直接改原始事实 | 未开始 |
| AG-P2-07 | 练习生成 | 基于知识点生成练习草稿，答案与解析分离；标明 AI 生成 | 练习不混入正式考试题库，除非管理员审核 | 未开始 |
| AG-P2-08 | 学习画像隐私面板 | 查看、纠正、导出、删除事实/推断/记忆 | 删除后缓存与向量索引同步失效 | 未开始 |

#### AG-P3 剩余项（建议收件箱、每日简报与自动化）

| 编号 | 待办 | 实现要点 | 验收标准 | 状态 |
| --- | --- | --- | --- | --- |
| AG-P3-07 | 通知投递策略 | 站内 Inbox 默认；可选通知中心；邮件/外部渠道后置 | 用户可控制渠道和频率，重要性分级清晰 | 未开始 |

> AG-P3-06 进行中项见 §1。

#### AG-P4（GitHub 项目教练与社区情报，全部未开始）

| 编号 | 待办 | 实现要点 | 验收标准 | 状态 |
| --- | --- | --- | --- | --- |
| AG-P4-01 | GitHub App/OAuth 权限升级设计 | 从公开热力图升级为用户选择仓库的 commits/PR/issues 只读同步 | 最小 scope；token 加密；仓库白名单；可随时解绑 | 未开始 |
| AG-P4-02 | 代码活动摘要 | 增量同步提交与 PR 元数据，生成周报和变化主题 | 不默认上传完整私有源码；摘要注明采样范围 | 未开始 |
| AG-P4-03 | 项目停滞检测 | 结合 issue aging、连续无提交、反复修改区域给出小步建议 | 建议基于证据，避免用提交数量评价学习质量 | 未开始 |
| AG-P4-04 | 提交反向教学 | 从用户修改主题生成原理复习卡、测试建议和延伸阅读 | 不泄露私有代码；用户可关闭内容分析 | 未开始 |
| AG-P4-05 | 学习-项目任务匹配 | 用薄弱知识点匹配仓库待办和协会任务 | 推荐说明学习收益、项目收益、预计规模和风险 | 未开始 |
| AG-P4-06 | 社区新鲜事聚合 | 关注标签、热门/未解决帖子、新资源、活动与提及摘要 | 基于游标增量获取；按用户偏好过滤并去重 | 未开始 |
| AG-P4-07 | 社区协作匹配 | 根据公开技能标签与近期主题推荐可请教/协作成员 | 默认只建议，不自动联系；提供隐私退出机制 | 未开始 |

#### AG-P5 剩余项（受审批的行动能力）

| 编号 | 待办 | 实现要点 | 验收标准 | 状态 |
| --- | --- | --- | --- | --- |
| AG-P5-03 | 审批 UI | 支持确认、拒绝、编辑后确认；清晰展示将修改什么 | 不使用含糊的「一键授权全部」；移动端可完整审阅 | 未开始 |
| AG-P5-04 | 低风险站内写入 | 经确认创建个人学习任务、调整计划、保存笔记 | 可撤销并写审计日志 | 未开始 |
| AG-P5-05 | GitHub 草稿动作 | 生成 Issue/PR 评论草稿；实际提交再次确认 | token 权限最小化；外部失败可重试但不重复提交 | 未开始 |
| AG-P5-06 | 社区草稿动作 | 生成帖子/回复草稿，用户编辑确认后发布 | Agent 不可未经确认代表用户发言 | 未开始 |
| AG-P5-07 | 全链路审计 | proposal → approval → execution → result 关联 AgentRun | 管理员和用户均能追踪，敏感参数脱敏 | 未开始 |
| AG-P5-08 | FastAPI MCP Server（Aervox 协同） | 将 Auxilio Skills 暴露为 Streamable HTTP MCP Server（Python 官方 SDK）；第一批暴露学习画像/错题/复习队列三类只读 Skill；Aervox 桌宠端经 mcpServers 声明接入，双端共享一份数据 | 只读 Skill 有 schema 与权限校验；Aervox 侧零改码接入；AGPL 边界为进程隔离（见 `docs/RootDoc-AgentEval.md` §3.2） | 未开始 |

#### AG-P6（有限自治与长期演进，观察）

仅在 P0~P5 有真实使用数据、安全审计和稳定回滚能力后启动。

| 编号 | 待办 | 实现要点 | 验收标准 | 状态 |
| --- | --- | --- | --- | --- |
| AG-P6-01 | 可撤销的计划自治 | 用户授权范围内自动重排个人学习计划 | 不修改锁定任务；提供变更摘要和一键撤销 | 观察 |
| AG-P6-02 | 多 Agent 专家协作 | 学习教练、项目教练、研究员共享事实层，通过编排器协作 | 不让多个 Agent 直接互写业务数据；成本有上限 | 观察 |
| AG-P6-03 | 长期记忆治理 | 显式记忆、自动摘要、过期策略、冲突处理 | 用户始终可见可删；敏感信息默认不进入长期记忆 | 观察 |
| AG-P6-04 | 推荐质量评估 | 离线数据集 + 在线接受率/完成率/负反馈，不以点击率单指标优化 | 能检测推荐退化与群体偏差 | 观察 |
| AG-P6-05 | 模型与成本路由 | 按任务风险/复杂度选模型，缓存稳定事实，预算超限降级 | 成本、延迟、质量均有可观测指标 | 观察 |

### 2.4 Agent 专项跨阶段 Definition of Done（DoD）

- 数据库模型变更有单一 Alembic head、可升级/降级检查，且 `models/__init__.py` 已登记。
- API 使用 schema 和统一异常，不在路由中堆积业务事务；OpenAPI 基线与前端类型同步。
- 每个 Skill 有参数 schema、权限检查、超时、返回大小上限、审计字段和不可信内容隔离。
- 每个后台任务有幂等键、重试上限、超时、取消/失效策略和用户级开关。
- 所有主动建议展示来源、生成时间、有效期、置信度或证据，不伪装为确定事实。
- 所有写操作按风险分级；共享、外部、破坏性动作必须显式批准。
- 后端单元/服务/API 测试、前端类型检查/单测、根级契约/文档门禁通过。
- 完成一个 `AG-*` 原子项时立即更新本节状态；阶段发布后将完成记录归档 `CHANGELOG.md`。

### 2.5 已完成摘要（详见 `CHANGELOG.md`）

- **AG-P0-01~07**（2026-08-21）：新会话 ID 握手、`agent_runs`、Trajectory 序号作用域、运行状态机、持久化失败可观测、Runtime 回归测试、AgentRun 诊断入口。
- **AG-P1-01~08**（2026-08-21）：会话树元数据、分支事务、分支 API、消息稳定 ID、前端分支入口、会话树展示、会话管理补全、分支测试。
- **AG-P2-01~05**（2026-08-23）：知识点掌握度、自动错题本、间隔复习调度、学习目标与时间预算、自适应学习计划。
- **AG-P3-01~05**（2026-10-05）：Agent Inbox、自动化规则模型 + CR-032 裁决器、每日学习简报、每周复盘、事件触发建议；AG-P3-06 起步切片（三项 arq cron）。
- **AG-P5-01/02**（2026-12-18）：Skill 风险分级（`ToolSpec` 强制 `risk`/`required_permission`，非只读入口拦截）、行动提案模型（`agent_action_proposals` + `/agent-proposals` API，审批仅状态流转不执行 Skill）。
- **W-1/W-2**（2026-10-03）：`.env.example` LLM 模板核实、`LLM_DAILY_BUDGET` 预算拦截专项测试。
- **W-3~W-8**（2026-12-18）：前端工作台 widget 注册表 / 工作台 Schema 校验器 / 通知中心组件 / TrajectoryPanel / ApiUsage BFF 路由 + 后端社区服务单测（5 文件 24 用例 + 5 用例）。
- **C-16/C-17/C-18**（2026-10-14）：service 直查下沉 repo、上帝服务拆分、repo 巨型文件拆分。
- **ER-49 / ER-50/51 / ER-52 / ER-57**、**P1-8 / P1-8c**、**TOOLS-GOV**：已闭环（详见 `CHANGELOG.md`）。

---

## 3. 通用待办（P2 / P3 / 其它）

### 3.1 P2 — 可暂缓

| 编号 | 待办 | 大致实现 | 状态 |
| --- | --- | --- | --- |
| C-19 | AG-P2 新模型 repo 化（LearningGoal / LearningPlanItem / WrongAnswer / ChatMessage / Conversation / FocusSession） | 按模型建 repo，auxilio_service 剩余 12 处直查下沉；随 AG-P2 后续迭代 | 未开始 |
| P2-9 | 三端模块化规范重构（余项执行跟踪） | 多波次已闭环 | 进行中 |
| P2-10 | 全站搜索遗留（demo `/api/search` 无 mock、TS 基线 10 错） | mock 随 P2-8；消 TS 基线 | 待办 |
| P1-8b | 出参 camelCase 二期统一（`pagination.py`、`tools.py`/`community.py` 出参族、audit/exception/rbac 出参仍 snake；当前前端按 snake 读取暂一致，单改后端会制造新 bug，须前后端同步） | 补 camel_config + 前端读取键同步 + 契约基线/类型重生成 | 后置 |
| N-01/12/13 | 密钥轮换登记等低风险增强 | 随文档维护 | 低优先 |
| P1-9 | 工作台移动端·任务行适配（日期输入挤占） | 移动端两行布局或断点 | 低优先 |
| P2-4 | 规模触发项（Ops-SLI / R18 / EX-1 等） | 用户量逼出再立项 | 观察 |
| P2-5 | Roadmap 缺口（2.0 微服务 / Wiki / DM / 相册 / SSO / 全站搜索 / GDPR / 审核） | 1.x 路线图 | 远期 |
| P2-6 | Devdocs / 文档迁移×3 | 依赖 docs 托管 | 远期 |
| P2-8 | 演示模式演进（Next API Route 方案 3） | 扩至 admin/tools 或复用进测试时立项 | 待触发 |

### 3.2 P3 — 观察

CJK 字体（CodeGov-F1）、CS-07/CS-08、EmptyState、i18n 环境报错、DocGov-D 例外、CodeGov-B2、ER-58/ER-59、R3/R4。

### 3.3 其它低优先待办

| 编号 | 待办 | 大致实现 | 状态 |
| --- | --- | --- | --- |
| — | 工作台 LeetCode 热力图（外部源脆弱） | 独立 service + 指数退避 + 缓存 + 「非实时」明示 | 未开始 |
| AR-M3 | 小 M 重构（project_sessions 旁路 → 查 user_purpose、减 time.sleep、deps 注入） | 查表替代旁路、去 sleep | 未开始 |
| — | 功能可见性·定时上下线（决策 D） | 定时对某类用户上下线模块 | 未开始 |
| ER-54 | 非密钥默认值写死（ER-57 全局日志脱敏已完成） | 纵深防御排查 | 待办 |
| — | BFF 硬编码中文存量清零（`check:bff-copy` 基线，当前 160 文件 / 189 行） | 分批迁移 i18n 词条并 `--update` 收缩基线 | 进行中（增量冻结已生效） |

### 3.4 平台与工程质量（长期）

| 编号 | 事项 | 状态 / 结论 |
| --- | --- | --- |
| INFRA-01 | CS-Mobile 子模块仓库在 GitHub 不存在 → 已决策冻结（2026-09-14）：代码仅 724 行、契约覆盖 4/192、无投入计划；CI 跳过与命名门禁空集容错为有意行为 | 已决策冻结；解冻条件：真实移动端需求出现时整包立项（补 CI 拉取方案 + 契约覆盖 + 门禁） |
| TOOLS-GOV | tools 域 API↔service 契约错位 | 切片 A~E 全部完成（2026-09-14）；远期余项：resource 评分功能整包立项（ratings 表 + 聚合）、task submit 的 note 字段落点 |

---

## 4. 架构演进方向（远期，非当前承诺）

| 方向 | 预期时间 | 说明 |
| --- | --- | --- |
| 移动端独立 BFF | 完整版 | 当 MP/APK 业务复杂度增长时，为移动端引入独立 BFF 层（当前 MVP 直连后端） |
| 微服务拆分 | 完整版 | 当单 FastAPI 实例承载模块 > 10 个时，拆分为 Auth / Community / Exam 等独立服务 |
| 事件驱动 | 完整版 | 引入消息队列（Redis Streams / RabbitMQ）替代当前同步调用链 |
| SSO/OAuth | 完整版 | 微信登录 / Google 登录 / 企业 SSO 集成 |
| 国际化 | MVP 持续 | i18n 词条管理持续演进（规范见 `CS-Web-Frontend/tools/docs/FrontDoc-03-Conv.md` §6） |
| Agent 路线与 Aervox-harness 协同 | AG-P3/P5 期间及以后 | 「规范移植 + MCP 互联」，详见 `docs/RootDoc-AgentEval.md` |

---

## 5. Agent × Aervox-harness 落地路径

1. **已落地**：评估文档登记 + `RootDoc-ADR.md` 索引 + 计划条目登记（`RootDoc-AgentEval.md`）。
2. **AG-P3 已启动并完成主体**（2026-10-03~10-05）：AG-P3-01 建议收件箱（迁移 `c1d2e3f4a5b6`、幂等产生、惰性回收、状态机 + API + 前端 widget）；AG-P3-02 自动化规则 + CR-032 裁决器；AG-P3-03 每日简报；AG-P3-04 每周复盘；AG-P3-05 事件触发引擎；AG-P3-06 三项 arq cron 起步切片。剩余：AG-P3-06 余项、AG-P3-07。
3. **AG-P5 已启动**（2026-12-18）：AG-P5-01 Skill 风险分级、AG-P5-02 行动提案模型已落地；下一步 AG-P5-03 审批 UI → AG-P5-04 低风险站内写入。
4. **AG-P5-08 FastAPI MCP Server**：第一批暴露学习画像/错题/复习队列三类只读 Skill，形成「社团平台（Web）+ 个人桌宠（桌面）+ CLI」多端共享一份数据的产品闭环。审批模型采用 **argsHash 账本 + CAP-033 授权修订链形状**（可撤销修订版本，取模型不取实现）；Skill 注册表吸收 v0.7.6 的**工具 Prompt 约束登记**（未登记调用时机/约束的工具不得进入生产可用清单）。
5. **持续原则**：上游以能力注册表（AVX-CAP-REG-001）区分规范成熟度与生产就绪度——每次修订评估时按其状态复核对照表（Specified/Ready 与 候选/远期），**只移植 Ready 或参数级模型，不移植 Specified 的未验证实现路径**。
6. **节奏约束**：AG 路线不与主线抢资源；许可证边界按 `docs/RootDoc-AgentEval.md` §4.1（`@aervox/core` Apache-2.0 / 主仓 AGPLv3，代码级搬运前 MUST 复核）。

---

## 6. 前端设计统一与 Rhine 遗留

### 6.1 设计统一治理

- **已完成**：U-0~U-5 治理波次（2026-10-13，`FrontDoc-05`）/ 原 `FrontDoc-Design-Unification-Plan` 路线图 Phase 0~1 所需的基础能力（`/design-demo` 五视图、令牌/原语/模板、`check:design` 门禁）。
- **可继续推进（原方案路线图 Phase 2~4，未单独立号跟踪）**：
  - Phase 2：高频入口迁移（`/tools`、`/community`、`/events`）按统一页面模板逐页替换装配层；
  - Phase 3：任务页与详情页统一返回路径、页面标题、状态区、提交操作区与四态（loading / empty / error / success）；
  - Phase 4：后台更高密度 Task 模板（不套沉浸式视觉）；稳定后的颜色/间距/状态/导航规则同步到 `CS-Mobile`（受 INFRA-01 冻结约束）。
- **待评审决策项（原方案 §6）**：

| # | 决策项 | 选项 |
| --- | --- | --- |
| 1 | Hub 页面 Hero 策略 | A. 全面取消自动折叠大型 Hero，改用紧凑 Context Bar / B. 保留 Hero 但默认折叠 |
| 2 | DNA 硬阴影卡范围 | A. 只保留给「可行动入口」和重点推荐 / B. 所有卡片保留硬阴影 |
| 3 | 首页 BootScreen 保留 | A. 继续保留 BootScreen / B. 仅首次访问/特定活动期间展示 / C. 完全移除 |
| 4 | 导航新增工作台入口 | A. 新增一级入口 / B. 保持现有结构 |

### 6.2 Rhine 终端作用域（`/lab`）遗留

- **已完成**：C1 `/lab` 路由 + 令牌作用域 + 终端开场；C2 档案柜索引；C2-2 资源站 `?view=archive` 双入口；C3 RollingNumber / 终端设置面板；B 3D 档案阵列（three.js）；W1 覆盖层 a11y 对齐上游（焦点陷阱）。
- **未完成**（来源：2026-10-14 会话记录，尚未写入正式文档）：
  - W2 Rhine 明暗切换（graphite 令牌入终端设置）；
  - W3 3D 深化（glass-reveal 解密 / 拆解查看器）；
  - W4 GLB 去 IP：当前 3D 使用上游 GLB 占位，**公开上线前 MUST 替换为原创资产**（IP 风险，详见 `FrontDoc-UID.md` §17）。
- **已知残余（不阻断）**：全站既有 `transition-colors` 未显式挂 `--ease-ark`（存量，另行治理）。

---

## 7. 技术债务与计划偿还

| 债务 | 位置 | 严重度 | 偿还计划 |
| --- | --- | --- | --- |
| `api-usage-stats` 工作台 widget 后端就绪，前端组件未注册到 `WIDGETS[]` | `CS-Web-Frontend/src/modules/workbench/widget-registry.ts` | P1 | 补齐组件并严格按「声明→配置→注册」三步登记 |
| 复用阈值 PR diff 覆盖率脚本未自动化（当前人工 CR） | `CS-Web-Frontend/scripts/check/` / 前端门禁 | P2 | 下一迭代写 `check-reuse-threshold.py`：PR diff 中同 JSX 结构 ≥2 即提醒 |
| `dev-docs` 路径穿越防护仅 BFF 本地实现，未对齐 `RootDoc-Sec` 统一安全层基线 | `CS-Web-Frontend/src/app/api/dev-docs/**/route.ts` | P2 | 下次重构加白名单 slug 正则 + 路径归一化判断 |
| 通知模块 Playwright E2E 专属测试缺失 | `CS-Web-Frontend/tools/tests/e2e/` | P1 | 补 Playwright E2E（组件单测已于 2026-12-18 补齐） |
| ContributionService / ApiUsageMiddleware 无专属单元测试 | `CS-Web-Backend/tools/tests/` | P1 | 补专属单测（原计划 2026-09 前，已逾期） |
| 工作台 / ApiUsage 专属测试文档标记 MISSING | `CS-Web-Backend/tools/docs/BackDoc-ModuleContracts.md` | — | 与现状对齐（对应模块测试补齐或新增） |
| `llm_configs` 与 `totp_encryption` 共用 AES-GCM 主密钥 | `CS-Web-Backend/app/core/totp_encryption.py` | P2 | 下一配置重构拆分为独立 `LLM_ENCRYPTION_KEY` |
| `api_call_logs.user_id` 当前恒为 NULL（ASGI 层不解 JWT） | `CS-Web-Backend/app/middleware/api_usage.py` | P2 | 融合点 2 后改为 RBAC 中间件注入 `user_id` |
| 文档规范重写 P3（Tutorial/How-to）+ P4（Reference/Explanation）进行中 | `docs/archive/RootDoc-DocHealth.md` / `docs/RootDoc-ADR.md` §5.1 | — | 按文档治理计划继续重写并通过 Docs-as-Code 门禁 |

---

## 8. 发布 / 运维 / 合规计划

| 项 | 计划内容 | 状态 / 触发条件 |
| --- | --- | --- |
| 外部监控 / 可观测性（1.0.0 门槛#5） | 集中式 APM / 外部告警链路（Prometheus `/metrics` 已具备，缺 Grafana / Alertmanager 等看板与告警） | 有意延后（风险接受）：当前用户 <200，不阻塞 1.0.0；规模化触发后随 P2-4 / EX-1 立项；运维可按 `BackDoc-SLO` 自行接入 |
| ICP 备案 | 按 `docs/RootDoc-ICP-Filing.md` 8 步操作流程完成备案申请并通过审核，备案号下发后在网站底部公示 | 网站上线前的合规待办（当前未记录办理状态） |
| CS-Mobile 冻结 | 骨架阶段无投入计划；CI 跳过与命名门禁空集容错为有意行为 | 已冻结（INFRA-01，2026-09-14）；解冻条件：真实移动端需求出现 |
| 下一次发版 | 1.0.3 已发布（2026-12-18）；`CHANGELOG [Unreleased]` 已累积待发变更：AG-P5-01 Skill 风险分级、AG-P5-02 行动提案模型、ER-50/51 FTS 白名单、ER-57 全局日志脱敏、W-3~W-8 模块测试、计划文档整合（本文件） | 待下次 `scripts/tag_and_release.sh <version>` 归并发版 |
| 多实例安全边界 | BFF 速率限制为进程内存，多实例下阈值 ×N；后端 Redis 限流为权威 | 横向扩容前 MUST 确认后端限流已覆盖 |

---

## 9. 用户反馈与开放 Issue

| 来源 | 编号 | 内容 | 状态 |
| --- | --- | --- | --- |
| GitHub 3yearsZhuang/CS-Web-Project | #2 | 其他用户界面错误：社区界面旁活跃用户点击其他用户后，用户介绍页面跳转错误 | OPEN（未处理） |
| GitHub 3yearsZhuang/CS-Web-Project | #1 | 工具栏番茄钟功能不完善：① 音乐暂停后仍继续播放，未随计时停止 ② 个人添加的音乐无法播放 ③ 雨声/篝火音效听感为沙沙声；建议音乐播放与时钟开始/暂停同步 | OPEN（未处理） |

---

## 10. 计划来源与整合记录

本文件于 2026-12-18 整合以下位置的全部计划性内容，原位置已删除/清空：

- `docs/项目待办v2.md`（整文件删除，未完成/进行中条目、目标与边界、总体架构目标、DoD 全部迁入本文件 §2~§3、§8）
- `docs/RootDoc-ADR.md` §5.2 未来演进方向（迁入 §4）
- `docs/RootDoc-AgentEval.md` §5 落地路径（迁入 §5）
- `CS-Web-Frontend/tools/docs/FrontDoc-Design-Unification-Plan.md` §4 实施路线、§6 待评审决策项、§7.2 下一步行动（迁入 §6.1）
- `docs/RootDoc-FEArch.md` §7.2 技术债务、`CS-Web-Frontend/tools/docs/FrontDoc-01-Arch.md` §7.2 技术债务、`CS-Web-Backend/tools/docs/BackDoc-01-Arch.md` §7.2 技术债务、`CS-Web-Backend/tools/docs/BackDoc-ModuleContracts.md` 专属测试缺口行（迁入 §6~§7）
- `CHANGELOG.md` 1.0.0 `Known Limitations`、`docs/RootDoc-ICP-Filing.md`、GitHub Open Issues（纳入 §8~§9）
- 历史执行结果型文档（`docs/archive/RootDoc-DocHealth.md` 等）已归档，不再承载待跟踪计划。

---

## 11. 文档治理计划（全仓文档整理，2026-12-18 启动）

**目标**：全仓文档可移植、单一归属、索引准确、门禁覆盖全部活跃文档；活跃文档与历史归档分离。**原则**：同一事实只在一处定义；计划只写本文件；历史只写 `CHANGELOG.md` 或 `artifacts/`；禁止 `file://` 与作者机器绝对路径；生成物/冻结物显式标注。

| 波次 | 内容 | 状态 |
| --- | --- | --- |
| P0 基线固化 | 扩展 `scripts/check/check_dead_links.py`：除根 `docs/` 与根级 md 外，同时扫描 `CS-Web-Backend/tools/docs`、`CS-Web-Frontend/tools/docs` 及子仓 README/AGENTS（冻结的 CS-Mobile 暂不纳入）；`file://` 绝对链接直接判错 | ✅ 2026-12-18 |
| P1 机械修复（本批） | ① 活跃文档 7 篇中的 64 处 `file:///Users/...` 全部改相对链接；② 修复前端 `FrontDoc-03-Conv` 2 处断链（指向已删除 `RootDoc-UIStandard.md` → `FrontDoc-UID.md`）与后端索引锚点；③ 后端文档索引/AGENTS 校正模块契约归属（`BackDoc-01-Arch Part B` → `BackDoc-ModuleContracts.md`）；④ 重建前端 `tools/docs/README.md` 索引（9 篇文档全量登记）；⑤ 根 `docs/README.md` 去除已删除文档名（`FrontDoc-i18n` / `capsule-tabs`）并补全前端文档清单 | ✅ 2026-12-18 |
| P1 剩余 | ✅ 2026-12-18 完成：27 篇活跃文档插入标准状态行（`状态/类型/Owner/校验日期`）；`api-reference.md` 标 `generated` + `api-reference.html` 加 GENERATED 注释；`RootDoc-ModuleMap` 标「派生事实自动同步」；新增 `scripts/check/check_docs_metadata.py`（状态行 + 归档 ARCHIVED 标记 + 孤儿文档检查）并接入 `make check-docs` / `make check`；`WritingGuide` §1.3 与 §6.4 同步规范。注：CS-Mobile 已冻结且无远端仓库，按冻结政策不修改其文档，也不纳入元数据门禁 |
| P2 去重归档 | ✅ 2026-12-18 完成：`RootDoc-DocsAsCode` 并入 `RootDoc-WritingGuide` §6 后删除；`FrontDoc-Design-Unification-Plan` 并入 `FrontDoc-05-DesignUnify` §8 后删除；`RootDoc-DocHealth` / `RootDoc-MigEval` → `docs/archive/`，`BackDoc-Refactor-CommunityService` → `CS-Web-Backend/tools/docs/archive/`（均加 ARCHIVED 页眉并更新引用）；`FrontDoc-04-Migration-Vue` 判定为历史提案 → `tools/docs/archive/`；补 `BackDoc-01-Arch`↔`BackDoc-ModuleContracts`、`RootDoc-FEArch`↔`FrontDoc-01-Arch` SSOT 边界声明 |
| P3 内容校准 | ✅ 2026-12-18 完成：19 篇活跃文档版本页眉校准至 1.0.3 基线并修正过时描述；修正契约计数（BackDoc-ModuleContracts 201 路由）；校准失效 make 命令（EngConv §4.2.1 入口表、Deploy、Onboarding、BackDoc-02-Sec、ModuleContracts、前后端 Conv）；`gen_doc_facts.py` 移除已归档 MigEval 目标；5 篇 >500 行文档加目录并验证锚点 0 警告；`WritingGuide` §6 增补 CHANGELOG 一行摘要规范并压缩 Unreleased 当前长条目（历史条目按只追加原则保留原文） |
| P4 门禁固化 | ✅ 2026-12-18 完成：根 CI 接入全仓死链 + metadata 校验 + 孤儿文档（未登记索引）+ 禁止 `file://`；`check_docs_metadata.py` 第 4 类扫描硬编码旧代号 / 版本 / 契约计数；三仓新增 PR 模板（文档影响勾选 + 验证清单）；新增 `scripts/doc/gen_doc_health_report.py` / `make docs-health-report` / `.github/workflows/docs-health.yml` 月度报告（首期 `artifacts/reports/docs-health-2026-12.md`） | ✅ 2026-12-18 |
| P5 长期运营 | 变更即文档（同 PR）；计划只写 `plan.md`；完成即移 `CHANGELOG`；废弃 = archived 页眉 + 移归档 + 更新索引；季度巡检（已建机制：三仓 PR 模板文档勾选 + 月度健康报告自动产出） | ♻️ 长期常态 |
| P6 精简收缩（2026-12-19） | ✅ 2026-12-19 完成：活跃文档 27→25（`FrontDoc-05` 归档、`FrontDoc-Workbench-ReviewPrompt` 移至 `CS-Web-Frontend/.github/prompts/workbench-review.md` 并改名为工作台代码审查模板）；27 篇页眉压缩为 1 行标准状态行、移除篇内 SSOT 声明与修订记录（模板归 `RootDoc-WritingGuide` §1.3）；根 `README` 454→144 行；`Onboarding` §9 改最小集+PR 模板链接；`RootDoc-FEArch` §5/§6 改指针；`BackDoc-Infra` 附录 A、`FrontDoc-Ops` 附录 B 移除；`CHANGELOG` 1.0.0 前版本拆至 `docs/archive/CHANGELOG-pre-1.0.md`；`.workbuddy/output` 移入 `.workbuddy/archive/`；`docs/README` 增补文档边界；CS-Mobile 按冻结政策未改，其 `MobileDoc-*` 与 `arch/` 暂不合并 | ✅ 2026-12-19 |
