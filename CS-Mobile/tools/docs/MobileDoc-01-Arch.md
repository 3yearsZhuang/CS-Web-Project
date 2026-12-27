# MobileDoc-01-Arch｜移动端架构设计

> 更新人：3yearsZ
> 更新日：2026-08-20
> 版本：1.0.1
> Diátaxis：E（Explanation·解释）+ L3（Arc42）
> 适用读者：移动端开发者、架构评审者、新成员移动端入职

读完本文，你将理解移动端的分层结构、双端边界、ApiClient 薄层设计、token 安全存储、构建方式与关键设计权衡。深层技术依据以 `tools/docs/arch/` 归档设计为唯一权威输入，本文档**不重述其全部细节**，仅沉淀可运行的结构约定与代码对照。

---

## 1. 目标与约束

### 1.1 业务目标
移动端为 **FztbuCS 平台在 Android（APK）+ 微信小程序双端的移动触点扩展**，解决 3 类问题：
1. 移动场景覆盖：公告/活动/社区浏览、活动报名、入社申请、个人中心
2. 双端体验统一：单码双端维护，登录/浏览/报名核心路径操作步数 ≤ 5 步
3. 安全会话管理：token 分级存储、401 静默刷新、多设备会话管理与登出

### 1.2 技术约束（不可逆）
| 约束 | 说明 |
|------|------|
| 框架 | uni-app x 4.0（UVue → Kotlin 原生 APK + 微信小程序同源编译）；**方案 B 冻结（2026-08-19 裁定）** |
| 语言 | Vue 3.4 + UTS/TypeScript 5.5；类型与后端 `openapi.baseline.json` 对齐 |
| 网络 | 自研 `shared/api/client.ts` ApiClient（Bearer 注入 + 401 静默刷新 + 错误归一化）；**MUST NOT** 绕过直 `uni.request` |
| 存储（Android） | Jetpack Security `EncryptedSharedPreferences`（Keystore AES-256-GCM，密钥不可导出） |
| 存储（小程序） | `wx.setStorageSync` 沙箱 + 内存短 access；无 Keystore，靠短时效 + 轮换降险 |
| 后端 | 直连现有 FastAPI `/api/v1`（179 路径 / 235 操作冻结契约）；**后端零改造，不新建移动 BFF** |
| 构建 | HBuilderX 云打包（APK）/ 微信开发者工具上传（小程序）；Gradle 8.0 + AGP 8.x |

### 1.3 质量目标优先级
1. **安全**（P0）：token 分级存储落地率 100%；日志/埋点 MUST NOT 记录 token/PII
2. **兼容性**（P0）：直连 `/api/v1` 冻结契约，兼容现有 Web 端用户会话（可并发登录）
3. **可维护性**（P1）：单码双端，端差异收敛在条件编译分支，不散落业务页面
4. **体验**（P1）：MVP 首屏 P95 ≤ 3s；核心路径（登录→活动报名）≤ 5 步
5. **成本**（P2）：维护人力 ≈ 1 套；后端部署实例增量 = 0

---

## 2. 上下文与范围

### 2.1 上游（调用方 = 两类移动用户）
| 触点 | 运行环境 | 交付物 |
|------|---------|--------|
| Android APK | Android 8.0+（API 26+）手机 | APK 安装包（HBuilderX 云打包 / 本地 Gradle） |
| 微信小程序 | 微信 App 内（基础库 3.0+） | 小程序代码包（微信开发者工具上传审核） |

> 不包含 iOS：uni-app 预留 iOS 编译能力，本期不发布。

### 2.2 下游（被调用方）
| 依赖 | 用途 | 强依赖？ |
|------|------|---------|
| 后端 FastAPI `/api/v1/*` | 业务逻辑、认证、RBAC、审计（179/235 冻结契约） | 是 |
| 公网 HTTPS 入口（U-02） | 移动端访问后端的唯一通道（HTTPS + ICP 备案）；小程序 request 合法域名白名单 | 是 |
| 微信开放平台（U-03） | 小程序 AppID / 类目 / 合法域名 / code2session / 订阅消息 | 否（MVP 不接微信登录） |
| 厂商推送聚合（U-04） | Android 厂商通道 + 小程序订阅消息 | 否（完整版 P1） |

