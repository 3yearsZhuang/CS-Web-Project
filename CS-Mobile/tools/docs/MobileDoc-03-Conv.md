# MobileDoc-03-Conv：移动端工程约定（目录分层 / ApiClient 契约 / 条件编译边界 / 状态管理 / 构建发布测试性能）

> 更新人：3yearsZ
> 更新日：2026-08-20
> 版本：1.0.1（版本基线对齐 1.0.1；uni-app x + Vue3 + TS、Android APK + 微信小程序双端、ApiClient Thin 层、条件编译函数签名化、Pinia + 持久化白名单、小程序包体 90 分、APK R8 混淆）
> Diátaxis：R（Reference · 规范参考 · 移动端实现级约定 L2 唯一权威）
> 适用读者：uni-app x 贡献者、双端（Android APK + 微信小程序）开发者、移动端 reviewer、HBuilderX/CI 打包操作员
> 变更触发：新增/重命名资源域模块 / ApiClient 签名或刷新逻辑变动 / 条件编译边界或 platform 目录新增 / 状态库或持久化策略变动 / 构建发布流程或包体门槛变动 / 测试覆盖率阈值或性能指标变动
>
> **SSOT（唯一权威）声明**：本文档是 CS-Mobile **移动端 L2 实现级约定**的唯一权威输入。框架无关的通用工程红线（命名门禁、版本三源、Makefile 9 入口、KEY-01/LOG-01/DB-01/RBAC-01/TLS-01/DDD 通用安全九铁律、所有权矩阵）以 [RootDoc-EngConv.md](../../../docs/RootDoc-EngConv.md) 为权威，本文件不重述；移动端实现级安全红线（N1-N6 基线、token 加密存储、SSL Pinning、AppSecret 仅存后端、双端审计供应链）以 [MobileDoc-02-Sec.md](MobileDoc-02-Sec.md) 为权威；深层架构决策动机（uni-app x 选型、双端矩阵、ApiClient Thin 层动机、安全设计 G5）以 [MobileDoc-01-Arch.md](MobileDoc-01-Arch.md) 与 `arch/` G1-G5 为权威。
>
> **关联索引**：移动端架构总览 → [MobileDoc-01-Arch.md](MobileDoc-01-Arch.md)；移动端安全红线 → [MobileDoc-02-Sec.md](MobileDoc-02-Sec.md)；跨仓通用约定 → [RootDoc-EngConv.md](../../../docs/RootDoc-EngConv.md)；命名门禁 → [RootDoc-ModuleMap.md](../../../docs/RootDoc-ModuleMap.md)；前端实现级约定（Web 参考方向对照）→ [FrontDoc-03-Conv.md](../../../CS-Web-Frontend/tools/docs/FrontDoc-03-Conv.md)

---

## 0. 文档速览：约束密度总表

| 章节 | 主题 | MUST 条数 | MUST NOT 条数 | SHOULD 条数 | MAY 条数 | 关键代码入口 |
|------|------|-----------|--------------|------------|----------|-------------|
| §1 | 目录分层（modules / shared / platform / pages / static）+ 依赖方向 | 10 | 8 | 5 | 3 | `src/modules/`、`src/shared/`、`src/platform/`、`src/App.vue`、`src/pages.json`、`manifest.json` |
| §2 | ApiClient Thin 层 + 契约层 + 401 RefreshMutex + 错误翻译 | 9 | 7 | 5 | 3 | `src/shared/api/client.ts`、`src/shared/api/{domain}.ts`、`src/shared/utils/storage.ts`、`RefreshMutex` |
| §3 | 条件编译边界（双端差异函数签名化）+ 组件 / 命名 / 样式规范 | 10 | 8 | 5 | 2 | `src/shared/utils/storage.ts`、`src/platform/`、`#ifdef MP-WEIXIN/APP-PLUS`、`src/components/{domain}/` |
| §4 | 状态管理（Pinia + 持久化白名单 + Query keys + 角色权威来源） | 7 | 6 | 4 | 2 | `src/store/{domain}.ts`、`pinia-plugin-persistedstate`、`src/shared/hooks/use{Domain}*.ts` |
| §5 | 构建发布门槛 + 测试分层 + i18n + 性能实践 + 供应链 | 8 | 7 | 5 | 2 | `package.json scripts`、`manifest.json`、HBuilderX 打包配置、`tests/`、`vite.config.ts` |
| §6 | — | **44（合计）** | **36（合计）** | **24（合计）** | **12（合计）** | — |

---

## 1. 目录分层 + 依赖方向（modules / shared / platform / pages / static）

### 1.1 概述（一句话定位）

uni-app x 工程按「业务域模块（`src/modules/`）+ 跨域共享基础设施（`src/shared/`）+ 双端差异平台层（`src/platform/`）+ 路由壳注册（`src/pages.json`）+ 静态资源（`src/static/`）」五区划分。模块 MUST 资源域复数聚合；依赖方向单向 `modules/* → shared/* → platform/*`；禁止反向或跨域互调。新模块 MUST 先在 RootDoc-ModuleMap.md 登记 8 项（RootEngConv §1 上位）。

### 1.2 五区职责与目录清单

#### 1.2.1 五区职责表

