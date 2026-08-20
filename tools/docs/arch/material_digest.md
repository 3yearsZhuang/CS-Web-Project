# AICoding 架构设计 · 资料摘要

> 本文档做一件事：**精读主理人转交的全部原始资料，逐份、逐章节做出摘要**——后面任何人拿到这份摘要，都能通过章节号快速定位回原始文件的对应位置。
>
> 上游输入：主理人转交的全部原始资料（FztbuCS-Project 仓库根级 + 两个子仓库 CS-Web-Backend / CS-Web-Frontend 的文档、编排文件与抽样代码）；
> 产出者：`knowledge-ingest-engineer`（知识摄入工程师 - 闻资料），经 G1 校验与人工审核通过后交付。
>
> **阶段与目标（本摘要仅服务 Phase 1）**：现有系统为校园计算机协会官网平台（monorepo 编排层，FastAPI 后端 + Next.js BFF 薄转发前端）。本次架构诉求是**为该系统新增 Android APK 原生客户端与微信小程序两类移动客户端**，并基于现有项目产出完整架构方案。本摘要只负责把与"移动端接入"相关的原始事实整理成统一结构化基线，**不做任何业务/技术裁决、不裁决冲突、不下架构结论**（裁决与方案由下游 research-analyst / business-architect 负责）。

---

## 0. 元信息

```yaml
标题: FztbuCS-Project 移动端接入 - 资料摘要 v0.1
版本: v0.1
状态: Draft
创建日期: 2026-08-19
整理人: knowledge-ingest-engineer（闻资料）
审核人:
  - team-lead（主理人，G1 待审核）

原始资料清单:
  - /Users/3yearszhuang/Documents/FztbuCS-Project/README.md: 根级项目说明（架构/BFF/端口/版本/认证示例）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/CHANGELOG.md: 全项目变更记录唯一权威（含 1.0.0 发布）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/docker-compose.yml: 根级全栈编排（db/backend/redis/worker/frontend）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/.env.example: 根级环境变量模板（驱动 docker-compose）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/Makefile: 统一命令入口（dev-up/up/contract-check/check-version 等）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/docs/RootDoc-Deploy.md: 全栈部署/运维（SLO/健康检查/反向代理）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/docs/RootDoc-FEArch.md: 前端目录/架构方法论（BFF 专属）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/docs/RootDoc-EngConv.md: 通用工程规范（命名/安全/配置职责矩阵）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/docs/RootDoc-ADR.md: 架构决策索引/边界上下文/数据流/BFF 交互风格（L0 SSOT）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/docs/Onboarding.md: 新开发者/管理员第一天教程（含当前真实进度）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/docs/项目待办事项-优先级重排.md: 未完成任务唯一权威跟踪（SSOT）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/docs/项目精简方案.md: 代码/文档冗余审计与精简方案（2026-08-19）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/docs/api-reference.md: API 参考（声称由 openapi.baseline.json 生成）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/docs/RootDoc-MigEval.md: 数据迁移与多数据库支持评估
  - /Users/3yearszhuang/Documents/FztbuCS-Project/docs/DocGovernance.md: 文档治理规范（SSOT 所有权矩阵）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/docs/公共组件调研报告.md: 前后端公共组件调研
  - /Users/3yearszhuang/Documents/FztbuCS-Project/docs/workbench-review-prompt-optimized.md: 工作台代码审查请求（优化版）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/openapi.baseline.json: API 契约基线（冻结，CI 比对门禁）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Backend/app/main.py: 后端入口（CORS/中间件/健康检查/router 注册）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Backend/app/core/config.py: 后端配置聚合（Settings 多继承）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Backend/app/core/security.py: JWT/密码安全原语
  - /Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Backend/app/api/v1/auth.py: 认证路由（登录/注册/2FA/refresh/会话）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Backend/app/dependencies.py: 当前用户依赖（Bearer token 解析/黑名单）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Backend/.env.example: 后端环境变量模板
  - /Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Frontend/src/shared/backend-client.ts: BFF→后端代理客户端（Cookie/静默刷新/翻译）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Frontend/src/shared/server-auth.ts: 服务端登录态解析（SSR cookie 注水）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Frontend/package.json: 前端包元数据（版本/引擎）
  - /Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Frontend/.env.example: 前端 BFF 运行时环境变量模板
  - /Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Backend/tools/docs/README.md: 后端文档索引
  - /Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Frontend/tools/docs/README.md: 前端文档索引
```

| 版本 | 日期 | 作者 | 变更内容 |
| --- | --- | --- | --- |
| v0.1 | 2026-08-19 | knowledge-ingest-engineer（闻资料） | 初稿（Phase 1 资料摄入，G1） |

---

## 1. 资料清单

> 列出全部原始资料，每份标注解析状态。解析失败或跳过的必须注明原因。

| 编号 | 文件名 | 类型 | 来源 | 解析状态 | 说明 |
| --- | --- | --- | --- | --- | --- |
| D1 | `README.md` | md | 根级 | 已解析 | 项目说明/架构/BFF/端口/版本/认证示例 |
| D2 | `CHANGELOG.md` | md | 根级 | 已解析 | 变更记录唯一权威（1.0.0 已发布） |
| D3 | `docker-compose.yml` | yaml | 根级 | 已解析 | 全栈编排（db/backend/redis/worker/frontend） |
| D4 | `.env.example` | env | 根级 | 已解析 | 驱动 docker-compose 的环境变量模板 |
| D5 | `Makefile` | makefile | 根级 | 已解析 | 统一命令入口（dev-up/up/契约/版本自检） |
| D6 | `docs/RootDoc-Deploy.md` | md | 根级 docs | 已解析 | 全栈部署/运维/SLO/健康检查 |
| D7 | `docs/RootDoc-FEArch.md` | md | 根级 docs | 已解析 | 前端目录/架构方法论 |
| D8 | `docs/RootDoc-EngConv.md` | md | 根级 docs | 已解析 | 通用工程规范/环境变量职责矩阵 |
| D9 | `docs/RootDoc-ADR.md` | md | 根级 docs | 已解析 | 架构决策 SSOT/边界上下文/数据流/BFF 风格 |
| D10 | `docs/Onboarding.md` | md | 根级 docs | 已解析 | 新开发者/管理员教程（含当前真实进度） |
| D11 | `docs/项目待办事项-优先级重排.md` | md | 根级 docs | 已解析 | 未完成任务唯一权威跟踪 |
| D12 | `docs/项目精简方案.md` | md | 根级 docs | 已解析 | 冗余审计与精简方案（待执行） |
| D13 | `docs/api-reference.md` | md | 根级 docs | 已解析 | API 参考（声称由基线生成，实际手写） |
| D14 | `docs/RootDoc-MigEval.md` | md | 根级 docs | 已解析 | 数据迁移与多数据库支持评估 |
| D15 | `docs/DocGovernance.md` | md | 根级 docs | 已解析 | 文档治理/SSOT 所有权矩阵 |
| D16 | `docs/公共组件调研报告.md` | md | 根级 docs | 已解析 | 前后端公共组件调研 |
| D17 | `docs/workbench-review-prompt-optimized.md` | md | 根级 docs | 已解析 | 工作台代码审查请求（优化版） |
| D18 | `openapi.baseline.json` | json | 根级 | 已解析 | API 契约基线（冻结，CI 比对门禁） |
| D19 | `CS-Web-Backend/app/main.py` | py | 后端子仓库 | 已解析 | 后端入口（CORS/中间件/健康检查） |
| D20 | `CS-Web-Backend/app/core/config.py` | py | 后端子仓库 | 已解析 | 配置聚合（多继承 Settings） |
| D21 | `CS-Web-Backend/app/core/security.py` | py | 后端子仓库 | 已解析 | JWT/密码安全原语 |
| D22 | `CS-Web-Backend/app/api/v1/auth.py` | py | 后端子仓库 | 已解析 | 认证路由 |
| D23 | `CS-Web-Backend/app/dependencies.py` | py | 后端子仓库 | 已解析 | 当前用户依赖（Bearer 解析/黑名单） |
| D24 | `CS-Web-Backend/.env.example` | env | 后端子仓库 | 已解析 | 后端环境变量模板 |
| D25 | `CS-Web-Frontend/src/shared/backend-client.ts` | ts | 前端子仓库 | 已解析 | BFF→后端代理客户端（Cookie/刷新/翻译） |
| D26 | `CS-Web-Frontend/src/shared/server-auth.ts` | ts | 前端子仓库 | 已解析 | 服务端登录态解析（SSR cookie 注水） |
| D27 | `CS-Web-Frontend/package.json` | json | 前端子仓库 | 已解析 | 前端包元数据（版本 1.0.0 / 引擎 node>=22） |
| D28 | `CS-Web-Frontend/.env.example` | env | 前端子仓库 | 已解析 | 前端 BFF 运行时环境变量模板 |
| D29 | `CS-Web-Backend/tools/docs/README.md` | md | 后端子仓库 | 已解析 | 后端文档索引 |
| D30 | `CS-Web-Frontend/tools/docs/README.md` | md | 前端子仓库 | 已解析 | 前端文档索引 |

