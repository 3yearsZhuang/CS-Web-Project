# Changelog

> 全项目变更记录**唯一权威文件**（Keep a Changelog 格式，覆盖 `[Unreleased]` → `[0.9.1]`）。
> 格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，每条变动统一为「分类 + 一行精简 bullet」，原编号（ADR / ER / PRR / Phase / M / R / F / G / B / CodeGov / DocGov / AL）内联保留以便追溯。
> 规划类长文（工具页→工作台改造方案、功能模块可见性方案）已于 2026-08-18 归档处置（C-20）：落地结论见各版本 `Added`/`Changed`，未完成残余项见 `plan.md`（C-21 起为待办 SSOT）。
> 原拆分归档（0.9.1 / 0.9.5~0.9.7 / 0.9.8 / 0.9.9）与 `docs/项目演变历史.md` 已于 2026-08-17 全量并入本文件后删除（不保留 archive 副本）；全仓活文档引用历史统一以本文件为准。编号体系见文末速查表。

---

## [Unreleased]

> 进行中 / 下一波次变更累积区；发版时由 `scripts/tag_and_release.sh` 自动转为具体版本号 + 日期。已闭环项不在此滞留（见 `plan.md`）。

### Added

- **AG-P5-01 Skill 风险分级（2026-12-18）**：`auxilio_agent.ToolSpec` 强制声明 `risk`（`read / personal-write / shared-write / external-write / destructive`）与 `required_permission`，`__post_init__` 校验非法级别与非 read 必须声明权限；8 个已注册工具全部显式标注 `read`；`execute_tool` 入口拦截非只读 Skill（审批管线接入前返回 `tool requires approval`，handler 不执行）。新增 5 项单测（默认级别合法性 / 非法级别拒绝 / 非 read 缺权限拒绝 / 写级声明通过 / 入口拦截）。

- **ER-57 全局日志脱敏（2026-12-18）**：新增 `app/core/loguru_logger/redact.py` patcher——message 掩码 Bearer/JWT 与敏感 key-value，extra 及嵌套 dict/list 中敏感字段（password/token/secret/api_key/authorization/cookie/credential/totp 等）统一替换为 `***`；与时区 patcher 合并接入 `init_logging`，日志进 sink 前统一生效。新增 4 项单测（文本形态 / Bearer+JWT / 嵌套 extra / 全局 patcher 集成）。

- **AG-P5-02 行动提案模型（2026-12-18）**：新增 `agent_action_proposals` 全链路（迁移 `a5b6c7d8e9f0` 单 head）——保存 `skill` / `risk`（非 read 四级白名单）/ `input_payload` / `preview_diff` / `impact_scope` / `expires_at` / `idempotency_key`（按用户唯一）。服务层创建幂等（同键原样返回）、读路径惰性回收过期、审批只做状态流转（pending → approved/rejected，过期 → expired），**绝不调用任何 Skill handler / 不写业务表**（审批前无副作用）；所有权与不存在错误语义对齐既有 Agent 模块。API：`GET/POST /api/v1/agent-proposals`、`GET /{proposal_id}`、`PATCH /{proposal_id}/decision`。契约基线 198→201 路由 / 22→23 资源，同步前端快照并重生成 `backend-api.d.ts`。新增 6 项服务单测（内存假仓储：保存字段+幂等 / 校验 / 审批终态 / 过期回收 / 所有权 / 列表过滤）。前端审批 UI 随 AG-P5-03。

- **W-3~W-8 模块专属测试补齐（2026-12-18）**：前端 5 个测试文件 24 用例——W-3 工作台 widget 注册表契约（id 唯一、defaultSize∈sizeOptions、核心卡在册）、W-4 `/api/workbench/stats/api-usage` BFF 路由（默认 days=30 / 透传 / 401 清 Cookie / 认证回写 / 非 200 降级）、W-5 通知中心组件（空态 / 列表渲染 / 点击已读 / 筛选切换 / 全部已读 / 禁用态）、W-6 工作台 Schema 校验器（合法/非法字段 / 数据源白名单与模板注入 / list fields / 草稿构建）、W-7 学习助手 TrajectoryPanel（事件流预览 / 运行视图 / 失败文案 / 关闭）；后端 W-8 `test_community_service.py`（IP 匿名化确定性及缺密钥 fail-fast / @提及去重 / slug 归一化回退 / 作者摘要脱敏）。验证：前端全量 vitest 68 文件 428 passed、tsc 零错误、eslint 干净；后端相关 163 passed（含 24 skipped 集成）；文档事实检查 community 服务域缺测试告警消除。

### Fixed

- **ER-50/51 FTS 配置名白名单化（2026-12-18）**：`query_helpers.fts_condition` 不再把 `settings.FTS_CONFIG` 拼进 SQL 文本——改为 `FTS_CONFIG_ALLOWLIST` 查表（chinese/simple/english，非法值回退 simple）+ `cast(literal(config), REGCONFIG)` 绑定参数；同步集成测试 helper 改用 `fts_condition`。新增 3 项单测（参数化编译 / 非法配置回退与不拼接 / 白名单内容）。

### Changed

- **ER-52 核实关闭（2026-12-18）**：全前端仓已无 `nodemailer` 依赖与引用，待办关闭。

- **计划性内容整合为 `plan.md`（2026-12-18）**：根目录新增 `plan.md` 作为全项目计划唯一账本（状态/优先级约定、P1 近期波次、Agent 工作台专项目标/边界/架构目标/DoD 与 P2~P6 剩余计划、通用 P2/P3/低优先待办、架构演进方向、Agent × Aervox 落地路径、前端设计统一与 Rhine 遗留、技术债务偿还表、发布/运维/合规计划、开放 issue）。原位置已删除：`docs/项目待办v2.md` 整文件删除；`RootDoc-ADR.md` §5.2、`RootDoc-AgentEval.md` §5、`RootDoc-FEArch.md` §7.2、`FrontDoc-01-Arch.md` §7.2、`BackDoc-01-Arch.md` §7.2 及 `BackDoc-ModuleContracts.md` 测试缺口行、`FrontDoc-Design-Unification-Plan.md` §4/§6/§7.2（保留 §4 验收标准 / §5 结论）全部移除。全仓 13 个文件对旧待办文档的引用同步改为 `plan.md`（含 CHANGELOG/README/docs 地图/写作指南/工程规范/子仓 AGENTS 与文档/CI 注释/门禁脚本注释）。验证：`make check` 全绿（含文档死链与 doc-facts 门禁）。

- **全仓文档整理 P0/P1**：① 死链门禁升级——`scripts/check/check_dead_links.py` 默认同时扫描根 `docs/`、根级 md、`CS-Web-Backend/tools/docs`、`CS-Web-Frontend/tools/docs` 及子仓 README/AGENTS（冻结 CS-Mobile 暂不纳入），`file://` 绝对路径链接直接判错；② 活跃文档 7 篇共 64 处 `file:///Users/...` 全部改写为相对链接（Deploy / WritingGuide / FEArch / Onboarding / ICP-Filing / BackDoc-01-Arch / FrontDoc-01-Arch）；③ 修复 `FrontDoc-03-Conv` 2 处断链（已删除的 `RootDoc-UIStandard.md` → `FrontDoc-UID.md`）与后端索引锚点；④ 校正后端文档索引与 `AGENTS.md` 的模块契约归属（`BackDoc-01-Arch Part B` 已不存在，统一指向 `BackDoc-ModuleContracts.md`）；⑤ 重建前端 `tools/docs/README.md` 索引（9 篇文档全量登记，修正关联与命名约束）；⑥ 根 `docs/README.md` 同步后端/前端文档清单，移除 `FrontDoc-i18n` / `capsule-tabs` 等已删除文档名；⑦ `plan.md` 新增 §11 文档治理计划（P0~P5 波次与进度）。验证：`make check` 全绿（新门禁扫描 0 断链、0 `file://`；仅余 4 条非阻断锚点警告待后续波次处理）。
- **全仓文档整理 P2 去重归档（2026-12-18）**：① `RootDoc-DocsAsCode` 全文并入 `RootDoc-WritingGuide` §6（Docs-as-Code 工程标准）后删除原文件，引用改指 `WritingGuide §6`；② `FrontDoc-Design-Unification-Plan` 全文并入 `FrontDoc-05-DesignUnify` §8 后删除，前端文档索引移除该条；③ 历史文档归档并加 `ARCHIVED` 页眉：`docs/RootDoc-DocHealth.md` / `docs/RootDoc-MigEval.md` → `docs/archive/`，`CS-Web-Backend/tools/docs/BackDoc-Refactor-CommunityService.md` → `tools/docs/archive/`，`FrontDoc-04-Migration-Vue.md` 判定为历史迁移提案 → `tools/docs/archive/`，全部入站引用与文内相对链接同步更新；④ 补 SSOT 边界声明：`BackDoc-01-Arch`↔`BackDoc-ModuleContracts`、`FrontDoc-01-Arch`↔`RootDoc-FEArch`/`FrontDoc-UID`；⑤ `plan.md` §11 P2 标记完成。验证：全仓死链门禁 0 错误 0 警告、`make check` 全绿。

## [1.0.3] - 2026-12-18

> 进行中 / 下一波次变更累积区；发版时由 `scripts/tag_and_release.sh` 自动转为具体版本号 + 日期。已闭环项不在此滞留（见 `plan.md`）。

### Added

- **审计回归收口 A01–A10（2026-11-05）**：将 2026-09-18 审计中仍存活的 P1 问题按「先合主干 → 运维 → 安全 → 结构」顺序修复，每项均带可复现验证。① **子仓合主干**——CS-Web-Backend `refactor/c18-repo-split`（40 commits）、CS-Web-Frontend `feat/rhine-upstream-align`（49 commits）均为本地未推送分支且 CI 仅在 main/master 触发，等于治理工作全部跑在无门禁分支上；两端均为纯快进，已合入主干。② **修复 C-16/C-17 重构的 7 项测试回归**——admin 域与 token 套件拆分后单测仍按旧归属打桩（`AuthService.refresh_repo` / `UserService.list_users_admin`），重构分支从未跑 CI 故长期未暴露；改为打桩 `TokenService` 与新增 `UserAdminService` 夹具。③ **A08 备份恢复**——`--format=custom` 归档长期用 `psql` 直灌（必失败）、`--restore` 被当目录 `mkdir`（exit 64）、`REPO_ROOT` 少一级致 `.env` 读不到；并修复本次实操暴露的高危项：`set -a; source .env` 无条件覆盖调用方 `DATABASE_NAME`，使「恢复到演练库」静默变「洗生产库」，新增库名安全闸（须 `*_tmp/_probe/_test/_drill`，覆盖生产须显式 `RESTORE_ALLOW_OVERWRITE_PROD=1`）与 `--single-transaction`；补齐 pg_restore 后自增序列对齐（此前文档声称已做但从未实现）。④ **A09 更新脚本**——`echo "${changed[@]}"` 压成单行致循环空转误报「无变更」、`migrate` 不在任何构建列表、健康失败仅 warn 仍打印完成；⑤ **A10 健康巡检**——空容器列表/`docker ps` 失败/缺常驻服务均被判 PASS，`{{.State}}` 却按 `Up` 匹配。⑥ **A01 演示模式**——生产环境禁自动降级（此前后端不可达会让登录返回演示用户并写演示 token 进认证 Cookie、`POST /join` 返回 mock 201），封堵两处绕过总闸的直连 mock 兜底。⑦ **A03 权限越权**——`/workbench/stats/api-usage` 只挂 `require_admin_2fa()`，而该依赖对非管理员 fail-open，任何活跃用户可读全站统计（改为 `require_permission('admin','console_read')` + 2FA 双依赖，新增专用权限仅 admin 持有）；公开资源列表/详情不固定审核态，匿名可读 pending（改为列表固定 approved、详情按「已审核/本人/管理员」三态收敛）。⑧ **A06 认证写回**——`errJson` 只清 Cookie 不写回轮换后的 authPair，401→刷新成功→业务错误（403/409/422）后浏览器仍持旧 refresh，超宽限触发会话家族撤销（实测 110 个路由有此风险；`applyAuth` 统一落地）。⑨ **BFF 工厂化**——新增 `routeHandler`（非 2xx 前置短路为统一错误响应，杜绝「后端 500 渲染成 200 空列表」）+ `check-bff-handler` 冻结增量门禁（基线 156 个待迁移，新增手抄即失败），迁移 `announcements` 为样板。⑩ **契约类型化**——`bff-route.ts` 提供 `OperationName`/`BackendResponse`/`ResponseOf`，新增 `bff-route.types.ts` 编译期哨兵（contract 变更先于业务代码报错）。验证：后端 414 passed / mypy 266 文件零错误 / black+flake8 干净；前端 62 文件 404 passed / ts-check / eslint / `make check` 全绿；A08 恢复演练在独立库完成（65 表、行数、head 与源库一致，默认库 `domefff` 全程未写入）。

- **文档与门禁事实层收口（2026-11-05）**：修复「门禁全绿但事实已漂移」的三处系统性缺陷。① **契约快照同步**——前端 `openapi.baseline.json` 由 191 paths/1.0.1 同步至根基线 198 paths/1.0.2，并 `pnpm gen:api-types` 重生成 `backend-api.d.ts`（+712 行，首次纳入 7 个 `agent-*` 端点类型，此前 Agent 域长期处于类型裸奔）；根 CI 的「快照逐字节一致」门禁恢复可通过。② **`gen_doc_facts.py` 重写 head 解析**——旧实现依赖迁移 docstring 的 `Revision ID:`，漏读 9 个仅写属性的迁移，报 head=`f7a8b9c0d1e2`（真实 `f4a5b6c7d8e9`），且多 head 时「取字典序最大」把分叉静默吞掉；改为按 Python 模块属性建图（docstring 仅兜底）、merge 节点保留全部父、解析失败与多 head 一律 fail-closed；`--dry-run` 由「只打印」升级为真正的漂移门禁（head / 契约规模），并接入根 CI。③ **模块命名门禁支持域合并**——`DOMAIN_ALIASES` 允许同一业务域的多个契约资源收敛为一个模块（当前唯一映射 `agent` 吸收 `agent-briefing`/`agent-inbox`/`agent-rules`/`agent-weekly-review`），映射值必须真实存在于契约，Python 下划线名与 URL 连字符名视为等价。配套：`RootDoc-ModuleMap.md` 补 `search` 与 4 个 `agent-*` 行、契约规模改由脚本派生（198 路由 / 22 资源）、`RootDoc-MigEval.md` 迁移链表补齐至真实 HEAD、README 与 Onboarding/Deploy 去掉手写版本号与子仓库指针。验证：`make check` 全绿（此前 `check-module-naming` 与 `check-doc-facts` 均红）、ts-check 0 错 / eslint 0 错 / vitest 60 文件 385 passed / mypy 266 文件零错误。

- **AG-P3-02 自动化规则模型 + CR-032 防打扰裁决器（2026-10-05）**：`agent_automation_rules` 全链路（迁移 `d2e3f4a5b6c7` 单 head）——依 RootDoc-AgentEval 1.0.2 的上游输入（AVX-HAR-001 v0.7.6 / CR-032 已落地裁决器）移植。规则含 trigger_type 白名单（review_due/exam_finished/goal_stalled/community_match/resource_new，对齐 AG-P3-05 触发器清单）、condition/action JSONB、**裁决器三参数**（静音时段 HH:MM 支持跨午夜 / 冷却分钟 / 每小时频次水位）、enabled 默认 False（「默认不开启高频通知」）。`arbitrate()` 裁决链：启停 → 静音时段 → 冷却 → 频次水位；频次统计复用收件箱建议幂等键前缀 `rule:{id}:`（与 AG-P3-01 联动，零额外表）；`mark_fired()` 供 AG-P3-05 触发器放行后回写。API：`GET/POST /agent-rules`、`PATCH /{id}`、`PATCH /{id}/enabled`、`DELETE /{id}`（所有权校验）。用户级一键熔断随 AG-P3-07 投递策略设计。集成测试 3 用例（CRUD/所有权/校验 + 裁决器三参数全矩阵 + 纯函数边界）。验证：全量 pytest / mypy 240 文件零错误 / black / flake8 / 契约基线重生成 contract-check OK（193→197 路由）。

- **AG-P3-02 前端切片：自动化规则管理页（2026-10-05）**：`/tools/agent-rules`（工具区标准布局）+ `src/modules/agent/ui/rules-panel.tsx`——规则列表 / 逐条启停 / 新建编辑表单（触发类型下拉、静音时段、冷却分钟、每小时水位）/ 删除；BFF 三文件（GET/POST 列表与创建、PATCH/DELETE 详情、PATCH enabled），入参 camel→snake 白名单映射（后端 schema extra=forbid 禁透传未知键）；`useAgentRules` hook；收件箱 widget footer 增「管理规则」入口。i18n 三处同步 agentRules* 21 键。测试：BFF 契约 5 用例 + 面板 5 用例。验证：ts-check 零错误 / eslint 全绿 / vitest 55 文件 374 passed；diff-coverage 79.89% → 补失败路径用例后达标。

- **AG-P3-03 前端切片：每日学习简报 widget（2026-10-05）**：工作台新增 `agent-briefing` widget（1x2）——五节计数卡（到期复习/专注分钟/进行中任务/社区新帖/待处理建议）；后端 `status=failed` 时静默降级为提示（验收：生成失败不影响工作台）；BFF `GET /api/agent-briefing`（date 透传）；i18n 三处同步 agentBriefing* 10 键。测试：BFF 契约 2 用例 + widget 3 用例。验证：ts-check 零错误 / eslint 全绿 / vitest 57 文件 375 passed。