| 区 | 路径前缀 | 职责（只做这些事） | 禁止进入 |
|---|---|---|---|
| **业务域模块 modules** | `src/modules/{domain}/`（复数蛇形域：users/exams/associations/activities/community/ai/auth/admin/dashboard） | 域页面（pages/）+ 域组件（components/）+ 域 hooks（hooks/）+ 域局部状态（store/ 可选）+ 域 API 定义薄文件（index.ts → 实际契约实现在 shared/api/） | 禁止直接 `uni.request`；禁止从 `shared/` 反向 import 域组件；禁止跨域 `import { ExamCard } from '@/modules/exams/...'` 拿 UI |
| **跨域共享 shared** | `src/shared/`（api / config / types / utils / hooks / security / i18n / store-root） | ApiClient 唯一实现（`api/client.ts`） + 契约层 DTO + hooks（跨域复用）+ 工具函数（cn 类、date 格式化、防抖节流）+ 安全工具（脱敏、加密解密封装）+ 根 Pinia store（全局少变 UI：主题、语言、登录态外壳） | 禁止依赖具体业务域；禁止写业务 if/else（判断「是否社干」这类域逻辑 MUST 放 modules + ApiClient） |
| **双端差异平台 platform** | `src/platform/mp-weixin/` + `src/platform/app-plus/` （或 `shared/utils/*.ts` 内条件编译标注，二选一 MUST 统一） | 双端差异：storage 实现、系统能力（分享/订阅消息/推送/蓝牙/扫码）、生物识别、文件 IO、包更新 | 禁止端差异散落到业务页面正文；禁止业务页面出现裸 `wx.login()` / `plus.share.sendWithSystem` |
| **路由与配置壳** | `src/pages.json` + `src/App.vue` + `src/main.ts` + `manifest.json` + `uni.scss` | 路由注册（page path 指向 modules/{domain}/pages/*）、全局样式、全局生命周期（onLaunch 读取版本、热更新检测）、manifest 权限最小化 | 禁止在 App.vue 写域业务逻辑（onLaunch 只做初始化；登录/报名 MUST 不在这里） |
| **静态资源 static** | `src/static/`（images/icons/fonts/sounds） + `src/static/[domain]/`（业务域分组） | 图片/图标/字体/音视频；引用路径 `/static/...` 绝对 | 禁止 SVGA / Lottie 动画二进制进仓库体积超 2MB；压缩 ≤ 200KB 单图，超 MUST 走对象存储 CDN |

#### 1.2.2 域模块目录结构标准（每个资源域 MUST 对齐）

```
src/modules/{domain}/
├── pages/                          # 路由页面，在 pages.json 注册
│   ├── ListPage.vue                # 列表（PascalCase 文件名）
│   ├── DetailPage.vue              # 详情（带 props id）
│   ├── CreatePage.vue              # 新建 / 编辑（部分更新）
│   └── SettingsPage.vue            # 设置 / 管理（若需要）
├── components/
│   ├── {Domain}List.vue            # 列表区组件
│   ├── {Domain}Card.vue            # 单条卡片
│   ├── {Domain}Form.vue            # 创建 / 更新表单
│   └── {Domain}EmptyState.vue      # 空态 + 引导 CTA
├── hooks/
│   └── use{Domain}*.ts             # 该域独有组合 hooks（若 shared 层公用则升入 shared/hooks）
├── store/                          # 域内局部 Pinia store（如：考试答题草稿暂存）
│   └── {domain}Draft.ts
└── index.ts                        # 导出：页面组件对外路径 + 薄 API（仅 shared/api 的 re-export，不重写实现）
```

**依赖方向铁三角（DAG，MUST 严格单向）**：
```
业务域 modules  ────────→  跨域共享 shared  ────────→  双端平台 platform
     │                           │                            │
     └──→ 路由注册 pages.json ───┘                            │
                                                                │
     ┌─────────────────────────────────────────────────────────┘
     └ 共享 ApiClient 从 shared/api/client.ts 调用 → 内部用 platform 实现的 storage
```

### 1.3 约束（RFC2119 分层）

**MUST（铁律红线）：**
1. **五区职责 MUST 严格对齐 §1.2.1 表**；**MUST NOT** modules 直写 `uni.request`；shared **MUST NOT** 反向依赖 modules。
2. **域模块目录结构 MUST 对齐 §1.2.2**（pages + components + hooks + store + index）；**MUST NOT** 域模块 2 文件以下（pages 与业务组件混写）。
3. **依赖方向 MUST 铁三角单向**：`modules → shared → platform`；**MUST NOT** `shared/utils/storage.ts` `import { LoginForm } from '@/modules/auth/...'` 反向。
4. **跨域调用 MUST 经 ApiClient**（通过 shared/api 契约层）；**MUST NOT** `import { ExamForm } from '@/modules/exams/components/ExamForm.vue'` 跨域直接拿组件。跨域复用组件 MUST 升入 `shared/components/common/` 再双 import。
5. **新增模块 MUST 先 RootDoc-ModuleMap.md 登记 8 项**；再按 §1.2.2 创建域目录；**MUST NOT** 先写 pages.json 注册路由后补登记。
6. **路由注册 MUST 统一在 `src/pages.json`**，`path: "modules/{domain}/pages/ListPage"` 路径对应实际文件；**MUST NOT** 每个域 pages.json 子文件（uni-app 暂不支持）或 `App.vue` 动态路由白名单。
7. **manifest.json 权限声明最小化**；**MUST NOT** 声明非必需的 scope（MobileSec §5.3 上位）。
8. **静态资源 MUST `src/static/` 绝对路径**；**MUST NOT** `src/modules/exams/assets/` 放业务图（构建路径异常 + 小程序包体超限防）。
9. **字体/图标 MUST 只引入用到的字重**；**MUST NOT** 引入完整 Material Symbols 未裁剪的 2MB+ 字体包。
10. **`index.ts` barrel MUST 导出**：域的页面组件命名 + 契约层的 re-export；**MUST NOT** 上游 import 用深路径 `@/modules/exams/pages/ListPage`（重构路径变时大面积改）。

**MUST NOT（禁止事项）：**
1. **MUST NOT** 跨域共享 `useExamsList()` 钩子定义在 `src/modules/exams/hooks/` 下（未升入 shared），然后 `modules/associations/pages/*` 用深路径 import；**MUST** 公用钩子升入 `shared/hooks/`。
2. **MUST NOT** 单文件 > 600 行（Vue SFC Template + Script + Style 合计）；超阈值 MUST 拆子组件 + 子 hooks。
3. **MUST NOT** `src/pages.json` 里 path 蛇形 / 帕斯卡混写（`modules/exam/list` vs `modules/exams/ListPage`）；**MUST** 域目录复数蛇形，页面文件名 PascalCase + 后缀 Page。
4. **MUST NOT** 把二进制大图（> 200KB）、长视频、Lottie zip 直接 `static/`；**MUST** 走对象存储 + 运行时下载，避免小程序包体超限 + 白屏首屏过大。
5. **MUST NOT** `manifest.json` 开启 debug/开发者工具开关进提审包；**MUST** 条件编译仅在 dev 开启（MobileSec §5.3 上位）。
6. **MUST NOT** 业务页面对外暴露具名函数 `export function resetExamDraft() {}` 供其他域调用；跨域通信 MUST 走 ApiClient / Pinia root 事件总线 / uni.$emit（后两者 SHOULD 最小化使用）。
7. **MUST NOT** `src/modules/` 根目录存在 `common/`、`util/` 等无域目录；无域共享 MUST 进 `shared/`。
8. **MUST NOT** 端差异写在业务组件 Style 里（`.mp-weixin .box { padding: 0 }` 平台条件样式）；优先 CSS 变量 + uni.scss 统一，样式端差异 MUST 最小化。

**SHOULD（建议事项）：**
1. **SHOULD** 引入 path alias `@/modules/*` / `@/shared/*` / `@/platform/*` 配合 `tsconfig.json`；避免 `../../../../shared/`。
2. **SHOULD** 每域提供 Storybook 风格（uni-app x 的 UI Playground 方案，如 `pages-dev/*` 路由仅开发模式下注册）展示组件变体（空态/加载/错误）。
3. **SHOULD** `src/static/icons/` 统一用 SVG + `svg-sprite-loader` 或 iconfont；避免 PNG 多倍图 1x/2x/3x 膨胀。
4. **SHOULD** 新域模板脚手架：`tools/scaffold-mobile-domain.mjs`（如有）一键生成目录骨架 + pages.json 片段 + 最小 ApiClient 路由 + Vitest。
5. **SHOULD** 定期 `tree src/modules src/shared src/platform` 审阅；孤儿组件（0 import）SHOULD 删除或迁移。

**MAY（可选配置）：**
1. **MAY** MVP 期 `store/`（域局部）0 实现；全部走 Pinia root + ApiClient 返回状态。
2. **MAY** MVP 期 `platform/` 双端目录 0 实现；条件编译只在 `shared/utils/storage.ts` 等少数文件使用。当 `#ifdef` 文件数 > 5 时 MUST 迁入 `platform/` 并在 shared 层统一导出函数签名。
3. **MAY** 引入 `unplugin-vue-components` 自动按需引入 `shared/components/common/`；减少每组件 `<script setup>` import 语句块体积。

### 1.4 自检 CheckList

- [ ] 五区职责：0 modules 直 uni.request；0 shared 反向依赖 modules
- [ ] 域目录对齐 §1.2.2：pages/components/hooks/store/index 齐全；超阈值拆分
- [ ] 依赖方向铁三角：madge 循环依赖检测 0
- [ ] 跨域共享：0 深路径 import 拿域组件/钩子；公用 MUST 升入 shared/components 或 shared/hooks
- [ ] 新增模块：RootDoc-ModuleMap.md 8 项 + pages.json 注册 + 目录骨架 3 处同步
- [ ] manifest.json：权限最小化；0 scope.userLocation/scope.camera 等未用声明
- [ ] static：单图 ≤ 200KB；0 > 2MB 动画；字体裁剪过（只保留使用字重）

---

## 2. ApiClient Thin 层 + 契约层 + 401 RefreshMutex + 错误翻译

### 2.1 概述（一句话定位）

`shared/api/client.ts` ApiClient 是移动端与后端 `/api/v1` 冻结契约的唯一入口（MobileSec N2 上位 + RootEngConv §1）。ApiClient Thin = Bearer 注入 + 401 静默 RefreshMutex 全局单飞 + snake→camel 自动翻译 + 统一 ClientError 归一化 + 双端超时/错误映射。契约层 `shared/api/{domain}.ts` MUST 一域一文件，DTO 与后端 snake_case 对齐后在 ApiClient 层自动转 camelCase 供业务消费。页面/组件禁止任何形式直连后端/直读 token。

### 2.2 调用链 / 契约层 / RefreshMutex / 错误清单

#### 2.2.1 ApiClient 调用链（写/读 都 MUST 经过）

```
业务域 modules 调用 shared/api/{domain}.ts → request({...})
  ↓
shared/api/client.ts ApiClient.request(opts)
  1. getAccessTokenFromStorage() ← storage.ts（双端条件编译）
  2. [有 token] 注入 Authorization: Bearer <access>
  3. [skipAuth=true] 省略（如 GET /auth/me 前检查公共接口）
  4. uni.request({ url: BASE_URL + '/api/v1/' + opts.path, method, data: opts.data (snake_case 后端接受形式), timeout: 15000, header: {'Content-Type':'application/json','X-Trace-Id': genTraceId()} })
  5. 收到 HTTP 2xx/4xx/5xx
     ├─ 200 success → snake→camel 翻译 → 解析 data / pagination → 返回 typed T
     ├─ 401 Unauthorized → RefreshMutex.runSingle(async () => { refresh → setTokens → 重试 1 次 })
     └─ 其他：错误映射 → throw new ClientError({ code, message, retryable: isRetryable(statusCode), source: 'server|network|parse' })
  ↓
业务消费：try { const data = await examsApi.list(filters) } catch (e: ClientError) { toast(e.i18nKey || e.message) }
```

#### 2.2.2 契约层 `shared/api/{domain}.ts` 分档（与后端 `/api/v1` 对齐）

| 档级 | 命名与签名 | 说明 |
|---|---|---|
| **DTO 类型** | `export type ExamDTO = { id: number; title: string; createdAt: string }`（消费端 camelCase）；`export type ExamCreateReq = { title: string; associationId: number }`（发送端 camelCase，ApiClient 转 snake_case） | 类型 MUST 与后端 `*Response / *Create / *Update` DTO 字段一一对应，字段风格转换 ApiClient 层自动完成 |
| **List Query** | `export type ExamListQuery = { page: number; pageSize: number; sortBy?: 'createdAt' | 'title'; sortOrder?: 'asc' | 'desc'; keyword?: string }` | pageSize 默认 20，最大 MUST ≤ 100 |
| **List 接口** | `async list(query: ExamListQuery): Promise<{ items: ExamDTO[]; pagination: PaginationDTO }>` | 走 `request({ method: 'GET', path: '/exams', params: toSnake(query) })` |
| **Detail** | `async detail(id: number): Promise<ExamDTO>` | `GET /exams/{id}` |
| **Create** | `async create(req: ExamCreateReq): Promise<ExamDTO>` | `POST /exams` |
| **Update** | `async update(id: number, req: ExamUpdateReq): Promise<ExamDTO>` | `PUT /exams/{id}`，部分更新 req 全 Optional |
| **Delete** | `async remove(id: number): Promise<void>` | `DELETE /exams/{id}`，成功 data null |
| **动作子路由** | `async enroll(id: number, answers?: UserAnswer[]): Promise<EnrollResultDTO>` / `async approve(applicationId: number, reason?: string): Promise<void>` | `POST /exams/{id}/actions/enroll` 对应后端动作路由 |

#### 2.2.3 RefreshMutex 全局单飞（ApiClient 内部私有类）

| 函数 | 职责 | 约束 |
|---|---|---|
| `RefreshMutex.runSingle(fn: () => Promise<RefreshResult>)` | 并发 N 个 401，只允许 1 次 refresh；其余排队等结果；成功重放请求；失败清 token 跳转登录 | 401 触发 MUST 全走这里；**MUST NOT** 页面各写各的 refresh 逻辑 |
| `refresh 轮换复用检测** | 若后端返回 `E_AUTH_REFRESH_REUSED`（复用检测命中）→ 立即清 token + toast「检测到多端登录，请重新登录」 | 与 Backend Sec §1.3 联动 |
| `重试次数` | 单请求 401 → refresh → 重放：**只允许 1 次**；再失败 MUST 清 token（避免死循环） | |

#### 2.2.4 错误翻译归一化 ClientError 四字段

| 字段 | 类型 | 示例 | 说明 |
|---|---|---|---|
| `code` | string | `E_EXAM_005_CLOSED` 或 `E_NET_TIMEOUT` | 后端 code 原样保留；本地错误（超时/断网/解析失败）造 `E_NET_*` / `E_PARSE_*` |
| `message` | string | `'The exam has been closed'` 或 `'网络异常，请检查网络连接'` | 后端 message 保留；本地错误使用 i18n key 对应默认文案 |
| `retryable` | boolean | 408/5xx/超时 = true；400/422/权限 = false | 按钮是否显示「重试」|
| `source` | `'server' | 'network' | 'parse' | 'business'` | 帮助埋点/告警分析分类；`i18n_key?: string` 可选字段对齐后端 |

### 2.3 约束（RFC2119 分层）

**MUST（铁律红线）：**
1. **所有业务请求 MUST 走 ApiClient.request() 调用链 §2.2.1 1→5**；**MUST NOT** 页面/组件/域 hooks 直接 `uni.request`、`wx.request`、`fetch`、硬编码 `BASE_URL`（MobileSec N2 上位红线）。
2. **契约层 MUST 一域一文件 `shared/api/{domain}.ts`**，提供 DTO 类型 + List/Detail/Create/Update/Remove + 动作子路由分档；**MUST NOT** 模块 index.ts 再重写请求实现（双源漂移防）。
3. **DTO 字段风格转换 MUST 在 ApiClient 层统一完成**（发送 camel → snake；接收 snake → camel）；**MUST NOT** 业务代码 `const examId = exam.exam_id as number` 手写转换。
4. **401 刷新 MUST 全局 RefreshMutex 单飞**；并发 N 个 401 **MUST** 只 refresh 1 次，其余排队等结果；**MUST NOT** 各域各写各的 `refresh → 重放`（MobileSec §2.3 上位，防复用检测误踢）。
5. **token 读写 MUST 唯一收口 `shared/utils/storage.ts`**；**MUST NOT** 域内 `uni.setStorageSync('access', token)` 或 `wx.setStorageSync` 裸写（MobileSec §1 N1 + §4 上位）。
6. **List Query pageSize MUST ≤ 100**；**MUST NOT** `pageSize: 10000` 一次拉全量（与 FrontConv §2.3 前端对齐；防卡顿/OOM + 后端限流防）。
7. **错误处理 MUST 统一 throw ClientError 四字段**；业务代码 try/catch MUST 消费 ClientError 类型；**MUST NOT** `catch (e) { uni.showToast({ title: e as any }) }` 直接把错误对象当字符串。
8. **BASE_URL / BACKEND_URL MUST 从 `shared/config/index.ts` 读取**；env 切换（dev/UAT/prod）MUST 通过 `process.env.NODE_ENV` 或 `uni.getAccountInfoSync().miniProgram.envVersion`（小程序版）自动选择；**MUST NOT** 每个文件写常量 `const BASE = 'https://backend.fztbu.edu.cn'`。
9. **每个请求 MUST 带 `X-Trace-Id` Header**（与后端 trace_id / 日志三字段 trace_id 对齐）；失败日志 / toast 展示 trace_id 末尾 8 位便于排查。

**MUST NOT（禁止事项）：**
1. **MUST NOT** 把 Authorization Header 打印到 `console.log` / `uni.showToast` / Sentry 错误报告 extra；对齐 LOG-01 通用红线（MobileSec §1 N6 上位）。
2. **MUST NOT** `throw new Error('登录失败')` 裸字符串；**MUST** ClientError + code 对应 i18n key，避免文案散点。
3. **MUST NOT** 连续 401 > 3 次进入无限 refresh 死循环；重试计数器 MUST 在 ApiClient 层硬上限。
4. **MUST NOT** snake/camel 转换漏字段（嵌套对象/数组元素）造成 NPE `undefined`；**MUST** 使用递归翻译函数（toCamel/toSnake）+ 单元测试覆盖嵌套。
5. **MUST NOT** 契约层 DTO 本地定义「权限枚举」「角色枚举」「状态枚举」副本；**MUST** 从后端 `openapi.baseline.json` 生成类型（或共享 types 包导入）避免 Double-source。
6. **MUST NOT** 写端点请求 data 里带 `refresh_token` / `totp_seed` 等不应出现在业务请求的敏感字段；对齐 Backend Sec 输入白名单。
7. **MUST NOT** 本地网络错误 `catch` 里 `uni.reLaunch({ url: '/pages/login' })` 乱跳；断网 SHOULD 显示「网络异常，点击重试」按钮，不改变页面栈。

**SHOULD（建议事项）：**
1. **SHOULD** `shared/api/client.ts` 导出 `use{Domain}*` 组合 hooks（或放在 `shared/hooks/use{Domain}*.ts`）封装 data/loading/error/retry，减轻页面 SFC script 体量。
2. **SHOULD** 失败错误按 `source` 分桶埋点上报：`server_4xx / server_5xx / network / parse`；每日统计 Top 10 错误，优先治理最频繁。
3. **SHOULD** `exponentialBackoff` 重试（retryable=true 的 ClientError）：1s → 2s → 4s，最大 3 次；避免按钮狂点造成请求风暴。
4. **SHOULD** 提供 ApiClient Playground 页（dev 路由注册）：手动切换 BASE_URL、造 token 过期、模拟网络失败、看 RefreshMutex 单飞行为，回归时一次跑通；避免上生产才发现互踢。
5. **SHOULD** 契约层 DTO 类型与后端 OpenAPI 生成脚本同步（`scripts/sync-openapi.mjs`），PR 若后端 Schema 改 MUST 同步生成，CI flag diff。

**MAY（可选配置）：**
1. **MAY** SSE / WebSocket 长连接专用 `EventSourceClient` 实现（Chat 对话流）；但鉴权 MUST 走 access token（URL 传参禁，使用 `lastEventId` + Header 机制或 query 参数加密短 token 限时一次性）。
2. **MAY** 离线模式（弱网）引入 `indexedDB` 草稿缓存（MVP 暂不实现，完整版预留）；但 O4 铁律禁业务库，草稿 MUST 仅暂存未提交内容并提交后清。
3. **MAY** 引入 `zod` 在移动端契约层运行时校验入参（类似 FrontConv §2.2 Zod），与后端 E_VAL_* 反馈对齐；但 MVP 体积敏感 MAY 省略（BFF 校验做过一层，后端 enforce 仍然存在）。

### 2.4 自检 CheckList

- [ ] 调用链：0 处直 uni.request；全 ApiClient
- [ ] 契约层：一域一文件；DTO 类型齐全 + List/Detail/Create/Update/Remove + 动作
- [ ] 字段风格：ApiClient 递归 snake/camel；业务 0 处 `exam_id` 手动取
- [ ] RefreshMutex：并发 10 个 401 只 refresh 1 次；1 次重放上限无死循环
- [ ] token 收口：storage.ts 唯一；0 处裸 setStorageSync
- [ ] 错误：throw ClientError 四字段；本地错误 E_NET_* code 齐全
- [ ] Trace ID：每个请求 Header 带；错误 toast 显示末尾 8 位

---

## 3. 条件编译边界 + 组件 / 命名 / 样式规范

### 3.1 概述（一句话定位）

双端（Android APK / APP-PLUS vs 微信小程序 / MP-WEIXIN）差异 MUST **收敛成统一函数签名**，条件编译标注分支只出现在 `shared/` 或 `platform/`；业务页面正文 **MUST NOT** 出现裸 `wx.xxx` / `plus.xxx`。组件体系复用 RootUIStandard 的「组合优于继承」模式，Props 命名受控统一（value/onChange/open/onOpenChange/isLoading/disabled）；样式走 uni.scss + scoped 风格，平台差异样式最小化。

### 3.2 条件编译 / 组件梯队 / Props / 样式清单

#### 3.2.1 条件编译边界与收敛规则

| 端差异类别 | 推荐存放位置 | 统一函数签名示例 | 说明 |
|---|---|---|---|
| **token 存储** | `shared/utils/storage.ts` 内 `#ifdef` | `setAccessToken(token: string): Promise<void>` / `getAccessToken(): Promise<string | null>` | MP-WEIXIN：`wx.setStorageSync` 沙箱；APP-PLUS：EncryptedSharedPreferences native module 封装 |
| **分享功能** | `shared/utils/share.ts` → `platform/mp-weixin/share.ts` / `platform/app-plus/share.ts` | `shareToMoments(opts: ShareOpts): Promise<ShareResult>` | MP 走 `wx.showShareMenu` + onShareAppMessage；APP 走 `plus.share.sendWithSystem` |
| **扫码/生物识别/定位** | `shared/utils/native.ts` 统一导出 | `scanCode(): Promise<{ result: string }>` / `authenticateBiometric(): Promise<boolean>` | 权限声明 MUST 配 manifest.json；未授权 MUST 优雅降级提示 |
| **订阅消息/推送** | `shared/utils/push.ts` | `requestSubscribe(tmplIds: string[]): Promise<RequestResult>` | MP：`wx.requestSubscribeMessage`；APP：厂商 push + 设备 token 上报；不支持端 MUST resolve 空 + 提示该端暂不支持 |
| **文件 IO / 版本热更新** | `platform/*/update.ts` 或 shared `hotupdate.ts` | `checkForUpdate(): Promise<UpdateCheckResult>` / `applyUpdate(pkgPath): Promise<void>` | APP-PLUS 支持热更新；小程序走平台发布审核；两者统一上层提示「新版本可用，是否立即升级」 |
| **端差异散落在业务页面** | **禁止** | ❌ `if (wx !== undefined) wx.login()` | 业务代码 0 处 `wx.` / `plus.` 字符串（可以通过 CI grep 扫描违约） |

#### 3.2.2 组件三梯队（与 FrontConv §3.2.1 对齐的 uni-app 版本）

| 梯队 | 路径 | 管理方式 | 示例 | 约束 |
|---|---|---|---|---|
| **T1 UI 基元（uni-app x + uView Plus 或 nutui-uniapp 二选一经 CR 冻结）** | `src/shared/components/ui/` | CLI add / 版本锁定；禁止直接改 T1 源文件；定制化 MUST 包装继承透传原生 props | `UniButton`、`UniCard`、`UniDialog`、`UniList`、`UniForm` + 校验 | T1 **MUST NOT** 手动改；MUST 在 shared/components/customized-ui/ 封装，透传 `ButtonHTMLAttributes`（uni-app 对应属性） |
| **T2 通用业务组件**（跨域复用） | `src/shared/components/common/` + `src/shared/components/layout/` | 人写；CR 双审；共享组件 SHOULD Vitest + 示例页 | `DataTable<T>`（uni-table 包装，列定义/分页/排序/行选择统一）、`EmptyState`、`ConfirmDialog`、`PermissionGuard`（权限显示隐藏，仅 UX 不替代后端 enforce）、`TabBarCustom`（自定义底部导航） | 跨域组件 MUST 带使用示例 + 最小测试 |
| **T3 域内业务组件**（单域使用） | `src/modules/{domain}/components/` | 域 Owner 维护；不承诺跨域稳定 | `ExamList`、`ApplicationForm`、`PostCard` | 跨域复用 MUST 升入 T2，不直接深 import |

#### 3.2.3 Props 命名（受控组件统一；对齐 FrontConv §3.2.2）

| 类别 | 命名 | 类型 | 说明 |
|---|---|---|---|
| 值 / 变更对 | `modelValue` / `update:modelValue`（Vue3 v-model 标准）或 `value` / `onChange` | `T` / `(v: T) => void` | `<Form v-model="formData" />` 优先 v-model；显式回调 value/onChange 亦可 |
| open / onOpenChange | `visible` / `onVisibleChange` 或 `open` / `onUpdate:open` | `boolean` / `(v: boolean) => void` | Dialog / Drawer；与 uni-ui 约定一致即可 |
| 加载态 | `loading` / `isLoading`（统一选其一后全仓一致） | `boolean` | 避免混用；CI grep 双名并存打 warning |
| 禁用 | `disabled` | `boolean` | HTML 标准 |
| 数据 | `data` / `items` / `record` | 泛型 | List 用 `items: Item[]`；详情用 `record?: DetailDTO` |
| 动作回调 | `@submit` / `@enroll` / `@approve` | `(payload) => Promise<void> \| void` | Vue 事件命名 kebab-case + 动词开头 |
| 权限守卫 | `requiredPermissions?: Permission[]` + `match?: 'any' | 'all'` | Permission 从 shared/types 导入 | `PermissionGuard` 包装；**MUST NOT** 替代后端 enforce |

#### 3.2.4 样式系统（uni.scss + CSS Variables + scoped）

| 项 | 规则 |
|---|---|
| **颜色/字号 Token** MUST 统一定义在 `src/uni.scss`：`$primary: var(--primary); $text-muted: var(--text-muted-foreground);` | 禁止硬编码 `#2563eb`；品牌色改一次全局生效 |
| **响应式**：APP 端 ≥ 600dp 平板双栏；小程序端单列；`@media (min-width: 600px)` 或 uni-app 条件 class | |
| **暗色模式**：`.dark { --primary: ... }` CSS 变量；与 ThemeProvider Pinia store 联动切换；页面 SFC 样式 MUST 使用变量，不写 `bg-white dark:bg-gray-900` 字面颜色 | |
| **className 工具类组合**：SHOULD 写 `cn()` 等价（Vue 用 `:class="[...]` 数组 + 条件表达式即可）；但禁止 5 层以上嵌套 `:deep()`；样式逃逸 MUST 最小化 | |
| **字体**：`@font-face` 字体文件 ≤ 180KB（裁剪 subset）；避免首屏 CLS > 0.01 | |