### 2.3 不在范围内
- **不新建移动 BFF**：所有业务逻辑、权限 enforce、审计写入 MUST 全由后端承载
- **不直连数据库**：与前端同样适用该铁律，禁止移动端落本地业务库
- **不包含后端架构 / RBAC 细节**：见 [BackDoc-01-Arch.md](file:///Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Backend/tools/docs/BackDoc-01-Arch.md)
- **不包含前端方法论 / UI 组件规范**：见 [RootDoc-FEArch.md](file:///Users/3yearszhuang/Documents/FztbuCS-Project/docs/RootDoc-FEArch.md) 与 [FrontDoc-UID.md](file:///Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Frontend/tools/docs/FrontDoc-UID.md)
- **不包含 10+ 业务模块详细端点契约**：见 `openapi.baseline.json`

---

## 3. 构建块视图（核心）

### 3.1 分层结构 + 模块职责
移动端为 **3 层单向 + 1 横切** 结构。**MUST NOT** 绕过 `shared/api/client.ts` 直连后端。

| 层级 | 根目录 | 核心模块 | 职责（1 模块 1 句话） |
|------|--------|---------|---------------------|
| L1 页面路由 | `src/pages.json` + `src/modules/*/pages/` | `modules/auth/pages/login/` `modules/profile/pages/index/` 等 | uni-app 路由入口；页面组件只消费 `modules/*` 暴露的 hooks/types |
| L2 业务模块 | `src/modules/`（资源域命名，对齐后端） | `auth/` `profile/` `events/` `community/` `announcement/` `join/` `notification/` `tools/` `workbench/` `admin/` | 业务域 UI + 类型 + 域内 hooks；每个模块含 `api.ts`（调 ApiClient）+ `pages/` |
| L3 共享基础设施 | `src/shared/` | `api/client.ts`（★核心 ApiClient）、`config/`（API_BASE_URL 条件编译 + API_PATHS）、`types/`（TokenPair/CurrentUser/ClientError）、`utils/storage.ts`（token 安全存储）、`hooks/`、`logger/` | 所有模块的底层依赖；**MUST NOT** 反向 import 业务模块 |

横切：**条件编译层**（端差异收敛）。共享逻辑放共享文件，端差异只出现在 `#ifdef MP-WEIXIN` / `#ifdef APP-PLUS` 标注分支。

### 3.2 资源域模块速览（与后端 /api/v1 契约对齐）
| 模块 id | 页面主路径 | 对应后端资源域 | MVP 覆盖？ |
|---------|-----------|---------------|-----------|
| `auth/` | `/pages/login` | `/api/v1/auth/*` | ✅ F1-F4：双端登录 / 2FA / 401 静默刷新 / 多设备登出 |
| `profile/` | `/pages/profile` | `/api/v1/profile/*` `/api/v1/users/*` | ✅ F10：个人资料卡 |
| `events/` | `/pages/events` `/pages/events/[id]` | `/api/v1/events/*` `/api/v1/event-registrations/*` | ✅ F5：活动浏览 + 报名 |
| `community/` | `/pages/community` `/pages/community/[id]` | `/api/v1/community/*` | ✅ F6：社区浏览 |
| `announcement/` | 首页横幅 | `/api/v1/announcements/*` | ✅ F7：公告浏览 |
| `join/` | `/pages/join` | `/api/v1/join` | ✅ F8：入社申请 |
| `notification/` | `/pages/notifications` | `/api/v1/notifications/*` | ✅ F9：消息中心占位 |
| `tools/` | `/pages/tools/*` | `/api/v1/tools/*` | ⬜ 完整版 P1 |
| `workbench/` | `/pages/tools`（工作台 Tab） | `/api/v1/workbench/*` | ⬜ 完整版 P1 |
| `admin/` | `/pages/admin/*` | `/api/v1/admin/*` | ⬜ 完整版 P1（角色管理场景） |

> 模块命名门禁：`make check-module-naming`，三端业务模块名 = API 资源名（复数）。M1–M6 用例域草案已弃用（2026-08-19）。

### 3.3 工程目录树
```text
CS-Mobile/
├── src/
│   ├── modules/            # L2 业务域（资源域命名，对齐后端 /api/v1）
│   │   ├── auth/
│   │   │   ├── api.ts      #   本域对后端的调用封装（走 shared/api/client.ts）
│   │   │   ├── types.ts    #   本域专属类型
│   │   │   ├── hooks.ts    #   本域 composable hooks
│   │   │   └── pages/login/#  页面组件（只消费 hooks/api/types）
│   │   └── profile/        #   同上结构
│   ├── shared/             # L3 跨域基础设施（禁止反向依赖 modules/*）
│   │   ├── api/client.ts   #   ★ ApiClient：Bearer 注入 + 401 静默刷新 + RefreshMutex
│   │   ├── config/
│   │   │   └── index.ts    #   API_BASE_URL（按端条件编译）+ API_PATHS 常量
│   │   ├── types/api.ts    #   TokenPair / CurrentUser / ClientError 全局类型
│   │   ├── utils/storage.ts#   token 安全存储（App 端 Keystore / 小程序沙箱）
│   │   ├── hooks/          #   全局通用 hooks
│   │   └── logger.ts       #   日志封装（PII 脱敏钩住）
│   ├── pages.json          # 路由注册（路径：modules/<域>/pages/...）
│   ├── manifest.json       # 应用配置（name / versionName / App 权限 / 小程序 appid）
│   └── uni.scss            # uni-app 根样式入口（勿移动）
├── package.json            # 版本号（全项目第五处同步位）
├── vite.config.ts
└── tsconfig.json
```

### 3.4 模块依赖图（Mermaid）
```mermaid
graph TD
    subgraph "用户侧双端"
        UA[Android APK]
        UW[微信小程序]
    end

    subgraph "L1 页面路由 src/pages.json"
        PAGE[Pages + Route]
    end

    subgraph "L2 业务模块 src/modules/"
        MOD_AUTH[auth]
        MOD_PROF[profile]
        MOD_EVT[events]
        MOD_COM[community]
        MOD_OTHERS[announcement/join/notification/...]
    end

    subgraph "L3 共享基础设施 src/shared/"
        AC[api/client.ts ★ ApiClient]
        CFG[config 条件编译 BASE_URL]
        STG[utils/storage token 存储]
        TYP[types + hooks + logger]
    end

    subgraph "外部依赖"
        BE[后端 FastAPI /api/v1<br/>179 路径 · 235 操作 · 冻结契约]
    end

    UA & UW --> PAGE
    PAGE --> MOD_AUTH & MOD_PROF & MOD_EVT & MOD_COM & MOD_OTHERS
    MOD_AUTH & MOD_PROF & MOD_EVT & MOD_COM & MOD_OTHERS --> AC & CFG & STG & TYP

    AC -->|Bearer 注入 + snake→camel<br/>+ 401 RefreshMutex| BE
```

依赖方向约束：
1. 箭头方向唯一：页面 → 业务模块 → 共享基础设施 → ApiClient → 后端
2. 业务模块间允许 import UI/types，**MUST NOT** 互调对方 `api.ts`
3. `shared/` **MUST NOT** import `modules/*` 或 `pages/*`

### 3.5 关键接口（跨层契约）
| 接口 | 位置 | 契约 |
|------|------|------|
| 统一 ApiClient | `shared/api/client.ts` `request()` | Bearer 注入 + 401 静默刷新（RefreshMutex 全局单飞）+ snake→camel + 错误归一化 |
| TokenStore | `shared/utils/storage.ts` | access：内存优先；refresh：App→EncryptedSharedPreferences / 小程序→wx.setStorageSync；`clearAll()` 登出 |
| 条件编译边界 | `shared/config/index.ts` + `platform/` | `APP-PLUS` / `MP-WEIXIN` 差异收敛；禁止散落到业务页面 |
| RefreshMutex | `shared/api/client.ts` 内 | 并发 401 共享同一次 `/auth/refresh`；刷新成功重试原请求一次；失败 → `clearAll()` + 回登录页 |
| 错误归一化 | `shared/types/api.ts` `ClientError` | `{ code, message, retryable, source }`；页面只消费 `ClientError`，不处理后端原始错误体 |

---

## 4. 运行时视图

### 4.1 场景 1：邮箱密码登录 + token 存储（双端统一）
```mermaid
sequenceDiagram
    participant U as 用户
    participant PAGE as pages/login
    participant AUTH as modules/auth/api.ts
    participant AC as shared/api/client.ts<br/>(skipAuth=true)
    participant TS as shared/utils/storage.ts
    participant BE as /api/v1/auth/login-email

    U->>PAGE: 输入邮箱+密码
    PAGE->>AUTH: loginEmail({ email, password })
    AUTH->>AC: request('/auth/login-email', body, skipAuth=true)
    AC->>BE: POST（无 Authorization Header）
    alt 2FA 已启用
        BE-->>AC: 200 { need_2fa: true, pre_auth_token }
        AC-->>AUTH: camelCase 翻译
        AUTH-->>PAGE: 返回 need_2fa
        PAGE->>PAGE: 跳转 2FA 输入页
        U->>PAGE: 输入 2FA code
        PAGE->>AUTH: verify2fa({ pre_auth_token, code })
        AUTH->>AC: request('/auth/2fa/verify', skipAuth=true)
        AC->>BE: POST /api/v1/auth/2fa/verify
        BE-->>AC: 200 { accessToken, refreshToken, user }
    else 2FA 未启用
        BE-->>AC: 200 { accessToken, refreshToken, user }
    end
    AC->>TS: setRefreshToken(refreshToken)<br/>App: EncryptedSharedPreferences<br/>MP: wx.setStorageSync
    Note over AC,TS: accessToken 仅存内存，不持久化
    AC-->>AUTH: LoginResponse
    AUTH-->>PAGE: 返回 user
    PAGE->>PAGE: 跳转受保护路由（首页/个人中心）
```

### 4.2 场景 2：401 静默刷新 + RefreshMutex 全局单飞
```mermaid
sequenceDiagram
    participant R1 as 请求 1（活动列表）
    participant R2 as 请求 2（社区帖子）
    participant R3 as 请求 3（公告）
    participant AC as ApiClient + RefreshMutex
    participant TS as TokenStore
    participant BE as 后端 /api/v1

    par 并发请求
        R1->>AC: GET /events（带 access）
        R2->>AC: GET /community/topics（带 access）
        R3->>AC: GET /announcements（带 access）
    end

    BE-->>R1: 401 access_expired
    Note over AC: RefreshMutex 上锁（只放行第一次刷新）
    BE-->>R2: 401 access_expired
    Note over R2: 等待 RefreshMutex promise
    BE-->>R3: 401 access_expired
    Note over R3: 等待 RefreshMutex promise

    AC->>TS: getRefreshToken()
    TS-->>AC: refreshToken
    AC->>BE: POST /auth/refresh（refresh 入 Body）

    alt 刷新成功（refresh 有效）
        BE-->>AC: 200 { accessToken, refreshToken }
        AC->>TS: setRefreshToken(newRefreshToken)  # 轮换
        Note over AC: RefreshMutex resolve → 通知等待者
        AC->>BE: 重试 R1 → GET /events（新 access）
        AC->>BE: 重试 R2 → GET /community/topics
        AC->>BE: 重试 R3 → GET /announcements
        BE-->>R1: 200 OK
        BE-->>R2: 200 OK
        BE-->>R3: 200 OK
    else 刷新失败（refresh 过期/吊销）
        BE-->>AC: 401 refresh_invalid
        Note over AC: RefreshMutex reject
        AC->>TS: clearAll()  # 清理本地 token
        AC->>PAGE: 全局跳转登录页（降级 BD-01）
    end
```

### 4.3 场景 3：活动报名（典型业务流程）
```mermaid
sequenceDiagram
    participant U as 用户
    participant DET as pages/events/[id]
    participant EVT as modules/events/api.ts
    participant AC as ApiClient（带 auth）
    participant BE as /api/v1/events/:id/register

    U->>DET: 点击「立即报名」
    DET->>EVT: registerForEvent(eventId, formData)
    EVT->>AC: request(`/events/${eventId}/register`, method=POST, body=formData)
    Note over AC: 自动注入 Authorization: Bearer <access>
    AC->>BE: POST /api/v1/events/:id/register
    alt 报名成功
        BE-->>AC: 201 { registration }
        AC-->>EVT: camelCase 翻译
        EVT-->>DET: 返回 registration
        DET->>DET: Toast 成功 + 刷新页面状态
    else EVENT_ENDED / ALREADY_REGISTERED（后端错误码）
        BE-->>AC: 400 { code, detail }
        AC->>AC: 归一化为 ClientError
        AC-->>EVT: ClientError
        EVT-->>DET: 抛出错误
        DET->>DET: Toast 错误消息（展示 message，不展示 detail）
    end
```

---

## 5. 部署视图

### 5.1 部署拓扑
移动端**不新增任何服务端组件**，直接走公网 HTTPS 入口访问后端。

```mermaid
flowchart LR
    subgraph "用户侧双端"
        UA[Android APK]
        UW[微信小程序]
    end

    subgraph "公网入口（U-02）"
        GW[C-06 公网反代 Nginx/Caddy<br/>:443 HTTPS 终止<br/>TLS 1.2+ · HSTS · WAF · 限流 20QPS]
    end

    subgraph "服务端自托管（cs-net 内网）"
        BE[C-04 FastAPI 后端 :8000<br/>唯一业务/数据权威]
        PG[(C-01 PostgreSQL 16 :5432)]
        RD[(C-02 Redis 7 :6379)]
    end

    subgraph "小程序侧约束（U-03）"
        WX[微信开放平台<br/>合法域名白名单（HTTPS + ICP）<br/>基础库 3.0+]
    end

    UA -->|HTTPS| GW
    UW -->|HTTPS| WX
    WX -->|HTTPS request 合法域名| GW
    GW -->|cs-net 内网转发| BE
    BE --> PG & RD
```

部署约束：
- 小程序 **MUST** HTTPS + ICP 备案；不支持 IP / localhost；开发期可打开「不校验合法域名」开关，上线前关闭
- Android APK 走 HTTPS；可配置 SSL Pinning（完整版，防中间人）

### 5.2 构建产物与发布
| 产物 | 构建命令 / 方式 | 交付物 | 审核方 |
|------|----------------|--------|--------|
| 微信小程序 | `pnpm run build:mp-weixin` → 微信开发者工具导入 → 上传 | `dist/build/mp-weixin/` 代码包 | 微信平台审核（类目/隐私/合规） |
| Android APK | HBuilderX「发行 → 原生 App 云打包」或 Gradle `build:custom` | `.apk` 安装包（依赖签名证书） | 协会内部 QA + 应用商店（若分发） |

### 5.3 版本同步
- `CS-Mobile/package.json` 为全项目**第五处**版本同步位（after：后端 pyproject.toml / `__init__.py` / `uv.lock`；前端 package.json）
- 发布前 **MUST** 执行 `make check-version` 确保五处一致
- `manifest.json` 的 `versionName` / `versionCode` **MUST** 与 `package.json.version` 同步

### 5.4 配置管理
| 配置类型 | 注入方式 | 示例 |
|---------|---------|------|
| **敏感**（小程序 AppSecret、推送厂商 Key 等） | **MUST NOT** 提交代码；构建时注入；本地 `.env.local`（已 `.gitignore`） | `WECHAT_APP_SECRET` `PUSH_VENDOR_KEY` |
| 非敏感（API_BASE_URL、SITE_URL） | `shared/config/index.ts` 条件编译常量 + `.env.production` | `API_BASE_URL = https://api.fztbucs.example` |
| 小程序 AppID / 权限列表 | `manifest.json` `mp-weixin` 节点 | `appid`, `requiredPrivateInfos` |
| Android 权限 | `manifest.json` `APP-PLUS` → `distribute` → `android` → `permissions` | `INTERNET` `ACCESS_NETWORK_STATE` |

---

## 6. 架构决策（ADR 摘要）

| 编号 | 决策内容 | 被否决的替代方案 | 选择理由 |
|------|---------|----------------|---------|
| ADR-M01 | uni-app x 单码双端（方案 B，2026-08-19 冻结） | 方案 A：原生 Kotlin + 小程序原生双套开发；方案 C：Flutter | 小团队 ≈ 1 套人力维护；UVue→Kotlin 原生性能；与 Vue3/TS 技术栈统一 |
| ADR-M02 | 直连 `/api/v1` 冻结契约，不新建移动 BFF | 自建 Node BFF 做协议转换 | 后端零改造；单一事实源；移动端与 Web 端契约完全对齐，减少漂移 |
| ADR-M03 | 统一 ApiClient（Bearer 注入 + 401 RefreshMutex） | 各页面分散 `uni.request` | 三层职责集中实现；刷新风暴 + 令牌竞态一次修复；修改全网生效 |
| ADR-M04 | token 分级存储（access 内存 / refresh 分级持久化） | 统一落盘、或者 JWT 都存内存 | access 短时效（15min）不持久化降泄露风险；refresh 加密持久化兼顾冷启动体验 |
| ADR-M05 | 资源域命名（对齐后端 /api/v1 复数），弃用 M1–M6 用例域 | 按用例 M1–M6 分目录 | 三端一致命名门禁；跨仓模块映射清晰；`make check-module-naming` 可自动化校验 |
| ADR-M06 | 条件编译端差异收敛在 `shared/config` + `platform/` | 端差异散落到业务页面 if/else | 共享逻辑与端差异解耦；单测共享逻辑无需 mock 端环境 |
| ADR-M07 | 推送与订阅消息延后完整版 P1（依赖 U-04） | MVP 接入微信订阅消息 + Android FCM/小米/华为厂商聚合 | 推送聚合选型（U-04）未完成；MVP 核心浏览/报名路径不依赖推送；降低复杂度 |

---

## 7. 风险与技术债务

### 7.1 已知风险
| 风险 | 影响 | 缓解措施 |
|------|------|---------|
| 小程序无 Keystore 级存储，refresh 落沙箱有泄露风险 | 中 P1 | 短时效 + 轮换 + 多设备会话管理；后端可远程吊销 refresh；冷启动建议先静默刷新一次 |
| 小程序合法域名白名单要求 HTTPS + ICP（U-02/U-03 依赖） | 高 P0 | MVP 开发期打开「不校验」开关；上线前 **MUST** 完成 ICP 备案 + HTTPS 证书部署 |
| RefreshMutex 全局单飞失败（极端竞态：两次并发 `/auth/refresh`） | 低 P2 | 防循环计数器 + 超时兜底；后端 refresh 接口幂等保证 |
| uni-app x 4.0 编译产物在低版本 Android 兼容性 | 中 P1 | 最低兼容 API 26（Android 8.0，覆盖 95%+ 活跃设备）；真机矩阵测试覆盖主流机型 |

### 7.2 技术债务（计划偿还）
| 债务 | 位置 | 严重度 | 计划偿还 |
|------|------|--------|---------|
| Android Keystore 当前 MVP 仅接入 EncryptedSharedPreferences，未做完整性校验 + 签名绑定 | `shared/utils/storage.ts` App 端分支 | P1 完整版 | 上线前补充 Play Integrity / 签名校验；APK 加固（360 / 腾讯乐固） |
| SSL Pinning 未配置（防中间人攻击） | 网络层（完整版） | P1 完整版 | 部署 HTTPS 证书后，证书指纹写入客户端硬编码；动态更新兜底 |
| 推送触达域（厂商推送聚合 + 小程序订阅消息）未实现 | `modules/notification/` + `shared/push/`（占位） | P1 完整版（U-04 依赖） | 2026-09 前选型并落地；后端绑定 `t_push_token_registry` 表 |
| 埋点 + 错误监控（运营支撑域）未接入 | `shared/logger/` + `shared/monitor/`（占位） | P2 | 接入 Uni 统计 / 自建 Sentry；与后端 `/metrics` 对齐 |
| 微信登录 / openid 绑定（完整版）未实现 | `modules/auth/pages/wechat-login/` + 后端 `t_wechat_openid_binding` | P1 完整版（U-03 依赖） | 小程序 AppID 到位后走 code2session → openid → 绑定/创建账号 |

---

## 8. 术语表

| 术语 | 定义 |
|------|------|
| uni-app x | DCloud 推出的跨端框架，源码用 UVue 编写，编译为 Kotlin 原生 APK + 微信小程序同源代码 |
| UVue | uni-app x 的 Vue3 超集，可编译为原生 Android UI 组件（非 WebView） |
| ApiClient | 移动端统一网络客户端。三层职责：Bearer 注入 + 401 静默刷新 + snake→camel + 错误归一化 |
| RefreshMutex | 401 静默刷新全局单飞机制。并发过期请求共享同一次 `/auth/refresh`，避免刷新风暴与令牌竞态 |
| TokenStore | token 分级存储。access 仅存内存（15min 短时效）；refresh：App→EncryptedSharedPreferences / 小程序→wx.setStorageSync |
| EncryptedSharedPreferences | Android Jetpack Security 提供的加密 SharedPreferences，底层 Keystore 派生 AES-256-GCM 密钥，密钥不可导出 |
| 条件编译 | uni-app 通过 `#ifdef MP-WEIXIN` / `#ifdef APP-PLUS` 标注双端专属代码分支，编译时按目标平台裁剪 |
| Refresh Token 轮换 | 每次静默刷新返回新的 refresh token，旧 token 立即作废（降低被盗用窗口） |
| 资源域命名 | 业务模块目录 = 后端 API 资源名（复数），例如 `events/` 对应 `/api/v1/events/*`，三端一致 |
| MVP / 完整版 | MVP = F1~F10（登录+浏览+报名+个人中心，不含推送/微信登录/工作台/管理后台）；完整版 = MVP + P1 补齐推送/工作台/管理后台/微信登录 |

---

## 权威文档（arch/ 唯一权威输入）

`CS-Mobile/tools/docs/arch/`（G1~G5 审核通过）为移动端架构方案的唯一权威。本文档是其 L1 落地索引，需要方案细节、风险表、时序图、DDL 时，一律指向 `arch/`，不在本文档重述（避免双源漂移）。

| arch/ 文档 | 对应内容 | Gate |
|---|---|---|
| [高层架构设计.md](arch/高层架构设计.md) | 需求边界 / MVP 与完整版 / 三层业务架构 / 功能清单 F1~F14 | G3 |
| [系统设计.md](arch/系统设计.md) | 业务域 / 模块详细设计 / 错误码 / 幂等 / 数据表扩展 / 部署 / 网络 / 可观测 | G4 |
| [安全设计.md](arch/安全设计.md) | 威胁模型 / 密钥分级 / 审计维度 / STRIDE 全覆盖 / OWASP Top 10 防护 | G5 |
| [部署设计.md](arch/部署设计.md) | 自托管 compose / 公网 HTTPS 入口 / CI/CD / 容量成本 | G5 |
