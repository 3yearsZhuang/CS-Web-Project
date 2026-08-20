# CS-Mobile 移动端文档索引

> CS-Mobile 为 FztbuCS 平台移动端子仓库（uni-app 单码双端：Android APK + 微信小程序）。
> 通用规范以根 `docs/RootDoc-*.md` 为准，本目录只放移动端强相关文档，不重复上层内容。

## 文档清单

| 文档 | 说明 | 状态 |
|---|---|---|
| [arch/高层架构设计.md](arch/高层架构设计.md) | 移动端高层架构（双端边界、MVP F1~F10、三层业务架构） | 已归档（G3 审核通过） |
| [arch/系统设计.md](arch/系统设计.md) | 移动端系统设计（6 业务域、DDD、接口契约、新增表、可观测） | 已归档（G4 审核通过） |
| [arch/UserStory.md](arch/UserStory.md) | 移动端用户故事（9 条 US 七段式、验收标准） | 已归档（G4 审核通过） |
| [arch/部署设计.md](arch/部署设计.md) | 移动端部署设计（自托管 compose + C-06 公网 HTTPS 入口、CI/CD、容量成本） | 已归档（G5 审核通过） |
| [arch/安全设计.md](arch/安全设计.md) | 移动端安全设计（STRIDE 15 威胁、密钥分级 5 类、审计 5 维度） | 已归档（G5 审核通过） |
| [arch/research_report.md](arch/research_report.md) | 行业调研报告（B1~B5 加权，uni-app 4.60 居首） | 已归档（G2 审核通过） |
| [arch/material_digest.md](arch/material_digest.md) | 资料摘要（30 份现有项目资料精读基线） | 已归档（G1 审核通过） |
| [MobileDoc-01-Arch.md](MobileDoc-01-Arch.md) | 移动端架构（uni-app 单码双端、分层与资源域命名、ApiClient 薄层、双端条件编译边界、token 双端安全存储、构建与版本同步） | 已建（2026-08-20，以 `arch/` 为唯一权威输入） |
| [MobileDoc-02-Sec.md](MobileDoc-02-Sec.md) | 移动端安全（STRIDE 要点、Keystore/沙箱存储、SSL Pinning、APK 加固、AppSecret 不入客户端） | 已建（2026-08-20，以 `arch/安全设计.md` 为唯一权威输入） |
| [MobileDoc-03-Conv.md](MobileDoc-03-Conv.md) | 移动端编码规范（资源域目录约定、ApiClient 使用纪律、条件编译纪律） | 已建（2026-08-20） |

## 已落地结构速查

```text
CS-Mobile/
├── src/
│   ├── modules/           # 业务域（资源域命名，对齐后端 /api/v1 契约与前端 src/modules/）
│   │   ├── auth/          #   认证域：api.ts（login/logout/fetchMe）+ pages/login/
│   │   └── profile/       #   个人中心域：pages/index/（当前用户资料卡）
│   ├── shared/            # 跨域基础设施（对齐前端 src/shared/）
│   │   ├── api/client.ts  #   统一 ApiClient（Bearer 注入 + 401 静默刷新 + 并发单飞 + 防循环）
│   │   ├── config/index.ts#   API_BASE_URL（按端条件编译）+ API_PATHS（/api/v1 冻结契约）
│   │   ├── types/api.ts   #   TokenPair / CurrentUser / ApiError 等类型
│   │   └── utils/storage.ts#  token 安全存储（access 内存优先 / refresh 持久化；App 端完整版接 Keystore）
│   ├── pages.json         # 路由配置（路径含 modules/<域>/pages/...）
│   ├── manifest.json      # 应用配置（name/versionName/App 权限/小程序 appid）
│   └── uni.scss           # uni-app 根约定样式入口（勿移动）
├── package.json           # 版本号（CS-Mobile 第五处同步位）
└── vite.config.ts / tsconfig.json
```

> **模块规范**：业务域采用资源域命名（`src/modules/<资源>/`），M1–M6 用例域草案已弃用（2026-08-19，见 `arch/系统设计.md` §3.2.2 注记）；三端模块映射与命名规范以根 `docs/RootDoc-ModuleMap.md` 为唯一权威，门禁 `make check-module-naming`。

## 构建产物

- 微信小程序：`pnpm run build:mp-weixin` → `dist/build/mp-weixin`（微信开发者工具导入）
- Android APK：HBuilderX「发行 → 原生 App 云打包」或 `build:custom`（需打包证书；依赖 U-02 公网 HTTPS 入口）

## 待确认依赖（U 系列，来自根 `delivery/` 架构方案）

- U-02 公网 HTTPS 入口部署模型（`src/config/index.ts` 中 `api.<部署域名>` 待备案后替换）
- U-03 微信小程序 AppID / 类目 / request 合法域名白名单
- U-04 推送聚合厂商与成本（完整版）