### 3.3 约束（RFC2119 分层）

**MUST（铁律红线）：**
1. **端差异 MUST 收敛统一函数签名**；`#ifdef MP-WEIXIN / APP-PLUS` **MUST NOT** 出现在 `src/modules/` 业务页面/组件正文（`storage.ts`/`platform/` 除外）。
2. **业务代码 0 处裸 `wx.` / `plus.` 调用**（CI grep 扫描违约）；**MUST** 走 shared 或 platform 导出函数。
3. **组件三梯队 MUST 严格对齐 §3.2.2**；T1 `shared/components/ui/*` **MUST NOT** 手动修改源文件；定制化 MUST 包装并透传所有原生 props。
4. **Props 命名 MUST 受控统一**；v-model 标准 `modelValue`；事件 kebab-case；**MUST NOT** 混用 `val` / `on_value_change` / `opened` 多种变体。
5. **样式颜色/字号 MUST 走 uni.scss CSS Variables**；**MUST NOT** 业务组件硬编码 HEX/RGB/「微软雅黑」字体（跨端字体兼容防）。
6. **T2 通用组件 MUST 提供示例 + 最小测试**；**MUST NOT** 跨域复用的组件连 README 使用说明都没有。
7. **自定义 TabBar / 列表 MUST 使用虚拟列表（uv-list 或 recycler-list 插件）** 对 > 100 条数据；**MUST NOT** `v-for` 一次性渲染 500+ DOM。
8. **i18n MUST** 三语 namespace 管理（shared/i18n/*）+ 条件编译不影响 Key；**MUST NOT** 裸写硬编码中文 `<view>报名成功</view>`。
9. **权限声明最小化 manifest.json**；**MUST NOT** 声明未用的 `scope.userLocation`、`scope.record`、`scope.camera`（MobileSec §5.3 上位）。
10. **SVG 图标 MUST 统一 iconfont 或 svg-sprite；PNG 图标 MUST ≤ 48dp × 48dp**；**MUST NOT** 1MB PNG 进 tabBar。

**MUST NOT（禁止事项）：**
1. **MUST NOT** 业务页面里出现 `<!-- #ifdef MP-WEIXIN --> <view>小程序专属</view> <!-- #endif -->`；这种 UI 端差异 MUST 最小化或通过组件层抽离，父组件只传 props。
2. **MUST NOT** 跨 3 个文件以上出现同一组 `#ifdef`/`#endif`（重复代码）；**MUST** 立刻迁入 `shared/` 统一函数，避免散点。
3. **MUST NOT** 组件 Props `any` 类型泛滥；**MUST** 泛型 `<T>` 或精确 DTO；`tsconfig strict: true` + `@typescript-eslint/no-explicit-any: error` 生效。
4. **MUST NOT** 在 SFC `<style>` 里写 1000 行全局样式；**MUST** 99% 样式在 `scoped`；全局样式仅 `uni.scss` / App.vue global。
5. **MUST NOT** `:deep()` 选择器超过 T1 包装需要；深度选择器是逃逸，容易在 T1 升级后 break。
6. **MUST NOT** 自定义颜色主题未 `.dark` 实现；暗色模式 Token MUST 完整。
7. **MUST NOT** 组件 Props > 12 个；MUST 拆子组件 + Composition（`List + FilterBar + PaginationBar + DetailPanel` 分件）。
8. **MUST NOT** 在 `<script setup>` 里写业务逻辑 > 400 行；MUST 抽到 `hooks/` 或契约层。

**SHOULD（建议事项）：**
1. **SHOULD** 引入 `vue-tsc --noEmit` 做类型检查；避免 `<template>` 类型错漏在运行时才暴露。
2. **SHOULD** 组件 Storybook 等价（dev 路由页）展示 Props 变体、空态、加载态、错误态 4 种；reviewer 可视化 review。
3. **SHOULD** 条件编译扫描脚本 `scripts/lint-ifdef.mjs` CI 跑；一旦 `modules/` 下出现 `#ifdef` 直接 fail。
4. **SHOULD** 通用样式函数 mixin：`ellipsis(n)` 文本省略 n 行、`safe-area-bottom` 安全区适配，统一定义在 uni.scss 避免重复。
5. **SHOULD** 端差异函数统一加 JSDoc：`/** 双端分享；小程序走微信；APP 走系统；Promise resolve 即使失败也给降级（复制链接）*/`

**MAY（可选配置）：**
1. **MAY** MVP 期 T1 UI 用 uView Plus；完整版替换为 uNi UI 官方 3.x；但 MUST 保持 T2 包装层稳定，避免业务层大面积改 import。
2. **MAY** 引入 UnoCSS / WindiCSS 作为 Tailwind 风格的移动端替代；但 MUST Token 与 uni.scss 变量一致，不得双体系并存。
3. **MAY** 对 Android 平板引入 `max-width: 720dp` 居中容器 + 双栏布局，提升大屏利用率；小程序版保持单列不变。

### 3.4 自检 CheckList

- [ ] 端差异：0 处业务页面 `wx.` / `plus.` 裸调用；0 处 modules 下 `#ifdef`
- [ ] 组件三梯队：T1 不手改；T2 带示例 + 测试；T3 归域目录
- [ ] Props：v-model/value/onChange 统一；loading/disabled 命名一致；0 val/toggle 变体
- [ ] 样式：颜色 Token 走 uni.scss / CSS Variables；0 HEX/RGB 硬编码；暗色模式齐全
- [ ] i18n：0 硬编码中文；三语 zh/en/zh-TW 全
- [ ] 长列表：> 100 条 MUST 虚拟列表；0 500+ v-for 一次性
- [ ] manifest：权限最小化；0 scope 未用声明
- [ ] TS strict + no-explicit-any：0 裸 any

