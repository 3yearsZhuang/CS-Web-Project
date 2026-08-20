# 移动端架构（MobileDoc-01-Arch）

> 最后更新：2026-08-20｜类型：reference
> 更新人：3yearsZ
> 受众：移动端贡献者 / reviewer / oncall
> Source of truth：本文件为 CS-Mobile（uni-app 单码双端）子仓的 **L1 架构权威**（业务架构、分层、ApiClient 薄层、双端边界、token 安全存储、构建与版本）。深层的技术依据以 `tools/docs/arch/` 归档设计为唯一权威输入，本文件**不重述其全部细节**，仅沉淀移动端可运行的结构约定与代码对照。
> 关联：全栈编排见根 [docs/RootDoc-Deploy.md](../../../docs/RootDoc-Deploy.md)；后端契约见根 [docs/RootDoc-ModuleMap.md](../../../docs/RootDoc-ModuleMap.md)；后端架构见 [CS-Web-Backend/tools/docs/BackDoc-01-Arch.md](../../../CS-Web-Backend/tools/docs/BackDoc-01-Arch.md)；对应 Web 触点架构见 [CS-Web-Frontend/tools/docs/FrontDoc-01-Arch.md](../../../CS-Web-Frontend/tools/docs/FrontDoc-01-Arch.md)
> 变更触发：目录结构调整、模块增删、ApiClient / token 存储 / 条件编译边界变化时须同步更新
> Stale 信号：`src/modules/` 实际结构与本文件「资源域命名」不符、`shared/api/client.ts` 被页面绕过直连后端

---

## 1. 定位与边界

- 系统类型：**已有系统移动触点扩展**。CS-Mobile 为 FztbuCS 平台在 Android（APK）+ 微信小程序两个移动触点的延伸入口。
- 连接方式：移动端**直连现有 FastAPI `/api/v1`（179 路径 / 235 操作冻结契约）**，Bearer 双 token 鉴权，**后端零改造**。
- 边界：**不新建移动 BFF**；不做 iOS（uni-app 预留 iOS 编译能力，本期不发布）；移动端**不落本地业务库、不直连数据库**（与前端同样适用该项目铁律）。
- MVP 范围：F1~F10（双端登录 / token 安全存储 / 401 静默刷新 / 多设备会话管理与登出 / 公告/活动/社区浏览 / 活动报名与入社申请 / 个人中心）。移动推送与订阅消息为完整版 P1（依赖 U-03/U-04）。
- 依赖项（U 系列，见 `tools/docs/README.md`）：U-02 公网 HTTPS 入口部署模型、U-03 微信小程序 AppID/类目/合法域名白名单、U-04 推送聚合厂商与成本。

## 2. 技术选型

| 技术分类 | 选型 | 版本 | 说明 |
|---|---|---|---|
| 移动框架 | uni-app x（UVue → Kotlin 原生 APK + 小程序同源编译） | uni-app x 4.0（HBuilderX 4.x） | 单码双端，小团队约一套人力；已由 2026-08-19 用户裁定为方案 B |
| 语言 | Vue3 + UTS/TypeScript | Vue 3.4 / TS 5.5 | 类型与后端 `openapi.baseline.json` 生成类型对齐 |
| 小程序编译 | uni-app 编译产物（WXML/WXSS/JS） | 微信基础库 3.0 | 与 Android 同源；双端差异用条件编译隔离 |
| 网络 | uni.request 封装 ApiClient（自研） | — | 统一 Bearer 注入 + 401 静默刷新 + 错误归一化 |
| Android token 存储 | Jetpack Security `EncryptedSharedPreferences` | androidx.security-crypto 1.1.0 | Keystore AES-256-GCM，密钥不可导出 |
| 小程序 token 存储 | `wx.setStorageSync` 沙箱 + 内存短 access | 基础库 3.0 | 无 Keystore；短时效 + 轮换 + 会话管理降险 |
| 构建 | HBuilderX 云打包 / Android Gradle | Gradle 8.0（AGP 8.x） | UVue 产物打 APK；小程序上传微信后台审核 |

> 完整技术选型与理由见 [arch/系统设计.md](arch/系统设计.md) §3.1.5。

## 3. 工程结构与资源域命名

> 模块命名以根 [docs/RootDoc-ModuleMap.md](../../../docs/RootDoc-ModuleMap.md)（SSOT）为唯一权威：**三端业务模块名 = API 资源名（复数）**，门禁 `make check-module-naming`。M1–M6 用例域草案已弃用（2026-08-19），代码目录一律按资源域组织。