- **AG-P3-05 事件触发引擎（2026-10-05）**：AG-P3-01/02/06 三块基建正式接通——`AgentTriggerService` 跨用户扫描启用规则（单条失败不阻断），逐条经 CR-032 裁决器放行后采集素材信号，生成收件箱建议（幂等键 `rule:{id}:{yyyymmdd}` + 冷却双重防线，不会反复生成同一建议），`mark_fired` 回写冷却。素材采集器 v1：review_due（到期错题数）/ resource_new（24h 内 approved 资源，condition.techTag 过滤 + 排除本人）/ goal_stalled（active 目标 + N 天无专注）；exam_finished / community_match 随域事件接入（引擎优雅跳过）。触发类型→建议类型映射（resource_new→resource_recommend 等）+ 默认标题模板（action_payload.title 可覆盖）。cron `agent_trigger_cron`（每 30 分钟，AGENT_SWEEPS_ENABLED 总开关）。测试：resource_new 全链路（生成/映射/payload/去重/冷却）+ goal_stalled + 停用与无信号 + 开关短路 5 用例。验证：全量 pytest / mypy 246 文件零错误 / black / flake8。

- **AG-P3-04 前后端全链路：每周复盘（2026-10-05）**：复用简报素材管线聚合到周窗口（配置时区周一为起点）。后端 `agent_weekly_reviews`（迁移 `f4a5b6c7d8e9` 单 head，(user_id, week_start) 唯一去重）——六节素材：专注分钟 / 新增错题 / approved 认领（completed_at 窗口）/ 社区新帖 / 计划达成（LearningPlanItem 按 status 计数）/ 下周建议（规则派生，数字可追溯）；单节失败 null + failed 静默降级。API `GET /agent-weekly-review?weekStart=`。前端工作台 `agent-weekly` widget（2x2）：五节计数卡 + 计划达成 + 下周建议列表 + 失败降级 + 重试。测试：后端 2 用例 + 前端 BFF 契约 2 用例与 widget 3 用例。验证：mypy 251 文件零错误 / vitest 59 文件 380 passed / 契约 198→199 路由 contract-check OK。

- **AG-P3-01 建议收件箱前端切片（2026-10-05）**：工作台新增 `agent-inbox` widget（后端切片 #34 已合并）——BFF `GET /api/agent-inbox`（分页/过滤透传、裸数组→{items}）+ `PATCH /api/agent-inbox/[id]/status`（camel→snake body 映射，非法 action 400）；`src/modules/agent/` 模块（AgentInboxItem 类型 + useAgentInbox hook：pending 加载/accept/dismiss/snooze 30 分钟，处理后本地移除）；widget 展示类型徽标/标题/理由/预计耗时 + 空态/错误重试。i18n 三处同步（agentInbox* 11 键 + inboxType* 5 键）。附带修复：workbench-card 的 DnaCard 改深路径导入（barrel 拖 server-only monitoring 链）。测试：BFF 契约 5 用例 + widget 4 用例（next-intl 稳定引用覆写 + 按 URL 分发打桩）。验证：ts-check 零错误 / eslint 全绿 / vitest 53 文件 358 passed。

- **AG-P3-06 起步切片：arq 定时 sweep（2026-10-05）**：复用既有 maintenance_cron 模式（Redis 锁集群单点 + 薄包装层）交付两个 sweep——① `agent_inbox_sweep_cron`（每 15 分钟）：AG-P3-01 收件箱定时回收（snoozed 到期回 pending、pending 过期转 expired），读路径惰性回收之外的兜底；② `event_auto_archive_cron`（每日 00:10）：过期活动归档，兑现上游读路径移除 auto_archive 时「供定时任务调用」的 docstring 约定。配置 `AGENT_SWEEPS_ENABLED` 总开关（.env.example 同步）。集成测试 3 用例（状态迁移全矩阵/开关短路/事件归档）。验证：全量 pytest / mypy 235 文件零错误 / black / flake8；既有 cron 注册清单测试同步扩展。

## [1.0.2] - 2026-10-05

> 进行中 / 下一波次变更累积区；发版时由 `scripts/tag_and_release.sh` 自动转为具体版本号 + 日期。已闭环项不在此滞留（见 `plan.md`）。

### Added

- **AG-P3-01 建议收件箱后端切片（2026-10-03）**：`agent_inbox_items` 全链路（迁移 `c1d2e3f4a5b6` 单 head）——按 `RootDoc-AgentEval.md` §2 对照表移植 Aervox-harness 模式（幂等键/来源绑定/过期/状态机），消费方改为用户本人。`(user_id, idempotency_key)` 唯一约束承接 AG-P3-05 去重键；type/source 白名单（`INBOX_ITEM_TYPES`/`INBOX_SOURCES`）；`create_suggestion` 幂等产生（AG-P3-05 触发器 / AG-P3-06 arq 调度的落点）；`list_inbox` 读路径惰性回收（snooze 到期回 pending、pending 过期转 expired）；`update_status` 状态机（accept/dismiss/snooze + 所有权校验 + 终态不可再处理）。API：`GET /api/v1/agent-inbox`（分页/status/type 过滤）、`PATCH /api/v1/agent-inbox/{id}/status`。集成测试 2 用例（幂等与校验/惰性回收与状态机所有权，fff_test 真实库迁移至新 head）。验证：全量 pytest / mypy 234 文件零错误 / black / flake8 / 契约基线重生成 contract-check OK（191→193 路由）。状态：后端切片完成，前端 BFF 与工作台展示待接（`plan.md` AG-P3-01 进行中）。

- **W-2 每日 token 预算拦截专项测试收口（2026-10-03）**：拦截逻辑核实已接线于 `auxilio_agent.run_chat`（`LLM_DAILY_BUDGET` 单位千 tokens/日，默认 200；0=不限制；超限于模型调用前停止并产出上限文案），此前零测试、待办标注「待确认」。新增 `tools/tests/features/modules/test_auxilio_budget.py`：超预算绝不发起 `stream_chat` + 预算关闭放行两用例。**W-1 同步核实已完成**：`.env.example` 已含 `LLM_*` 全套模板，两项待办关闭。

- **Agent 路线 × Aervox-harness 结合评估落地（2026-09-14）**：新增根级 L0 文档 `docs/RootDoc-AgentEval.md`（Diátaxis E，评估结论 SSOT）——评估同作者姊妹项目 Aervox-harness（思隅，TS/Electron 桌宠 Agent，AVX-HAR-001 规范 v0.7）与本项目 AG 路线的结合方式。核心结论：**AG-P3/P5 多数规划项（建议收件箱、自动化裁决器、审批 argsHash 账本、Skills 渐进披露、记忆图检索）在 Aervox 已有现成实现与规范**，结合方式定为「规范/模式移植 + MCP 互联」，禁止深度合并（SQLite 单用户禁 tenantId / PG 多租户、Vue/Next.js、AGPL 四层冲突）。配套登记：`docs/README.md` 文档地图索引；`RootDoc-ADR.md` §5.2 演进方向新增「Agent 路线与 Aervox-harness 协同」指针；`plan.md` AG 专项新增设计输入声明（AG-P3/P5 设计 MUST 以映射表为输入）+ 新条目 **AG-P5-08 FastAPI MCP Server**（第一批暴露学习画像/错题/复习队列三类只读 Skill，Aervox 桌宠零改码接入）。许可证边界：Aervox 代码 AGPL-3.0 / 文档 CC BY-NC-SA，代码级搬运前须复核传染义务；成熟度缺口（沙箱未落地/单协议/无生产数据）已列入评估 §4。

- **文档整合·前端 UI 收口历史归档（2026-08-20，P1）**：原 `FrontDoc-UIButton.md` 的按钮/控件统一审计与 Batch 迁移史归档至此，文档已删除；统一用法（8 变体、选型矩阵、禁止项、输入框/徽章/Tab/分页/Modal/z-index、质量门禁）现为 `FrontDoc-UID.md` §5.2 + §16 唯一权威。历史回溯：**2026-08-17 全站 UI 收口完成**——散落描边小按钮清零（39 文件）；`<Button>` 扩展 `outline-danger`/`ghost`/`xs`/`active` + `primary-outline`/`amber`/`filled` 变体；Pagination 扩展 `window/ellipsis/all`；`INPUT_CLASS`、`<Badge>`、`.tab-chip`/`.tab-underline`、`ModalShell`、z-index CSS 变量化；`btn-danger-sm` 尺寸契约修复（实色变体 `border:1px solid transparent` 盒模型对齐）。

- **重复实现治理·波次 D（P3 清理收尾，2026-08-20）**：D1 删除全站搜索聚合后的 18 行孤儿 i18n 词条（community/communityAdmin/events/admin userList 的 searchPlaceholder 系列，common ns 保留）；D2 后端清理——`refresh_token_repo._now()` 冗余别名删除直引 `now_utc`（B16）、3 处手写 `isoformat() if x else None`（auxilio/contribution/audit）收敛到 `core/timezone.iso_or_none`（B17）。验证：ts-check 10 基线零新增、vitest 233/233、app.main import OK、契约零漂移。**至此四波次（A/B/C/D）全部闭环，治理计划完成。**

- **重复实现治理·波次 C（P2 样板收敛，2026-08-20）**：C1 前端——#12 joinStatusMeta 收敛双套状态映射、#14 日期统一 formatDate、#23 events not-found 用 BackLink、#20 5 处手写 Spinner→Spinner 原语、#21 exam 骨架屏→Skeleton 原语、#27 成功提示条样板→新 `useTransientMessage`、#28 topics-manager 排序条→InlineTabs、#24/#25 15 处手写空态+6 处错误态→EmptyState（新增 `tone="error"` 变体）、#16 3 个 use-*-manager 收敛到新 `useAdminCollection` 工厂、#19 admin-feature-visibility-panel 手写弹窗→ModalShell。C2 后端——B10/B11 community /follows 与 admin /topics /reports 分页对齐 PaginationParams+PaginatedResponse（契约刷新 181 路由）、B12 `get_user_with_roles` 跨 repo 收敛（user_repo 深度参数 + rbac_repo 委托）。验证：ts-check 10 基线零新增、vitest 233/233、app.main import OK、契约零漂移。保留/暂缓记录：#15 公告双套面板合并（入口迁移评估）、#17 use-community-feed（外部并发中）、#18 about Promise.all 并行形态、#22 TechTagSelector 折叠 vs 平铺、#26 主题卡片（FeedItem/CommunityPost 数据形态 + 外部并发）、#13 已收敛、B13 不同表同构、B14/B15 低收益机械替换留后续。

- **重复实现治理·波次 B2（后端复制收敛，2026-08-20）**：B3 `_to_event_out`（events/admin_events 逐字重复）→ `schemas/event.event_to_out`；B4 管理员出参 → `user_service.to_admin_out`；B5 配置时区当日零点（workbench/auxilio_tool_repo 相同实现）→ `core/timezone.local_day_start_utc`；B6 FTS 构造三处（community 路由 / community_repo / search_service）→ `core/query_helpers.fts_condition`；B7 JSONB 标签过滤五处（community / event_repo / tools_repo×2 / community_repo）→ `core/query_helpers.jsonb_contains`；B8 search_service 过滤段与 5 处 item 构造 → `_match_text` / `_item`；B9 批量补作者（community_post / community_comment 同骨架）→ `community_utils.load_users_by_ids`。验证：app.main import OK、契约零漂移、JSONB helper DB 实测 OK（FTS 本地缺 chinese 全文检索配置为环境限制，CI/生产有迁移）。
- **重复实现治理·波次 B1（前端类型收敛，2026-08-20）**：11 组重复类型统一 import——Announcement 组（use-announcements / admin-announcements-panel / community use-announcements-manager 统一 `modules/announcements/types`，announcement-banner 纯 UI 壳按公共层零业务依赖原则保留本地类型）、JoinApplication 组（admin-join-panel / join-tab / about 统一 `modules/join/types`，AppStatus→JoinApplicationStatus）、tools 组（use-resources ResourceItem→ResourceWithAuthor、exam 页 ExamItem→Exam、**exam-countdown 校准 endedAt→endTime 修复数据源读取 bug**）、TargetType 语义冲突（report-button / community-actions 改用既有 `LikeTargetType`）、TopicStatus→PostStatus 子集。暂缓记录：tool-types 的 Exam/Task/TaskClaim（snake_case 数据源待确认）、YearGroup（EventItem 双源待统一）。验证：ts-check 10 基线零新增、vitest 233/233。
- **重复实现治理·波次 A（P0 行为不一致，2026-08-20）**：① **资源搜索统一**——`AuxilioToolRepository.search_resources` 升级为标题/描述双 ilike（保留通配符转义、浏览量倒序），全站搜索 `search_service._search_resources` 改透传该 repo 方法（删除 100 条内存过滤），学习助手工具与全站搜索对同一关键词结果一致、不再受 100 条上限；② **默认模型统一**——workbench LlmConfigIn / workbench_service / auxilio_agent / llm_config 4 处 `"gpt-4o-mini"` 硬编码 fallback 全部改为 `settings.LLM_MODEL`（权威配置，改配置全量生效）。验证：两入口结果一致性断言 PASS、LLM_MODEL 环境变量生效断言 PASS、契约零漂移、回归无新增失败（既有 test_resource_flow/test_auxilio 测试桩问题 `db.execute(Select,0,20)` 为 B2 时代遗留，子仓 CI 覆盖）。文档 `BackDoc-01-Arch.md` §六 Skills 同步。

- **学习助手 Agent 预设（融合点 3，吸收 DSH「Agent 预设」）**：`auxilio_agent.py` 新增 `AgentPreset` 声明式注册表（`AGENT_PRESETS`：`general` 通用答疑全量工具 / `exam_sprint` 考试冲刺（3 工具 + temperature 0.3）/ `resource_finder` 资源检索（2 工具 + temperature 0.5））——每预设 = 系统提示词模板（`PRESET_TEMPLATES`，占位符经 `build_system_prompt` 填充、用户字段仍走 ER-19 包裹）+ 工具子集 + 模型参数。`run_chat(preset_id=...)` 显式指定，缺省按用户首条消息关键词启发式匹配（`match_preset`，考试/资源/通用，有序优先），无效 id 视同未指定。`llm_client.stream_chat` 新增可选 `temperature` 透传（OpenAI/Anthropic 双协议，None 不传保持默认）。验证：注册表完整性 / 启发式匹配 / 显式优先 / 模板渲染 / run_chat 工具子集 + temperature 透传全部断言通过；ER-18 回归 1 passed。**前端与 API 契约零改动**（预设解析在服务层）。文档 `BackDoc-01-Arch.md` §六「Agent 预设」+ `BackDoc-03-Conv.md` §14.2 同步。
- **学习助手联网搜索 + 全量 Agent 页（融合点 4 + 前端能力拆分）**：① 后端新增 `web_search` 联网搜索工具（DuckDuckGo 免费接口、无需 API key，`WEB_SEARCH_ENABLED` 可配置关闭，结果经 ER-19 包裹标记不可信）+ `web_research` 预设（联网研究：web_search / search_resources / analyze_learning_profile，temperature 0.4），`general` 预设自动纳入全量工具（现 8 个）；② 契约变更：`POST /api/v1/auxilio/chat` 请求体新增可选 `preset_id`，新增 `GET /api/v1/auxilio/conversations/{id}/events`（Trajectory 回放，融合点 2 消费端）——`contract-baseline` 刷新（179 → 180 路由）零漂移 + 前端 `backend-api.d.ts` 同步；③ 前端：`assistant-chat` 迁移至 `modules/auxilio/ui/` 并支持 `mode`——工作台小组件用 **lite 纯轻聊**（仅提问+回复，无会话列表/无工具卡/无历史加载），llm-widget 同步接入；④ 新建全量 Agent 页 `/tools/auxilio`（`modules/auxilio/ui/agent-page.tsx`：full 对话 + Agent 预设切换器 + Trajectory 回放面板（逐条播放高亮）+ 用量统计），`/tools` 工具区新增「学习助手 Agent」入口；⑤ BFF 新增 `conversations/[id]/events` 透传路由。验证：契约零漂移、ts-check 10 基线零新增、vitest 全绿、本地端到端（preset_id 对话 / events 回放 / 全量页渲染 / /tools 入口）通过。文档 `BackDoc-01-Arch.md` §六同步。
- **用户级功能开关（LLM 设置面板）**：`llm_configs` 新增 `web_search_enabled` / `trajectory_enabled` 两列（Alembic `e5f6a7b8c9d0`，默认 True 兼容旧行为）——前端「用量与设置」面板新增「启用联网搜索」「记录对话轨迹（Trajectory）」两个复选框（用户级持久化）；`web_search` 工具在全局 `WEB_SEARCH_ENABLED` 与用户开关同时为真时才可用；`/auxilio/chat` 在用户关闭轨迹记录时不再写 `chat_events`。BFF `/api/workbench/llm-config` 透传新字段（camelCase ↔ snake_case 转换）。验证：契约零漂移（180 路由）、ts-check 10 基线零新增、vitest 234/234、本地端到端（开关保存/回读、关闭后 chat_events=0 且 web_search 返回「已在设置中关闭」，重新开启恢复）通过。文档 `BackDoc-01-Arch.md` §9.2 / 迁移 head 同步。
- **「用量与设置」独立详情页 + 全量页规范布局**：用量/设置从内嵌面板收敛为独立页 `/tools/auxilio/settings`（LlmUsageStats 完整视图 + 返回链接）；「用量与设置」按钮仅存在于全量页 `/tools/auxilio`（跳转设置页），工作台小组件为纯轻聊、无用量入口；**全量页与设置页重构为工具区页面规范布局**（折叠 Hero CollapsingHero + pixel-page + section 导航，参照 /tools/exam），修复顶栏控件错位；删除并入 page.tsx 的 `agent-page.tsx`。i18n 补 agentEn/agentChatSection/agentBackTools/settingsBack。ts-check auxilio 相关零错误、页面渲染（pixel-page + section）验证通过。
- **统一返回按钮为公共组件 BackLink + 全二级页补全返回**：新增 `components/layout/back-link.tsx`（meta-mono 样式，以 /tools/auxilio/settings 设计为准；`arrow` 开关防词条自带箭头重复），经 `@/components` 导出；替换 7 处既有 sidebarBottom 返回（exam / task / resource / events/[id] / auxilio / auxilio/settings）+ 社区详情 TopicHero + 考试答题页内返回；**补全缺失返回的二级页**：tools/dev-center、community/new、community/drafts、community/series/[id]、community/tags/[tag]、users/[id]（均为 Hero sidebarBottom）。i18n：tools.ts 清理 agentBackTools/settingsBack 的 `←` 前缀、community.ts communityNew 补 backToAll、user.ts userPublic 补 backToCommunity（zh+en+类型）。验证：ts-check 10 基线零新增、页面渲染抽查（dev-center / community/new / drafts 返回链接）通过。
- **全站搜索聚合到顶栏（2026-08-20）**：① 后端新增 `GET /api/v1/search?q=&scope=&limit=` 聚合端点（`app/api/v1/search.py` + `services/search_service.py`）——scope 支持 `all|events|community|tools|announcements|users`，events/community posts 透传既有 `search` 参数、users 复用 `search_vector` 全文检索、announcements/resources 数据量小走服务内 Python 过滤，统一输出 `SearchResultItem`（type/id/title/subtitle/url）；② BFF `src/app/api/search/route.ts` 薄转发；③ 顶栏 `GlobalSearch`（`modules/search/` 域，按三端模块命名规范落位）——路由感知范围（hero `/` 全站、`/events`/`/community`/`/tools`/`/users` 单模块）、防抖 300ms 即时下拉分组结果、scope 徽标、键盘导航，navbar 桌面右侧 + 移动抽屉顶部；④ 下拉底部「查看全部结果 →」跳 `/search` 完整结果页（`app/search/page.tsx` + `modules/search/ui/search-results.tsx`，每类 10 条）；⑤ **取消各模块单独搜索（全部移除）**：/events `EventFilterBar` 去搜索框（仅留状态筛选）、/community 搜索条及 `use-community-feed` 搜索逻辑（URL `q` 参数/handleSearchSubmit/Clear/`searchInputRef`）移除、管理面板（topics-manager/users-manager/admin-users-panel/user-list-view/use-user-list/use-admin-users）搜索全移除，`community-search` 可见性组件不再渲染（registry 配置保留）。i18n nav 命名空间新增搜索文案（zh/en）。验证：契约零漂移（181 路由）、ts-check 10 基线零新增、vitest 233/233、next build 通过。