---

## 4. 状态管理（Pinia + 持久化白名单 + Query 层约定 + 权限权威来源）

### 4.1 概述（一句话定位）

移动端状态分为 **服务端状态（ApiClient 拉取后就近缓存）**、**全局少变 UI 状态（Pinia root store）**、**域内局部草稿（Pinia 域 store）**、**路由状态（页面参数 + query）** 四类。Pinia 持久化 **MUST** 走白名单（主题/语言/侧栏折叠/最近登录邮箱）；用户角色/权限/SafeUser **MUST NOT** 持久化本地副本，权威来源 MUST `/auth/me` + ApiClient。ApiClient 层提供轻量 `inMemoryCache`（TTL 30s）用于同一页面内重复请求去重。

### 4.2 四类状态 / Pinia 白名单 / 缓存约定清单

#### 4.2.1 四类状态对比

| 类别 | 示例 | 推荐实现 | 持久化 | 失效策略 |
|---|---|---|---|---|
| **服务端状态（默认 95%）** | 考试列表/用户详情/帖子列表/权限 | ApiClient + `inMemoryCache<T>(key, ttl=30s)` 同页面去重；复杂场景引入 `@tanstack/vue-query` | 内存；刷新失效 | 写操作后 MUST 清对应 key 缓存；stale 默认 30s |
| **全局少变 UI（≤ 3%）** | 主题（light/dark）、语言（zh/en/zh-TW）、TabBar 折叠（Pad）、最近登录邮箱 | Pinia root：`src/shared/store/app.ts` + `src/shared/store/userShell.ts`（仅 UI 外壳） | `persist` 中间件白名单；localStorage/小程序 storage **非敏感** 允许 | 用户切换时语言/主题 MAY 保留；最近邮箱 MUST 清在登出时（或可选保留开关）|
| **域内局部草稿（≤ 2%）** | 考试答题草稿（未提交）、多步向导分步数据、发帖编辑中内容 | Pinia 域：`src/modules/{domain}/store/{domain}Draft.ts` | 默认不持久化；用户主动点「保存草稿」持久化 7 天自动过期 | 提交后清 draft；登出清所有草稿 |
| **路由状态** | page/pageSize/sort/keyword/detailId | `onLoad(options)` + `onReachBottom` / 分享链接参数 MUST 可还原 | URL 分享持久化 | URL change 触发重新拉取（类似 FrontConv searchParams 模式） |