**类型枚举**：md / json / yaml / py / ts / toml / env / makefile（本批资料无 docx / pdf / pptx / xlsx；解析方式为直接文件读取，见附录 B）。

---

## 2. 资料内容摘要

> 逐份文档按自身章节结构做摘要。每条摘要标注章节号（`D编号，§章节`），后面任何人想核实某个点，直接定位回原文对应位置即可。
> 摘要**聚焦对"移动端接入"有价值的提取**（整体架构、业务域与 API 契约、鉴权与安全、部署与运维、约束/缺口/待决策点），对纯前端视觉规范、组件库清单等移动端弱相关内容仅做存在性登记。

### D1：`README.md`（根级项目说明）

> 编排/部署仓库（monorepo 外层），通过 Git 子仓库(submodule) 收敛前后端两个独立源码仓库。— 来源：根级 README

| 章节 | 内容摘要 |
| --- | --- |
| D1，§目录结构 | 根仓=编排层：`CS-Web-Backend`（FastAPI，唯一业务/数据 owner）+ `CS-Web-Frontend`（Next.js，BFF 薄转发）+ `docker-compose.yml` + `.env.example` + `Makefile` + `docs/`；前后端为子仓库(submodule)。 |
| D1，§核心特性 | 业务域：`/users`、`/rbac`、`/events`、`/community`、`/announcements`、`/notifications`、`/join`、`/tools`、`/audit`、`/workbench`、`/auxilio` 等；统一认证为双 Token + 可选 2FA + SSE 流式对话（`/api/v1/auxilio/chat`）；统一前缀 `/api/v1`，camelCase 传输，契约见 `openapi.baseline.json`。 |
| D1，§快速开始·端口约定 | **端口事实（单一事实源）**：容器编排内后端固定 **8000**（`backend.expose:"8000"`，前端 `BACKEND_URL=http://backend:8000`）；本地开发经 `Makefile` `--port 9000` 暴露 **9000**；前端 **2333**；外部反向代理可选 80/443（部署者自配，转发到 `127.0.0.1:2333`）。两者指向同一后端，仅场景不同。 |
| D1，§快速开始·版本号单一源 | 版本四处同步：前端 `package.json.version` + 后端 `pyproject.toml.version` + 后端 `app/__init__.py.__version__` + 后端 `uv.lock`（依赖锁版本）。改版本须四处一起改。 |
| D1，§快速开始·架构一句话 | 前端=纯 BFF 薄转发（`src/app/api/**/route.ts` 仅转发到后端 `/api/v1/**`，无本地业务数据库）；后端=唯一业务/数据 owner（FastAPI + PostgreSQL + Alembic），JWT 双 token 认证。 |
| D1，§高频事实·FAQ | 明确"前端不能直连数据库""后端到底 8000 还是 9000（都对你指向同一服务）"。 |
| D1，§环境变量 | 必填密钥四件套：`DATABASE_PASSWORD` / `SECRET_KEY`（JWT 签名≥32B）/ `TOTP_ENCRYPTION_KEY`（2FA 加密≥32B）/ `AUTH_SESSION_SECRET`（前端 Session≥32B）；生产必填 `ALLOWED_ORIGINS` / `NEXT_PUBLIC_SITE_URL`；`TRUST_PROXY` 默认 false（外部反代配置后设 true）。 |
| D1，§使用示例·认证流程 | 认证 curl 用法：发码→注册/登录返回双 token（`accessToken`/`refreshToken`/`tokenType`/`expiresIn`/`requires2fa`）→`/auth/me` 取用户；`/auth/refresh` 传 refreshToken 换双 token；`/auth/logout` 撤销。业务域均挂 `/api/v1` 下。 |
| D1，§使用示例·Auxilio(SSE) | `POST /api/v1/auxilio/chat` 以 `text/event-stream` 返回 SSE `delta` 事件；会话管理 `GET /auxilio/conversations` 等。前端「助手对话」对应此接口。 |
| D1，§使用示例·前端BFF | 前端所有读写经 `src/app/api/**/route.ts` 转发后端，**禁止重建本地数据库直连层**（`src/modules/*/server/`、`src/shared/db` 已删除）。浏览器侧调用同源 `/api/...`（凭据走 Cookie/Session）。 |
| D1，§架构（图） | `浏览器 → 外部反向代理(可选) → 127.0.0.1:2333 cs-website(Next.js BFF) → BACKEND_URL=http://backend:8000 → backend(FastAPI:8000) → db(PostgreSQL:5432)`。前端 BFF 经内网 `cs-net` 直连后端，后端不暴露公网；**生产用安全 Cookie，正式访问由外部反向代理提供 HTTPS**；`http://127.0.0.1:2333` 仅用于部署验证。 |

### D2：`CHANGELOG.md`（全项目变更记录唯一权威）

> Keep a Changelog 格式，覆盖 `[Unreleased]` → `[0.9.1]`。— 来源：根级 CHANGELOG

| 章节 | 内容摘要 |
| --- | --- |
| D2，§[1.0.0.七夕] - 2026-08-19 | **1.0.0 正式版已发布（代号七夕，2026-08-19）**，六道发布门槛全部闭环（#1 契约门禁+管理员强制2FA+ER-01 / #2 管理员审计不丢 / #3 E2E 发布前必过 / #4 多实例幂等 / #6 D10 功能边界）；#5 外部监控有意延后。四源核心版本号统一升 `1.0.0`。 |
| D2，§[1.0.0]·Known Limitations | 显式记录的已知限制：**#5 外部监控/可观测性延后**（用户规模低于 200 时风险可接受）；**C-17/C-18 上帝服务拆分延后至 1.0.0 之后**；**DM 私信/相册延后至 P1 波次**。→ 注意：**未提及任何移动客户端（Android/微信小程序）相关计划**。 |
| D2，§[0.9.9]·Changed·D10 | 功能边界拍板：Wiki/活动评价纳入 1.0；DM/相册延后 P1。 |
| D2，§[0.9.9]·Changed·消费者契约(ER-47) | `openapi-typescript` 从 `openapi.baseline.json` 生成 `backend-api.d.ts`；`backend-client` 引用生成 schema，ts-check 拦截字段漂移。 |
| D2，§[0.9.9]·Added·契约门禁(ER-04) | OpenAPI 契约门禁修复 + 基线重冻 176 路由；**基线漂移即 CI 失败**（G3 冻结机制）。 |
| D2，§[0.9.9]·Changed·运维与发布部署护栏 | `REQUIRE_REDIS_FOR_SECURITY=true`、密钥必填守卫、`check_version_sync.py`+`make check-version` 四源版本 CI 校验。 |

### D3：`docker-compose.yml`（根级全栈编排）

> 统一编排：PostgreSQL + Redis + arq worker + FastAPI 后端 + Next.js 前端(BFF)。— 来源：根级 docker-compose.yml