- **文档即代码（Docs-as-Code）工程标准（2026-08-24）**：新增根级 L0 文档 `docs/RootDoc-DocsAsCode.md`（Diátaxis R 型 Reference），作为文档工程治理唯一权威——核心原则（文档=代码 / SSOT / 生成优先 / 可自动检查 / 度量驱动 / 结构一致）、7 阶段文档生命周期、Definition of Done、工具链与 CI 门禁全景映射、生成 vs 手写只读红线、质量度量口径。配套登记：README.md 根级文档索引 + RootDoc-WritingGuide.md §1.2 分类映射表同步。

### Added

- **i18n·BFF 硬编码中文冻结门禁（2026-09-14）**：新增前端检查脚本 `tools/scripts/check/check-bff-copy.mjs` + 存量基线 `bff-copy-baseline.json`（153 个 BFF 文件 / **180 行**真实存量，注释行已剥离；修正前口径 362 行系 JSDoc 续行误报）。门禁只拦增量：基线外新增含中文代码行即 CI 红；存量消除后 `--update` 收缩基线。接线：前端 `check:bff-copy` + 根 `make check`（新增 `check-i18n-copy` 目标，顺带补齐 `.PHONY` 漏登记的 `gen-doc-facts`/`check-docs-links`/`gen-api-docs`）。本次自查新入基线 1 行（`points/route.ts` 的 `normalizeError` 兜底文案，与既有错误文案模式一致，迁移归 P1-8b 批次）。

### Changed

- **C-16/C-17/C-18 查询层与服务层治理专题（2026-10-14，分支 `refactor/c18-repo-split`，11 提交）**：后端仓库结构与服务分层重构，零 API/契约变更（contract-check 无漂移风险），全仓 mypy 266 文件零错误、pytest 508 测试收集通过。① **C-18 repo 巨型文件拆分**：`community_repo.py`(712行) → `repositories/community/` 子包 7 模块；`tools_repo.py`(635行) → `repositories/tools/` 子包 5 模块（`_preset_enabled` 私有 helper 随 ComponentRegistryRepository）；过渡期 shim 兼容后已删，15 处调用方 import 直指子包。② **C-16 service 直查下沉 repo**：`user_service` 直查 11 处 → 0（级联删除 3 处裸 `text("DELETE")` 改各 repo `delete_by_user`、`_set_user_role` 走 `rbac_repo.get_role_by_name`、`list_users_admin` 分页 → `user_repo.list_admin_paginated`、`_active_admin_count`+公开主页 4 处统计 → `user_repo.count_active_admins`/`get_public_stats`）；`auxilio_service` 17 → 12（学习画像答题历史/错题计数/多 tag 推荐 → `AuxilioToolRepository` 三新方法，Exam 存在性校验 → `ExamRepository`）。③ **C-17 上帝服务拆分**：`user_service`(753行) 三分为 UserService(210，自我 CRUD) / ProfileService(184，资料头像公开主页) / UserAdminService(426，管理员操作，含 `record_atomic` 原子审计语义)；`auth_service`(784行) 抽出 TokenService(225，token 签发/轮换/撤销/黑名单，rotation 复用检测与 `pwd_at` 改密失效机制原样保留)，AuthService 保留 6 个薄委托方法使调用方零改动。新服务经组合既有服务委托 `get_user` 避免逻辑复制。新增待办 C-19：AG-P2 新模型（LearningGoal/LearningPlanItem/WrongAnswer/ChatMessage 等）repo 化。**分支未 push**（master 领先 origin 29 提交），待评审后决策。