#### 4.2.2 Pinia Persist 白名单 + 黑名单

| 白名单（允许 persist） | 黑名单（禁止 persist，Double-source 或敏感） |
|---|---|
| `app.theme` / `app.language` / `app.tabbarCollapsed` / `userShell.recentEmail` | `auth.accessToken` / `auth.refreshToken`（MUST 走 storage.ts 加密，不进 Pinia） |
| `{domain}Draft.savedAt` 且 `Date.now() - savedAt < 7*24*3600*1000` 有效 | `auth.user`（SafeUser 权威来自 /auth/me，本地副本过期越权展示禁） |
| 非敏感 UI 显示偏好（列表密度/默认排序） | `auth.permissions`（权限 UI 隐藏 MUST 每次后端 `/auth/me` 权威） |
| | 任何明文 `password` / `totp_code` / `openid` / `unionid` |

#### 4.2.3 缓存失效与 Query 约定（轻量 inMemoryCache）

| 函数 / 规则 | 说明 |
|---|---|
| `inMemoryCache.set(key, value, ttlMs=30000)` | ApiClient 层对同一 requestId（path + JSON.stringify(query)）缓存 30s；同一次会话内列表页反复切换不重复请求 |
| `key` 生成 | MUST snake_case，格式：`{method}:{path}:{paramsHash}`，如 `GET:/api/v1/exams:page=1&pageSize=20` |
| 写操作 onSuccess | 对应 domain keys 全部清（`exams:*`）：ApiClient 层提供 `invalidateDomain('exams')` |
| 登出 / 切换账号 | 清空整个 inMemoryCache |
| 大列表分页跳转 | keepPreviousData：在缓存键不同的两个请求之间，切页期间保留旧数据，避免白屏抖动 |