| 章节 | 内容摘要 |
| --- | --- |
| D3，§services.db | `postgres:16-alpine`；`mem_limit:512m`；`POSTGRES_DB/USER/PASSWORD` 取自 `.env`；数据卷 `pgdata`；健康检查 `pg_isready`。 |
| D3，§services.backend | `build.context: ./CS-Web-Backend`；`expose: "8000"`（**仅内网，不映射宿主机公网**）；依赖 db/redis/migrate 健康；`UVICORN_WORKERS`（默认4）、`LOG_PROFILE=prod`；`MULTI_INSTANCE`/`QUEUE_ENABLED`；`REQUIRE_REDIS_FOR_SECURITY=true`（ER-29）。 |
| D3，§services.migrate | 独立一次性 job：`alembic upgrade head`（迁移与发布解耦，ER-30）；backend/worker 经 `depends_on` 等其成功。 |
| D3，§services.redis | `redis:7-alpine`；事件总线/队列 broker；`mem_limit:256m`。 |
| D3，§services.worker | `arq app.core.queue.worker.WorkerSettings`；无 HTTP 端口；跨实例事件广播落地 + 异步任务。 |
| D3，§services.cs-website | `build.context: ./CS-Web-Frontend`（dockerfile `tools/deploy/Dockerfile`）；`PORT=2333`、`BACKEND_URL=http://backend:8000`、`AUTH_SESSION_SECRET`、`ALLOWED_ORIGINS`、`NEXT_PUBLIC_SITE_URL`、`TRUST_PROXY`（默认 false）；**`ports: "127.0.0.1:2333:2333"`（仅绑回环，公网暴露由部署者自配反代）**；挂载 `./data`、`./backups`。 |
| D3，§volumes/networks | `pgdata`/`logs` 卷；`cs-net` bridge 内网。 |

### D4：`.env.example`（根级环境变量模板）

> 驱动根级 docker-compose（db/backend/redis/worker/cs-website）。— 来源：根级 .env.example

| 章节 | 内容摘要 |
| --- | --- |
| D4，§数据库 | `DATABASE_HOST=db` / `DATABASE_PORT=5432` / `DATABASE_NAME=domefff` / `DATABASE_USER=postgres` / `DATABASE_PASSWORD=CHANGE_ME`（必填）。 |
| D4，§必填密钥 | `SECRET_KEY`（JWT 签名≥32B）/ `TOTP_ENCRYPTION_KEY`（2FA 加密≥32B）/ `AUTH_SESSION_SECRET`（前端 Session≥32B），须 `openssl rand -hex 32` 生成。 |
| D4，§CORS/Origin | `ALLOWED_ORIGINS=http://localhost:2333,https://cs.yourdomain.com`（前后端 CORS / Origin 白名单；前端 ALLOWED_ORIGINS 用于 POST 端点 Origin/Referer 校验防 Login CSRF，两者可用同一份）。 |
| D4，§前端 | `NEXT_PUBLIC_SITE_URL`（默认 `http://localhost:2333`）/`TRUST_PROXY=false`。 |
| D4，§可选 | SMTP / GitHub OAuth / `REDIS_URL`（不配则内存降级）/ `MULTI_INSTANCE=false` / `QUEUE_ENABLED=true` / `LLM_*`（后端 Auxilio，默认 none）。 |

### D5：`Makefile`（统一命令入口）

> 本地开发并行起前后端 + 容器化全栈部署 + 自检。— 来源：根级 Makefile

| 章节 | 内容摘要 |
| --- | --- |
| D5，§本地开发 | `BACKEND_PORT := 9000`、`FRONTEND_PORT := 2333`；`make dev-up` 后台起后端(:9000 热重载)+前端(:2333 dev)；`make dev-backend`/`make dev-frontend`。 |
| D5，§容器化 | `make setup`(cp .env.example .env) / `make up`(`docker compose up -d --build`) / `make down`/`logs`/`ps`/`rebuild`。 |
| D5，§自检聚合(check) | `make check` = `check-contract` + `check-docs` + `check-fe-boundary` + `check-version-group` + `check-gitignore-sync`。 |
| D5，§contract-baseline/check | **契约冻结（G3）**：`make contract-baseline` 重生成根 `openapi.baseline.json`；`make contract-check` 比对当前契约与基线（CI 门禁，差异即失败）。 |
| D5，§version/CI 分工 | `check-version` 校验 pyproject/`__init__`/package.json/uv.lock 四处一致；`deps-export` 用 uv 单源重生成锁文件。 |

### D6：`docs/RootDoc-Deploy.md`（全栈部署/运维）

> 部署文档权威基线；覆盖本地并行启动、容器化部署、回滚、数据卷与备份。— 来源：根级 docs

| 章节 | 内容摘要 |
| --- | --- |
| D6，§一·架构总览 | 同 D1 架构图：前端 BFF 经 `cs-net` 直连后端（8000），后端不暴露公网；前端仅绑 `127.0.0.1:2333`，由部署者自配外部反向代理 + HTTPS。 |
| D6，§二·环境与密钥 | 必填：`DATABASE_PASSWORD`/`SECRET_KEY`/`TOTP_ENCRYPTION_KEY`/`AUTH_SESSION_SECRET`/`ALLOWED_ORIGINS`(生产)/`NEXT_PUBLIC_SITE_URL`(生产)/`TRUST_PROXY`(按部署方式)。运行环境：Node>=22、Python>=3.13。 |
| D6，§二.2·LLM 可选变量 | `LLM_*`（openai/anthropic/none）根 `.env.example` 未列出（代码默认值 `none` 可运行），详见文末信息缺口声明。 |
| D6，§三/四·启动与部署 | `make dev-up`（后端:9000/前端:2333）；`make up` 全栈（db+backend+redis+worker+frontend），前端绑 `127.0.0.1:2333`；**生产用 Secure Cookie，正式使用必须由外部反向代理提供 HTTPS，并在 .env 将 TRUST_PROXY 设为 true**。 |
| D6，§五·健康检查与运维端点 | `GET /health`(liveness)、`/health/events`、`/health/security`(脱敏)、`/readyz`(不通返回503)、`/metrics/json`(超管)、`/status`(超管)。**根路径为 `/health` 而非 `/api/v1/health`**（root_router，不受 API_V1_STR 前缀影响）。 |
| D6，§六·回滚与故障 | 后端/前端回滚=重建镜像；数据卷 `pgdata`/`data`/`backups` 不随 `docker compose down` 删除。 |
| D6，§六·A·库迁移 | 唯一数据源=后端 PostgreSQL；备份/恢复用 `backup_db.sh`；密钥须与开发不同。 |
| D6，§七·SLO 与可观测性 | 1.0.0 起计划生效：API 可用性 99%、API p95 小于 500ms、p99 小于 2000ms、前端 LCP 小于 2.5s；DB 备份 RPO≤24h/RTO≤4h/保留14天；默认关闭 OTel，启用经 OTLP 导出。 |

### D7：`docs/RootDoc-FEArch.md`（前端目录/架构方法论）

> 本项目（CS-Web-Frontend）专属方法论，以真实代码为锚。— 来源：根级 docs

| 章节 | 内容摘要 |
| --- | --- |
| D7，§二·内容设计规范 | 组件五层（primitives/layout/effects/feedback/root-level）+ 业务域 `modules/*/`；业务数据一律经 BFF API 路由（`src/app/api/**/route.ts` → `backend-client.ts`），**组件禁止直接 fetch 后端地址**。 |
| D7，§三·目录设计 | 前端**无 `stores/`**（状态走 hooks + SWR + localStorage）、**无 `services/`**（统一 `shared/backend-client.ts` + `app/api/`）、**无 `assets/`**；与"通用前端骨架"的差异即取舍。 |
| D7，§四·项目取舍速查 | 数据访问=统一 `shared/backend-client.ts` + BFF API（无 services）；状态=hooks+SWR+localStorage（无 stores）；配置即数据驱动渲染。 |
| D7，§六·协作约束 | 前端强约束：禁止新建目录/拆分文件/重命名模块（须基于现有结构）；禁止组件直连后端；禁止引入未声明依赖。 |

