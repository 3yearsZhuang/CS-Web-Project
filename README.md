# FztbuCS-Project

> 状态：living ｜ 类型：Index ｜ Owner：3yearsZ ｜ 校验日期：2026-12-26
> 计算机协会官网平台 · 前后端分离 + 根级编排

总仓直接维护 Next.js 前端、冻结的 uni-app 移动端、接口基线与全栈编排。FastAPI 后端由独立仓库维护，按总仓提交锁定版本。业务数据归后端 PostgreSQL 管理，BFF 只负责转发。

> **当前真实进度**：版本线见下方「高频事实速查表」（以四处代码文件为准，此处不写死数字）。完整计划见 [plan.md](plan.md)，变更记录见 [CHANGELOG.md](CHANGELOG.md)。

## 目录结构

```text
FztbuCS-Project/
├── CS-Web-Backend/        # 子仓库(submodule)：FastAPI 后端（REST API + PostgreSQL + Alembic）
├── CS-Web-Frontend/       # 总仓目录，Next.js 前端（UI + BFF 薄转发）
├── CS-Mobile/             # 总仓目录，uni-app 移动端（已冻结 2026-09-14，见 plan.md §3.4 INFRA-01）
├── docker-compose.yml     # 根级全栈编排（db + backend + redis + worker + frontend）
├── .env.example           # 全栈环境变量模板
├── Makefile               # 统一命令入口
└── docs/                  # 根级文档（入口见 docs/README.md）
```

## 核心特性

- **统一工作台（Workbench）**：个人数据聚合视图（GitHub 贡献热力图、API 调用统计、番茄钟、LLM 用量等）。
- **Auxilio 学习助手**：SSE 流式对话，支持会话管理与 Skills 工具调用。
- **双 Token 认证与 2FA**：邮箱验证码注册/登录、JWT 双 token、可选 TOTP 二次验证。
- **业务域**：`/users`、`/rbac`、`/events`、`/community`、`/announcements`、`/notifications`、`/join`、`/tools`、`/audit` 等。

完整 API 见 [API 参考入口](docs/api-reference.md)（交互式查看器 `docs/api-reference.html`）与本地 Swagger `http://localhost:9000/docs`。

## 快速开始

> 详细环境准备与排障见 [Onboarding 教程](docs/Onboarding.md)；完整部署/回滚/备份见 [RootDoc-Deploy.md](docs/RootDoc-Deploy.md)。

### 首次克隆（含固定版本的后端）

```bash
git clone https://github.com/3yearsZhuang/CS-Web-Project.git FztbuCS-Project
cd FztbuCS-Project
git submodule update --init -- CS-Web-Backend
mise install   # 按 .mise.toml 装齐 Node 22 / pnpm 9 / Python 3.13 / uv
```

### 本地开发（并行起前后端）

```bash
make setup        # 首次：生成 .env 并填写密钥
make dev-up       # 并行起后端(:9000 热重载) + 前端(:2333 dev)
# 停止：make dev-down；或分别 make dev-backend / make dev-frontend
```

| 服务 | 本地访问地址 | 说明 |
|---|---|---|
| 前端（Next.js） | http://localhost:2333 | 业务 UI |
| 后端 Swagger | http://localhost:9000/docs | 仅本地 `make dev-up` 暴露 |
| 前端 BFF 转发目标 | http://localhost:9000 | 见前端 `.env` 的 `BACKEND_URL` |

### 容器化部署（全栈一键起）

```bash
make setup   # cp .env.example .env，并填写密钥
make up      # docker compose up -d --build（db+backend+redis+worker+frontend）
make ps      # 查看状态；make logs 跟踪日志；make down 停止
```

- 前端由 Compose 绑定到 `127.0.0.1:2333`，生产由外部反向代理提供 HTTPS 并转发到该地址。
- 后端容器端口 8000 仅在编排网络内暴露，不经公网。

## 高频事实速查表

**端口约定**

| 场景 | 端口 | 依据 |
|---|---|---|
| 容器编排内（服务间） | 后端 **8000** | `docker-compose.yml` 的 `backend.expose: "8000"`；前端容器 `BACKEND_URL=http://backend:8000` |
| 本地开发（宿主机直连） | 后端 **9000** | 根 `Makefile` 的 `BACKEND_PORT := 9000` → `run.py --env 1 --port 9000` |
| 前端 | 2333 | `Makefile` / `.env` 固定 |
| 外部反向代理（可选） | 80/443 | 由部署者配置，转发到 `127.0.0.1:2333` |

**版本号单一源**

| 端 | 版本号字段 | 文件位置 |
|---|---|---|
| 后端 | `version` / `__version__` / 锁文件 | `CS-Web-Backend/pyproject.toml`、`app/__init__.py`、`uv.lock` |
| 前端 | `version` | `CS-Web-Frontend/package.json` |
| 移动端（冻结） | `version` / `versionName` | `CS-Mobile/package.json`、`src/manifest.json` |

- 版本号改动四处同步（后端 `pyproject.toml` + `app/__init__.py` + `uv.lock` + 前端 `package.json`）；`make check-version` 校验。
- 当前版本号不手写在此，取值以表中文件为准。

**必填环境变量**（完整清单见 `.env.example`）