### 4.3 约束（RFC2119 分层）

**MUST（铁律红线）：**
1. **Pinia 持久化 MUST 白名单 §4.2.2**；**MUST NOT** 把 access/refresh、SafeUser、权限、TOTP 等持久化到本地。（Double-source 禁 + MobileSec §4 存储上位）
2. **SafeUser / 权限 MUST 权威来源 `/auth/me`**；**MUST NOT** Pinia 本地 `userStore.setUser(user)` 副本后登录态 24h 不刷新。
3. **写操作 MUST invalidate 对应域缓存 keys**；**MUST NOT** 乐观更新本地缓存后就认为是最新 + 不拉后端最新（漂移风险）；乐观更新 MAY 叠加但 MUST 清缓存兜底。
4. **域内草稿 MUST ≤ 2% 状态比例**；**MUST NOT** 把「已提交的考试成绩」「已审批的入社申请」也存草稿（业务权威数据 MUST 走 ApiClient）。
5. **分享链接 MUST 可还原页面状态**（page/pageSize/sort/keyword/detailId）；**MUST NOT** 用户把列表页分享给好友后好友点进来是白首页 page=1。
6. **登出 MUST 清理：** 清 token + 清 inMemoryCache 全 + 清草稿（可选保留最近邮箱开关）+ 清 Pinia userShell；**MUST NOT** 登出 → 登录另一账号仍看到上一账号的草稿/权限缓存。
7. **Pinia store 命名 MUST** 约定：`useAppStore` / `useAuthShellStore` / `useExamDraftStore`；**MUST NOT** `const s = useStore()` 无名混用。
8. **列表过滤/排序 MUST 和路由参数同步**（双向绑定）；**MUST NOT** 用户输入 keyword 搜索后点「返回上一页」再回来搜索框空。

**MUST NOT（禁止事项）：**
1. **MUST NOT** `inMemoryCache` TTL `Infinity` 永不失效（管理员改了内容用户看不到）；默认 30s；公开列表 MAY 60s。
2. **MUST NOT** 用 `uni.setStorageSync` 裸写 Pinia persist 键名 `pinia_auth` 含 token；**MUST** 用插件白名单机制 + 键前缀 `pinia:non-sensitive:*` 一眼识别。
3. **MUST NOT** 同一事实 2 套缓存键：`useExamsList` 用 `list:exams:page=1` + 另一 hooks 用 `exams:list:page1`；**MUST** ApiClient 层唯一 key 生成规则。
4. **MUST NOT** 跨域 store 互调：`useAuthShellStore.$subscribe` 在 `examDraftStore` 里拿 user.id；**MUST** 路由参数 + ApiClient 参数注入。
5. **MUST NOT** 大列表 10k+ 条目用 Pinia store 数组分页（内存 + 响应式开销）；**MUST** 虚拟列表 + inMemoryCache 键分页拉取。
6. **MUST NOT** 持久化后加密「觉得没泄漏」；敏感数据 **MUST** 不持久化，加密只是增强层不是允许进入的理由。

**SHOULD（建议事项）：**
1. **SHOULD** 引入 `@tanstack/vue-query`（正式版/稳定版）替代手工 inMemoryCache 复杂管理；对齐前端 FrontConv §4 的 95/5 比例与 Query keys 四层标准。
2. **SHOULD** Pinia store 拆分 ≤ 3 个领域；大 store 必须拆成 `app` / `userShell` / `{domain}Draft`。
3. **SHOULD** 每个 store 配套 `store.{name}.spec.ts` 单测：action → state 变更 + persist 白名单生效 + 清理行为正确。
4. **SHOULD** 提供「路由参数 ↔ 列表过滤对象」双向转换 util：`toQueryParams(filters) / fromQueryParams(opts)` 标准化，避免各页面各写各的 page/pageSize 解析。
5. **SHOULD** 定期对存储占用审计（storage + draft 合计 > 5MB 提示清理）；避免小程序存储上限 10MB 撞顶。

**MAY（可选配置）：**
1. **MAY** MVP 期暂用手工 inMemoryCache（简单够），完整版切 @tanstack/vue-query。
2. **MAY** 对考试答题草稿端到端加密（用户密码派生密钥，仅供本人解密）；但 MUST 不影响后端 enforce 评分。
3. **MAY** 引入 IndexedDB wrapper 存大体积草稿（图片 base64 / 语音答题 > 1MB）避免 storage 上限；但 MUST 遵循 O4 铁律不引入业务数据库（仅草稿，提交后清）。

### 4.4 自检 CheckList

- [ ] Pinia persist 白名单：仅 theme/language/tabbarCollapsed/recentEmail；0 token/SafeUser/权限持久化
- [ ] SafeUser/权限：登录态 MUST 调 `/auth/me`；0 本地副本长期不刷新
- [ ] 写操作：onSuccess invalidateDomain 对应 keys；乐观更新 MAY 叠加，但 MUST 清缓存兜底
- [ ] 分享链接：page/pageSize/sort/keyword/detailId 双向同步；好友分享进来状态可还原
- [ ] 登出清理：token / inMemoryCache / 草稿（可开关最近邮箱）全清；切换账号 0 泄漏
- [ ] 大列表：> 1000 条 virtual；0 Pinia 10k 数组；存储占用 < 5MB