### D8：`docs/RootDoc-EngConv.md`（通用工程规范）

> 框架无关通用原则；两端代码均适用。— 来源：根级 docs

| 章节 | 内容摘要 |
| --- | --- |
| D8，§四·安全约定 | 禁止硬编码密钥/令牌/密码/生产凭证；用成熟库做密码哈希/加密；SQL 参数化；日志禁止记录密码/token/个人信息。 |
| D8，§五.1·环境变量职责矩阵 | 三层（根+后端+前端）共享变量矩阵：`SECRET_KEY`/`TOTP_ENCRYPTION_KEY`/`ALLOWED_ORIGINS`/`NEXT_PUBLIC_SITE_URL`/`TRUST_PROXY`/`AUTH_SESSION_SECRET`/`BACKEND_URL` 等；**新增配置必须同步对应 .env.example**。前端模板中"迁移前单体遗留变量"（`AUTH_SESSION_SECRET`/`SMTP_*`/`PASSWORD_RESET_DEFAULT`/`GITHUB_*`）运行时不被前端 API 引用，权威在后端。 |

### D9：`docs/RootDoc-ADR.md`（架构决策 SSOT）

> 架构决策索引/边界上下文/数据流/韧性/BFF 交互风格的唯一权威位置（L0）。— 来源：根级 docs

| 章节 | 内容摘要 |
| --- | --- |
| D9，§一·ADR 索引 | ADR-009「前后端分离 + 全量迁移至后端 PG」已收官：前端降级为 BFF，运行时不再读写 SQLite；后端承载全部业务/认证/邮件。ADR-001 模块化目录、ADR-002 双引擎抽象、ADR-005 Repository 抽象等已实施。 |
| D9，§二·边界上下文(BFF视角) | 当前 BFF 视角：Next.js BFF 薄转发，按域（Auth/Community/Notification/Events/Tools/Admin）经 `backend-client.ts` 转发后端；后端承载业务/认证/邮件/RBAC enforce。 |
| D9，§三·数据流图(当前) | `用户请求 → Next.js Route Handler → assertAllowedOrigin + Zod body 校验 → proxyBackend(backend-client.ts) → 注入 Authorization: Bearer（JWT，从 HttpOnly Cookie）→ 401 静默刷新（调后端 /auth/refresh 轮换令牌）→ snake_case→camelCase 响应翻译 → 后端 FastAPI(require_permission enforce) → 响应(normalizeError + setAuthCookies/clearAuthCookies)`。**这是移动端接入最关键的现状事实：token 当前由 BFF 的 HttpOnly Cookie 托管，刷新由 BFF 代理**。 |
| D9，§四·健壮函数清单 | `rateLimit`（BFF 自身用，运行时）、`requireModuleAdmin`（UI 兜底，运行时）等；其余多为迁移前单体遗留（⚠️ 不被 BFF 路由引用，待清理）。 |
| D9，§五·BFF 交互风格 | API 调用（BFF→后端）= `shared/backend-client.ts` 统一代理（注入 JWT、401 静默刷新、snake→camel 翻译）；页面导航=Next.js Link/useRouter；跨服务（未来）=REST+JSON。 |

### D10：`docs/Onboarding.md`（新开发者/管理员教程）

> 含"当前真实进度"标注，区分真实态与目标态。— 来源：根级 docs

| 章节 | 内容摘要 |
| --- | --- |
| D10，§0·当前真实进度 | 截至 2026-08-07 项目处于 0.9.8→1.0.0 准备期；前端已纯 BFF（`src/modules/*/server/`、`src/shared/db` 已删），业务数据 100% 在后端 PG。注：本文件"准备期"表述与 D2（1.0.0 已于 2026-08-19 发布）存在**版本状态表述冲突**（见 §3 X1）。 |
| D10，§1/2·环境准备与本地跑通 | 工具链 Node22/Python3.13/pnpm9/Docker；`make dev-up` 起后端:9000+前端:2333；前端 BFF 经 `BACKEND_URL=http://localhost:9000` 转发；**后端 `/auth/me` 返回 camelCase**；`GET /api/health` 经 BFF 转发后端 `/health`。 |
| D10，§3·部署上线 | 容器化全栈：前端绑 `127.0.0.1:2333`，由部署者自配 HTTPS 反代；`TRUST_PROXY=true` 配反代后设。 |
| D10，§4·故障排查 | 登录后始终 401= BFF 未拿到后端身份（查 BACKEND_URL/`/health`）；SQLite 相关报错=前端已删 SQLite；活动/社区 BFF 全 500=tsx watch 缓存损坏（冷重启前端）。 |
| D10，§6·新特性体验 | 工作台/学习助手路径；GitHub 热力图需登录；Auxilio SSE；LLM 用量统计；api-usage 卡片尚未注册（待确认）。 |

### D11：`docs/项目待办事项-优先级重排.md`（未完成任务 SSOT）

> 未完成任务唯一权威跟踪；结合代码实况 + CHANGELOG 收口记录。— 来源：根级 docs

| 章节 | 内容摘要 |
| --- | --- |
| D11，§一·现状核查 | 现状结论：部分模块为大文件（user_service 844 / auth_service 775 / community_repo 718 / tools_repo 621 行）；审计严格落库已闭环；E2E 发布前必过已闭环。 |
| D11，§二·P0（1.0.0 收口） | D10 功能边界执行跟踪、AR-S2 周期任务幂等（arq cron）、R17 审计、门槛#3 E2E。**版本号规则（2026-08-19）**：机器版本三段式（1.0.0），codename 纯展示（七夕），npm/PEP440 不允许 4 段。 |
| D11，§二·1.0.0收口执行记录 | 四源版本号统一升 1.0.0；根仓补 PR 契约门禁（ci.yml 递归 submodule + contract-check + check_version + 死链）；契约基线刷新（179 `/api/v1` 路由）；前端 `backend-api.d.ts` 经 `gen:api-types` 同步。 |
| D11，§二·P1（1.0.0 后首个波次） | C-15 BFF 样板生成（解析 `openapi.baseline.json` 172 路径/223 操作生成 route 骨架）；AR-ACT1 活动并入工作台；C-19 前端 fetch 收敛（useApiRequest）；C-16/C-17/C-18 查询层治理。 |
| D11，§二·P2（可暂缓） | P2-5 **Roadmap 功能缺口**：2.0 微服务、DM(M1)、Wiki(M2)、活动评价(M4)、相册(M5)、SSO(N2)、全局搜索(N1)、GDPR 导出删除(N3)、审核工具(N4)、L1/L2/L7/L8/L10。**→ 整个 Roadmap 未列入 Android APK / 微信小程序等移动客户端**（移动客户端为本次新增诉求，不在既有规划中）。 |
| D11，§三·冲刺序列 | Sprint A（发布前清零）→ B（重构波）→ C（功能与前端）→ 后置（1.0.0 之后专题）。依赖链：C-16 在 C-17 前；AR-ACT1 在 D10 后；C-17/C-18 等 1.0.0 稳定后。 |

### D12：`docs/项目精简方案.md`（冗余审计与精简方案）

> 状态：待执行（2026-08-19）；项目已发布 1.0.0 进入维护期。— 来源：根级 docs