- **Dependabot 版本更新停用，改为仅安全更新（2026-10-04）**：两子仓 `.github/dependabot.yml` 删除（后端 `KashiwagiEri233/CS-Web-Backend` master 直提 `86ac61c`；前端 `3yearsZhuang/CS-Web-Frontend` 分支保护规则要求走 PR，经 [PR #75](https://github.com/3yearsZhuang/CS-Web-Frontend/pull/75) 合并 `da43df2`）——停用每周一 09:00 自动提版本升级 PR 的机制（单仓上限 10 个堆积，且 2026-08-25 批次曾只 bump `pyproject.toml` 未重生成锁文件引发 P0 锁漂移，见 Fixed 2026-09-14 条）。前端仓已开启 Dependabot alerts + security updates（`vulnerability-alerts`/`automated-security-fixes` 均 204）：今后仅当依赖存在已知漏洞才自动提修复 PR。后端仓 alerts 当前为关（404）且当前账号无 admin 权限，security updates 开关须 owner 在 Settings → Code security 手动开启。存量 18 个版本升级 PR（后端 #20–#29、前端 #55–#69）已附说明关闭。

### Fixed

- **PR 评审合并阶段三仓修复收口（2026-10-03）**：① **`ResourceOut.tech_tags` 隐患修复**——管理端创建资源允许缺省 tech_tags（列存 NULL），`ResourceOut.tech_tags: List[str]` 经 `model_validate` 对 NULL 行抛 ValidationError，导致 `/tools/admin/resources` 列表与 `/pending` 整体 422；`ResourceOut`/`RecommendedResource` 加 before 归一化（None/历史字符串 → 列表），由新增 `test_tools_http_admin_flow`（任务管理/审核、资源审核、注册表迁移状态全链路，Slice B/C/D 管理面此前零测试）捕获。② **依赖供应链**——redis 8.1.0→5.3.1（满足 arq<6 约束，pyproject 长期不可解析债务收口）、otel 家族对齐 1.44.0/0.65b0、pyjwt 2.15.0（PYSEC-2026-4141）、urllib3 2.8.0（PYSEC-2026-4175/4176/4177），锁文件全量重生成。③ **CI 门禁适配**——后端锁文件新鲜度 gate 剥离注释行后比对（新版 uv export 头注释含 -o 路径）；前端 pnpm audit 改为 `--json` + `audit-gate.mjs` 裁决（CI 锁定 pnpm@9.0.0 实测不读取 auditConfig），braces GHSA-vfj7-8cjw-p6xm（无补丁版本、dev 工具链路径）登记豁免。④ 前端补 tools 域 8 个 BFF 路由映射契约测试 + ArchiveScene 运行时/ArchiveTerminal/LabTerminal/task-shared 测试，diff-coverage 45.13% → 89.29%。

- **P1-8c 管理端报名列表补报名人信息（2026-10-03）**：`EventRegistrationOut` 补 `displayName`/`email` 可选字段（TZModel 自动 camel），`list_event_registrations` 经新增 `user_repo.list_by_ids`（单次 IN 查询）批量回填，display_name 无值回退 username（与用户公开主页口径一致）；此前前端 `admin-events-panel` CSV 导出读 `r.displayName`/`r.email` 恒 null。新增集成测试 `test_admin_registration_list_fills_attendee_info`；契约基线随 AG-P3-01 一并重生成。

- **前端 XSS 保证锁定 + 文档漂移修正 + 死代码清理（2026-10-03）**：① 核实 `/events/[id]` 已随 events 页重建（PR #71）走统一 `MarkdownRenderer`（`community-markdown-content.tsx` 带 `rehype-sanitize` 白名单 schema）——`FrontDoc-01-Arch.md` §7.1「唯一高危」记录为文档漂移，已改标已修复；补 XSS 行为测试（script/事件属性/`javascript:` 协议剥离断言）锁定该保证。② 删除 0 引用死代码 `src/shared/events/`（event-bus/event-types/index，§7.2 P3 项收口）与根目录 `_tmp_36338_*` 遗留文件。③ `lab-terminal` ROADMAP：FEEDBACK PRIMITIVES 状态文案与实际落地同步（C3·待落地 → LIVE）。④ 核实 `/tools`「聊天交流」空 href 无害（developing 状态卡片渲染不包裹 Link）。验证：ts-check 零错误 / eslint 全绿 / vitest 310 passed。

- **TOOLS-GOV 切片 E：值域统一与数据落库收尾（2026-09-14）**：① **ClaimStatus 四值统一**——前端 `'claimed|completed|cancelled'` → 后端真实的 `claimed/submitted/approved/rejected`（取消即删行，无 cancelled），`statusBadge` 四态映射 + i18n 新增 statusSubmitted/Approved/Rejected（删除孤儿词条 statusCompleted/Cancelled）；**MigrationStatus 四值统一**——前端 `'legacy|migrating|done'` → 后端 `legacy/in-progress/migrated/deprecated`，advance/retreat 链、统计四桶、进度条口径（migrated 占比）、`registryHeroStats` 占位符同步。② **TaskOut 增 `claimant_count`**——repo 新增 `count_active_claims_by_ids`（GROUP BY 批量，口径同 count_active_claims），列表/详情两路径填充，前端任务卡的认领人数显示自建站以来首次非 0。③ **admin 待审核认领联查 `display_name`**（service `_load_claimant_names` 批量填充），管理端审核列表此前只显示用户 ID 片段。④ **task submission_url 落库**——`task_claims` 新列（迁移 `b8c9d0e1f2a3`，单 head 核实）+ `SubmitProofIn` body model + `submit_claim` 落列；`note` 字段保持无落点（claim_note 语义属认领备注）。验证：mypy/377 单测/ts-check/vitest 277/根 `make check` 全绿。

- **覆盖率地板实测上调（2026-09-14）**：vitest coverage thresholds statements/branches/functions/lines 10/7/8/11 → **13/10/12/14**（P1-8 与 TOOLS-GOV 测试补齐后实测 13.76/10.7/12.75/14.5 向下取整），附重校日期注释；防下滑基线跟上真实水位。

- **event 模块遗留改动收尾（2026-09-14）**：工作区遗留的 `event_repo.py`/`event_service.py` 未提交改动经审查为**有效优化**（活动列表/我的报名两接口的 N+1 查询批量化：`get_by_ids` IN 查询 + `count_registered_by_ids` GROUP BY 聚合，语义保持），补 black 格式化后纳入全仓绿基线，随本次一并提交。

- **TOOLS-GOV 切片 D：component_registry 对齐，tools 域 500 全清零（2026-09-14）**：`component_registry.py` 解除最后一个模块级 mypy 忽略指令（**全仓 `# mypy: ignore-errors` 归零**，mypy 229 文件零错误），14 个全 500 端点按 service 真实签名重写：变体开关走 PATCH /variants（body=variantId/enabled，对齐前端 BFF 语义）；迁移状态 PUT /migration-status 返回可见性联动结果——`ComponentMigrationStatusOutput` 补 `visibility_key` 字段（原 schema 缺失致联动结果被静默丢弃）；指南只有 upsert 语义（POST /guide → `update_guide`），GET /variants、GET /migration-status、GET /guide 由 `ComponentItemOut` 派生；审计依赖走既有 RBAC + audit_logs/api_usage 体系，route 不再传递 service 不接收的 audit/meta 参数（原设计过度）。删除无实现且无消费方的单变体 create/update 路由。前端 BFF：5 个路由路径 `/tools/component-registry`→`/tools/components`（原全部 404），迁移状态 PATCH → 后端 PUT 且响应改读 `{visibilityOpened}`（原 `{component}` 与 store 消费不符），创建响应 `{component}`→`{item}`（同上），GET 兼容裸数组。验证：mypy/black/flake8/377 单测/ts-check/vitest 277/根 `make check` 全绿；契约 194→191（-rate、-toggle、-单变体更新）。

- **CS-Mobile 冻结决策落地（2026-09-14，INFRA-01）**：经评估（代码仅 724 行/契约覆盖 4/192/24+ 天无提交/无任何门禁兜底/生产域名占位）决策**冻结标注**而非移除或投入：子仓与 git 历史保留，根 README 与 docs/README.md 标注冻结状态，ci.yml 两处「CS-Mobile 仓库在 GitHub 不存在」过时注释更正为「冻结 + 私有仓匿名克隆必失败，跳过属有意行为」。解冻条件：真实移动端需求出现时整包立项（CI 拉取方案 + 契约覆盖 + 门禁）。

- **TOOLS-GOV 切片 C：resource 域三层契约对齐（2026-09-14）**：`resource.py` 解除模块级 mypy 忽略指令并重写：① 审核改调真实 service 方法 `review_resource`（原 `approve_resource`/`reject_resource` 不存在，**两端点必 500**）；② 上传修复 `file.filename` 为 None 的崩溃并接通 `create_resource`（原 `register_upload` 不存在——上传功能从未成功过），标题取文件名、`file_url` 落库；③ 下载接通真实 `file_url`（原 `get_download_url` 不存在），仅审核通过且带文件的资源开放；④ **补齐普通用户提交资源路由 `POST /resources`**（前端提交表单此前无后端落点，`create_resource` 仅挂在 admin 权限下）。前端 BFF 同步：3 个 resource 路由路径复数对齐（原全部 404）；admin GET 分页参数折算为后端 skip/limit；审核按消费方 `tool-resource-review` 实际的 **PATCH ?id=** 约定新增分支（status published→approve / hidden→reject，note→reason 查询参数）——原 POST 分发体无任何消费方且后端无此路由；提交透传 `file_url`。验证：mypy/377 单测/ts-check/vitest 277/根 `make check` 全绿；i18n 基线 186→190。

- **前端测试 waitFor 假失败根治（2026-09-14）**：`tools/tests/setup-dom.ts` 全局 `configure({ asyncUtilTimeout: 5000 })`（经 `@testing-library/react` 导入，`@testing-library/dom` 非 pnpm 直接依赖不可解析）——testing-library async utils 默认 1s 超时独立于 vitest testTimeout，整机高负载下多轮全量验证受其扰（隔离重跑均绿）。

- **TOOLS-GOV 切片 B：task 域三层契约对齐（2026-09-14）**：`task.py` 解除模块级 mypy 忽略（mypy 229 文件零错误）并重写：① admin 待审核/通过/驳回改调真实 service 方法 `pending_claims`/`review_claim`（原调用不存在的 `list_claims`/`approve_claim`/`reject_claim`，**三端点必 500**）；② `_claim_out` 手写 dict 改用既有 `TaskClaimOut`（补回 display_name/completed_at/reviewed_by/review_note 四字段——前端 `my-claims-tab` 读 `reviewNote` 此前恒空）；③ submit 由 GET 改 POST（前端 BFF 语义，`proof` 参数删除——模型无存储列，submission_url/note 落库立项后恢复）；④ 补齐从未暴露的路由：`POST /admin/tasks/{id}/publish|close`（service 方法早已存在）、`DELETE /tasks/{id}/claim` + service 新增 `cancel_task_claim`（**取消认领原整链路缺失**——hook 发 DELETE 而 BFF/后端均无此路由）。前端 BFF 同步：5 个 task 路由路径复数对齐（原全部 404）；claims 响应改读 `{claims}` 并映射 camelCase；admin 路由按消费方（`use-tasks`/`tool-task-manage`）实际 `?sub=` 约定重写并补 GET 列表/DELETE 分支——**管理端任务创建/发布/关闭/审核/删除/待审核列表此前全部失效**。契约 192→194 路由（基线/前端类型重生成）；`test_http_tools` submit 段改 POST。验证：mypy/377 单测/ts-check/vitest 277/根 `make check` 全绿；i18n 基线 180→186（净 +6 行重写路由错误文案，与存量模式一致，迁移归 P1-8b 批次）。

- **前端 vitest 偶发假失败根治（2026-09-14）**：`vitest.config.ts` `testTimeout` 5s→20s——整机高负载下 jsdom 组件渲染偶发超时假失败（隔离重跑即绿），此前两轮全量验证均受其扰。

- **P1-8 修复面回归测试锁定（2026-09-14）**：新增 `tools/tests/bff-routes-p18.test.ts`（9 用例）——直接调用 4 个已修复 BFF 路由的 handler，桩掉 `proxyBackend`，锁定「后端真实响应形状 → BFF 出参」映射：admin/join 裸数组、events/[id]/registrations 裸数组、admin/notifications 聚合形状 + POST 转发/sent→count、focus-sessions 状态码透传（422 不再吞成 401）。vitest 277/277。另观察：UI 组件测试在整机高负载下偶发 5s 默认超时假失败（隔离重跑即绿），已随后上调 testTimeout 20s 根治。

- **TOOLS-GOV 切片 A：points 域三层契约对齐（2026-09-14）**：调查确认 tools 域 4 个 `# mypy: ignore-errors` 文件压制 **32 个真实 mypy 错误**（≈25 个对应会 500 的端点），且前端 BFF 路径/形状错位致任务板/积分/资源/组件注册表四功能在真实后端下整页拿空数据（P1 级故障链）。本轮完成最切片 points 全栈打样：① 后端 `points.py` 解除模块级忽略并重写——`/points/me` 挂 `PointsProfileOut`、`/points/leaderboard` 挂 `list[LeaderboardEntry]`、`/points/me/history` 接通新增的 `PointsService.get_history`（repo `list_transactions` 增 `skip`）；② 前端 BFF：`/tools/points`→`/tools/points/me`（原 404）、排行榜改读裸数组 + `limit` 参数（原 `top_n` + `{leaderboard}` 包装恒空）、积分输出补 `{profile:...}` 包装对齐 `use-tasks.ts` 消费形状；③ 契约基线 + 前端快照/`backend-api.d.ts` 重生成；④ `test_http_tools.py` 补 history/排行榜断言（CI 集成段验证）。验证：mypy 229 文件零错误、377 单测绿、根 `make check` 全绿。**余量登记**：task/resource/component_registry 三域 API 层 500 修复（Slice B/C/D，D 含 14 端点重写需审计接线拍板）、前端 BFF 剩余路径/值域对齐（Slice E，含 MigrationStatus/ClaimStatus 值域冲突与 rate/download 端点需产品决策）——见 `plan.md` TOOLS-GOV 行。

- **静默异常吞没升级日志留痕（2026-09-14，ER-49 同族）**：7 处 `except Exception: pass` 升级为 `logger.warning`（保留不阻断主流程语义）：redis/arq 连接关闭失败（`redis_client.py`/`queue/client.py`）、SMTP 连接关闭失败（`email_service.py`）、社区通知事件投递失败 4 处（`community_notifications/community_feed/community_interaction` 的 reply/followed/liked/favorited emit，即 ER-49「通知副作用失败仅 debug」主体；三文件新增 `get_logger("community")`）。例外：`loguru_logger/adapter.py` 的插值兜底保持原样（日志器自身递归风险，属合理静默）。

- **依赖锁三方漂移修复 + CI 锁一致性门禁（2026-09-14，P0）**：dependabot 2026-08-25 的 9 个 bump 只改了 `pyproject.toml` 未重生成锁文件，致 CI（`pip install --require-hashes -r requirements-dev.lock`）实测版本与声明版本系统性脱节三周；且 `redis==8.1.0` 与 `arq==0.28.0`（硬约束 `redis[hiredis]<6`，PyPI 最新版仍如此）互斥、OTel SDK 1.44.0 与 instrumentation 0.63b1 配对断裂，**pyproject 本身长期不可解析**。修复：redis 回退 `5.3.1`（5.x 最新稳定，兼容 arq）；OTel 三包对齐 `exporter-otlp==1.44.0` + `instrumentation-{fastapi,redis,sqlalchemy}==0.65b0`；移除 dev 依赖中零引用的供应链疑点 `httpx2`（PyPI 第三方包，全仓无 import）；按锁文件头部命令重生成 `uv.lock` + `requirements.lock` + `requirements-dev.lock` 三件套。门禁：后端 CI 新增 **Lock file freshness gate**（`uv lock --check` + 双 `uv export` 与库内文件逐字节 diff，早于装依赖执行）；`BackDoc-03-Conv.md §4.3` 补记三命令与教训。验证：377 单测全绿 + mypy/black/flake8 绿（新依赖实装后）。

- **P1-8 出参序列化契约混用修复（2026-09-14，待办 P0）**：后端 2026-08-05 统一 camelCase 出参（`f883def`）后，前端仍按旧 snake_case 契约读取，叠加 BFF 解构错位，形成一批「恒空/恒值/恒 422」活跃 bug：① `backend-client.ts` 5 个翻译函数改读 camel（`toAnnouncement`/`toNotification`/`toJoinApplication`/`toAdminRole`/`toEventItem`——修复公告 isDismissible/expiresAt、通知 isRead/createdAt、报名 applicantName、角色 isSystem/userCount、活动 isPinned/registrationFields 等字段恒空恒值）；删除无调用方的死代码 `toEventRegistration`/`toEventCheckin`。② BFF 三处裸数组解构修复（后端 `/join/admin`、`/admin/events/{id}/registrations`、`/notifications/broadcast-history` 均返回裸数组，原按分页对象 `{items,total}` 解构致管理端三列表恒空）；`admin/notifications` GET 响应键名/形状对齐消费方（`broadcasts: NotifHistoryItem[]`）并**补上缺失的 POST 群发转发**（面板 POST 原打在 405 上），`sent→count` 映射。③ 后端 `FocusSessionIn` 加 `camel_config()`（入参 camelCase，`populate_by_name` 双兼容）+ `focus-sessions` BFF 状态码透传（原任何非 200 一律映射 401，422 校验错误被伪装成未登录——番茄钟统计恒 0 的根因）。④ demo mock 同步 camel（announcements/join/events；mock 注入在 BFF 层复用 to* 翻译，snake mock 曾掩盖生产 bug）+ `backend-client.test.ts` 夹具同步。⑤ 契约基线重生成（唯一 schema 变更 = FocusSessionIn）+ 前端 `openapi.baseline.json` 快照/`backend-api.d.ts` 同步。验证：后端 377 单测 + 双 casing 实测 + `contract-check` 绿；前端 ts-check 0 错误 + vitest 268/268；根 `make check` 全绿。

- **backend 容器 healthcheck 补全（2026-09-14）**：`docker-compose.yml` 的 backend 服务补 `/readyz` 探针（python 标准库 GET，503=未就绪）——此前 backend 无探针而 `cs-website` 按 `service_healthy` 依赖，门禁形同虚设（后端起不来前端照常启动，BFF 全量 502）。`docker compose config` 校验通过。

- **`RootDoc-Deploy.md` 四处失准修正（2026-09-14）**：前端端口映射 `127.0.0.1:2333:3000`→`127.0.0.1:2333:2333`（×2，容器内 `PORT=2333`，照旧文档排障会得出错误结论）；`make ps` 验收「5 个服务」→ 6 服务含 migrate（Exited 0）；§C.2 探针示例从「wget 推荐写法」改为与 `docker-compose.yml` 实配逐字一致（原示例端口 3000/镜像无 wget 均不可用）。

- **`BackDoc-ModuleContracts.md` 重同步（2026-09-14，SSOT 破窗修复）**：auth/user 服务代码位置修正为子包化后的真实路径（`app/services/auth/auth_service.py` 等 4 处）；§6 auxilio 契约表从 4 条补齐至 **18 条**（2026-08-23 feat 落地的 mistakes/goals/plan/fork/archive/runs 等此前全部缺失，违反本文档自身 MUST 红线）；核心数据表补 `agent_runs`/`learning_wrong_answers`/`learning_goals`/`learning_plan_items`；新增**覆盖范围声明**——本文档仅深度覆盖 7 模块，全部 192 path 以根仓 `openapi.baseline.json` 为唯一完整清单（此前自封全量 SSOT 与实际 20+ 路由文件不符）。

- **`make check` 本地版本门禁修复（2026-08-24，ER-33）**：根 Makefile `check-version` 目标改用 `$(BACKEND_PY)`（后端 venv 解释器）替代裸 `python3`——`check_version_sync.py` 依赖 `tomllib`（需 Python ≥ 3.11），系统 python 3.9 下本地 `make check` 在版本门禁处中断。修复后本地 `make check` 全链路绿（契约/死链/派生事实/BFF 边界/版本四源/codename/模块命名/gitignore 全通过）。CI 不受影响（GitHub Actions 用 Python 3.13）。

- **文档死链门禁修复（2026-08-24，ER-09）**：`scripts/check/check_dead_links.py` 新增跳过 `file://` 前缀（IDE 可点击绝对路径不纳入仓库内链审计，消除 RootDoc-WritingGuide 分类表 55 条误报）；同时修复被掩盖的 7 条真实断链——RootDoc-ADR / RootDoc-DocHealth / RootDoc-ModuleMap 中 6 处 `CHANGELOG.md` 相对路径改为 `../CHANGELOG.md`，RootDoc-EngConv 中 5 处指向不存在文件 `RootDoc-Catalog.md` 的引用改指向实际登记目录 `README.md`。验证：`make check-docs` 全绿（死链 0 错误，版本/模块派生事实 OK）。

- **移动端便签/NoteBody 操作按钮不可见（hover 依赖）**：3 处 `opacity-0 group-hover:opacity-100`（tasks-and-notes 便签「转任务」/「删除」+ schema NoteBody「删除」）→ `opacity-50` 半透明常显 + `hover/focus` 增强——移动端无 hover 状态，原实现按钮永远不可见不可用；桌面端 hover 反馈不变。验证：playwright 移动端 375px 截图注入测试便签，两按钮常显可点；工作台 `group-hover:opacity-100` 零残留。

- **发布脚本 `tag_and_release.sh` 中文 codename 崩溃修复**：根因是第 71 行 `perl -i -pe 's/.../"$VERSION"  if $. == 3;'`——替换串以 `"` 结尾后紧跟 `if` 修饰符，perl 把 `"  if $. == 3;` 误认为替换串延续，报 `Substitution replacement not terminated`（与中文 codename 无关，此前误判）。修复：统一改用 `s{}{}` 花括号分隔 + 前置 `if ($. == N)` 条件（兼容引号结尾替换串）；顺带把 codename 部分 perl 从双引号包裹（`$1` 会被 shell 提前展开为空）改为单引号拼接。模拟仓库三场景验证通过（中文 codename / 首次添加 codename / 无 codename 清空）。

### Changed

- **工作台移动端响应式（骨架断点分离，2026-08-20）**：网格容器 `<lg` 断点从变尺寸积木网格切换为单列流式——`flex flex-col gap-3` / `lg:grid lg:grid-cols-6 lg:[grid-auto-flow:dense]`。根治移动端畸形（full 卡 `span 6` 在 2 列栅格下生成隐式列溢出、固定行高 `gridAutoRows` 挤压内容、`dense` 回填混乱——桌面积木规格按 6 列设计，天生不适配窄屏）。关键洞察：卡片内联 `gridColumn/gridRow/gridAutoRows` 在 flex 容器下自动失效，**卡片零改动**；cell 测量加 `display !== 'grid'` 防护（移动端不测量无意义 cell）。GitHub 热力图去掉 `min-w-[640px]` 固定宽度 → 53 列 `1fr` 等分容器（行高 10→8px），桌面 2×1 卡（~368px）与移动端均不再横向滚动。验证：playwright 实测移动端 375/390px `display:flex`（单列全宽堆叠，7 卡无畸形）、桌面 1280px `display:grid` 6 列（积木保留）；ts-check 10 基线零新增。

- **三端模块化规范化重构（P2-9，D 方向首波收口，2026-08-19）**：① 前端 hooks 归位 `ui/hooks/`（admin/community/auth 三域 15 个 `use-*.ts`，符合 modules/README 既有约定）+ 模块复数化改名（`user→users`、`announcement→announcements`、`notification→notifications`，对齐冻结契约与 BFF 路由，消除单数/复数双轨制）+ profile 域归位（5 业务组件 + `useProfile` 自 `app/profile` 与 `users` 域迁入 `modules/profile/`）；② 后端 services 真包化（16 个平铺 service 收编 5 个域包 `auth/community/event/user/rbac`，消灭空壳包，`app.services.X → app.services.<域>.X` 全量更新）+ `api/v1/tools/` 子域收包（exam/resource/task/points/component_registry/feature_visibility，路由前缀不变，`contract-check` 契约零漂移）；③ 移动端资源域骨架（`src/modules/{auth,profile}` + `src/shared/` 集中层，弃用系统设计 M1–M6 用例域草案并文档标注）；④ 规范化固化：`scripts/check/check_module_naming.py` 门禁（三端模块名 ⊆ 契约资源名）接入根 CI（`make check-module-naming`）。违约点（FEArch §6.3 改名/新建目录 ×2、AGENTS.md services/api 命名 ×2）均经用户逐项授权；E 域注册表治理 / 微服务 / 独立 SDK 列入 P2-9 远期。
- **目标 2 完整收口 + 规范文档建立（2026-08-19）**：① app/ 页面目录散落业务组件全部归位（20 文件：12 组件 + 4 hooks + 4 tests → `modules/{auth,notifications,tools,community}/ui/` 与 `ui/hooks/`，app/ 仅剩 Next.js 页面壳）；② 公告横幅跨层依赖根治（A2：`useAnnouncements` 归位 announcements 域 + banner 改纯 UI 壳 + 新增 `announcement-banner-client` 数据容器，公共层零业务依赖）；③ 建立 `docs/RootDoc-ModuleMap.md`（三端模块 ↔ 契约资源映射 SSOT，命名规范/门禁/违约点红线/变更记录；2026-08-20 由 `模块命名映射表.md` 改名）并登记文档地图，`RootDoc-EngConv.md` 命名小节改索引、后端 `AGENTS.md`/前端 `modules/README`/移动端 `tools/docs/README` 纠偏同步（包化例外与资源域结构）。

## [1.0.1.七夕] - 2026-08-19

> **1.0.1 正式版 · 代号「七夕」（2026-08-19）** —— 工作台体验大改版。核心：① 工作台卡片体系重构（WorkbenchCard 统一外壳 + 7 widget 收敛样板 + 任务与便签合并卡 + Schema 配置驱动卡 Phase A/B 含实时预览管理卡）；② 拖拽排序根治（排序模式统一尺寸拖拽，消除变尺寸网格畸变 + 手柄重叠）；③ 三处缺陷修复（备份遗漏 / GitHub 热力图优雅降级 / titleKey 插值 FORMATTING_ERROR）；④ 其余：演示模式（后端未连接降级）、学习助手工具声明式注册表 + Trajectory 事件日志（DSH 融合点 1/2）、项目精简方案全案收口（Phase 1/2/3）、F2 Modal 收敛等。四源核心版本号统一升 `1.0.1`，展示版 `1.0.1.七夕`。

> 进行中 / 下一波次变更累积区；发版时由 `scripts/tag_and_release.sh` 自动转为具体版本号 + 日期。已闭环项不在此滞留（见 `plan.md`）。

### Added

- **演示模式（后端未连接降级演示）**：后端不可达（自动降级）或手动开启（`?demo=1` / 登录页「进入演示模式」入口）时，BFF 层按内置 mock 路由表返回示例数据，覆盖 17 条路由——auth 登录闭环（login-email/me/profile）、公告、活动（列表/详情/我的报名）、社区（分类/标签/帖子/成员）、加入申请（mine/提交）、通知未读数、公开主页；未覆盖端点（admin 后台 / tools 工具 / SSE 流式）返回 `DEMO_NOT_IMPLEMENTED` 占位。全局 `[ DEMO ]` 横幅明确标识来源（手动/自动）并提供退出/重试连接；`GET /api/demo/status` 供前端查询状态；自动降级带 30s TTL 惰性重探测 + 3s fetch 超时，后端恢复自动回到真实模式。实现：`src/shared/demo/`（`demo-mode.ts` 判定+mock 表、`mock-data/` 各模块）、`src/shared/constants/demo.ts`（cookie/参数常量，服务端与客户端同源）、`src/components/demo/`（`demo-mode-init.tsx` URL 开关、`demo-banner.tsx` 横幅）、`src/app/api/demo/status/route.ts`。mock 字段对齐翻译函数契约（后端 TZModel 系 camelCase / 纯 BaseModel 系 snake_case）。验证：ts-check 10 基线零新增、vitest 234 passed。演进方案 3（demo Routes 伪后端）列入待办 P2-8。
- **工作台 Schema 配置驱动卡（Phase A 内核）**：新增 `src/modules/workbench/schema/`（`widget-schema.ts` 类型+校验器 / `use-schema-data.ts` 三源数据 hook / `use-schema-widgets.ts` 配置集合 / `schema-widget-renderer.tsx` 渲染器），六种卡型（count/list/progress/countdown/note/link）全部复用 WorkbenchCard 外壳；成员粘贴 JSON 声明（`wb_schema_widgets`）即可自建简单卡，零代码。能力边界：流式/状态机/音频/加密/复杂图形类卡仍走手写组件。api 数据源白名单（`/api/workbench/**`+`/api/tools/**` 前缀）防契约漂移。`widget-registry.ts` 注册内置 `schema-widget` 卡；i18n 补 `schemaWidget`/`schemaEmpty`/`schemaEmptyHint`；`BACKUP_KEYS` 纳入 `wb_schema_widgets`。设计文档见 `docs/workbench-schema-widget-design.md`（Phase A 已实现）。
- **工作台 Schema 卡 Phase B（简易表单，零代码建卡）**：新增 `schema/schema-card-form.tsx` 内嵌于布局设置面板——标题/类型/数据源（local key 自动补 `wb_` / api url）三要素即可建卡，list 类型可选逗号分隔字段 key；提交经校验器、错误就地展示；面板内可管理（删除）已建卡。i18n 补表单与六类型标签词条（zh+en+类型声明）。普通成员不再需要手写 JSON。
- **工作台任务与便签合并卡**：`today-tasks` + `quick-notes` 合并为 `tasks-and-notes`（`widgets/tasks-and-notes.tsx`），今日待办 + 快捷便签双区共存（各自持久化 `wb_tasks`/`wb_notes`，零数据迁移），新增「便签转今日任务」（✓ 按钮）；删除两个旧组件文件；i18n 补 `tasksAndNotes`/`noteToTask`。
- **精简方案 §6 决策·活动设置面板接入（admin-events-settings）**：将此前从未接入的活动模块设置面板挂载到 `admin-events-panel.tsx`（工具栏新增 Settings 按钮，内联可折叠展开，复用 `adminEvents` i18n namespace 与后端 `/api/admin/events/settings` 接口），恢复管理端活动参数配置能力（标题/描述/日期等上限与默认容量批量保存）。ts-check 10 基线零新增。
- **学习助手 Trajectory 事件日志（融合点 2，吸收 DSH「有迹可循」）**：新增 `chat_events` 表（conversation_id / user_id / seq / event_type / payload JSONB / created_at，`(conversation_id, seq)` 唯一约束），`/auxilio/chat` 事件循环将对话全事件流（delta / tool_call / tool_result / done / error）append-only 落库（best-effort 失败不影响对话，仿 `llm_usage_logs` 模式），支持回放与调试；`chat_messages` 保留为对外快照。Alembic 迁移 `d4e5f6a7b8c9`（upgrade/downgrade 验证通过；规则模式 roundtrip：delta+done 落库、seq 连续）。不新增 API 路由（契约门禁零漂移）。文档 `BackDoc-01-Arch.md` §9.2 / §六同步。

### Changed

- **工作台卡片统一外壳（WorkbenchCard）**：新增 `src/modules/workbench/workbench-card.tsx`（DnaCard corner + meta-mono 标题头 + 右上操作区 + loading/empty/error 三态），收敛 7 个注册 widget 的重复样板（today-tasks / quick-notes / exam-countdown / github-heatmap / llm-widget / pomodoro）；greeting-bar（顶部全宽状态条）与 workbench 布局设置面板保留定制结构。
- **工作台 Schema 管理卡（表单+实时预览+已建列表三合一）**：`SchemaWidgetRenderer` 由「渲染已配置卡」改造为独立管理卡——表单（受控 `SchemaCardForm`，状态提升）+ 顶部实时预览（`buildConfigFromDraft` 即时构建，合法即渲染）+ 已建卡列表；布局设置面板不再内嵌表单；schema-widget 默认尺寸 2x2→2x3；i18n 补 `schemaPreview`/`schemaPreviewLive`/`schemaPreviewHint`。
- **工作台排序模式统一尺寸拖拽（根治拖拽畸变）**：变尺寸积木 + `grid-auto-flow:dense` 与 dnd-kit 排序策略存在结构性冲突（`rectSorting`/`rectSwapping` 在非均匀网格均会畸变），改为「编辑模式」——正常态纯展示（无拖拽手柄，根治手柄与文字重叠）；进入「排序模式」（布局面板按钮）后所有卡渲染为统一尺寸缩略卡（`SortThumbnail`，`aspect-square`），同尺寸下 `rectSortingStrategy` 让位稳定零畸变，`DragOverlay` 浮层尺寸精确一致；退出后按新顺序恢复积木布局。保留布局面板「顺序调整」列表（上移/下移）为精确微调通道。i18n 补 `sortingEnter`/`sortingExit`/`orderHint`，`dragHint` 文案更新。
- **Phase 2 / D5 文档治理（RootDoc-Deploy §八 CI 分工）**：ER-09 文档死链审计已由根仓 `.github/workflows/ci.yml` 的 `Docs dead links (ER-09)` 步骤（`scripts/check/check_dead_links.py --base . --docs docs`）覆盖，更新分工表 Jenkinsfile 行备注与「能力缺口」说明，标记缺口已闭合（与 Jenkinsfile 双保险）。
- **Phase 2 / D3 文档治理（公共组件调研报告 §2.1）**：澄清前端组件权威清单以 `src/components/README.md` 为准，报告 §2.1 保留本报告视角的补充分类（含各组件变体与 `use*`/`*Provider` 细节）并加指针链接，消除双源维护漂移。（注：方案原计划"§2.1 与 RootDoc-FEArch §2.1 重复"前提不成立——后者为方法论、不含组件清单，故不删除详细清单。）
- **Phase 2 / 前端依赖治理（package.json）**：`pino-pretty`（仅 dev 日志美化，`src/shared/logger.ts` 以 `NODE_ENV !== 'production'` 门控、生产走 NDJSON）从 `dependencies` 移入 `devDependencies`，缩小生产依赖面；`tw-animate-css` 经核实被 `src/app/globals.css:27` `@import` 引用，**保留**（方案原"未引用"前提不成立）。
- **Phase 2 / 脚本治理（S1+S2，修复 c146d38 重命名回归）**：① 三个 db 脚本（update/healthcheck/export_db_to_desktop）`$SCRIPT_DIR/..` → `../..`，修复 2026-08-17 从 `scripts/` 挪入 `scripts/db/`（纯改名、未同步相对路径）导致的失效（根 `.env` / 根 `docker-compose.yml` 恢复正确指向）；同步修正脚本头用法注释与 `RootDoc-Deploy.md` 残留的移动前路径。② S2 新增 `scripts/db/lib/health-probe.sh`（`probe_backend_health` / `probe_frontend_health`），`update.sh`（轮询）与 `healthcheck.sh`（单次）收敛为 source 调用，消除两条 `docker compose exec` 探测命令重复；`update.sh` 补 `HEALTH_CONNECT_TIMEOUT=3` 保持原内联连接超时语义。③ S1 决策：`backup_db.sh` 复用不可行（其加载 BE 仓 `.env` 且自带保留期清理会在桌面误删旧备份），`export_db_to_desktop.sh` 保留自身 `pg_dump`（参数与 `backup_db.sh` 一致），仅修真 bug。
- **Phase 3 / B4 时区统一（utcnow → now_utc）**：`datetime.utcnow()` 4 处（`app/api/v1/auxilio.py:88,119` / `app/services/auxilio_agent.py:151` / `app/services/contribution_service.py:79`）全部收敛为 `app/core/timezone.py` 的 `now_utc()`（aware UTC），消除对集中工具与「禁止 utcnow」约定的绕过；顺带修复两处潜伏 naive/aware 比较 TypeError（`auxilio_agent.py` 的 `end_time - now`、`contribution_service.py` 的 `now - fetched_at`——DB 列实为 TIMESTAMPTZ 返回 aware）。对齐 3 个模型列声明为 `DateTime(timezone=True)`（`Exam.start_time/end_time`、`ContributionCache.fetched_at`，与迁移/CLAUDE.md 约定一致，无 schema 变更）。
- **Phase 3 / B3 分页响应模型（total_pages 算法统一）**：新增 `app/schemas/pagination.py` 的 `compute_total_pages(total, size)`（`max(1, ceil(total/size))`，`size<=0` 守卫防除零），`PaginatedResponse` 内部改用它，并统一 `user_service.py`（原 `(total+page_size-1)//page_size`，0 数据时 0）与 `admin_events.py`（原 `1 if total>0 else 0`，0 数据时 0）两处手算 → 消除 0 vs 1 边界漂移（0 数据统一为 1 页）；顺带把 `user_service.py` 列表查询收敛为 B2 的 `paginate()`（闭环 B2 最后残留）。响应模型结构（`EventListOut`/`AdminUserListOut` 保持 page/page_size 形态）不变，**无 API 契约变更、前端无需改动**。
- **Phase 3 / B1 事务统一——有意延后（2026-08-19 决策）**：142 处 `db.commit()`（37 文件）中仅 72 处方法末提交可安全迁移，**70 处中途提交**依赖早期提交可见性（如 auth_service 提交后查 totp/发 token）、19 处条件提交（`if commit:`）、24 个方法多次提交、27 处 try/except 窗口——装饰器统一会改变中途提交的事务边界语义，零功能收益、回归风险高。与门槛#5「有意延后」同款处置：触发条件为「新代码强制 `@transactional`」或「单独排期逐方法迁移 + 配测试」（触发条件记录于本文件「项目精简方案全案收口」条目）。至此**项目精简方案全案收口**：Phase 1 ✅ / Phase 2 ✅ / Phase 3（B3/B4 ✅、B5 核实无需动作 ✅、B1 决策延后 ⏸）。
- **精简方案 §6 决策·API 参考接生成器（D1）**：`docs/api-reference.md`（437 行手写、头部谎称"由 0.9.8 冻结契约自动生成"但全仓无生成器，必然漂移）压缩为入口页；主体改为 `docs/api-reference.html`（ReDoc 交互查看器，由 `openapi.baseline.json` 经新增 `make gen-api-docs`（`@redocly/cli`，npx 免装依赖）真实生成，永不漂移）；`docs/README.md` 索引改指向 html；契约变更流程（`contract-baseline` → `gen-api-docs`）写入入口页。死链检查 0 错误。
- **精简方案 C2·e2e.yml 重复检查去重**：删除 `e2e.yml` 与根仓 `ci.yml` 重复的版本四源同步（ER-33）与文档死链（ER-09）两步（已确认 `ci.yml` 在 `push [main, master]` + PR 全覆盖这三项门禁含契约）；`e2e.yml` 回归纯 E2E（push:main + nightly + 手动），职责清晰、减少冗余运行。
- **精简方案 F2·Modal 遮罩/ESC 收敛**：`ModalShell`（`components/primitives`）新增 `size`（md/lg）与 `scrollable` 两个**向后兼容** prop；`event-modals.tsx` 创建/编辑活动模态框从手写遮罩（宽双列 + 内滚动，且此前**缺 ESC / 焦点陷阱 / 滚动锁定**）收敛为 `<ModalShell size="lg" scrollable>`，补齐键盘可达性；`submit-resource-modal.tsx` 保留手写（motion 入场动画 + display-serif/ArkDivider 装饰标题为资源站特色视觉，收敛必回归，记录决策）。user/role modals 此前已收敛。ts-check 10 基线零新增。
- **精简方案 C3·子仓 CI 职责评估**：梳理 BE/FE 子仓 ci.yml、FE audit.yml、根仓 ci.yml/e2e.yml 与 Jenkinsfile——职责边界清晰、无实质重复（子仓=代码级门禁 / 根仓=基线级契约+版本+死链+全栈 E2E / FE audit.yml=依赖审计 / Jenkinsfile=自托管等价备用，死链与契约为其与 GH Actions 的有意双保险）；仅修正根仓 ci.yml 头部注释「依赖审计」归属（实为 FE 独立 audit.yml）。
- **项目精简方案全案收口（`docs/项目精简方案.md` 已并入本文件并删除本体）**：2026-08-19 的代码/文件/文档冗余审计与精简全部落地或明确决策——Phase 1（删 3 个前端孤立文件 / formatDate 收敛 / 后端卫生 .gitignore+去 BOM / Makefile check-contract 修复 + CHANGELOG 治理 / D2 待办清理）；Phase 2（B2 分页收敛 / #7 依赖 pino-pretty / #8 脚本 S1+S2 / #9 文档 D3+D5）；Phase 3（B3 分页模型 / B4 时区 / B5 核实无需动作 / B1 有意延后）；§6 两项（活动设置面板接入 / API 参考接 redocly 生成器）；F2 Modal 收敛；C2 e2e 去重；C3 CI 职责评估。**执行中发现并修正 4 处方案前提错误**：tw-animate-css 实际被 `globals.css:27` 引用→保留（原"未引用"错）；D3 与 `RootDoc-FEArch` §2.1 不重复（后者为方法论）→保清单+加指针；S1 `backup_db.sh` 不可复用（env 源 + 桌面清理副作用）→保留自身 pg_dump；B2 用模块级 `paginate()` helper（仅 1 个 repo 继承 BaseRepository，类方法不适用）。**附带修复**：c146d38 脚本重命名回归（3 脚本相对路径失效）、2 处 naive/aware 时区比较 TypeError、3 列模型/迁移不一致对齐（`DateTime(timezone=True)`）。**已排除项（勿重复审计）**：`worker.py`/`rbac_init.py`/`db_initializer.py`（注册型非死代码）、前端 26 个 `*.test.*`（测试套件）、根仓临时文件（gitignore 覆盖）、`openapi.baseline.json`（仅根仓一份）、环境变量三处罗列（教程 vs 权威有意分工）、`data/`/`__pycache__`（已忽略）。
- **学习助手工具声明式注册表（融合点 1，吸收 DSH「一切皆插件」思想）**：`auxilio_agent.py` 的工具从硬编码 `TOOL_SCHEMAS` + `execute_tool` if/elif 链重构为声明式注册表——`ToolSpec`（name / description / parameters / handler / exposed）+ `TOOL_REGISTRY`，`TOOL_SCHEMAS` 由注册表推导（仅 `exposed=True` 暴露给模型）；handler 约定 `async (db, user, args) -> str`。**行为不变**（7 个工具 schema 及顺序、未知工具 error、参数透传均与重构前一致）；隐藏工具 `get_api_usage_stats`（ER-18）改为显式 `exposed=False`（模型不可见、`execute_tool` 仍可调用，权限边界测试通过）。验证：注册表等价性断言脚本 + ER-18 pytest 用例通过；文档 `BackDoc-03-Conv.md` §14.2 同步。为后续融合点（Trajectory 日志 / Agent 预设）打地基。

### Fixed

- **工作台数据备份遗漏 + 拖拽手柄移动端失效 + 热力图标题错显示**：① `BACKUP_KEYS` 补 `wb_github_username`/`wb_widget_prefs`（导出/清空后恢复不再丢 GitHub 绑定与布局偏好）；② 拖拽手柄 `opacity-0 group-hover` → `opacity-50` 常显 + `touch-none`，触屏可按住拖拽排序；③ `widget-registry.ts` 中 `github-heatmap` 的 `titleKey` 误写 `'examCountdown'`（卡片标题错显示「考试倒计时」）→ 改为 `'githubHeatmap'`，i18n 补 `githubHeatmap`/`heatmapNoData`；硬编码「绑定」→ `t('heatmapBind')`。
- **GitHub 贡献热力图不可用（优雅降级）**：根因是后端无 token 匿名抓 `github.com/users/{username}/contributions` HTML，网络受限/反爬时无缓存即抛 500 → 卡片永远空白。修复：① `contribution_service.py` 抓取超时 20s→8s，无缓存抓取失败返回结构化 `unreachable: true` 而非抛 500；② `workbench.py` 端点识别 `unreachable` → 返回 `ok:false + error:github_unreachable`；③ 前端 `github-heatmap.tsx` 新增 `unreachable` 状态，`error` 三态展示「无法连接 GitHub，请检查网络后重试」+ 重试按钮（替代空白卡）；i18n 补 `heatmapUnreachable`/`heatmapRetry`。注：稳定真实数据仍需 token 化（`GITHUB_TOKEN`，未实施）。
- **布局面板/排序模式 FORMATTING_ERROR（`{days}` 插值词条误用）**：`llm-usage` 的 `titleKey` 误用带插值参数的 `llmUsageTitle`（`'LLM 用量 · 近 {days} 天'`），`t(w.titleKey)` 无参调用即报 `FORMATTING_ERROR`。修复：新增无参词条 `llmUsageTitleShort`（`'LLM 用量'`），registry `titleKey` 改用它；并在 `WorkbenchWidget.titleKey` 注释明确「必须是无插值参数的纯标题词条」防再犯。

## [1.0.0.七夕] - 2026-08-19

> **1.0.0 正式版 · 代号「七夕」（2026-08-19）** —— 首个稳定发布版本。六道 1.0.0 发布门槛全部明确并闭环：#1 契约门禁 + 管理员强制 2FA + ER-01（已闭环）、#2 管理员审计不丢（R17 闭环）、#3 端到端验收闭环（E2E 发布前必过，根仓 `e2e.yml` 加 `push:main` 保证 `main` 始终「可发布绿」）、#4 多实例幂等（arq cron 单点调度）、#6 D10 功能边界（Wiki/活动评价入 1.0、DM/相册延后）。门槛#5 外部监控有意延后（见下方 Known Limitations，风险接受）。四源核心版本号统一升 `1.0.0`（`make check-version` 通过），并引入**发布代号**机制：本版代号 `七夕`（七夕节当日发布），展示版 `1.0.0.七夕`。发布工具链见 `scripts/tag_and_release.sh`（F-9）。
>
> **版本号规则（2026-08-19 起）**：机器版本（pyproject / `app/__init__.__version__` / package.json `version` / uv.lock）保持 PEP 440 / semver 合规的三段式（如 `1.0.0`）；`codename`（节日标签如 `七夕` 或 MMDD 日期如 `0819`）为纯展示的发布代号，拼成 `1.0.0.七夕` / `1.0.0.0819`，仅用于页脚与 CHANGELOG 标题。npm / PEP 440 不允许 4 段或非 ASCII，故打包文件只用核心段。

### Added

- **P1-4 / C-15 BFF route 骨架生成器（方向 B/C 真交付）**：新建 `tools/scripts/fe/gen/bff-routes.mjs`，解析 `../openapi.baseline.json`（扫描 172 个 OpenAPI 路由操作），按「剥 `/api/v1` + `{param}`→`[param]`」对齐既有手写 BFF 约定，产出使用通用 handler 原语（`proxyBackend`/`bodyOrEmpty`/`arrayFrom`/`okJson`/`errJson`/`readJsonBody`）的 route 骨架。目录重映射（后端 `community/comments`↔前端 `replies`、`community/posts`↔前端 `topics`）与 Next 16 `Promise<{...}>` 动态路由签名均已对齐。`isCovered` 用精确归一匹配对账（修正前缀误判后 **109 COVERED / 63 NEW**，避免父路由误覆盖子路由）。默认 **dry-run** 落到 `.bff-scaffold/`（63 骨架 + `manifest.json` + `RECONCILE.md`），绝不覆盖 `src`；`--write` 仅新建不存在文件。生成器内部 `createSourceFile` 校验 **63/0**，并以临时 scoped `tsconfig` 跑**项目真实 tsc** 交叉验证 **0 报错**；其间发现并修复 `paramsType` 模板漏闭合泛型 `>`（`Promise<{...}` 缺 `>`）的真实 TS1005 bug（非校验器误报）。**随后 `--write` 落地**：仅新建 43 个单段骨架到 `src/app/api`（6 个已存在 route 命中 `existsSync` 跳过、0 覆盖），覆盖率 123/49；写模式漏 `mkdirSync` 父目录致首次 `--write` 崩溃（ENOENT），已补 `mkdirSync(dirname(...),{recursive:true})` 修复。交付后 `pnpm ts-check` 10 基线零新增、`pnpm check:bff-boundary` 通过。**覆盖率检测复盘修复**：`normalizeProxyPath` 原未剔除 GET 代理模板末尾的 `${url.search}` 查询串，致已交付的 15 个 GET 骨架/手写路由被误判 NEW（22→7）；已剔除该查询串使归一一致。最终对账 **165 COVERED / 7 NEW**（172 操作后）：剩余 7 个均为预存在手写路由（6 个用 raw `fetch` 直连后端、扫描器仅识别 `proxyBackend` 的 `path:` 故盲区；1 个 `auth/login` 手写代理到 `/auth/login-email` 属不同端点），均已被 `existsSync` 守卫正确跳过、非 C-15 缺口。

### Fixed

- **学习助手接口恢复基线契约**：提交 `4b09a9d` 曾将 auxilio 精简为 chat/path/recommend 并改挂 `/tools` 前缀，与契约基线（`/api/v1/auxilio/*`）及前端 BFF 脱节，且 chat 端点调用的 `service.chat` 等方法不存在 → LLM 区域误报「请先登录」（BFF 把 404 强转 401）。现恢复：`POST /auxilio/chat`（SSE 流式）、`GET /auxilio/conversations`、`GET /auxilio/conversations/{id}/messages`，新增 `GET /tools/auxilio`（薄弱点分析，`analysis_router`）；删除坏的 path/recommend；`get_db` 改为从 `app.database` 导入。前端 BFF 两个路由改透传真实状态码（不再 404→401）。OpenAPI 与基线逐项一致，冒烟：新端点未登录 401、旧路径 404。
- **LLM 配置与对话历史持久化修复**：① API Key 保存失败——前端 BFF `/api/workbench/llm-config` PUT 透传 camelCase（`apiKey`/`baseUrl`），与后端及 OpenAPI 基线 snake_case 契约（`api_key`/`base_url`）不符致 `api_key_encrypted` 恒为 NULL，BFF 增加字段映射；② assistant 回复不落库——`AuxilioService.persist_assistant_message` 用 `async with self.db.begin()` 包裹，而 chat 流式期间查询已 autobegin 事务，`begin()` 抛 `InvalidRequestError` 被 `except: pass` 吞掉，改为显式 `add + commit`（与 `create_conversation_with_user_msg` 一致）。端到端验证：BFF 保存返回 `configured: true` 且掩码可读回；规则模式对话的 assistant 消息与标题正常落库。

- **前端 BFF 代理路径 doubled `/community` 段修复（P1-4 / C-15 复查）**：复查发现手写 BFF route 存在系统性路径 bug——proxy 路径多一段 `/community`（`/community/community/...`、`/admin/community/community/...`），约 16 个文件 31 处；而 `proxyBackend` 已拼 `${API_PREFIX='/api/v1'}${path}`，后端 `community`/`admin_community` router 又各挂 prefix `/community`/`/admin/community`，导致前端代理到不存在的后端端点（404）。以 `/community/community/`→`/community/` 定向去重（尾随 `/` 形式天然规避 `admin_community.py:272 @router.post("/community")` 的真实 `/api/v1/admin/community/community` 合法例外，对应前端 `admin/community/series`）；验证 `grep '/community/community/'` 0 残留、`pnpm ts-check` 10 基线零新增。副作用：生成器覆盖率由误算 109/63 更正为 **123 COVERED / 49 NEW**（14 个操作从 NEW 转 COVERED），`--write` 仅新建 43。

- **前端 SSR hydration 安全化 + 登录态零延迟注水（根除 `/tools` Hydration failed）**：① 项目级 `useLocalStorage` schema 演进隐患根治——对象类型持久化偏好（`WidgetPrefs`/`PomodoroSettings` 等）原直接回写 `JSON.parse` 值不与默认合并，旧 localStorage schema 演进后缺字段致 `prefs.order is not iterable` 崩溃；新增 `mergeDefaultsWithStored`（仅当默认与存储值均为非数组普通对象时浅合并，数组/原语/类型不一致原样透传）；并使 hook SSR 安全（`useState` 首帧用 `initial` 匹配 SSR、存储值仅挂载后 `useEffect` 读入、监听 `storage` 事件跨标签页同步）。② `/tools` Hydration mismatch 根因修复——`tools` 注册表 `guest:false`（需登录），而 `useAuth` 乐观 `sessionMarker`（读 localStorage）使客户端首帧渲染 `<main>`、服务端（无 window）渲染 `null` → 结构冲突；`use-auth.ts` 新增 `hydrated` 挂载标志，乐观登录态仅 mount 后生效，首帧与 SSR 一致（保留硬刷新不闪登出）。③ SSR cookie 注水（关闭此前权衡项的「本次未做」）——新增 `server-only` 模块 `shared/server-auth.ts`（`getServerUser = cache(async)` 读 `ACCESS_COOKIE`/`REFRESH_COOKIE` 经合成 `Request` 携 cookie 头调 `proxyBackend('/auth/me')` 复用 `toSafeUserFromBackend`，后端不可达/任何异常降级 null）；根 `layout.tsx`（Server Component）解析服务端用户、`SWRProvider` 新增 `fallback` prop 经 `SWRConfig` 注入 `/api/auth/me` 初始值，使 SSR 与客户端首帧登录态一致、零延迟且无 hydration 警告（客户端挂载后 revalidate 自愈）。验证：`/tools` 200、未登录 SSR 一致渲染 `null`、伪造 cookie 请求安全降级 null（proxyBackend 分支无崩溃）、`pnpm ts-check` 10 基线零新增（13 总数 = 10 基线 + 3 用户在制 `WidgetSizeKey`/`WidgetSizeSpec` WIP 错误，非本次引入）。

### Changed

- **D10 功能边界拍板（1.0.0 scope）**：社区四件套边界确定——Wiki、活动评价纳入 1.0.0 规划（随 1.0 交付跟进）；私信 DM、相册延后至 P1 波次（1.0.0 不含）。活动评价随已有活动模块在 1.0 补；Wiki 作为新模块规划推进。
- **1.0.0 发布门槛#3 定义补列并闭环（SSOT 同步）**：门槛#3 原清单未枚举，已于 2026-08-19 补列定义为「端到端验收闭环（E2E 发布前必过）」——真实 docker-compose 全栈部署形态下核心用户旅程 E2E 全绿，作为 1.0.0 发布前必过（非仅 nightly）；**已于 2026-08-19 闭环**：根仓 `e2e.yml` 加 `push:main` 触发，合并到 `main` 即跑全栈 E2E，保证默认分支「可发布绿」（保留 nightly + 手动），对应 P0-4。见 `plan.md`。

- **发布工程收口（F-9 / C 收口）**：新增 `scripts/tag_and_release.sh`——自动撰写 changelog（将 `[Unreleased]` → 指定版本 + 日期）并同步四源版本号（pyproject / `__init__.__version__` / package.json / uv.lock），跑 `make check-version` 自检后给出打 tag 指令；版本号四源统一升 `1.0.0`，`make check-version` 通过。

- **P1-4 / C-15 BFF 样板生成（方向 A 首步·通用响应原语，已启动）**：勘察纠正——C-15 缺口非类型（前端 `gen:api-types` 已用 `openapi-typescript` 从 `openapi.baseline.json` 生成 `backend-api.d.ts`）；真正重复在 140 个 `route.ts` 运行骨架的样板（body 兜底 / 数组提取 / 成功·错误响应 + Cookie 接线 / 安全读体）。`backend-client.ts` 已有成熟 `to*` schema 翻译助手（~13 个），故本次只抽**通用 handler 原语**：新增 `bodyOrEmpty` / `arrayFrom` / `okJson` / `errJson` / `readJsonBody`（与 `proxyBackend`/`normalizeError`/Cookie 助手同文件）。示范重构 `src/app/api/tools/component-registry/route.ts`（GET/POST）改用原语，行为不变。`ts-check` 无新增错误（仅基线 10 处无关错误）；`check:bff-boundary` 通过。后续：将更多 route.ts 迁移到原语，再上 route 骨架生成器（B/C）。**本 batch 已迁移 4 个 route.ts**（component-registry/overview/favorites/follows，覆盖纯 GET、软错误分支 + 自定义 map 三种模式），ts-check 无新增错误（基线 10）、check:bff-boundary 通过。

- **AR-S2 周期任务空转循环治理（轻量闭环）**：`exception_retention` / `token_gc` / `data_retention` 三处启动钩子由常驻 `asyncio.create_task` 循环改为启动兜底跑一次 `_purge_once()`，消除每实例每 worker 各起空转循环；跨实例幂等仍由各 `_purge_once` 内的 `pg_try_advisory_xact_lock` 保证（仅一个实例真正执行）。`view_count` 因进程内存 `_pending` 需周期落库，循环保留（已用 Redis `getset` 原子保证单点）。周期性调度已落地（方案 B）：`WorkerSettings.cron_jobs` 注册 `token_gc`（每小时）/ `data_retention`（每日 03:00）/ `exception_retention`（每日 03:30）三个 cron 任务，由 arq Redis 锁保证集群内单点；web 启动兜底（`startup_*`）保留为 cold-start 兜底。新增 `app/services/maintenance_cron.py` 包装层接收 arq 注入的 `ctx` 并复用既有 `*_INTERVAL_SECONDS` 禁用开关。`test_maintenance_tasks.py` 同步修复因轻量闭环删除循环导致的陈旧测试并补充 cron 覆盖。

- **R17-closeout 管理员审计不丢（门槛#2 闭环）**：逐处核验原 12 处 best-effort `audit.record()`。其中 3 处为管理员操作审计（`password_reset.approve/reject`、`join.approve/reject`，`actor_id=admin_id`），迁 `record_atomic` 并移除其提前 `commit()`，使「状态变更 + 审计」同事务原子提交（审计写失败则整体回滚，杜绝审计丢失）；其余 9 处为 用户级/混合 helper（`auth_service`×8、`event_service._audit`），判定非关键、有主事务兜底（`_record_login_history` / 用户创建已落库），仅加 `# 非关键审计，允许 best-effort` 注释。同步修复 `auth_service` 构造函数（`AuditService()`→`AuditService(self.db)`），使既有的 `create_user_with_audit` 管理员建号原子审计真正可用（原默认构造会令 `record_atomic` 抛 RuntimeError）。`user_service._audit_admin`（`AuditService().record()` best-effort 管理员审计）超出原 12 处范围，记为 P2 后续，本次未改。4 文件 `py_compile` 通过。

- **P2-7 `user_service._audit_admin` 管理员审计原子化（门槛#2 补强）**：`user_service` 构造函数注入 `AuditService(self.db)`，使 `_audit_admin` 由 best-effort `AuditService().record()` 改为 `record_atomic` 同事务提交；同步移除 4 处管理员操作（user.update / enable·disable / reset_password / delete）的提前 `commit()`，使「状态变更 + 审计」原子提交，审计写失败整体回滚（杜绝管理员审计丢失）。`py_compile` 通过；管理员路径集成测试应覆盖。

- **P1-1 `GET /health/security` 脱敏（ER-48 / AR-S1 闭环）**：选择 A1 方案——保留无鉴权运维探针（k8s/探针约定），但移除返回体中 `auth` 配置姿态块（`AUTH_ENABLED`、`TOTP_ENCRYPTION_KEY_set`），仅保留组件健康/连通性状态（`rate_limiter` / `token_blacklist` / `migration` / `multi_instance`），杜绝向匿名探针泄露安全态势。新增断言测试 `test_health_security_does_not_leak_auth_posture`（`tools/tests/core/test_app_factory.py`）验证返回体不含 `auth`/`enabled`/`totp_encryption_key_set`。`main.py:214` 改后 `py_compile` 通过。

- **P1-2 / C-16 部分治理（方向 C）**：仅治真代码味——`user_service` 管理员删号级联清理原用 `text(f"DELETE FROM {table} WHERE user_id=:i")` 动态拼接表名（f-string 插值），改为三条字面量 `text()` 语句（表名取自固定白名单，无注入风险）；顺带修正 `await self.db.delete(target)` 原被误缩进进 `for` 循环（每表执行一次）的隐患，移出循环（同事务内 `db.delete` 幂等，行为不变）。其余 23 处 `self.db.execute` 均为参数化 SQLAlchemy Core 查询（非注入风险，纯架构债），按方向 C 骑乘 C-17 上帝模块拆分时下沉 repository，不在 1.0.0 前单独全量重构。`py_compile` 通过；`app/services` 内已无 `text(f"` 动态 SQL 残留。

- **P1-3 门面与验证器收口（按代码重释；AR-M1…X1 原定义已随初版 SSOT 删除）**：子项① 清理死代码——`app/core/validators.validate_email` 全仓零调用（email 实际由 schema 的 pydantic `EmailStr` + `validate_email_length` 承担），删除该函数及其在 `tools/tests/core/test_validators.py` 的测试类；保留 `MAX_EMAIL_LENGTH` 常量（仍被 `auth`/`password_reset` schema 引用）。`py_compile` 通过，`test_validators.py` 13 passed，全仓无 `validate_email` 残留引用。后续子项（email 校验一致性审查、门面 facade 勘察）待继续。

- **P1-3 子项② email 校验一致性审查（已完成，不改宽松约定）**：结论——输入侧（`UserBase`/`RegisterRequest`/`ResetRequestCreate` 等）用 `EmailStr` 强格式 + `validate_email_length` 长度上限（MAX_EMAIL_LENGTH=100），双保险；输出侧 `UserOut.email: str` **仅长度校验、不强制格式**，属有意设计（历史/测试数据可能用保留域名 @test.local/@example，改回 `EmailStr` 会让管理员用户列表因 422 变空）。新增 `tools/tests/schemas/test_email_validation.py`（8 passed）锁住两套行为作回归护栏，重点护栏 `UserOut` 不被误改 `EmailStr`。

- **P1-3 子项③ façade 勘察（已完成，未改代码）**：DI 门面主体健康——`app/dependencies_services.py` 集中 32 个 `get_X_service` 工厂，绝大多数 router 经 `Depends(get_X_service)` 注入，路由聚合（`app/api/v1/__init__.py` 单一 `api_router`）也干净。发现门面泄漏（绕过 facade 手搓 service）：`TOTPService` 无工厂→`feature_visibility.py` 内联 `TOTPService(db)`；`AuxilioService` 有工厂但 `auxilio.py` 仍内联 3 处；`WorkbenchService`/`ContributionService` 无工厂→`workbench.py` 内联 2 处；`community.py:122/671` 直接 `Depends(get_db)` 手搓查询（待确认是否真无 service 可代）；`middleware/rbac.py:111` 非 Depends 上下文另行评估。

- **P1-3 子项④ façade 收口（方向 B 首点，已完成）**：补齐缺失的 `get_totp_service` 工厂（`app/dependencies_services.py`，与 `get_auth_service` 同级、注入请求级 `AsyncSession`），并将 `app/api/v1/feature_visibility.py:93` 的 `totp = TOTPService(db)` 改为经 `Depends(get_totp_service)` 注入；同步清理该 endpoint 因改走 facade 而变为死代码的 `db` 参数与 `AsyncSession`/`get_db`/`TOTPService` 三处 import。`py_compile` 通过；router 层已无 `TOTPService(db)` 内联；`test_totp.py`/`test_totp_service.py`/`test_app_factory.py` 共 21 passed。余下泄漏（auxilio/workbench/community）待后续点收口。

- **P1-3 子项④ façade 收口（续点 A · workbench，已完成）**：新增 `get_workbench_service`/`get_contribution_service` 工厂（`app/dependencies_services.py`，与既有工厂同范式注入请求级 `AsyncSession`）；将 `app/api/v1/workbench.py` 三处 endpoint 内联 `WorkbenchService(db)`/`ContributionService(db)` 改为经 `Depends(get_workbench_service)`/`get_contribution_service` 注入，并删除相应 endpoint 因此变死的 `db` 参数（其余 endpoint 仍用 `db`/`AsyncSession`/`get_db`，保留）。`ContributionService`/`WorkbenchService` 仅作参数类型注解，import 保留。`py_compile` 通过；router 层已无 `WorkbenchService(`/`ContributionService(` 内联。

- **P1-3 子项④ façade 收口（续点 B · auxilio，已完成）**：`app/api/v1/auxilio.py` 的 `chat` endpoint 注入 `service: AuxilioService = Depends(get_auxilio_service)`（工厂早已存在），将 3 处内联 `AuxilioService(db)`（append_user_message / create_conversation_with_user_msg / persist_assistant_message）收敛为同一注入实例；`db` 参数因该 endpoint 仍需裸 `db.execute`/`db.add`/`db.commit` 与 `auxilio_agent.run_chat(db,...)` 而保留。`py_compile` 通过；router 层已无 `AuxilioService(` 内联。

- **P1-3 子项④ façade 收口（续点 C · community，勘察结论：延期）**：`community.py:122`（`list_members`，FTS + JSONB 裸查询）与 `community.py:671`（`list_tags`，裸查询 + Python 聚合）均为**无 service 包裹的裸查询 endpoint**，全仓无 `list_members`/`list_tags` service 方法可代。最小 facade 收口（仅走现有工厂）不适用；若要做需新建 service/repo 方法抽取查询，属 C-16「service 直查下沉」/ C-17 上帝模块拆分范畴，不在本次最小收口内——判定延期，不改 community.py（与 C-16 方向 C 不越界口径一致）。

- **Auxilio v1 上线（LLM 对话重构收口）**：LLM 对话升级为「Auxilio v1」卡片（`widgets/llm-widget.tsx`，primary 左主列、对话优先布局）；头部「用量与设置」统一按钮展开用量统计 + 模型接入设置面板；工作台布局改为问候条顶部全宽 + Auxilio v1 左主列 + 其余功能右栏；删除旧 `/tools/auxilio` 分析页与工具区入口（前后端可见性注册表同步删 `tools-auxilio`、`wb-assistant-chat` 并入 `wb-llm-usage`）。

- **工作台（Workbench）像素化（方案 A 完整融合，FrontDoc-UID §15.12）**：`/tools` 页根已带 `pixel-page`，本次把可见工作台推入融合层——① 9 个 widget 盒装卡（greeting/today-tasks/github-heatmap/llm-widget/quick-notes/pomodoro/exam-countdown/llm-usage-stats/assistant-chat）`card-minimal`→共享 `<DnaCard corner={…}>`（角标 HI/TSK/GIT/AUX/NOTE/FCS/EXM/MEM/CHAT），非嵌入态独立卡保留 `card-minimal` 避免 DnaCard 嵌套；② `today-tasks` 任务列表 `<ul>/<li>`→**A 索引铁路** `.idx-rail`（序号/标题/元数据含逾期态/箭头），新增 `.dna-card .idx-rail .idx` 作用域遮罩跟随卡面；③ 顶部 4 CTA 转 `pixel-outline`、「清空」转新增 `pixel-danger`，各 widget 内按钮（刷新/用量入口/保存/newChat/发送/番茄钟三键/便签新增）统一转 `pixel`/`pixel-outline`；④ 顶部新增可见 `<SectionMarker>[ 01 ] 工作台</SectionMarker>`；⑤ `globals.css` 新增 `.btn-pixel-danger`/`.btn-pixel-danger-sm` 与 `.dna-card .idx-rail .idx` 覆盖。`ts-check` 持基线 10 错、`lint` 持基线 3 错、next build 通过，无新增回归。

- **P1-6 / C-19 前端数据获取收敛（共享原语）**：新建客户端共享原语 `src/shared/hooks/use-api-request.ts`——`apiRequest<T>(path, init?)` 薄封装（自动 JSON 序列化 body + Content-Type、统一错误提取兼容 `message`/`error`、网络异常兜底、不抛异常返回 `{ok,status,data,error}`）+ `useApiRequest<T>(path, options?)` hook 版（data/error/loading 态 + `run()`/`immediate`）；新增 `isRawBody` 检测，对 `FormData`/`Blob`/`URLSearchParams` body 原样透传以支撑文件上传。与后端 `server-only` `backend-client.ts` 互补，构成全栈请求原语对。
- **P1-6 / C-19 前端数据获取收敛（全域迁移·覆盖）**：按用户拍板的 **B 策略**（组件内联 fetch 仿 `useFollow` 抽专用 `use-*` hook；已是 `use-*` 的就地换 `apiRequest`）全域迁移，覆盖 community（15 文件：6 manager + 8 非 manager + notification-bell）/ admin-*（14）/ tools/*（11，含 exam/task/dev-center）/ auth-profile（7）/ events（2）/ about（1）/ workbench（5，仅非 SSE 部分）/ shared-hooks（3）/ misc（3），合计约 61 文件。每文件 `pnpm ts-check` 全程 10 基线零新增，调用方无感。
- **P1-6 / C-19 前端数据获取收敛（闭环结论）**：客户端裸 `fetch(` 全域清零，仅余受控排除项（BFF `route.ts` / `server-only` `backend-client.ts` / 原语自身 / SWR 基础设施 `swr-provider`·`use-auth` / `assistant-chat` SSE 流式），C-19 客户端收敛彻底闭环。

---

### Known Limitations

- **门槛#5 外部监控/可观测性有意延后（风险接受）**：1.0.0 不含集中式 APM / 外部告警链路（Prometheus `/metrics` 端点已具备，但缺 Grafana / Alertmanager 等外部看板与告警）。依据 SSOT 门槛#5 决策：当前用户规模 <200，运维风险可接受，不阻塞 1.0.0；规模化触发后立项（见 P2-4 / EX-1）。发布后须由运维按 `BackDoc-SLO.md` 自行接入监控，本项不作为 1.0.0 验收项，特此显式记录以免事后误读为遗漏。
- **上帝服务拆分（C-17）与 repo 巨型文件（C-18）延后至 1.0.0 之后**：`user_service.py` / `auth_service.py` / `community_repo.py` 等仍 >700 行，属已知架构债，已在 SSOT 降为 P2（"查询层治理"专题，分阶段可回滚），不在 1.0.0 验收范围。
- **DM 私信 / 相册延后至 P1 波次**：依 D10 边界拍板，1.0.0 不含。

## [0.9.9]

### Security

- **ER-01** 社区 `tags` 过滤参数化（`community_repo.py`），消除 SQL 注入气味；**ER-17** 社区 IP 匿名化哈希密钥配置化（`COMMUNITY_IP_HASH_SECRET`），缺失/过短启动 fail-fast。
- **ER-18** 修复 Auxilio 工具用量越权获取全站数据（`get_api_usage_stats` 加 `user_id` + `is_admin_role` 门禁）；`workbench /stats/api-usage` 改强制管理员 + 2FA。
- **ER-19** LLM 提示注入结构化隔离（`wrap_user_profile_field` / `wrap_untrusted_tool_result` 显式标注 UGC/工具结果「不可信、严禁当指令」）。
- **ER-20** RBAC 缓存失效 fail-open → fail-closed（高危路径 `raise_on_failure=True`），消除降权后权限残留窗口。
- **管理员强制 2FA（P0）**：新增 `require_admin_2fa` 工厂；admin 四域 + workbench 接入（未启用即拒 `TWO_FACTOR_NOT_SETUP`）。修复原 `Depends(require_admin_2fa)` 误传工厂函数本身致门禁在 HTTP 层完全失效的真实安全缺陷——5 处改 `Depends(require_admin_2fa())`，`test_http_admin.py` 5/5 全过。
- **ER-26** 补齐深遗留：`requirements.txt` / `requirements.lock` / `requirements-dev.lock` 三处 cryptography 约束由 45.0.7 同步升至 50.0.0（CI 实际装这两锁，此前仍含 13 条 CVE-2026-*）。

### Performance

- **ER-16** 社区帖子列表交互标记 N+1 批量预取（`get_interaction_target_ids`，2N→2）。
- **ER-21** 关注用户列表计数/关注态 N+1 批量预取（`bulk_counts` + `bulk_is_following`，~3N→3）。

### Added

- **工作台 LLM 化**（规划：工具页→工作台改造方案）：Auxilio 升级 LLM Agent（OpenAI 兼容 + Anthropic 双协议 SSE 流式、7 个 Skills 工具调用、无 key 自动降级规则模式）；`conversations` / `chat_messages` 表；前端对话 UI（流式打字机 + 工具调用状态卡 + 历史会话）；LLM 用量统计 + 用户级 API Key（`llm_configs`，AES-256-GCM 复用 TOTP 加密原语）；新增 `GET /workbench/stats/llm-usage`、`GET/PUT /workbench/llm-config`。
- **功能模块可见性管理**（规划：功能模块可见性管理方案）：后端 `feature_visibility` 路由（GET 公开 + PUT root + 2FA 校验 + 审计，复用 `settings` 表、无新表/迁移）；前端全组件可见性注册表（37 组件 5 组）+ `VisibilityGate` + 导航/user-menu 改造 + 管理面板。
- **测试体系加固（ER-02/11/12）**：repo 层真实 DB 集成测试 3 文件 21（community 8 / events 6 / tools 7）；HTTP 层 3 文件 + `test_http_admin` 共 24+5；安全/合规服务单测 12（`test_compliance_services` 7 + `test_admin_2fa` 5）；E2E 改 nightly 全栈（ER-14）。
- **并发/竞态集成测试（ER-44）**：`test_concurrency_integration.py` 8 测试（真实 Redis + PG，`asyncio.gather` 并发）：限流 30 并发恰 5 放行（Lua ZSET 原子性）、黑名单同/异 jti 幂等与隔离、令牌并发轮换 ×10 同 family、revoke 与 refresh 终态一致。
- **覆盖率门禁（ER-45）**：`diff_coverage.py`（仅标准库，新增行覆盖率 <80% 即 exit 1）+ ci.yml PR diff gate；`pytest.ini` 移除全局 `--cov`；`.coveragerc` fail_under 70→72。

### Changed

- **社区 God Module 拆分收官（ER-15 Phase 0~4）**：`community_utils` 提取（Phase 0）→ 通知事件化（Phase 1）→ 互动服务拆分 `community_interaction`（Phase 2）→ Post/Comment/Notification/Favorite/Feed 服务（Phase 3）→ Category/Report/Series/Feed 服务（Phase 4），删除 `community_service.py`；API 契约不变、432 passed 无回归、OpenAPI 零漂移。
- **错误码业务自治**：Auth/Community/Event/Authorization/User 5 域 `errors.py`（51 处调用点，`ErrorCode.<域>.X` 形式不变）。
- **治理 / 可观测 / 文档（ER-04/05/06/08/09/10/31 + DocGov-C / CodeGov-B1 / F2 / AL-1）**：OpenAPI 契约门禁修复 + 基线重冻 176 路由（ER-04）；生产 `LOG_PROFILE=prod`（ER-05）；`/metrics` Prometheus 端点（ER-06）；死链审计脚本 + CI（ER-09）；前端覆盖率 + PR diff-coverage 80%（ER-13）；E2E nightly 全栈（ER-14）；路由层直写收敛 `WorkbenchService` / `AuxilioService`（CodeGov-B1）；BFF 安全边界 CI（AL-1）；根文档索引补登演变历史（ER-31）；Node 统一 22；`uv.lock` 重生成。
- **运维与发布部署护栏（ER-29/33~40）**：compose 全服务 `mem_limit`/`cpus`/healthcheck/优雅停机/日志卷；多 worker（`--workers`，exec 形式保优雅停机）；`REQUIRE_REDIS_FOR_SECURITY=true`；`DB_AUTO_CREATE_DATABASE=false`；密钥必填守卫（`SECRET_KEY`/`TOTP_ENCRYPTION_KEY`/`AUTH_SESSION_SECRET`）；`check_version_sync.py` + `make check-version` + e2e.yml 四源版本 CI 校验（ER-33）。
- **代码质量与架构（ER-22/24~27/30/32）**：`constants.py` 集中 12 常量（ER-24）；浏览计数 Redis 原子 + 异步批量落库（最终一致，ER-22）；发布与迁移解耦（独立 `migrate` 服务，ER-30）；循环依赖去味（`user_service`/`exception_retention` 惰性提顶层，ER-27）；cryptography 50.0.0 清 CVE（ER-26）；`tools/docs` 索引修复（ER-32）。
- **ER-28 RBAC 单向解耦核查（架构质量）**：`sys.modules` 探测确认 `rbac_service→rbac_assignments→rbac_seed_data`、`rbac_init→rbac_seed_data` 为严格单向 DAG，无任何反向/循环依赖，「四模块互相 import」描述已过时；AL-6 的 RBAC 单向解耦目标已达成，无需代码改动（2026-08-11 结论）。
- **ER-46 测试目录结构核查（测试）**：评估后维持 `tools/tests` 与 `app/` 分离的现有布局——迁移影响 39 处代码内引用 + 6 个文档/CHANGELOG 引用 + conftest `ROOT_DIR` 层级 + import 方式 + CI 路径，成本高风险低，与「可低优先」定位相符（2026-08-11 结论）。
- **仓库根目录清理（CS-01，P1 清理）**：根 `.gitignore` 追加 `*.txt` 临时日志段 + `.trae-cn/`；`phase3-*.json` 阶段产物归档移出根目录；`dump.rdb` 等已忽略产物按需清理（2026-08-13 收口）。
- **前端消费者契约（ER-47）**：`openapi-typescript` 生成 `backend-api.d.ts`（12387 行入库）；`backend-client` 引用生成 schema，ts-check 拦截字段漂移，修 5 个 auth 路由 + 测试 mock；ci.yml API types drift gate。
- **测试基础设施（ER-41/43）**：消除固定 id=1 依赖（新增 `admin_user` fixture，19 处硬编码 `1` 替换）；服务单测改真实 `__init__(db=mock_db)`（9 处 `Service.__new__()` 重构为 fixture）。
- **架构快赢（ER-55/56）**：`config.py` 按域拆 6 子模型（database/security/web/rate_limit/ops/business），`Settings` 多继承保持 `settings.X` 扁平；`events.py` 复用模块级应急 loop 消除启动期反复 `asyncio.run`；`COMMUNITY_LIMITS`/`MENTION_PATTERN` 迁入 `constants.py` 单一来源。
- **版本四源对齐 0.9.9（ER-10）**：pyproject / `__init__.__version__` / package.json / uv.lock 统一。
- **仓库死代码/死配置/临时文件清理（C-1~C-6，2026-08-17）**：前端 0 字节临时文件 `git rm --cached` + `_tmp_*` 忽略（C-1）；删后端 `.coverage.Mac.*` 残留（C-2）；删 `pyproject.toml` 死配置段 `[tool.basedpyright]`（C-3）；删前端死代码 `mail.ts` + `nodemailer`/`@types/nodemailer` 依赖 + 清理 `index.ts` 注释（C-5，F-A1）；删一次性 Alembic 修复脚本 `scripts/sync_alembic_version_ids.sql`（C-6，F-A2）；根仓 `be_err.txt` 等经核实不存在（C-4，CS-01）。
- **依赖声明双轨收敛为 uv 单源（C-7，N-07/CS-05）**：`pyproject.toml`+`uv.lock` 为唯一来源，`requirements*` 六份由 `uv export` 重新生成；`pyproject` 增 dev extra；Makefile 加 `deps-export`；`test_dependency_manifest.py` 改验 `pyproject ⊆ uv.lock`。
- **三份 .gitignore 公共段漂移补齐（C-8，N-04）**：根/后端/前端 `.gitignore` 补齐 `.devlogs/`/`.dev.pid`/`.trae-cn/`/`.workbuddy/`；新增 `scripts/check/check_gitignore_sync.py` + `make check-gitignore-sync`（正/负向测试通过）。
- **CI 系统双轨定位（C-9，N-08）**：保留 `Jenkinsfile` 作等价备用；`RootDoc-Deploy.md` 新增 §八 CI 分工表（ci.yml 主验证门禁 / Jenkinsfile 备用+ER-09），原 §八顺延 §九。
- **三份 .env.example 职责矩阵（C-10，N-14）**：17 组变量职责矩阵入 `RootDoc-EngConv.md` §5.1（含前端遗留变量说明）。
- **文档地图与状态修正（C-11/C-12/C-13，F-*）**：孤儿调研文档 `docs/公共组件调研报告.md` 登记入 `docs/README.md` 文档地图（C-11，F-B1）；社区重构文档 `BackDoc-Refactor-CommunityService.md` 状态改"已完成"+§8 排期+测试路径修正+索引同步（C-12，F-8/F-B3）；历史分卷 `项目演变历史-0.9.5/0.9.6/0.9.7.md` 合并为 `项目演变历史-0.9.5~0.9.7.md` 并删三卷、同步索引（C-13，F-B2）。
- **前端 CHANGELOG 补 0.9.9 锚点（C-14，F-4 关联）**：`CS-Web-Frontend/CHANGELOG.md` 补 `[0.9.9]` 段+链接+header 边界说明（权威以根仓 CHANGELOG 为准）。

### Fixed

- **tags JSONB 过滤根因修复**：列类型 `JSON().with_variant(JSONB)` 时 `contains` 退化为字符串 `LIKE` 且实际调用抛 `invalid input syntax for type json`；统一 `type_coerce(列, JSONB).contains([tag])` 走 `@>`（5 处同源：community_repo.py:113 / community.py:121 / event_repo.py:36 / tools_repo.py:40 / tools_repo.py:235）。
- **组件注册表 500**：`POST /api/v1/tools/component-registry` 误声明 `response_model=dict` 与返回 `ComponentItemOut` 不匹配，移除 `response_model` 后恢复（tools.py:606）。
- **全量测试失败清零（2026-08-11，10 个全部定位修复）**：dependency_manifest cryptography 双源漂移、maintenance_tasks monkeypatch 目标、phase4 view_count 异步、rate_limit Redis 键跨运行残留、api/v1 分页断言补 `total_pages`、queue_worker 闭包 `Function.name` 对齐；终态 432 passed / 0 failed / 1 skipped。

### Docs

- **文档冲突修正（版本事实 0.9.8 → 0.9.9，2026-08-17）**：`文档冲突审查` 多份页面版本号对齐 0.9.9——待办 F-11 四源版本（F-1）、`RootDoc-Deploy`（F-2）、根 README（F-3）、`api-reference`/`README` 0.9.8 冻结契约标注（F-4）、Onboarding 进度（F-5/F-10）、多份后端文档页眉刷新 0.9.9（F-6）随上述 C-* 动作一并修正；社区重构文档状态（F-8）见 C-12。剩余 F-9（alembic heads 实测复核）转入待办 `plan.md`。
- **规划长文归档处置（C-20，2026-08-18）**：`docs/plans/` 两份规划（工具页→工作台改造方案、功能模块可见性管理方案）落地结论均已归档于 `[0.9.8]`/`[0.9.9]` Added，无需重复登记；未完成残余项（LeetCode 热力图、每周复盘卡、系统状态角标、浏览器 Notification 可选增强、数据导出、可见性定时上下线）移交 `docs/项目待办事项.md`（2026-08-18 并入 `plan.md`，见 C-21）；删除 `docs/plans/` 文件夹，同步根文档地图（`docs/README.md`）与 `docs/README.md` 引用。
- **待办 SSOT 合并（C-21，2026-08-18）**：原 `docs/项目待办事项.md`（待办 SSOT）经全量条目对照并入 `plan.md` 后删除——已迁移条目（P0/P1/P2/P3 主体）按重排结果生效；未迁移条目新建「附录 A」收纳（AR-M3、F-9、LeetCode 热力图、可见性-定时上下线、ER-49/50·51/52/54·57、Phase 4 纵深）；同步修正 D10（已拍板：Wiki/活动评价纳入 1.0、DM/相册延后 P1）与 AR-S2（轻量闭环已落地）结论；重排文件升级为待办唯一权威跟踪（SSOT）；全仓 14 个文档引用点统一改指新文件名。
- **文档治理收口固化（DocGov，2026-08-09 批次，2026-08-19 补登）**：系统性跨仓死链修复（13 处 + 1 提及，根→子仓 `../CS-Web-*`、子仓→根 `../../../docs/`、子仓↔子仓 `../../../CS-Web-*/tools/docs/`）；坏锚点修复 3 处（`BackDoc-Infra` `#六迁移验证`→`#六迁移验证migration_verification`、`RootDoc-MigEval` 全角 slug 归一，共 2+1 处）；ADR 抽离 `RootDoc-ADR.md`（设计决策 SSOT）并解除活文档对归档演变历史的链接（17 处 markdown + 1 处代码注释）；超大文档章节速查导航注入（5 份 600+ 行：`FrontDoc-01-Arch`/`BackDoc-01-Arch`/`BackDoc-Infra`/`FrontDoc-UID`/`FrontDoc-Ops`），幂等脚本 GitHub-slugify 生成；版本号四源同步约定（pyproject/`__version__`/package.json/uv.lock，改版本须四处同改）+ 术语一致约定（repo 层「子仓库(submodule)」、代码内「子模块/模块」）固化入 `docs/README.md` §3 反模式；`monorepo-doc-audit` Skill 锚点腐化审计脚本固化（全角标点 slug 口径）。复跑双审计确认 0 死链 + 0 坏锚点。

---

## [0.9.8]

### Added

- **工作台（Workbench）前端模块**：个人待办、番茄钟播放器、GitHub 热力图、API 调用统计、考试倒计时、快捷便签、学习助手对话等 widget（注册表配置驱动）。
- **Auxilio 学习助手**：基于规则的技能 + 可选 LLM（OpenAI 兼容 / Anthropic 双协议流式），SSE 流式对话，会话持久化。
- **后端路由与服务**：`/api/v1/workbench/*` 与 `/api/v1/auxilio/*`（`contribution_service` / `auxilio_agent` / `llm_client`）、`api_usage` 统计中间件；数据表 `contribution_cache` / `api_call_logs` / `conversations` / `chat_messages` / `focus_sessions`；可选 LLM 配置（`LLM_PROVIDER` / `LLM_API_KEY` / `LLM_BASE_URL` / `LLM_MODEL`）。
- **中文全文检索可靠化（FTS）**：Alembic 迁移 `chinese_fts_zhparser`（DO $$ 条件安装 zhparser + chinese 配置，不可用时回退 simple）；community 改用 `settings.FTS_CONFIG`；`docker/db` 自定义镜像。
- **分页契约**：`PaginatedResponse` 增 `total_pages`；`PaginationParams` 支持 `page`/`page_size` 别名。
- **i18n 收尾**：约 800+ keys、24+ namespaces（admin-events/roles/notifications/join/logs、communit&#x79;*、tools*、events、auth 等）；经核查前端 `.ts/.tsx` 已无硬编码中文、无 snake_case 后端字段残留。
- **R14 备份中断修复**：compose 新增 `backup` sidecar（每日 03:00 `backup_db.sh`，保留 14 天）+ `backups` 持久卷。
- **L9 数据保留策略**：`data_retention.py`（登录 90 天 / 审计 365 天，advisory lock 防多实例重复）；`LOGIN_HISTORY_RETENTION_DAYS` / `AUDIT_LOG_RETENTION_DAYS`。

### Changed

- 部署拆分：`Makefile dev-up` 改 tmux 统一会话（`cs-dev`）；前端风格 camelCase 全量统一（0 命中残留）；安全静态扫描脚本 `scan_security.py` 接入 CI（G1 门禁补充）。
- 文档重叠核查：`CLAUDE.md`/`AGENTS.md`、`MigEval`/`MigV`、`FrontDoc-Ops`/`BackDoc-03-Conv`、`RootDoc-EngConv` 分工清晰不重叠，无需合并；前端 `tools/docs/` 补 `README.md` 索引。

### Fixed

- **前端构建体积优化**：`.build` 由 4.4G 降至 44M（清理 Turbopack 缓存 + 统一 tsup 输出 `dist/server.js`）；修复 `tools/scripts/*` 的 `projectRoot` 路径 bug（误指 `tools/` 而非根）。
- **BFF 健康检查转发路径 bug**：`/api/health` 改转发 `${BACKEND_URL}/health`（后端 root 路由，非 `/api/v1/health`）。

### Docs

- **P2/P3 过时段归档**：R1（SQLite 写瓶颈）/ R10（多实例速率限制）/ R20（单实例扩展）/ L6（PWA）/ L9（数据保留）等经代码核查已实现；部分条目因架构演进（前后端分离、BFF 收口）已过时，从待办移除归档。

---

## [0.9.7]

> 含 0.9.5 / 0.6 / 0.7 版本号演进 + 1.0.0 准备期 + P0/P1/P2 闭环（2026-08-06）。

### Changed

- **版本号演进**：0.9.5 / 0.9.6 / 0.9.7 连续升至 0.9.7（前端 `package.json`、后端 `__version__`、前端 `CHANGELOG` 锚点同步；后端 `__version__` 由 1.0.0 校正回归至 0.9.x 语义版本线）。
- **1.0.0 准备期 Blockers/GA 闭环**：B3 前端容器移除 `SQLITE_DB_PATH` 统一纯 BFF；G1 `pnpm audit` 改阻断；G2 固化 pytest 依赖（对齐 `requirements-dev.lock`）；G3 冻结 `/api/v1/**` 契约（`openapi.baseline.json` 159 路由 + `make contract-check`）；G4 onboarding 手册 + 文档顶部真实进度标注。
- **B1 纯 BFF 收口**：删除前端 `src/modules/*/server/` 9 模块 79 文件 + `src/shared/db` + `audit.ts`（孤儿死代码，业务流量早已薄转发后端）；通知事件总线 `appBus` 移除（无 `emit` 调用）；1.0.0 Blocker B1 闭环。

### Added

- **P0 闭环**：Phase 6 社区搜索 GIN+tsvector + 事件总线跨实例（ADR-014，arq/Redis 广播，`MULTI_INSTANCE` 开关）；PRR-P0-1 安全关键路径 Service 单测 63（password_reset/verification/totp/oauth/email）；PRR-P0-2 备份脚本 `backup_db.sh`（RTO=4h/RPO=24h）；PRR-P0-3 SLO 可观测性基线 `BackDoc-SLO.md`；P0-后端CI GitHub Actions `ci.yml`（与 Jenkinsfile 对等）。
- **P1 闭环**：`data/` 占位固化；文档对齐真实态；前端 SQLite 清除；CI 集成测试；前端 CI 漏洞阻断；前端仓库清理；前端大页面拆分；新手手册 `Onboarding`；pytest 依赖固化；方案B 波次2/3 收敛；密钥轮换 runbook `BackDoc-KeyRotation`；Alembic downgrade 往返 + 多 head 修复；Redis+workers 校验；Dependabot；`console.error` 清理；健康检查 `/health/events`、`/health/security`。
- **P2 闭环（1.1 规划项提前完成）**：CI 集成测试手动触发 + E2E（PRR-P2-7）；OTel 导出 `otel-collector`（PRR-P2-8）；前端 SWR（PRR-P2-9）；邮件 arq 队列（PRR-P2-10）。

### Fixed

- **验收-3** SQLite 归档 + Alembic 单一 head（`d6e7f8g9h0i1`）；**验收-4** 测试全绿（前端 108 passed / 后端 268 passed 41 skipped）；Phase 1 BFF 验证 1-6 全过（修复 9 个契约 bug）。

### Docs

- **P2 真伪核查归档**：SI5 TOTP_ENCRYPTION_KEY 断言 / 限流 jti Redis 降级 / ADR-014 事件总线 / Phase 2-5 Drizzle 已过时 等经代码核查确认已实现或过时，从待办移除。

---

## [0.9.6]

### Changed

- 版本号由 0.9.5 升至 0.9.6（前端 `package.json`、后端 `__version__`、前端 `CHANGELOG` 锚点同步）。

---

## [0.9.5]

### Changed

- 版本号统一升至 0.9.5（前端 `package.json`、后端 `__version__`、前端 `CHANGELOG` 锚点同步）；后端 `__version__` 由 1.0.0 校正回归至 0.9.x 语义版本线。

---

## [0.9.1]

> 含 0.9.1 发布 + 0.9.2–0.9.4 连续迭代（2026-07-29 ~ 2026-08-05）。
> 注：0.9.2–0.9.4 为 0.9.1 发布后、0.9.5 版本号统一前的连续迭代期，未打独立 patch 版本，其内容（文档整合、前后端分离迁移历史、Repository 收官、前端重建、前端架构准则、数据迁移、方案B、设计优化、i18n、文档合并、超长页面拆分）已并入本节。

### Added

- **ADR 架构决策基线（ADR-001~013/015/016，部分已随前后端分离演进）**：Next.js 全栈（已演进为前后端分离，后端 FastAPI+PG 承载业务）/ 模块化分层 / RBAC / SQLite 写瓶颈应对（已迁 PG）/ 事件驱动通知 / Markdown 安全净化 / API 无版本前缀 / 细粒度 RBAC / 单节点部署（已具备多实例骨架）/ 事件监听器显式初始化 / Repository 抽象层 / TOTP 2FA + GitHub OAuth / 活动系统。完整 ADR 记录见 `RootDoc-ADR.md`。
- **0.9.1 功能**：社区系统（版块/主题/回复/楼中楼/Markdown/点赞收藏/@提及/搜索）、技术文章（系列/目录）、内网考试（判分/排名/组卷）、学习资源站、协会任务发布、Auxilio 规则引擎 Agent、活动系统（CRUD/报名/签到/归档/月历）、用户公开主页/技术档案、成员名录、入社申请、全站公告、站内通知。
- **安全加固**：TOTP 2FA（管理员强制）+ GitHub OAuth + jti 防重放；密码策略升级；细粒度 RBAC；全站安全响应头（CSP/HSTS 等）；速率限制精细化；敏感数据脱敏；SQL 注入审计 100% prepared statement；统一输入验证（zod）；Markdown 白名单净化；对象级权限（IDOR）；登录历史+异常告警；会话管理增强；高危操作二次确认；依赖漏洞扫描；Cookie `__Host-` 前缀；社区图片 session 访问控制；安全审计日志。
- **架构与工程质量**：模块化架构 + 事件总线；Litestream 流式备份；pino 结构化日志；健康检查 `/api/health`；请求 ID 注入；错误率监控 / Sentry 可选；CI build+审计；单元测试 308 + E2E 25（Playwright）；用户等级/积分；Git hooks+CI；441+ 单测全绿。
- **基础设施**：Docker + Caddy 部署；Litestream 本地/S3 备份；Cloudflare Tunnel。

### Changed

- 统一错误处理（`AppError` + `ERROR_STATUS_MAP`）；提取 EASE 动画常量；19 页面统一 CollapsingHero；安全头迁移 `proxy.ts`；server-only 边界澄清；`AuditContext` 下沉 `shared/types`；社区三模块合并 community；App/API 路由重组；TopicDetail 拆分；生产启动强制校验；模块级权限守卫 `requireModuleAdmin`；活动日历双视图。
- **前后端分离迁移（历史痕迹，2026-08-01）**：前端由全栈单体降级为 BFF 薄转发，后端 FastAPI+PG 承载全部业务；Drizzle/SQLite 36 表 → SQLAlchemy/PG 42+ 表；Phase 0~6 全量迁移（含 scrypt→bcrypt 懒升级、中文 FTS GIN+tsvector、事件总线跨实例 ADR-014）。原迁移叙事已合并，本文件不再复述细节。
- **数据迁移 SQLite→PG（2026-08-05）**：业务数据全量入库、外键完整、类型转换正确、UUID→Integer 主键重映射；7 项验证全过；迁移脚本 `migrate-sqlite-to-pg.mjs` 已实现（后随 BFF 收口删除）。
- **方案B 统一 camelCase 传输契约（2026-08-05）**：后端 `TZModel` camelCase；前端 `backend-client` 翻译层；修复 9 个联调缺陷；全栈 camelCase 统一完成。
- **前端重建/架构/i18n/设计优化/文档合并/超长页面拆分（2026-08-03~08-05）**：前端重建适配 community v2；`RootDoc-FEArch` 定稿；i18n 11 主页面 + admin；前端设计评审 13 项修复；超长页面拆分（profile 1303→290 等 8 页面 <500 行，29 passed）；文档合并去重（`FrontDoc-General`→`RootDoc-FEArch` 等）。

### Fixed

- **ADR-016** 活动日期格式比较缺陷；**ADR-017** 跨模块日期比较；**ADR-015** 2FA 端点限流/Origin 校验、GitHub OAuth 绕过、密码重置事务、默认弱口令等；**ADR-013** 事件监听器隐式初始化致通知静默。
- **安全审计修复（OWASP Top 10）**：🔴严重 0 / 🟠高 4 ✅ / 🟡中 7 ✅ / 🟢低 5 ✅；`ROLE_MODULE_MAP` + `requireModuleAdmin`、HKDF-SHA256 TOTP 密钥、CSP nonce、`AUTH_COOKIE_NAME __Host-`、pino 日志替换 `console.error` 等。

### Docs

- ADR 记录 19 条（含 ADR-014 跨实例事件总线于 2026-08-06 落地）；风险登记表 R1-R20。
- 文档体系：`FrontDoc-Ops` / `FrontDoc-01-Arch` / `FrontDoc-02-Sec` / `Onboarding` 整合；`RootDoc-*` 根级文档建立。

---

## 编号体系速查表

| 前缀                            | 含义                                   | 主要出处                   |
| ----------------------------- | ------------------------------------ | ---------------------- |
| `ADR-xxx`                     | 架构决策记录（Architecture Decision Record） | [0.9.1]                |
| `ER-xx`                       | 1.0.0 收口工程项（安全/治理/质量/测试）             | [0.9.9] / [Unreleased] |
| `PRR-*`                       | 1.0.0 发布就绪度审查项                       | [0.9.7] / [0.9.9]      |
| `Phase 0~6`                   | 数据迁移执行阶段                             | [0.9.1]                |
| `M1/M2…` `P1/P2/P3`           | 里程碑 / 文档合并优先级                        | plan.md       |
| `R1~R20`                      | 风险登记表（Risk）                          | [0.9.1]                |
| `L1~L10`                      | 法律/合规类待办条目                           | plan.md       |
| `F1~F3`                       | 前端设计评审项                              | [0.9.1]                |
| `D1~D4`                       | 前后端分离迁移决策                            | [0.9.1]                |
| `B1~B3`                       | 1.0.0 发布阻塞项（Blocker）                 | [0.9.7]                |
| `G1~G4`                       | 1.0.0 GA 缺口                          | [0.9.7]                |
| `CodeGov-*` `DocGov-*` `AL-*` | 代码/文档治理项、BFF 安全边界                    | [0.9.9]                |
| `C-1~C-21`                    | 0.9.9 时代清理/重构交付项（C-1~C-14、C-20、C-21 已执行归档，C-15~C-19 架构重构待办） | [0.9.9] / plan.md |
| `F-1~F-9`                     | 文档冲突审查项（F-1~F-8 已随清理修正，F-9 待办）      | [0.9.9] / plan.md |
| `N-01~N-14`                   | 规范化建议项（已落地部分见 C-*，残余 N-01/N-12/N-13/F-9 待办） | plan.md |

> 本文件（根 CHANGELOG.md）为全项目变更记录单一事实源；活文档（L0/L1/L2）引用历史请以本文件为准。待办跟踪唯一权威见 `plan.md`。