---

## 5. 构建发布门槛 + 测试分层 + i18n + 性能实践 + 供应链

### 5.1 概述（一句话定位）

双端构建发布 MUST 满足：**小程序代码质量评分 ≥ 90、包体 ≤ 2MB（主包），分包按需加载**；**Android APK R8/ProGuard 混淆 + 资源混淆 + allowBackup=false + debuggable=false + SSL Pinning 2 条 pin**（MobileSec §3/§4/§5 上位）。测试二层：Unit（Vitest + happy-dom + vue test utils）测组件/hooks；E2E 测核心链路（HBuilderX 真机或小程序自动化工具）。i18n 三语 missing=0；性能 Lighthouse 移动版 ≥ 80；供应链 pnpm audit/grype 中危以上阻断。

### 5.2 构建发布 / 测试 / i18n / 性能 / 供应链清单

#### 5.2.1 双端构建发布门槛矩阵

| 项 | 微信小程序（MP-WEIXIN） | Android APK（APP-PLUS） | 权威 |
|---|---|---|---|
| **包体大小** | 主包 ≤ 2MB；总 ≤ 20MB；超 MUST 分 `subPackages`（域模块进独立分包）| APK ≤ 40MB（release ARM64-v8a）；资源压缩（TinyPNG/AVIF）| MobileSec §5 manifest / 供应链 |
| **代码质量评分** | 微信开发者工具「代码质量评分」**MUST ≥ 90** | 由 CI lint 替代（eslint/tsc/复杂度）| |
| **权限声明最小化** | `manifest.json` permission scope 仅用到的；提审 MUST 附用途说明 | `AndroidManifest.xml` 中 `uses-permission` 最小化；移除未用蓝牙/联系人/位置 | MobileSec §5 |
| **开关（生产/开发）** | 关闭「不校验合法域名 / TLS 版本」；正式版关闭调试 | `debuggable=false`、`testOnly=false`、`allowBackup=false`、`minSdkVersion ≥ 26` | MobileSec §1 / §5 |
| **SSL Pinning** | 由微信容器 HTTPS 强制 + 合法域名白名单兜底 | Network Security Config **2 条 pin（主证书+备用）** + 合理 expiration；生产 MUST 开启 | MobileSec §3 |
| **混淆/加固** | 平台内建，不额外处理 | R8/ProGuard 代码混淆 + 资源压缩；**SHOULD** 第三方加固（腾云盾/360）后全量回归；APK 签名 v2+ | MobileSec §5 |
| **签名校验 / 指纹** | 平台绑定；AppID 与开放平台一致 | APK 发布 SHA-256 指纹公示；防重打包 | MobileSec §5 |
| **版本号** | `package.json version` + manifest.json versionName 同步（gen-doc-facts 派生）| 同左（版本三源同步 RootEngConv §2 上位）| RootEngConv §2 |
| **发布流程** | 微信平台上传 → 体验版 → 审核 3 分钟演示视频 + 权限说明 → 发布 | 打 release 包 → 签名校验 → 加固后 E2E 回归 → 上传应用市场 | §5.3 |

#### 5.2.2 二层测试职责 + 覆盖率阈值