| 章节 | 内容摘要 |
| --- | --- |
| D12，§1/2·背景与目标·总览 | 审计方法：后端 221 模块 AST、前端 462 源文件引用计数、文档对照。后端重复：事务提交散落 141 处、分页 offset+limit 8 个 repo、分页响应模型 2 套不一致、`utcnow()` 绕过 4 处。 |
| D12，§3·可删除项 | 前端 4 个 0 引用文件（含 `shared/app-error.ts`、`shared/security/tenant-context.ts`）；前端依赖 `tw-animate-css`/`pino-pretty`；9 文件带 BOM。 |
| D12，§4·重复共享化 | 后端 B1 事务 `@transactional`、B2 `BaseRepository.paginate`、B3 分页响应模型统一、B4 `utcnow→now_utc`、B5 alembic 双 head 合并；前端 F1 日期格式化、F2 Modal 背板。 |
| D12，§5·文档与配置治理 | **D1：`docs/api-reference.md` 声称由 openapi.baseline.json 生成，实为手写、必然漂移（全仓无生成脚本）→ 与 D13 自身声明冲突（见 §3 X4）**；D2 死链审计仅 Jenkins 覆盖（已过时）；C1 `Makefile check-contract` 静默重写基线致门禁失效（应仅 contract-check）。 |
| D12，§6/7·待确认与阶段 | 待确认：`admin-events-settings.tsx` 删或接入、`api-reference.md` 接生成器或废弃；建议分 Phase 1~3 执行，每阶段独立验证。 |

### D13：`docs/api-reference.md`（API 参考）

> 声称由 `openapi.baseline.json`（0.9.8 冻结契约）自动生成。— 来源：根级 docs

| 章节 | 内容摘要 |
| --- | --- |
| D13，§头部 | 自述"本文件由 openapi.baseline.json 自动生成，请勿手改；基础路径 `/api/v1`；认证 `OAuth2PasswordBearer`（`Authorization: Bearer（token）`）；camelCase"。（注：与 D12 §5.1 D1 矛盾——实际为手写漂移，见 §3 X4。） |
| D13，§各业务域表 | 列出全部业务域与端点（RBAC/工作bench/个人资料/入社申请/公告/学习助手/审计/密码重置审批/工具集/异常管理/活动/用户管理/社区/管理员-活动/管理员-用户/管理员-社区/管理员-角色权限/认证/通知）。关键事实：**认证端点**含 `/auth/send-code`、`/auth/register`、`/auth/login`(OAuth2表单→TokenPair)、`/auth/login-email`(LoginResponse，2FA 感知)、`/auth/login-json`(TokenPair)、`/auth/me`、`/auth/2fa/*`、`/auth/oauth/github(/callback)`、`/auth/sessions(/all)`、`/auth/refresh`(TokenPair)、`/auth/logout`；多数业务端点"认证=是"。 |
| D13，§Schemas | 列出 98 个 components.schemas（含 TokenPair/LoginResponse/MeResponse/RefreshRequest/UserOut/NotificationOut 等）。 |

### D14：`docs/RootDoc-MigEval.md`（数据迁移与多数据库支持评估）

> 评估对象：旧前端 SQLite → 后端 PostgreSQL；归档说明（迁移已于 2026-08-05 完成）。— 来源：根级 docs

| 章节 | 内容摘要 |
| --- | --- |
| D14，§一·结论 | 数据可完整迁移但非直迁（主键 UUID→Integer 重映射）；多数据库支持：前端曾原生支持双引擎（已删），后端当前仅 PostgreSQL，引入成本可控。 |
| D14，§三.2·认证字段差异 | PG 登录态=JWT（access/refresh token）；旧 SQLite `sessions` 表 PG 无 → **旧登录态作废，用户需重新登录**（JWT 化）。 |
| D14，§五.2·后端多库 | 后端 `DATABASE_URL` 硬编码 `postgresql+asyncpg`；项目铁律"**SQLite 禁止作生产库**"，后端唯一生产库=PostgreSQL。 |
| D14，§七·现行迁移链 | 唯一数据源=后端 PostgreSQL（库名 domefff），Alembic 管理；容器编排 `DB_AUTO_MIGRATE=true` → `alembic upgrade head`。 |

### D15：`docs/DocGovernance.md`（文档治理规范）

> SSOT 所有权与引用规则。— 来源：根级 docs

| 章节 | 内容摘要 |
| --- | --- |
| D15，§1·三层架构 | L0 项目级 `docs/` / L1 子仓架构 `*-01-Arch.md` / L2 子仓专题；引用方向 L2→L1→L0 单向。 |
| D15，§2·所有权矩阵 | 同一主题只在一处定义（命名/红线→RootDoc-EngConv；架构→子仓 `*-01-Arch.md`；ADR→RootDoc-ADR+CHANGELOG+待办；API 契约→api-reference.md）。 |
| D15，§3·反模式 | 历史文档不得承载活内容；同一事实只写一次；跨仓相对链接深度须正确；专题文档不重述上层；新增文档须登记；**版本号必须四处同步（强制）**；术语一致（子仓库(submodule)/模块）。 |

### D16：`docs/公共组件调研报告.md`（前后端公共组件调研）

> 调研范围：前后端公共层位置与性质。— 来源：根级 docs

| 章节 | 内容摘要 |
| --- | --- |
| D16，§一/二·前端公共层 | 前端 `src/components/`（Atomic Design 通用 UI 库）+ `src/shared/`（api 客户端/backend-client.ts、config、hooks、security、types、utils）；`src/shared/security/` 含 `origin-guard`/`allowed-origins`/`rate-limiter`/`password`(scrypt) 等。 |
| D16，§三·后端公共层 | `app/core/`（config/security/exceptions/cache/rate_limit/queue/lifecycle/log/events）、`app/utils/`、`app/middleware/`（api_usage/monitoring/rate_limit/rbac/body_limit，顺序：CORS→异常处理→安全头→日志→指标→限流→认证限流）。 |
| D16，§四·两端对应 | 鉴权/权限/限流/错误码/脱敏/时区/事件总线/配置 两端均有对应实现。 |

### D17：`docs/workbench-review-prompt-optimized.md`（工作台代码审查请求）

> 优化版代码审查请求模板（非现行方案，仅作方法论参考）。— 来源：根级 docs

| 章节 | 内容摘要 |
| --- | --- |
| D17，§二/三/四 | 审查维度：性能/SSE 流式渲染、可维护性、用户体验（**含"移动端拖拽体验"——指移动浏览器响应式 UX，非原生客户端**）、代码结构、扩展性。→ 全篇"移动端"均指移动浏览器，不涉 Android/小程序原生客户端。 |

### D18：`openapi.baseline.json`（API 契约基线，冻结）

> OpenAPI 3.1.0；CI 比对门禁（G3）。本摘要基于 2026-08-19 抽取。— 来源：根级 openapi.baseline.json

