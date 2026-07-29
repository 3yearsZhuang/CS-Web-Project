# 迭代路线图与模块规划

---

## 第一部分：迭代路线图

> 功能、安全、架构三大维度的迭代规划，基于项目当前状态与用户愿景重新编排。
> 核心方向：新建 /tools 工具集，深化社交互动，巩固安全与工程底线。
>
> 最后更新：2026-07-27

---

### 目录

- [一、功能迭代方向](#一功能迭代方向)
  - [/tools 工具集](#tools-工具集)
  - [社交与用户体系](#社交与用户体系)
  - [活动与运营增强](#活动与运营增强)
  - [内容与知识沉淀](#内容与知识沉淀)
- [二、安全迭代方向](#二安全迭代方向)
- [三、架构与工程化迭代](#三架构与工程化迭代)
- [四、分期路线图](#四分期路线图)
- [五、架构决策记录（ADR 摘要）](#五架构决策记录adr-摘要)

---

### 一、功能迭代方向

#### /tools 工具集

> 新建 `/tools` 页面作为功能入口。每个工具独立路由，共享用户系统与通知基础设施。

| # | 方向 | 描述 | 价值 | 成本 | 优先级 |
|---|------|------|------|------|--------|
| T1 | 内网考试系统 | 选择题 + 编程题在线评测，支持算法周赛和项目组考核。管理员组卷（题库管理、考试时间窗口、防作弊基础规则），用户答题后自动判分+排名。参照 OJ 轻量版设计 | 高 | 高 | P0 |
| T2 | 学习资源站 | 按技术领域（前端/后端/AI/安全/设计等）分类浏览。所有用户可提交资源链接，**复用论坛审核模式**（发布→status=draft→管理员审核通过后公开）。支持检索、分类筛选、按时间/热度排序 | 高 | 中 | P0 |
| T3 | Auxilio（辅助学习成长 Agent） | 内网 AI 助手，为用户提供个性化学习路径规划。核心数据源：**考试系统的历史成绩 → 知识薄弱点画像** + 资源站的内容索引 → 推荐学习路线。初期可仅做规则引擎（薄弱标签+对应资源推荐），后续可选接入 LLM API 增强交互。用户画像只读不写，不存储敏感推理数据 | 高 | 中 | P1 |
| T4 | 协会任务发布页 | 类似冒险者工会的任务板：管理员发布任务（贡献文档/分享讲座/维护项目/帮助新人等），设定奖励。成员领取任务并完成后获得积分或徽章奖励。积分联动用户等级体系 | 中 | 高 | P2 |
| T5 | 内网聊天交流工具 | 站内实时/近实时消息，支持群组和一对一。**注意：SQLite 单写瓶颈 + 无 WebSocket 原生支持，需评估实际用户量后再决定实现方式**（轻量方案：SSE + 轮询；规模方案：后续引入 Redis Pub/Sub）。低优先级，初期可仅做留言板替代 | 低 | 高 | P3 |

#### 社交与用户体系

> 从论坛 "内容为中心" 扩展为 "人为中心" 的社区。部分功能与 /tools 联动（积分、档案）。

| # | 方向 | 描述 | 价值 | 成本 | 优先级 |
|---|------|------|------|------|--------|
| S1 | 用户公开主页 + 技术档案 | `/u/[id]` 个人主页，展示：基础信息、技术方向标签、GitHub/博客链接、论坛发帖/回复历史、活动参与记录、考试/任务战绩。是后续所有社交功能的入口枢纽 | 高 | 中 | P0 |
| S2 | 论坛头像点击跳转 | 论坛中点击头像跳转到该用户的公开主页 `/u/[id]`，展示发帖统计和社交链接。是连接论坛和社交体系的桥梁 | 中 | 低 | P0 |
| S3 | 技术方向标签 | 用户自选技术栈标签（前端/后端/AI/安全/设计等），用于：个人档案展示、资源站分类过滤、考试题库关联 | 中 | 低 | P0 |
| S4 | 成员名录/技术墙 | 按技术方向筛选的用户列表，展示头像+标签+GitHub，支持可见性开关。新人可快速找到同方向的学习伙伴 | 高 | 中 | P1 |
| S5 | 关注/好友系统 | 用户间互相关注，关注后可查看对方的动态（新发帖/新文章/新收藏）。支持私信（关注后才可私信，防骚扰基础规则） | 中 | 高 | P2 |
| S6 | 用户等级/积分系统 | 积分来源：活动参与、论坛贡献、考试排名、任务完成。等级对应徽章展示。与 T4 任务系统联动 | 中 | 高 | P2 |
| S7 | 入社申请线上化 | 在线提交入社申请表单（姓名/学号/专业/技术方向/申请理由） → 管理员审批 → 自动开通 restricted 权限账号 | 高 | 中 | P0 |
| S8 | 全站公告/置顶 | 管理员发布全站公告，顶部横幅展示，支持有效期与关闭 | 中 | 低 | P1 |

#### 活动与运营增强

> 完善现有活动系统的运营闭环，降低管理员手工操作成本。

| # | 方向 | 描述 | 价值 | 成本 | 优先级 |
|---|------|------|------|------|--------|
| E1 | 活动报名表单定制 | 管理员可自定义报名字段（姓名/学号/专业/手机号等），替代当前固定字段 | 高 | 中 | P0 |
| E2 | 活动签到闭环 | 生成签到二维码/数字码，管理员扫码核销，自动统计出勤记录 | 高 | 中 | P1 |
| E3 | 活动分类与标签 | 技术分享/讲座/竞赛/团建/招新等多维分类，标签筛选与搜索 | 中 | 低 | P1 |
| E4 | 活动日历视图 | 月历/周日历展示活动，点击跳转详情 | 中 | 中 | P2 |
| E5 | 活动草稿与预览 | 管理员保存草稿、预览发布效果、定时发布 | 中 | 低 | P2 |
| E6 | 活动评价与反馈 | 活动结束后用户评分+文字评价，管理员查看统计 | 中 | 中 | P2 |

#### 内容与知识沉淀

| # | 方向 | 描述 | 价值 | 成本 | 优先级 |
|---|------|------|------|------|--------|
| C1 | 论坛搜索 | `/community/community/forum/search` 实现全文搜索（SQLite FTS5 或 LIKE 索引），搜索主题标题+内容 | 高 | 低 | P0 |
| C2 | 博客/技术文章系统 | 独立博客模块或增强版论坛主题：长文 Markdown 发布、分类、系列文章、目录导航 | 中 | 中 | P1 |
| C3 | Wiki/知识库 | 社团规章制度/FAQ/新人入门指南，支持多人协同编辑与历史版本 | 中 | 中 | P2 |
| C4 | RSS/邮件订阅 | 活动更新、文章发布支持 RSS 订阅+可选邮件通知 | 低 | 低 | P3 |
| C5 | 相册/活动回顾 | 活动照片上传、相册管理、瀑布流展示 | 中 | 中 | P3 |

---

### 二、安全迭代方向

> 每引入一个新功能模块，同步评估安全影响。以下安全项应尽早完成，降低后续功能的风险面。

#### 认证与会话安全

| # | 方向 | 描述 | 风险 | 成本 | 优先级 |
|---|------|------|------|------|--------|
| S-S1 | 登录历史与异常告警 | 记录登录 IP/UA/时间，异常登录（异地/新设备）邮件通知用户 | 中 | 低 | P0 |
| S-S2 | 会话管理增强 | 用户查看所有活跃会话、设备信息、远程登出指定设备 | 中 | 低 | P0 |
| S-S3 | 高危操作二次确认 | 删除用户/批量操作/权限变更要求重新输入密码 | 中 | 低 | P0 |
| S-S4 | 密码策略升级 | 密码强度检测+历史密码复用检测（最近 N 次密码不可重复） | 中 | 低 | P1 |
| S-S5 | TOTP 双因素认证 | Google Authenticator/Authy 等 TOTP 2FA，管理员强制启用 | 高 | 中 | P1 |

#### 输入与注入防护

| # | 方向 | 描述 | 风险 | 成本 | 优先级 |
|---|------|------|------|------|--------|
| S-I1 | SQL 注入全面审计 | 全局审计所有动态 SQL 拼接，确保 100% prepared statement | 高 | 低 | P0 |
| S-I2 | 统一输入验证框架 | 引入 zod 对所有 API 入参进行结构化校验，替代手工 if-else 校验 | 高 | 中 | P0 |
| S-I3 | Markdown 渲染白名单净化 | 确认 rehype-sanitize 配置覆盖所有危险标签与属性 | 高 | 低 | P0 |
| S-I4 | 文件上传安全加固 | 增加文件类型白名单、大小限制、SVG XSS 过滤 | 高 | 中 | P1 |

#### 权限与访问控制

| # | 方向 | 描述 | 风险 | 成本 | 优先级 |
|---|------|------|------|------|--------|
| S-A1 | 对象级权限（IDOR 防护） | 确保用户只能修改自己的资料/报名记录/考试答案，全局对象级授权检查函数 | 高 | 中 | P0 |
| S-A2 | 细粒度 RBAC 权限模型 | 新增角色：内容审核员(可管理资源站审核)、考试管理员(可组卷阅卷)、任务发布者。渐进式扩展，不一次性重构 | 高 | 高 | P1 |
| S-A3 | 敏感数据脱敏 | 管理员列表与用户详情中手机号/邮箱部分脱敏展示 | 中 | 低 | P1 |

#### 运维与监控

| # | 方向 | 描述 | 风险 | 成本 | 优先级 |
|---|------|------|------|------|--------|
| S-O1 | 安全审计日志增强 | 扩展 admin_actions 表字段，覆盖所有敏感操作（资源审核/考试组卷/任务发布等） | 高 | 中 | P0 |
| S-O2 | 依赖漏洞扫描 | CI 中集成 pnpm audit 或 Dependabot | 高 | 低 | P0 |
| S-O3 | 速率限制精细化 | 为新模块（考试提交/资源上传/任务领取）配置独立 RateLimiter | 中 | 低 | P1 |

---

### 三、架构与工程化迭代

#### 数据层与可靠性

| # | 方向 | 描述 | 价值 | 成本 | 优先级 |
|---|------|------|------|------|--------|
| A1 | Litestream 流式备份 | SQLite 实时增量备份到本地磁盘或 S3，point-in-time recovery | 高 | 低 | P0 |
| A2 | 数据库迁移工具 | 引入 drizzle-kit 或自定义 migration 系统，管理各模块 schema 版本差异，替代当前手动 PRAGMA 检查 | 中 | 中 | P1 |
| A3 | Repository 抽象层 | 抽象数据访问接口（UserRepository/ExamRepository 等），业务层不直接依赖 better-sqlite3 实例 | 中 | 中 | P2 |

#### 模块化与代码组织

| # | 方向 | 描述 | 价值 | 成本 | 优先级 |
|---|------|------|------|------|--------|
| A4 | /tools 模块独立目录 | 新建 `src/modules/tools/server/`（exam/resource/task/）与 `src/components/tools/`，遵循 forum 模块的 barrel 模式 | 高 | 低 | P0 |
| A5 | 共享审核工作流提取 | 论坛帖子审核 + 资源站审核 + 入社申请审批，三处复用的审核状态机抽成通用模块 `src/shared/approval.ts` | 中 | 中 | P1 |

#### 可观测性

| # | 方向 | 描述 | 价值 | 成本 | 优先级 |
|---|------|------|------|------|--------|
| A6 | 错误监控 | Sentry 捕获前端与服务端错误，自动告警 | 高 | 低 | P1 |
| A7 | 结构化日志 | pino 统一日志格式（JSON），附带请求 ID 便于排查 | 中 | 低 | P2 |
| A8 | 健康检查端点 | /api/health 返回数据库连接状态、应用版本号 | 低 | 低 | P2 |

#### 工程质量

| # | 方向 | 描述 | 价值 | 成本 | 优先级 |
|---|------|------|------|------|--------|
| A9 | E2E 测试覆盖 | Playwright 覆盖核心流程：注册/登录/活动报名/论坛操作/考试交卷 | 高 | 中 | P0 |
| A10 | API 集成测试 | 核心 API 端点集成测试（内存 SQLite 数据库） | 高 | 中 | P1 |
| A11 | Git hooks + CI 流水线 | pre-commit 运行 lint+type check，PR 必须通过全部测试 | 中 | 低 | P1 |

---

### 四、分期路线图

#### 第一期：地基（安全 + 社交入口 + 考试 MVP）

> 目标：安全底线就绪 + 用户主页雏形 + 考试系统可运行
> 最后更新：2026-07-26

**安全降险：**
- [x] S-I1 SQL 注入全面审计 ✅ 2026-07-26
- [x] S-I3 Markdown 渲染白名单净化 ✅ 2026-07-26
- [x] S-A1 对象级权限（IDOR 防护） ✅ 2026-07-26
- [x] S-S1 登录历史与异常告警 ✅ 2026-07-26
- [x] S-S3 高危操作二次确认 ✅ 2026-07-26
- [x] S-O1 安全审计日志增强 ✅ 2026-07-26
- [x] S-O2 依赖漏洞扫描 ✅ 2026-07-26
- [x] S-I2 统一输入验证框架（zod） ✅ 2026-07-26

**社交入口：**
- [x] S1 用户公开主页 + 技术档案 ✅ 2026-07-26
- [x] S2 论坛头像点击跳转 ✅ 2026-07-26
- [x] S3 技术方向标签 ✅ 2026-07-26

**考试系统 MVP：**
- [x] T1 内网考试系统（选择题+自动判分+排名，管理员组卷） ✅ 2026-07-26
- [x] A4 `/tools` 模块目录结构搭建 ✅ 2026-07-26

**其他：**
- [x] A1 Litestream 流式备份 ✅ 2026-07-26
- [x] C1 论坛搜索 ✅ 2026-07-26
- [x] S8 全站公告/置顶 ✅ 2026-07-26

**基础设施先决条件：**
- [x] A4 `/tools` 模块独立目录 ✅ 2026-07-26
- [x] S3 技术方向标签（被 S1 用户主页和 T2 资源站同时依赖，尽早做） ✅ 2026-07-26

#### 第二期：工具集 + 深化互动

> 目标：资源站上线 + 用户社交关系建立 + Agent 初版
> 最后更新：2026-07-26

**工具集：**
- [x] T2 学习资源站（复用论坛审核模式，支持文件上传） ✅ 2026-07-26
- [x] T3 Auxilio 学习成长 Agent（规则引擎版本，考试数据→薄弱标签→资源推荐） ✅ 2026-07-26
- [x] A5 共享审核工作流提取（论坛+资源+入社审批共用） ✅ 2026-07-26

**社交深化：**
- [x] S4 成员名录/技术墙 ✅ 2026-07-26
- [x] S7 入社申请线上化 ✅ 2026-07-26
- [x] E1 活动报名表单定制 ✅ 2026-07-26

**安全深化：**
- [x] S-A2 细粒度 RBAC 权限模型（渐进式扩展：content_moderator/exam_admin/task_publisher） ✅ 2026-07-26
- [x] S-S2 会话管理增强 ✅ 2026-07-26
- [x] S-O3 速率限制精细化（考试提交/资源上传） ✅ 2026-07-26

**工程质量：**
- [x] A9 E2E 测试覆盖 ✅ 2026-07-26
- [x] A11 Git hooks + CI 流水线 ✅ 2026-07-26

#### 第三期：进阶系统 + 运营闭环

> 目标：任务系统 + 积分体系 + 活动运营闭环
> 最后更新：2026-07-26

**核心功能：**
- [x] T4 协会任务发布页 ✅ 2026-07-26
- [x] S6 用户等级/积分系统（联动任务+考试+活动） ✅ 2026-07-26
- [x] E2 活动签到闭环 ✅ 2026-07-26

**增强：**
- [x] E3 活动分类与标签 ✅ 2026-07-26
- [x] C2 博客/技术文章系统 ✅ 2026-07-27
- [x] S-S5 TOTP 双因素认证（管理员强制） ✅ 2026-07-27

**架构：**
- [x] A2 数据库迁移工具 ✅ 2026-07-27
- [x] A6 错误监控（Sentry） ✅ 2026-07-27
- [x] A10 API 集成测试 ✅ 2026-07-27

#### 第四期：探索型功能 + 体验打磨

> 目标：根据前 3 期运营数据验证需求，选择性投入

**条件触发型（确认需求后启动）：**
- T5 内网聊天工具（**除非用户量达到活跃阈值，否则以留言板或论坛私信替代**）
- S5 关注/好友系统 + 私信
- C3 Wiki/知识库

**体验优化：**
- E4 活动日历视图
- E5 活动草稿与预览
- E6 活动评价与反馈
- S-A3 敏感数据脱敏
- A3 Repository 抽象层

**低优先级可随时做：**
- C4 RSS/邮件订阅
- C5 相册/活动回顾
- A7 结构化日志
- A8 健康检查端点
- S-S4 密码策略升级

---

### 五、架构决策记录（ADR 摘要）

#### ADR-001: /tools 作为独立模块目录

- **状态**: 已决定
- **决策**: 新建 `src/modules/tools/server/` 与 `src/components/tools/`，遵循 forum 模块的 barrel 导出模式。每个工具独立子目录，共享 `src/lib/` 工具库。
- **替代方案**: 将考试/资源站等功能塞进论坛模块 → 拒绝，职责混乱；独立的 Next.js 项目或微服务 → 拒绝，当前阶段无需分布式复杂度。
- **后果**: 正面 — 模块边界清晰，每个工具可独立迭代；负面 — exams 表和 resources 表需另建，不与 forum 表混用。
- **可逆性**: 高。模块内部重构不影响外部 API。

#### ADR-002: 资源站复用论坛审核模式

- **状态**: 已决定
- **决策**: 资源站的上传→审核→公开流程，复用论坛的 `status: 'draft'/'published'/'hidden'` 状态机和 `admin_actions` 审计日志。不做独立的资源表，而是扩展 forum_topics 或新建 resources 表但共用审核逻辑。
- **替代方案**: 完全复用论坛表（resource 作为一种特殊 topic）→ 可行但查询混淆；独立全新建表+独立审核逻辑 → 重复造轮子。
- **后果**: 正面 — 审核、通知、审计等全套基础设施免费复用；负面 — 共享状态机后，修改审核流程需同时兼容论坛。
- **可逆性**: 中。初期可以共用逻辑，后续如差异过大可拆分为独立状态机。
- **实施建议**: 建独立 `resources` 表，但 `src/modules/tools/server/resource/` 直接引用 `@/modules/community/community/forum/server/moderation` 的 `toStatus` 转换与状态常量。

#### ADR-003: 考试系统的存储与判题策略

- **状态**: 已决定
- **决策**: 
  - 题库表 `exam_questions`（题目/选项/答案/类型/难度/标签）
  - 试卷表 `exam_papers`（关联题目列表+时间窗口+限制规则）
  - 答卷表 `exam_submissions`（用户答案+得分+提交时间）
  - 选择题自动判分（服务端存储正确答案，提交后即时对比）；编程题暂不做在线编译执行（沙箱安全性复杂度高），手动评分或仅做选择题
- **替代方案**: 引入 Docker 沙箱在线评测编程题 → 拒绝，运维复杂度远超收益；外接 Judge0 等第三方评测 API → 拒绝，引入外部依赖与费用。
- **后果**: 正面 — SQLite 完全胜任，部署简单；负面 — 缺少编程题自动评测，限制了考核深度。
- **可逆性**: 中。后续可添加编程题模块，数据库 schema 预留扩展字段。
- **fitness_function**: 100 人同时提交答卷，API 响应 P95 < 2s（SQLite 单机完全可以满足）。

#### ADR-004: Auxilio Agent 的实现策略

- **状态**: 已决定（阶段 1）
- **决策**: 
  - **阶段 1（规则引擎）**: 考试结果 → 按知识标签统计正确率 → 低于阈值的标签标记为薄弱 → 从资源站检索该标签下的推荐资源 → 生成结构化学习路径。纯应用程序逻辑，0 外部 API 依赖。
  - **阶段 2（LLM 增强，可选）**: 在阶段 1 充分验证用户需求后，引入 LLM API（如 OpenAI/Claude/Gemini）进行自然语言交互，生成个性化学习建议。需要评估成本与隐私影响。
- **替代方案**: 一开始就接入 LLM API → 拒绝，成本+隐私风险+需求未验证；不做任何 Agent → 拒绝，这是 T1 考试系统和 T2 资源站的差异化价值所在。
- **后果**: 正面 — 零成本运行，隐私友好，考试系统与资源站形成联动闭环；负面 — 规则引擎的推荐精度不如 LLM，对资源站内容质量有依赖。
- **可逆性**: 高。阶段 1 规则引擎可随时替换为 LLM 方案。
- **数据流**: `exam_submissions` → 标签正确率计算 → 薄弱标签列表 → `resources` 标签匹配 → 推荐资源排序 → 展示

#### ADR-005: 聊天系统的降级策略

- **状态**: 待决策（延迟到第三期后评估）
- **前提条件**: 社区日活用户 > 50 且用户明确反馈需要实时沟通工具时才启动。
- **当前默认方案**: 论坛私信（基于 forum_replies 扩展或独立 messages 表，非实时，轮询拉取）作为最小可用形态。
- **升级路径**: 如果阶段 3 后用户量增长显著 → 评估引入 Redis + WebSocket 或在论坛私信基础上加 SSE 推送。
- **拒绝方案**: 初期直接做 WebSocket 聊天 → 拒绝，SQLite 单写瓶颈 + 无原生 WebSocket 支持，过早优化。

---

### 后续优化（未排期）

- [ ] C5 展示型页面改为服务端组件（改善首屏性能和 SEO）
- [ ] 测试覆盖扩展（论坛/活动/通知服务层 + API 路由层）
- [ ] 生产 CSP 收紧（nonce-based，移除 unsafe-inline）
- [ ] OAuth state 改用签名 cookie（支持多实例部署）
- [ ] 17 个页面逐步替换为 CollapsingHero 组件

---

> 本文档为活的路线图，应随项目进展持续更新。具体实施前，对高成本项（T1 考试系统、T4 任务系统、S5 关注系统）需编写独立 ADR，明确表结构、API 契约与测试策略。

---

## 第二部分：论坛功能规划（附录）

> 本文档描述论坛模块的架构设计、数据模型、API 契约与实现状态。
>
> 状态：已实现（全部 67 个源码文件）
>
> 最后更新：2026-07-26

---

### 一、决策摘要

| 决策项 | 选择 |
|--------|------|
| 内容形态 | 多版块论坛（版块 → 主题 → 回复） |
| 访问权限 | 公开浏览 + 登录发帖 |
| 内容审核 | 事后审核（发帖即发布，管理员可隐藏/删除） |
| 回复层级 | 两层（主回复 + 楼中楼） |
| 内容格式 | Markdown |
| 互动能力 | 点赞 + 收藏 + 浏览数 + @提及 |
| 首期范围 | 完整功能，一次到位 |

---

### 二、页面与路由

| 路由 | 说明 |
|------|------|
| `/community/forum` | 论坛首页 — 搜索 + 版块导航 + 最近主题流 |
| `/community/community/forum/[category]` | 版块详情 — 主题列表 + 排序筛选 + 版规 |
| `/community/community/forum/[category]/[topicId]` | 主题详情 — 正文 + 回复列表 + 回复编辑器 |
| `/community/community/forum/new` | 发新帖 — 版块选择 + 标题 + Markdown 编辑器 |

论坛首页集成了搜索功能（原 `/community/community/forum/search` 已移除，功能合并到 `[ 01 ]` Latest 区域），版块导航使用紧凑行内列表。

---

### 三、数据模型

#### 3.1 表结构

新增 8 张表，位于 `src/shared/db.ts` 的 `initSchema()` 中，使用 `CREATE TABLE IF NOT EXISTS` 幂等初始化。

| 表名 | 说明 | 关键特性 |
|------|------|---------|
| `forum_categories` | 版块 | slug 唯一，sort_order 排序，topic_count/post_count 反范式计数 |
| `forum_topics` | 主题 | status 状态机，is_pinned/is_featured，反范式计数，last_reply_at 排序 |
| `forum_replies` | 回复 | parent_reply_id 自引用实现两层结构，反范式计数 |
| `forum_likes` | 点赞 | target_type + target_id 通用设计，UNIQUE(user_id, target_type, target_id) |
| `forum_favorites` | 收藏 | UNIQUE(user_id, topic_id) |
| `forum_topic_views` | 浏览记录 | 登录用户按 user_id 去重，匿名按 IP HMAC 去重，24h 窗口 |
| `forum_mentions` | @提及 | source_type + source_id 通用设计，is_notified 标记 |
| `forum_images` | 图片文件 | 上传文件名 + MIME 类型 + 大小记录 |

#### 3.2 种子数据

4 个默认版块在首次启动时自动创建：通用讨论、技术分享、开源项目、学习笔记。

#### 3.3 状态机

```
[published] --admin_hide--> [hidden] --admin_restore--> [published]
[published] --author_delete--> [deleted] (终态)
[published] --admin_delete--> [deleted] (终态)
[hidden]    --admin_delete--> [deleted]
```

---

### 四、API 契约概要

#### 4.1 公开 API（`/api/community/community/forum/`）

| 方法 | 路径 | 鉴权 | 说明 |
|------|------|------|------|
| GET | `/api/community/community/forum/categories` | 公开 | 版块列表 |
| GET | `/api/community/community/forum/topics` | 公开 | 主题列表（支持 category/search/page/sort） |
| GET | `/api/community/community/forum/topics/[id]` | 公开 | 主题详情（含点赞/收藏状态） |
| POST | `/api/community/community/forum/topics` | 登录 | 创建主题，速率限制 5/min/IP |
| PUT | `/api/community/community/forum/topics/[id]` | 作者/管理员 | 编辑主题 |
| DELETE | `/api/community/community/forum/topics/[id]` | 作者/管理员 | 软删除 |
| GET | `/api/community/community/forum/topics/[id]/replies` | 公开 | 回复列表（主回复分页） |
| POST | `/api/community/community/forum/topics/[id]/replies` | 登录 | 创建回复（含楼中楼） |
| GET | `/api/community/community/forum/replies/[id]/nested` | 公开 | 楼中楼列表 |
| PUT | `/api/community/community/forum/replies/[id]` | 作者/管理员 | 编辑回复 |
| DELETE | `/api/community/community/forum/replies/[id]` | 作者/管理员 | 软删除 |
| POST | `/api/community/community/forum/like` | 登录 | 切换点赞 |
| POST | `/api/community/community/forum/favorite` | 登录 | 切换收藏 |
| GET | `/api/community/community/forum/favorites` | 登录 | 收藏列表 |
| POST | `/api/community/community/forum/upload` | 登录 | 图片上传（5MB/JPEG/PNG/WebP/GIF） |
| GET | `/api/community/community/forum/images/[filename]` | 公开 | 图片静态服务 |
| GET | `/api/community/community/forum/users/[id]/topics` | 公开 | 用户发布的主题 |
| GET | `/api/community/community/forum/users/[id]/replies` | 公开 | 用户发布的回复 |

#### 4.2 管理员 API（`/api/admin/community/community/forum/`）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET/POST | `/api/admin/community/community/forum/categories` | 版块列表 / 创建版块 |
| PUT/DELETE | `/api/admin/community/community/forum/categories/[id]` | 编辑 / 删除版块 |
| GET | `/api/admin/community/community/forum/topics` | 主题列表（含 hidden） |
| DELETE | `/api/admin/community/community/forum/topics/[id]` | 硬删除主题 |
| POST | `/api/admin/community/community/forum/topics/[id]/hide` | 隐藏主题 |
| POST | `/api/admin/community/community/forum/topics/[id]/restore` | 恢复主题 |
| POST | `/api/admin/community/community/forum/topics/[id]/pin` | 置顶/取消置顶 |
| POST | `/api/admin/community/community/forum/topics/[id]/feature` | 加精/取消加精 |
| DELETE | `/api/admin/community/community/forum/replies/[id]` | 硬删除回复 |
| POST | `/api/admin/community/community/forum/replies/[id]/hide` | 隐藏回复 |
| POST | `/api/admin/community/community/forum/replies/[id]/restore` | 恢复回复 |

所有管理员操作记录审计日志到 `admin_actions` 表。

---

### 五、实现文件清单

#### 前端页面（4 个）

| 文件 | 说明 |
|------|------|
| `src/app/community/community/forum/page.tsx` | 论坛首页 |
| `src/app/community/community/forum/[category]/page.tsx` | 版块详情页 |
| `src/app/community/community/forum/[category]/[topicId]/page.tsx` | 主题详情页 |
| `src/app/community/community/forum/new/page.tsx` | 发新帖页 |

#### 前端组件（9 个）

| 文件 | 说明 |
|------|------|
| `src/components/community/community/forum/category-card.tsx` | 版块卡片 |
| `src/components/community/community/forum/topic-item.tsx` | 主题列表项 |
| `src/components/community/community/forum/reply-item.tsx` | 回复项（含楼中楼折叠） |
| `src/components/community/community/forum/markdown-editor-base.tsx` | Markdown 编辑器基础版 |
| `src/components/community/community/forum/markdown-editor.tsx` | Markdown 编辑器完整版（工具栏 + 图片上传） |
| `src/components/community/community/forum/markdown-renderer.tsx` | Markdown 渲染器（react-markdown + sanitize + 代码高亮） |
| `src/components/community/community/forum/community/forum-actions.tsx` | 操作栏（点赞/收藏/编辑/删除） |
| `src/components/community/community/forum/profile-forum-tab.tsx` | 个人主页论坛 Tab |
| `src/components/community/community/forum/admin-forum-panel.tsx` | 管理员论坛面板 |

#### 服务端模块（10 个）

| 文件 | 职责 |
|------|------|
| `src/modules/community/community/forum/server/shared.ts` | 类型定义 · 常量 · IP HMAC · 批量加载 |
| `src/modules/community/community/forum/server/categories.ts` | 版块 CRUD |
| `src/modules/community/community/forum/server/topics.ts` | 主题 CRUD · 浏览计数去重 |
| `src/modules/community/community/forum/server/replies.ts` | 回复 CRUD · 楼中楼 |
| `src/modules/community/community/forum/server/reactions.ts` | 点赞 · 收藏 |
| `src/modules/community/community/forum/server/moderation.ts` | 管理员审核 |
| `src/modules/community/community/forum/server/mentions.ts` | @ 提及扫描与通知 |
| `src/modules/community/community/forum/server/user-data.ts` | 用户主页论坛数据 |
| `src/modules/community/community/forum/server/uploads.ts` | 论坛图片上传/读取 |
| `src/modules/community/community/forum/server/index.ts` | Barrel re-export |

#### 安全控制

| 控制项 | 实现 |
|--------|------|
| Origin 白名单 | `assertAllowedOrigin`（所有 POST/PUT/DELETE） |
| Content-Type 校验 | `parseJsonBody`（JSON 端点）/ 手动校验（multipart） |
| 速率限制 | 发帖 5/min/IP · 回复 10/min/IP · 点赞 30/min/IP · 上传 10/min/IP |
| 登录校验 | `getSession` + `requireAdmin`（管理员操作） |
| 审计日志 | 管理员操作写 `admin_actions` 表 |
| XSS 防护 | `rehype-sanitize` 白名单标签 |
| 文件上传安全 | MIME 白名单 + 魔数校验 + 5MB 限制 |

---

### 六、未尽事项

以下为规划书中提及但尚未实现或可增强的功能：

- 搜索高亮与排序权重优化
- 孤儿图片定期清理脚本
- 版块图标上传（当前仅支持预设图标）
- 移动端编辑器体验优化

> 本规划书 v2.0，基于 2026-07-24 的 v1.0 设计文档更新，反映实际实现状态。