| 层 | 目录 | 测什么 | 环境 | 覆盖率下限 |
|---|---|---|---|---|
| **Unit** | `tests/unit/components/{domain}/*.spec.ts` / `tests/unit/shared/**` | 组件 render + fireEvent、ApiClient snake/camel 递归 + RefreshMutex、ClientError 归一化、Pinia action → state、工具函数（cn/date/防抖）| Vitest + happy-dom + @vue/test-utils；ApiClient mock uni.request | 总体 ≥ 70%；shared/** ≥ 85%；ApiClient + storage ≥ 90% |
| **E2E** | `tests/e2e/{domain}/*.spec.ts`（App 端：Appium；小程序端：微信自动化 miniprogram-automator） | 登录→列表→创建→详情→报名→发帖；3 角色 anon/member/admin；关键写路径；401 刷新；提交异常 | 真机或模拟器；CI 可跑无头小程序 | 核心路径覆盖 ≥ 75% |

#### 5.2.3 i18n + 性能指标

| 项 | 工具 / 命令 | 阈值 |
|---|---|---|
| i18n missing key | 自定义 lint 扫描 `t('...')` → 三语文件对比 | missing = 0；unused MAY ≤ 5%（附 issue 清理）|
| Lighthouse Mobile Performance | `lhci autorun --preset=mobile` 或 WebPageTest | **≥ 80**；LCP < 3s；INP < 200ms；CLS < 0.1 |
| 首屏 JS 体积 | 打包分析 `vite-bundle-analyzer` | 首屏 vendor + app gzip ≤ 350KB；无未使用 200KB 以上模块 |
| 包体超限预警（小程序） | `pnpm run build:mp-weixin` → 输出主包/分包体积 | 主包 > 1.8MB MUST 告警；> 2MB MUST 失败并要求分包 |
| 内存泄漏 | 小程序「内存告警」或 Android Studio Profiler | 关键页面来回 10 次 MUST 稳定；无持续线性增长 |

#### 5.2.4 供应链与 CI

| 项 | 实践 |
|---|---|
| **依赖版本锁定** | `package.json` 精确版本（无 `^`/`~` 浮动）；`pnpm-lock.yaml` MUST 同步；`pnpm audit` 中危以上阻断 |
| **供应链扫描** | grype/trivy 镜像扫描（APK 构建容器 + 小程序 CI runner 镜像）|
| **CI 流水线 9 Makefile 入口**（RootEngConv §4 上位）| lint → typecheck → test → test-e2e → docs-health → gen-doc-facts 全绿；发布分支合入前 MUST |
| **发布前 CR 清单** | 第 6 节 §6.6 逐项打钩；Owner 双签（域 Owner + 安全 Owner 对于高敏变更） |

### 5.3 约束（RFC2119 分层）

**MUST（铁律红线）：**
1. **双端发布 MUST 满足 §5.2.1 门槛矩阵**；小程序主包 > 2MB **MUST NOT** 提审；APK **MUST** 6 项检查（签名/debuggable/testOnly/R8 混淆/allowBackup/加固 E2E）全通过（MobileSec §5 上位）。
2. **SSL Pinning APK MUST 2 条 pin + 合理 expiration**；到期前 2 周 MUST 更新；**MUST NOT** 单 pin 锁死用户。
3. **覆盖率阈值 MUST 达标 §5.2.2**：Unit 总体 ≥ 70% / shared ≥ 85% / ApiClient & storage ≥ 90%；E2E 核心路径 ≥ 75%；**MUST NOT** 先合 main 后补。
4. **i18n missing key MUST = 0**；自定义 lint pre-commit + CI 双跑；**MUST NOT** 上线只中文缺 en/zh-TW。
5. **Lighthouse Mobile Performance ≥ 80**；首屏 LCP < 3s；**MUST NOT** 低于 80 合入 main。
6. **小程序分包 MUST 生效**；域模块列表页/详情页入口页 MUST 在主包引用 + 其余页进分包；**MUST NOT** 所有页面挤在主包（超限风险）。
7. **pnpm audit 中危以上 MUST 阻断合并**；`grype` CI 镜像 **MUST** 扫；中危以上 MUST 升级到安全版本或附 Waiver 审批。
8. **发布 APK 签名密钥 MUST 离线存储**；**MUST NOT** 进 Git/CI/本地未加密目录（MobileSec §5.3 上位）。

**MUST NOT（禁止事项）：**
1. **MUST NOT** 小程序「开发版上传 → 正式版未关调试开关直接提审」；CI MUST 注入开关配置锁死生产版关闭。
2. **MUST NOT** `manifest.json` 声明 `permission` 未说明用途；微信提审 MUST 附 3 分钟演示视频 + 权限用途文字说明（避免被拒审返工）。
3. **MUST NOT** 加固（腾云盾/360）后的 APK 直接上市场；**MUST** 全量 E2E 回归；加固可能 break ApiClient / 条件编译原生桥。
4. **MUST NOT** 首屏加载单个 > 1MB 的 JS chunk；`vite build` 输出 MUST 分 vendor / domain / page；首屏单包 ≤ 350KB gzip。
5. **MUST NOT** 测试覆盖率写「无意义」case 凑数（`expect(1+1).toBe(2)`）；覆盖率是质量工具不得造假。
6. **MUST NOT** 允许发布流程无 CR 双签；Owner 一人自审自合高风险。
7. **MUST NOT** 生产构建 `console.log`/`debugger` 未移除；MUST 在 `vite.config.ts` `esbuild.drop: ['console', 'debugger']`（生产构建）。

**SHOULD（建议事项）：**
1. **SHOULD** Playwright + Appium + 小程序自动化 统一抽象成 `tests/e2e/drivers/*`，用同一业务脚本跑三端（减少脚本重复 2/3）。
2. **SHOULD** 性能预算 GitHub PR Comment（主包 KB / APK KB / Lighthouse 分数）与 baseline 对比；+20% warning；+50% 打回。
3. **SHOULD** 每次发布附「发布 checklist PR Comment 模板」（§6.6 引用），自动化打钩；避免遗漏。
4. **SHOULD** 依赖升级前先 UAT；跨大版本（vue3.4→3.5、uni-app x 大版本升级）SHOULD 跑 3 天 beta；避免上生产才 break。
5. **SHOULD** 监控线上崩溃率（Sentry / Bugly）> 0.5% 告警；周会回顾 Top 5 崩溃栈 MUST 处理。

**MAY（可选配置）：**
1. **MAY** 引入 小程序「独立分包」用于 AI LLM 对话（体积大）；按需下载；主包进一步瘦身。
2. **MAY** 完整版 AAB（Android App Bundle）替代 APK 发布；Google Play 分发 MUST AAB；国内市场 MAY APK + AAB 双格式。
3. **MAY** 引入埋点自动化 A/B 测试平台；但 MUST 保持最小必要字段（LOG-01 防），不采集手机号/邮箱明文。

### 5.4 自检 CheckList

- [ ] 小程序：质量评分 ≥ 90；主包 ≤ 2MB；分包齐全；权限最小化；提审 3 分钟演示视频齐全
- [ ] APK：签名 v2+、debuggable=false、testOnly=false、allowBackup=false、R8 混淆、加固后 E2E、Pinning ≥ 2 条 pin
- [ ] 测试：Unit 70%/shared 85%/ApiClient&storage 90%；E2E 核心 ≥ 75%
- [ ] i18n：lint missing = 0；zh/en/zh-TW 全
- [ ] Lighthouse：Mobile Perf ≥ 80；LCP < 3s；INP < 200ms
- [ ] 供应链：pnpm audit 0 中危；grype 扫描；依赖版本精确（无 ^ / ~）
- [ ] 生产构建：console/debugger 已 drop；崩溃率监控 + 0.5% 告警

---

## 6. 变更门禁 + Pre-commit 必查清单（Reference 型文档强制尾章）

> 每次提交涉及目录结构、ApiClient、条件编译、状态管理、构建发布、测试、i18n、性能、供应链的任何变更前，提交人 MUST 逐项自查并在 PR 描述打钩；CR 审核人 MUST 核对并在未打钩时打回。

### §6.1 通用门禁（所有移动端变更适用）

- [ ] 变更是否影响 §1–§5 任一 MUST/MUST NOT 约束？若是本节约束文字 MUST 已同步更新
- [ ] `make ci` 移动端子仓：lint → typecheck → test → test-e2e（若 CI runner 支持）→ docs-health → gen-doc-facts 全绿
- [ ] 6 行元数据头：版本号、变更日期已同步更新（若改动文档本身）
- [ ] 跨仓同步：若改 `/api/v1` DTO/枚举/契约，后端 Schema 与前端 BFF 同步 PR 已关联
- [ ] 版本三源：`make gen-doc-facts` 0 diff（RootEngConv §2 上位）

### §6.2 目录结构门禁（§1 相关）

- [ ] 五区职责：0 直 uni.request；0 shared 反向依赖 modules
- [ ] 域目录对齐 §1.2.2；超阈值拆分；index.ts barrel 导出
- [ ] 依赖方向铁三角单向；madge 循环 0；跨域共享 MUST 升入 shared/components 或 shared/hooks
- [ ] 新增模块：RootDoc-ModuleMap.md 8 项 + pages.json 注册 + 目录骨架 3 处同步
- [ ] manifest：权限最小化；0 scope 未用声明
- [ ] static：单图 ≤ 200KB；0 > 2MB 动画；字体裁剪

### §6.3 ApiClient 门禁（§2 相关）

- [ ] 调用链：0 直 uni.request；全 ApiClient
- [ ] 契约层：一域一文件；DTO/List/Detail/Create/Update/Remove + 动作齐全
- [ ] 字段风格：递归 snake/camel；0 业务手写 `exam_id`
- [ ] RefreshMutex：并发 10 个 401 只 refresh 1 次；1 次重放上限 0 死循环
- [ ] token 收口：storage.ts 唯一；0 裸 setStorageSync
- [ ] 错误：ClientError 四字段；本地错误 E_NET_* 齐全；Trace ID 每条请求带

### §6.4 条件编译 + 组件门禁（§3 相关）

- [ ] 端差异：0 业务页面 wx./plus. 裸调用；0 modules 下 #ifdef
- [ ] 三梯队：T1 0 手改；T2 示例 + 测试；T3 归域目录
- [ ] Props：v-model/value/onChange 统一；loading/disabled 命名一致
- [ ] 样式：颜色 uni.scss / CSS Variables；0 HEX/RGB 硬编码；暗色 Token 齐全
- [ ] 长列表：>100 条 虚拟列表；0 500+ 一次性 v-for
- [ ] i18n：0 硬编码中文；三语齐全；CI missing 0

### §6.5 状态管理门禁（§4 相关）

- [ ] Pinia persist 白名单：仅 theme/language/tabbarCollapsed/recentEmail；0 token/SafeUser/权限持久化
- [ ] SafeUser/权限：/auth/me 权威；0 本地副本 > 10min 不刷新
- [ ] 写操作 invalidateDomain 对应 keys；乐观更新 MAY 但 MUST 清缓存兜底
- [ ] 分享链接：page/pageSize/sort/keyword/detailId 可还原；好友点进来不空
- [ ] 登出清理：token/inMemoryCache/草稿（开关）全清；切换账号 0 泄漏
- [ ] 大列表：>1k 虚拟；存储 <5MB；0 Pinia 10k 数组内存

### §6.6 构建发布 / 测试 / i18n / 性能 / 供应链门禁（§5 相关）

- [ ] 小程序：质量分 ≥ 90；主包 ≤ 2MB 分包齐全；权限最小化；提审视频 + 说明齐全
- [ ] APK：签名/debuggable/testOnly/allowBackup/R8/加固 E2E 6 检查全过；Pinning 2 pin + expiration
- [ ] 覆盖率：Unit 总体 ≥ 70% shared ≥ 85% ApiClient ≥ 90%；E2E 核心 ≥ 75%
- [ ] Lighthouse：Mobile Perf ≥ 80；LCP < 3s；INP < 200ms
- [ ] 供应链：pnpm audit 0 中危；grype 扫描；版本精确无 ^/ ~
- [ ] 生产构建：console/debugger drop；崩溃率监控 0.5% 告警；发布 CR Owner 双签

---

> ↩ **返回移动端架构总览**：[MobileDoc-01-Arch.md](MobileDoc-01-Arch.md) · **移动端安全红线**：[MobileDoc-02-Sec.md](MobileDoc-02-Sec.md) · **跨仓通用约定**：[RootDoc-EngConv.md](../../../docs/RootDoc-EngConv.md) · **命名门禁**：[RootDoc-ModuleMap.md](../../../docs/RootDoc-ModuleMap.md) · **前端实现级参考对照**：[FrontDoc-03-Conv.md](../../../CS-Web-Frontend/tools/docs/FrontDoc-03-Conv.md)