| 章节 | 内容摘要 |
| --- | --- |
| D18，§meta | `openapi: 3.1.0`；`info.title: FastAPI RBAC Framework`；`info.version: 1.0.0`；`servers: null`（无 servers 段，base 由 `API_V1_STR=/api/v1` 决定）；**无全局 `security` 字段**（逐操作声明）。 |
| D18，§securitySchemes | 仅 `OAuth2PasswordBearer`（type oauth2，password flow，`tokenUrl: /api/v1/auth/login`）。→ 后端鉴权形态=Bearer token（OAuth2 密码流），无 cookie 鉴权方案声明。 |
| D18，§paths/schemas | **179 个路径（PATH_COUNT=179）/ 235 个操作（OPERATION_COUNT=235）**；98 个 components.schemas。 |
| D18，§operation security | **197/235 个操作带 `security` 字段**（即约 38 个操作为公开/无需认证，如 send-code/register/login*/组件注册表只读/社区公开浏览/公告列表等）。 |
| D18，§tags | 23 个 tag：管理员-社区(19)/管理员-活动(17)/功能模块可见性(2)/密码重置审批(3)/管理员-角色权限(6)/管理员-用户管理(8)/公告(7)/审计日志(5)/认证(19)/学习助手(8)/个人资料(6)/社区(29)/活动(6)/异常管理(3)/入社申请(4)/通知(6)/RBAC权限管理(19)/考试(16)/资源(12)/任务(13)/组件注册表(14)/积分(3)/用户管理(7)/工作台(7)/**workbench(7)**。→ 注意：`工作台` 与 `workbench` 为重复双 tag（同一组 7 个端点同时挂中英文两 tag），属契约 tagging 不一致（见 §3 X5）。 |

### D19：`CS-Web-Backend/app/main.py`（后端入口）

> FastAPI 应用构造、中间件链、健康检查、router 注册。— 来源：后端子仓库

| 章节 | 内容摘要 |
| --- | --- |
| D19，§create_app·CORS | `CORSMiddleware(allow_origins=settings.allowed_origins_list, allow_credentials=True, allow_methods=settings.allowed_methods_list, allow_headers=settings.allowed_headers_list)`（D19 main.py:162-168）。→ **CORS 配置于后端，allow_credentials=True**；原生移动 app 不发送 Origin 头故 CORS 不阻断其请求，但 WeChat 小程序/网页需关注 Origin/域名白名单。 |
| D19，§create_app·middleware 顺序 | 内→外：BodySizeLimit → AuthRateLimit → RateLimit → Metrics → Logging → ApiUsage → SecurityHeaders → ExceptionHandler → CORS → PrometheusMetrics。 |
| D19，§root_router·健康检查 | `GET /health`(liveness)、`/health/events`、`/health/security`(脱敏，ER-48)、`/readyz`(DB 不通 503)、`/metrics/json`(超管)、`/metrics`(Prometheus)、`/status`(超管)。根路径，不受 `/api/v1` 前缀影响。 |
| D19，§create_app·router | `application.include_router(api_router, prefix=settings.API_V1_STR)`（即 `/api/v1`）+ `root_router`。 |
| D19，§docs 开关 | `openapi_url`/`docs_url`/`redoc_url` 仅在 `api_docs_enabled`（跟随 DEBUG，生产默认关）时注册。 |

### D20：`CS-Web-Backend/app/core/config.py`（后端配置聚合）

> Settings 多继承（database/security/web/rate_limit/ops/business），`settings.X` 扁平访问。— 来源：后端子仓库

| 章节 | 内容摘要 |
| --- | --- |
| D20，§结构 | `Settings(DatabaseSettings, SecuritySettings, WebSettings, RateLimitSettings, OpsSettings, BusinessSettings)`；`model_config` env_file=`.env`，`case_sensitive=True`，`extra="ignore"`。字段按域拆分在 `app/core/config_parts/`。→ 新增配置须同步 `.env.example`（D8 §五）。 |

### D21：`CS-Web-Backend/app/core/security.py`（JWT/密码安全原语）

> 支持密钥轮换；JWT 签发/校验、refresh token、bcrypt。— 来源：后端子仓库

| 章节 | 内容摘要 |
| --- | --- |
| D21，§密钥轮换 | 签发用 `SECRET_KEY`；校验依次尝试 `SECRET_KEY` + `JWT_PREVIOUS_SECRET_KEYS`（逗号分隔历史密钥，轮换窗口）。 |
| D21，§create_access_token | access token 声明：`exp`/`iat`/`jti`(唯一标识，用于黑名单)/`iss=JWT_ISSUER`/`aud=JWT_AUDIENCE`/`token_type="access"`；算法 `ALGORITHM`（默认 HS256）；默认 TTL=`ACCESS_TOKEN_EXPIRE_MINUTES`。 |
| D21，§verify_token | 校验签名+iss+aud+token_type==access 且强制 exp；失败回退历史密钥；`JWT_ACCEPT_LEGACY_TOKENS=False`（默认拒绝旧 token）。 |
| D21，§refresh token | `generate_refresh_token`=48 字节 URL 安全随机串；`hash_refresh_token`=sha256 存库（不存明文）；`REFRESH_TOKEN_EXPIRE_DAYS`/轮换宽限 `REFRESH_TOKEN_ROTATION_LEEWAY_SECONDS`。 |
| D21，§密码/2FA | bcrypt 哈希（`MAX_PASSWORD_BYTES` 防截断）；`create_two_factor_token`（scope=2fa，短 TTL，jti 一次性消费）。 |

### D22：`CS-Web-Backend/app/api/v1/auth.py`（认证路由）

> 登录/注册/2FA/OAuth/会话/refresh/logout。— 来源：后端子仓库

| 章节 | 内容摘要 |
| --- | --- |
| D22，§/login·/login-json | 返回 `TokenPair`（access+refresh 双 token）；`/login` 为 OAuth2 表单（username），`/login-json` 为 JSON。 |
| D22，§/login-email | **前端主路径**：邮箱+密码；2FA 未启用直接返回双 token，已启用返回预认证 token（`requires2fa`/`twoFactorToken`）。响应 `LoginResponse`。 |
| D22，§/register·/send-code | 邮箱+密码+验证码注册并自动登录（返回 LoginResponse）；send-code 已注册邮箱返回 409。 |
| D22，§/2fa/* | setup/verify/disable/backup-codes；verify 支持 mode=setup(确认)或 mode=login(二次验证，返回 LoginResponse)。 |
| D22，§/oauth/github(/callback) | GitHub OAuth 入口 302 / 回调换 token 登录（未配置返回 400）。 |
| D22，§/sessions(/all) | 设备列表（活跃 refresh token，含 ip/user_agent）；`DELETE /sessions/{token_id}` 远程登出（撤销指定 refresh）；`/sessions/all` 一键登出全部设备（撤销所有 refresh）。**→ 服务端会话=refresh token（可撤销/轮换），移动端可复用此机制做"多设备登出"。** |
| D22，§/refresh | `POST /auth/refresh` 传 `RefreshRequest.refreshToken` 换新双 token（轮换+复用检测）。 |
| D22，§/logout | 撤销可选 refresh + 当前 access 入黑名单（jti）。 |

### D23：`CS-Web-Backend/app/dependencies.py`（当前用户依赖）

> Bearer token 解析、AUTH_ENABLED 旁路、访问令牌黑名单。— 来源：后端子仓库

| 章节 | 内容摘要 |
| --- | --- |
| D23，§oauth2_scheme | `OAuth2PasswordBearer(tokenUrl=f"{API_V1_STR}/auth/login", auto_error=False)`——**后端直接读取 `Authorization: Bearer（token）`**（不依赖 Cookie）。 |
| D23，§get_current_user | `AUTH_ENABLED=False` 时旁路为虚构超级用户（仅本地开发）；token 缺失/校验失败抛 AuthenticationException；`verify_token` 后查用户；**`is_access_revoked(token)` 检查访问令牌黑名单（登出/改密后立即使未过期 access 失效）**。 |
| D23，§get_optional_current_user | 可选用户（2FA 第二步/社区匿名浏览），失败返回 None。 |

### D24：`CS-Web-Backend/.env.example`（后端环境变量模板）

> 后端最全环境变量模板。— 来源：后端子仓库

| 章节 | 内容摘要 |
| --- | --- |
| D24，§应用配置 | `API_V1_STR=/api/v1`、`TIMEZONE=Asia/Shanghai`(存 UTC 展示走时区)、`DB_AUTO_CREATE_DATABASE=True`/`DB_AUTO_MIGRATE=False`、`SECRET_KEY`、`ALGORITHM=HS256`、`JWT_ISSUER=fastapi-witchcat-framework`、`JWT_AUDIENCE=fastapi-witchcat-api`、`JWT_ACCEPT_LEGACY_TOKENS=False`。 |
| D24，§令牌 | **`ACCESS_TOKEN_EXPIRE_MINUTES=15`**（短时效，配合 refresh）、`REFRESH_TOKEN_EXPIRE_DAYS=7`、`REFRESH_TOKEN_ROTATION_LEEWAY_SECONDS=10`、`TOKEN_BLACKLIST_FALLBACK=closed`(Redis 故障拒绝 access)、`REQUIRE_REDIS_FOR_SECURITY=True`。 |
| D24，§鉴权开关 | `AUTH_ENABLED=True`、`APP_ENV=production`、`ADMIN_2FA_REQUIRED=True`(生产强制管理员 2FA，否则拒绝启动)。 |
| D24，§CORS | **`ALLOWED_ORIGINS=http://localhost:3000,http://localhost:8080`**（后端默认示例值，与 D4/D28 不同，见 §3 X3）、`ALLOWED_METHODS=GET,POST,PUT,DELETE,OPTIONS`、`ALLOWED_HEADERS=*`、`TRUSTED_PROXY_CIDRS=`。 |
| D24，§限流/Redis | `RATE_LIMIT_CALLS=100`/`RATE_LIMIT_PERIOD=60`、`AUTH_RATE_LIMIT_CALLS=5`/`AUTH_RATE_LIMIT_PERIOD=60`、`MAX_REQUEST_BODY_BYTES=1048576`、`REDIS_URL`(不配则内存降级)、`QUEUE_ENABLED=False`。 |
| D24，§站点/业务 | `SITE_URL=http://localhost:2333`(BFF 域名，构造 OAuth 回调)、`TOTP_ENCRYPTION_KEY`、`TOTP_ISSUER=FZTBUCS`、`COMMUNITY_IP_HASH_SECRET`、`VERIFICATION_CODE_TTL_MINUTES`、`PASSWORD_RESET_DEFAULT`、`SMTP_*`、`GITHUB_*`、`LLM_*`。 |

### D25：`CS-Web-Frontend/src/shared/backend-client.ts`（BFF→后端代理客户端）

> BFF 薄转发核心：Cookie 托管 JWT、401 静默刷新、snake→camel 翻译。— 来源：前端子仓库

| 章节 | 内容摘要 |
| --- | --- |
| D25，§头部注释 | 职责（OQ-3）：从 HttpOnly Cookie 读取 JWT 对（access/refresh），转发注入 Authorization；401 静默调 `/auth/refresh` 轮换并重试一次（OQ-7）；snake→camel 翻译；后端地址 `BACKEND_URL`（默认 `http://localhost:9000`）。 |
| D25，§Cookie 常量 | `ACCESS_COOKIE`/`REFRESH_COOKIE` = `__Host-`(生产前缀)+`fztbu_access`/`fztbu_refresh`；`ACCESS_MAX_AGE=15*60`(与后端 ACCESS_TOKEN_EXPIRE_MINUTES 对齐)、`REFRESH_MAX_AGE=7*24*60*60`。 |
| D25，§proxyBackend | 注入 `Authorization: Bearer（access，从 Cookie）`；`skipAuth` 跳过认证端点；**401 且 refresh 存在→`refreshPair` 静默刷新并重试一次→返回 `authPair` 供 route 写回 Cookie**；刷新失败→`clearAuth:true`。 |
| D25，§proxyStream | SSE 透传（`/auxilio/chat`）：注入 Authorization 但**不做 401 自动刷新**（前端处理）。 |
| D25，§setAuthCookies/clearAuthCookies | 登录成功/刷新轮换后写回 JWT 对；`httpOnly:true, sameSite:'lax', path:'/', secure:生产`；登出/刷新失败清除。 |
| D25，§通用原语 | `bodyOrEmpty`/`arrayFrom`/`okJson`/`errJson`/`readJsonBody`（C-15 降重复基石）；`normalizeError`(统一错误体)。 |
| D25，§翻译助手 | `toAnnouncement`/`toNotification`/`toCommunityPost` 等 ~13 个 `to*`（后端 snake_case→前端 camelCase 契约）；权限 key 互转 `frontendKeyToBackendName`(module.resource.action ↔ resource:action)。 |

### D26：`CS-Web-Frontend/src/shared/server-auth.ts`（服务端登录态解析）

> SSR cookie 注水上游（Server Component 读 HttpOnly JWT cookie）。— 来源：前端子仓库

| 章节 | 内容摘要 |
| --- | --- |
| D26，§getServerUser | 服务端读 `ACCESS_COOKIE`/`REFRESH_COOKIE`，合成 Request 携 cookie 头复用 `proxyBackend('/auth/me')`；后端不可达/解析失败降级 null（客户端 SWR 自愈）。说明此机制仅服务端可用（Server Component 可读 cookie 但无法写回）。 |

### D27：`CS-Web-Frontend/package.json`（前端包元数据）

> 前端 BFF 包。— 来源：前端子仓库

| 章节 | 内容摘要 |
| --- | --- |
| D27，§version/engines | `version: "1.0.0"`、`codename: "七夕"`（与后端四源一致）；`engines.node: ">=22"`、`pnpm: ">=9.0.0"`；`packageManager: pnpm@9.0.0`。 |
| D27，§scripts | `dev`/`build`/`start`(自定义 server)、`gen:api-types`(openapi-typescript 生成 backend-api.d.ts)、`gen:bff-routes`(bff-routes.mjs)、`check:bff-boundary`、`test`(vitest)、`ts-check`、`lint:build`、`e2e`(playwright)。 |
| D27，§deps | next 16.3.0、react 19.2.8、next-intl、swr、zod、motion；无移动端 SDK（无 Capacitor/React Native/uni-app 等）。 |

### D28：`CS-Web-Frontend/.env.example`（前端 BFF 运行时环境变量模板）

> BFF 运行时（业务/认证/邮件由后端承载）。— 来源：前端子仓库

| 章节 | 内容摘要 |
| --- | --- |
| D28，§BFF | `BACKEND_URL=http://localhost:9000`、`NEXT_PUBLIC_SITE_URL=http://localhost:2333`、`ALLOWED_ORIGINS=http://localhost:2333,http://localhost:3000`(POST 端点 Origin/Referer 校验防 Login CSRF)、`TRUST_PROXY=false`。 |
| D28，§遗留变量 | `AUTH_SESSION_SECRET`/`SMTP_*`/`PASSWORD_RESET_DEFAULT`/`GITHUB_*` 标注"迁移前单体遗留，运行时不被前端 API 引用，待清理"（权威在后端）。 |

### D29：`CS-Web-Backend/tools/docs/README.md`（后端文档索引）

> 后端全部开发文档扁平化索引。— 来源：后端子仓库

| 章节 | 内容摘要 |
| --- | --- |
| D29，§文档清单 | `BackDoc-01-Arch`(系统架构 Part A + 业务模块契约 Part B)、`BackDoc-03-Conv`(编码规范)、`BackDoc-02-Sec`(鉴权 JWT/密码/黑名单、异常、限流)、`BackDoc-Infra`(日志/DB/队列/缓存/运维端点)。接口表只记契约，字段指向 `app/schemas/{模块}.py`。 |

### D30：`CS-Web-Frontend/tools/docs/README.md`（前端文档索引）

> 前端工具文档统一入口与命名约束。— 来源：前端子仓库

| 章节 | 内容摘要 |
| --- | --- |
| D30，§文档清单 | `FrontDoc-01-Arch`(BFF 架构+模块契约)、`FrontDoc-03-Conv`(编码规范/禁止项)、`FrontDoc-02-Sec`(前端安全/CSP/Origin 校验)、`FrontDoc-Ops`(BFF 部署/SLO/Runbook)、`FrontDoc-UID`(UI 规范)、`FrontDoc-i18n`、`capsule-tabs` 等。通用规范以根 `RootDoc-*` 为准，不重复。 |

---

## 3. 冲突记录

> 不同资料对同一事实描述矛盾时，**并列保留两个（或多个）版本**，不做裁决。待下游架构师/主理人裁决。

| 编号 | 冲突主题 | 版本 A | 出处 A | 版本 B | 出处 B | 差异说明 |
| --- | --- | --- | --- | --- | --- | --- |
| X1 | 项目版本状态（是否已进入 1.0.0） | README/Onboarding 自称"0.9.8 → 1.0.0 **准备期**"，前端仍"纯 BFF 过渡中" | D1，§当前真实进度；D10，§0 | CHANGELOG/todo 明确"**1.0.0 已发布**（2026-08-19，代号七夕）"，四源版本号已统一升 1.0.0 | D2，§[1.0.0.七夕]；D11，§二·1.0.0收口执行记录 | 文档横幅表述滞后于代码实况（pyproject/package.json/`__init__` 均为 1.0.0）。影响：下游应以后端/前端四源版本号与 CHANGELOG 发布记录为准，README/Onboarding 的"准备期"表述待更新。 |
| X2 | openapi 基线路径/路由数量口径 | 多个文档引用不同数字：C-15 生成器描述"172 路径/223 操作"；CHANGELOG[0.9.9]"基线重冻 176 路由"；todo P0-4"179 `/api/v1` 路由" | D2，§[0.9.9]·Changed(ER-04)；D11，§二·1.0.0收口执行记录；D11，§二·P1-4 | 2026-08-19 对根 `openapi.baseline.json` 实测=**179 路径 / 235 操作** | D18，§paths/schemas（实测抽取） | 不同快照/口径计数不一致（172/176/179）。以当前仓库根 `openapi.baseline.json` 实测 179/235 为准；文档中"172/176"为历史快照数字，待统一。 |
| X3 | `ALLOWED_ORIGINS` 默认示例值 | 后端 `.env.example` 默认 `http://localhost:3000,http://localhost:8080` | D24，§CORS | 前端 `.env.example` 默认 `http://localhost:2333,http://localhost:3000`；根 `.env.example` 默认 `http://localhost:2333,https://cs.yourdomain.com` | D28，§BFF；D4，§CORS/Origin | 三份模板默认 Origin 白名单不一致。移动端接入需明确：是否要在 `ALLOWED_ORIGINS` 新增移动端 Origin（原生 app 不发送 Origin，影响有限；WeChat 小程序受微信后台 request 域名白名单约束，与后端 ALLOWED_ORIGINS 是两套机制）。待决策。 |
| X4 | `api-reference.md` 是否由基线自动生成 | 文件自述"由 openapi.baseline.json 自动生成，请勿手改" | D13，§头部 | 项目精简方案审计结论："实为手写、必然漂移（全仓无生成脚本）"，建议接真实生成器或废弃为查看器 | D12，§5.1 D1 | 文档自述与审计结论矛盾。对移动端：若依赖 api-reference.md 理解契约，需注意其可能漂移，**权威契约以 openapi.baseline.json 为准**。 |
| X5 | OpenAPI tag 命名一致性 | 工作台相关 7 个端点同时挂中文 tag `工作台` | D18，§tags（工作台:7） | 同一组 7 个端点同时挂英文 tag `workbench` | D18，§tags（workbench:7） | 重复双 tag（中英文各一份），属契约质量/一致性问题（非功能冲突），下游生成代码/文档时需注意去重。 |

> 备注：上述 X1–X5 均为"文档/配置表述"层面冲突或一致性问题，**均不涉及对移动端接入的核心技术事实的相互矛盾**（核心技术事实——BFF 薄转发、Bearer 双 token、后端不暴露公网、契约冻结——在 D1/D3/D9/D18/D19/D22/D25 中表述一致）。

---

## 4. 硬指标清单

| 章节 | 硬指标 | 状态 |
| --- | --- | --- |
| §1 | 每份资料有解析状态，失败/跳过注明原因 | ✅（30 份资料全部"已解析"，无失败/跳过；类型含 md/json/yaml/py/ts/toml/env/makefile，无 docx/pdf/pptx/xlsx 故未触发该类解析失败分支） |
| §2 | 每份文档按章节逐条摘要，每条标注了 `D编号，§章节` | ✅（D1–D30 均按自身章节结构逐条摘要，每行标注 `D编号，§章节`，出处精确到文件+章节/函数/行号，如 D19 main.py:162-168、D25 §setAuthCookies） |
| §3 | 冲突信息并列保留，不做裁决 | ✅（X1–X5 均并列保留版本 A/版本 B 与出处，未做裁决；并注明核心移动端技术事实无矛盾） |

> 附加自检（非强制硬指标，供下游参考）：
> - 移动端接入相关核心事实已提取：整体架构(BFF/后端 owner)、端口与暴露形态(后端仅内网 8000，前端绑 127.0.0.1:2333)、鉴权(Bearer 双 token + HttpOnly Cookie 由 BFF 托管 + 401 静默刷新)、API 契约(179 路径/235 操作/冻结基线)、部署(反代+HTTPS 由部署者提供)、约束/缺口(见下"待外部验证/待决策点")。
> - 待外部验证 / 待决策点（**仅列出，不裁决**）：
>   1. 移动端如何持有/刷新 token：后端 API 原生接受 Bearer token（D23），但当前 token 生命周期由 BFF 的 HttpOnly Cookie + 静默刷新托管（D25）；原生 app / 小程序需自行安全存储 access+refresh 并实现 `/auth/refresh` 轮换（可复用 D22 `/auth/refresh`、D22 `/sessions` 多设备登出）。
>   2. 后端公网暴露：当前后端仅 `expose:8000`（D3），前端绑回环（D3 cs-website ports）；移动端需经反向代理/新入口到达后端，是否新增 Origin/域名白名单、是否新增移动 BFF 层待决策。
>   3. WeChat 小程序 request 域名白名单：小程序要求 HTTPS 已备案域名（微信后台配置），与后端 `ALLOWED_ORIGINS` 是两套机制（D4/D24/D28）；HTTPS 由外部反代提供（D1/D6）。
>   4. 推送能力缺失：当前系统无移动推送（APNs/FCM/微信订阅消息）相关能力（全仓 grep "移动端/Android/微信/小程序/APK" 仅 workbench 移动浏览器 UX 提及，D17；CHANGELOG 无原生客户端计划，D2 Known Limitations）。
>   5. 契约冻结(G3)：任何为移动端新增/修改的 API 须走 `make contract-baseline`/`contract-check` 门禁（D5），改动需评审。
>   6. 现有 1.x Roadmap（P2-5）未包含移动客户端（D11），属全新诉求，需补入规划与版本/文档同步（D15 §3 四处版本同步、登记 docs）。

---

## 附录 A：生成流程

### 流程总览

| 步骤 | 动作 | 落入章节 |
| --- | --- | --- |
| Step0 | 读取模板 `material_digest.md` + 全部原始资料（根级 README/CHANGELOG/编排文件 + docs/* + 后端/前端抽样代码 + openapi.baseline.json） | — |
| Step1 | 盘点资料清单，标注解析状态（D1–D30） | §1 |
| Step2 | 逐份精读，按自身章节结构逐条摘要，标注 `D编号，§章节` | §2 |
| Step3 | 交叉比对不同资料，发现并记录矛盾（X1–X5） | §3 |
| Step4 | 逐项核验硬指标（§1/§2/§3 全部 ✅） | §4 |

```mermaid
flowchart LR
    S0[读取模板与资料] --> S1[盘点资料清单]
    S1 --> S2[逐份精读逐章节摘要]
    S2 --> S3[交叉比对记录冲突]
    S3 --> S4[硬指标自检]
```

### 整理原则

1. **逐份精读，不跨文档归并**：摘要按文档自身章节结构组织，不做跨文档的主题重组（那是下游的事）。
2. **出处即章节号**：每条摘要标注 `D编号，§章节`，直接映射回原文位置（代码类精确到文件+函数/行号）。
3. **冲突保留**：矛盾信息并列保留多个版本，不擅自裁决（X1–X5）。
4. **事实驱动**：以原始资料中的事实为准，不添加主观推断；"待决策/待验证点"单独在 §4 附录列出，明确标注"仅列出，不裁决"。
5. **聚焦移动端接入**：在完整覆盖每份资料章节的前提下，对鉴权/安全/部署暴露形态/API 契约/约束缺口等移动端强相关事实做重点提取，对纯视觉规范等弱相关内容仅做存在性登记。

---

## 附录 B：解析 Skill

- 本批原始资料类型均为 **md / json / yaml / py / ts / toml / env / makefile**，**无 docx / pdf / pptx / xlsx**。
- 解析方式：经直接文件读取（Read）逐份精读；`openapi.baseline.json` 经 Python 结构化抽取（路径数/操作数/securitySchemes/tags）；全仓关键词 grep 用于确认"移动端原生客户端"是否存在于既有规划。
- 模板原附录 B 所列 `docx / pdf / pptx / xlsx` 解析 Skill 不适用于本批资料（本批不含此类二进制文档），故未触发对应解析分支；资料清单（§1）已按真实类型标注。