| 变量 | 用途 | 必填 |
|---|---|---|
| `DATABASE_PASSWORD` | PostgreSQL 密码 | ✅ |
| `SECRET_KEY` | 后端 JWT 签名密钥（≥32B） | ✅ |
| `TOTP_ENCRYPTION_KEY` | 后端 2FA 加密密钥（≥32B） | ✅ |
| `AUTH_SESSION_SECRET` | 前端 Session 密钥（≥32B） | ✅ |
| `ALLOWED_ORIGINS` / `NEXT_PUBLIC_SITE_URL` / `TRUST_PROXY` | CORS / 站点 URL / 反代信任 | 生产部署按需 |

密钥用 `openssl rand -hex 32` 生成；不得留占位符或提交 `.env`。

## 架构

```text
浏览器 ──> 外部反向代理（可选）──> 127.0.0.1:2333 cs-website(Next.js BFF)
                                          │ BACKEND_URL=http://backend:8000
                                          ▼
                                     backend(FastAPI :8000) ──> db(PostgreSQL:5432)
```

- 前端 BFF 通过内部网络 `cs-net` 直连后端，**不持有业务数据**；全部业务数据由后端 PostgreSQL 承载。
- 数据卷：`pgdata`（PG）、根级 `data/`（上传文件）。
- 架构细节：后端 [BackDoc-01-Arch.md](CS-Web-Backend/tools/docs/BackDoc-01-Arch.md)、前端 [FrontDoc-01-Arch.md](CS-Web-Frontend/tools/docs/FrontDoc-01-Arch.md)、设计决策 [RootDoc-ADR.md](docs/RootDoc-ADR.md)。

## 旧目录切换与恢复

**旧项目中若存在 `CS-Web-Frontend/.git` 或 `CS-Mobile/.git`，请保留旧目录，另克隆一份总仓。** 旧目录里的客户端是独立工作树。直接在原地拉取可能与已有文件冲突。先分别记录三端分支、提交与未提交变更，再按上方步骤检出到新目录。确认 `git submodule status` 只列后端，逐项核对本地改动、环境配置、挂载路径、Compose 项目名和数据卷后再安排切换。不要将凭据、数据库或上传目录提交到 Git。

| 目录 | 提交入口 | 整合前固定版本 |
|---|---|---|
| `CS-Web-Frontend/` | 本仓 PR，前端检查和构建见 [Frontend CI](.github/workflows/frontend-ci.yml) | [前端历史](https://github.com/3yearsZhuang/CS-Web-Project/commit/05f2a43269d4979992479b28bda9dd7aedafd784) |
| `CS-Mobile/` | 本仓 PR，保留冻结状态 | [移动端历史](https://github.com/3yearsZhuang/CS-Web-Project/commit/4150958513ec3f65061054afa9461aedba4caf10) |
| `CS-Web-Backend/` | 先走独立后端 PR，再在本仓更新指针并验证契约 | [后端版本](https://github.com/KashiwagiEri233/CS-Web-Backend/tree/e9884fab4f02ee161cd6460a0d5bc58f1a83bc35) |

需要重现旧布局时，在另一份全新克隆中先执行 `git switch --detach 3730519323bd09bb947aeb944f14ccc944800661`，再运行 `git submodule update --init --recursive`。历史提交和原仓引用保留。回退部署前另行核对数据迁移与镜像版本。日常更新只需同步已锁定的后端，避免用远端最新版本覆盖已验收的组合。

## 贡献指南

- 从 `main` 切出 `feat/xxx` 或 `fix/xxx`。在总仓一并提交客户端、测试和文档，跑 `make check` 与相应端的检查后提 PR。
- 提交信息：`<type>(<scope>): <subject>`，type ∈ `feat / fix / refactor / docs / test / chore`。
- 自检：后端 `pytest` / `mypy` / `black` / `flake8`；前端 `pnpm run ts-check` + `pnpm run lint:build` + `pnpm test -- --run`；契约变更跑 `make contract-check`。
- PR 清单以 [PULL_REQUEST_TEMPLATE.md](.github/PULL_REQUEST_TEMPLATE.md) 与 [Onboarding.md](docs/Onboarding.md) 第 9 步为准；完整工程红线见 [RootDoc-EngConv.md](docs/RootDoc-EngConv.md)。

## 文档地图

**唯一文档地图**：[docs/README.md](docs/README.md)（含文档边界与所有权矩阵）。

- 根级（跨项目 / 编排层）：`Onboarding`、`RootDoc-EngConv`（通用工程规范）、`RootDoc-Deploy`（部署运维）、`RootDoc-ADR`（设计决策）、`RootDoc-ModuleMap`（模块↔契约映射）、`RootDoc-WritingGuide`（文档规范）、`plan.md`（计划账本）、`CHANGELOG.md`（变更记录）。
- 各端文档：后端 [CS-Web-Backend/tools/docs/README.md](CS-Web-Backend/tools/docs/README.md)、前端 [CS-Web-Frontend/tools/docs/README.md](CS-Web-Frontend/tools/docs/README.md)；工作台审查模板 [workbench-review.md](CS-Web-Frontend/.github/prompts/workbench-review.md)。

## 许可证

本项目采用 [MIT License](LICENSE) 开源，Copyright (c) 2026 3yearsZ。

上面的许可范围维持原有编排层约定，涵盖根目录下文档、Makefile、Compose、scripts 和 docs。客户端源码随原提交历史迁入，保留各自原有的权利声明与第三方许可。后端仍按独立仓库的声明使用。