```text
CS-Mobile/
├── src/
│   ├── modules/            # 业务域（资源域命名，对齐后端 /api/v1 契约与前端 src/modules/）
│   │   ├── auth/           #   认证域：api.ts（login/logout/fetchMe）+ pages/login/
│   │   └── profile/        #   个人中心域：pages/index/（当前用户资料卡）
│   ├── shared/             # 跨域基础设施（对齐前端 src/shared/）
│   │   ├── api/client.ts   #   统一 ApiClient（Bearer 注入 + 401 静默刷新 + 并发单飞 + 防循环）
│   │   ├── config/index.ts #   API_BASE_URL（按端条件编译）+ API_PATHS（/api/v1 冻结契约）
│   │   ├── types/api.ts    #   TokenPair / CurrentUser / ApiError 等类型
│   │   └── utils/storage.ts#   token 安全存储（access 内存优先 / refresh 持久化；App 端完整版接 Keystore）
│   ├── pages.json          # 路由配置（路径含 modules/<域>/pages/...）
│   ├── manifest.json       # 应用配置（name/versionName/App 权限/小程序 appid）
│   └── uni.scss            # uni-app 根约定样式入口（勿移动）
├── package.json            # 版本号（CS-Mobile 为「四处同步」之外的第五处同步位）
└── vite.config.ts / tsconfig.json
```

依赖方向：`modules/*` 依赖 `shared/`；**禁止反向依赖**；禁止模块/页面绕过 `ApiClient` 直接调用 `uni.request` 或直连后端地址。

## 4. 分层架构与统一 ApiClient 薄层

移动端网络访问**一律经 `shared/api/client.ts`**，三层职责：

1. **Bearer 注入**：请求统一附带 `Authorization: Bearer <access>`；`skipAuth` 用于公开端点。
2. **401 静默刷新**：access 过期触发 `/auth/refresh` 轮换；并发请求经 **RefreshMutex 全局单飞**共享同一次刷新，避免刷新风暴；刷新成功后重试原请求一次；刷新失败清理本地 token 并回登录页（降级 BD-01）。
3. **错误归一化**：后端 / 客户端 / 网络错误统一转 `ClientError`（`code / message / retryable / source`），页面只消费归一化错误，不直接处理后端原始错误体。

响应 **snake_case → camelCase** 由翻译层统一转换，与后端 `openapi.baseline.json` 类型对齐。

> 详细时序图（登录 / 静默刷新 / 报名 / 消息中心）见 [arch/系统设计.md](arch/系统设计.md) §3.2.7 与 §3.5。

## 5. Token 安全存储（双端差异）

- **Android**：access 仅存内存（配合短生命周期），refresh 存 `EncryptedSharedPreferences`（Keystore 派生密钥，AES-256-GCM，不可导出）。App 端完整版进一步接入 Keystore。
- **微信小程序**：无 Keystore 级存储，采用「沙箱持久化 refresh + 内存短 access」，冷启动静默刷新；依赖沙箱隔离 + 短时效 + 轮换 + 会话管理降低泄露风险。
- 日志 / 埋点**禁止记录 token、密码、手机号等 PII**（对齐 N3 安全基线）。

> 存储细节与 Keystore 深化见 [arch/安全设计.md](arch/安全设计.md)。

## 6. 双端条件编译边界

双端差异（token 存储 / 系统能力 / 分享 / 订阅）以条件编译隔离，统一收敛在 `src/platform/`（当前在 `src/shared/utils/` 层次实施）：

- `#ifdef MP-WEIXIN`：小程序专属逻辑；`#endif`。
- `#ifdef APP-PLUS`：App / APK 专属逻辑；`#endif`。
- 原则：**共享逻辑放共享文件，端差异只出现在以条件编译标注的分支**，禁止把端差异散落到业务页面。

## 7. 构建产物与版本同步

- 微信小程序：`pnpm run build:mp-weixin` → `dist/build/mp-weixin`（微信开发者工具导入）。
- Android APK：HBuilderX「发行 → 原生 App 云打包」或 `build:custom`（需打包证书；依赖 U-02 公网 HTTPS 入口与 C-06 部署模型）。
- 小程序 request 合法域名：须 HTTPS + ICP 备案、不支持 IP/localhost（开发期"不校验合法域名"开关，上线前关闭）。
- **版本号**：`CS-Mobile/package.json` 为全项目第五处版本同步位（after 后端 pyproject/__init__、前端 package.json、uv.lock）；发布前须与后端四处保持一致。

## 8. 权威文档（arch/ 唯一权威输入）

`CS-Mobile/tools/docs/arch/`（G1~G5 审核通过）为移动端架构方案唯一权威，本文件为其 L1 落地索引：

| arch/ 文档 | 对应内容 | Gate |
|---|---|---|
| [高层架构设计.md](arch/高层架构设计.md) | 需求边界 / MVP 与完整版 / 三层业务架构 / 功能清单 F1~F14 | G3 |
| [系统设计.md](arch/系统设计.md) | 业务域 / 模块详细设计 / 错误码 / 幂等 / 数据表扩展 / 部署 / 网络 / 可观测 | G4 |
| [安全设计.md](arch/安全设计.md) | 威胁模型 / 密钥分级 / 审计维度 | G5 |
| [部署设计.md](arch/部署设计.md) | 自托管 compose / 公网 HTTPS 入口 / CI/CD / 容量成本 | G5 |

> 本文档聚合以上输入为**可运行的结构约定**；需要方案细节、风险表、时序图、DDL 等深潜时，一律指向 `arch/`，不在本文档重述（避免双源漂移）。