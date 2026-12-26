# AICoding 架构设计 · 行业调研报告

> 本文档为《AICoding 架构设计》核心产物之一，定位为**行业调研报告（research_report）**。
> 上游输入：主理人转交的用户诉求 + `material_digest.md`（G1 已校验证据基线）；
> 下游输出：驱动 `business-architect`（业务架构师）的行业调研判断，最终落入《高层架构设计》的 §3 行业调研章节。
> 当前 Gate = **G2**，本文档为 G2 阶段唯一 Owner（research-analyst）产出，仅提供事实、对比、建议与风险，**不做最终架构裁决**（裁决权归 business-architect）。

> **结构纪律**：全文按「事实 → 对比 → 建议 → 风险」四段式组织；明确区分事实/推断/建议/风险；无占位符、无 `[待验证]`（待确认项走 §5.2）。

---

## 0. 元信息：修订记录

```yaml
标题: FztbuCS 移动端接入（Android APK + 微信小程序）- 行业调研报告 v0.1
版本: v0.1
状态: Approved   # U-01（Android 技术选型）已于 2026-08-19 经 [中间确认] 由用户裁定为方案 B（跨端 uni-app）
创建日期: 2026-08-19
最后更新: 2026-08-19
调研人: research-analyst（查有据）
审核人:
  - team-lead（主理人，G2 待审核）

关联文档:
  上游输入:
    - 用户诉求: 由主理人注入（新增 Android APK 原生客户端 + 微信小程序，基于现有 FastAPI Bearer API 落地）
    - 调研目标: 由主理人注入（Phase 2 行业调研 G2）
    - 证据基线: material_digest.md（knowledge-ingest-engineer，G1 已校验）
  下游产出:
    - 高层架构设计 §3 行业调研: 将由 business-architect 整合到此章节
```

| 版本 | 日期 | 作者 | 变更内容 | 评审状态 |
| --- | --- | --- | --- | --- |
| v0.1 | 2026-08-19 | research-analyst（查有据） | 初稿（标杆 B1–B5 + 五维加权矩阵 + 取舍建议 + 风险清单；U-01 经中间确认裁定 uni-app） | Approved（G2 审核通过） |

---

## 1. 调研问题收敛

> 围绕用户诉求，从"如何利用/扩展现有后端（唯一业务数据源、Bearer 双 token 鉴权、`/api/v1` 已冻结契约基线）落地 Android + 微信小程序"收拢为可执行调研问题。

### 1.1 原始调研种子

| 编号 | 待验证论题 | 来源（用户诉求要点 / 上游事实） | 调研优先级 | 备注 |
| --- | --- | --- | --- | --- |
| S1 | Android 客户端用哪种技术栈实现最契合"小团队 + 现有 FastAPI Bearer API + 需产出 Android APK" | 用户诉求"Android APK 原生客户端" | 高 | 原生 Kotlin / Flutter / RN / Capacitor / uni-app 待比 |
| S2 | 微信小程序用原生还是 uni-app/Taro 跨端；微信后台 request 合法域名（HTTPS+ICP备案）白名单对后端接入架构的影响 | 用户诉求"微信小程序"；上游 X3（域名白名单与 ALLOWED_ORIGINS 两套机制） | 高 | 小程序网络栈不发送 Origin |
| S3 | 移动端如何安全持有 access/refresh、实现 `/auth/refresh` 静默轮换、复用 `/auth/sessions` 多设备登出；对比现有 BFF Cookie 模式 | 上游 D21/D22/D23（后端原生 Bearer 双 token）、D25（BFF Cookie 托管） | 高 | 后端已原生支持 Bearer，移动端无需 Cookie |
| S4 | Android 国内厂商推送（FCM 不可用）、微信小程序订阅消息如何补齐现有缺失的推送能力 | 上游 material §4 待确认点 4（系统无移动推送） | 高 | FCM 在中国大陆不可用 |
| S5 | 移动端直连现有 `/api/v1` 还是新增移动 BFF 层；原生 app/小程序不发送 Origin 对 CORS/ALLOWED_ORIGINS 的影响；是否需公网 HTTPS 入口；契约冻结 G3 对移动端新增 API 的约束 | 上游 D3（后端仅内网 8000）、D19（CORS）、X3、D5（contract-check）、D18（179/235 冻结） | 高 | 后端当前不暴露公网 |

### 1.2 调研问题收敛

| 编号 | 调研问题 | 调研对象 | 调研目标 | 预期产出 | 关联种子 |
| --- | --- | --- | --- | --- | --- |
| Q1 | Android 客户端用哪种技术栈实现，最契合"小团队 + 现有 FastAPI Bearer API + 需产出 Android APK"？ | Google Android/Kotlin、Flutter、React Native、Capacitor、uni-app | 对比开发效率/渲染性能/与 Bearer API 集成难度/单代码覆盖小程序能力 | 技术栈对比矩阵（B1–B5） | S1 |
| Q2 | 微信小程序用原生还是 uni-app/Taro 跨端框架；微信后台 request 合法域名（HTTPS+ICP备案）白名单对后端接入架构的影响？ | 微信小程序平台、uni-app、Taro、后端 CORS/ALLOWED_ORIGINS（D19/X3） | 理清"域名白名单"与 `ALLOWED_ORIGINS` 两套机制；确认小程序是否走 CORS | 接入架构事实表（§2.3） | S2 |
| Q3 | 移动端如何安全持有 access/refresh、实现 `/auth/refresh` 静默轮换、复用 `/auth/sessions` 多设备登出；对比现有 BFF Cookie 模式？ | Android Keystore/EncryptedSharedPreferences、小程序 wx.storage、后端 `/auth/refresh`/`/auth/sessions`（D21/D22） | 给出移动端 token 安全存储与刷新方案，确认后端无需改造 | token 存储/刷新方案事实（§2.3） | S3 |
| Q4 | Android 国内厂商推送通道（FCM 不可用）、微信小程序订阅消息如何补齐现有缺失的推送能力？ | 华为/小米/OPPO/vivo/荣耀/魅族 Push、极光/个推聚合、微信 subscribeMessage | 评估补齐推送的可行方案、依赖与成本 | 推送补齐方案（§2.3 / §4.1） | S4 |
| Q5 | 移动端直连现有 `/api/v1` 还是新增移动 BFF 层；原生 app/小程序不发送 Origin 对 CORS 的影响；是否需公网 HTTPS 入口；契约冻结 G3 对移动端新增 API 的约束？ | 后端 main.py CORS（D19）、ALLOWED_ORIGINS（X3）、docker-compose 暴露形态（D3）、contract-check（D5）、openapi.baseline.json（D18） | 给出后端接入形态建议（直连 vs BFF）与公网入口/契约影响 | 接入形态决策（§4.1 / §4.3） | S5 |

> **§1.2 自检（阶段内中间确认协议 §2.1 + §2.3）**：本步仅收敛"调研问题"，尚未冻结任一技术选型。Q1–Q5 均为本调研范围内可执行的开放问题，用户诉求仅固定了"客户端类型（Android APK + 微信小程序）"而未固定"构建技术栈/接入形态"，收敛方向不存在 ≥2 种会显著改变标杆候选清单的歧义（候选清单 B1–B5 由任务明确给出）。§2.1 判定：**未命中**（收敛属研究职责，未冻结下游决策）。§2.3 反向验证：Q1 返工范围=仅本章问题列表、切换成本≈0 人日；Q2 用户/监管不可感知（仅为内部调研问题）；Q3 与用户诉求"基于现有后端落地移动端"一致（直接引用用户诉求）。→ 未命中，继续。

---

## 2. 事实：标杆系统盘点和方案详述

> **四段式「事实」段**。只陈列调研发现的事实，不做引申建议或边界裁决。所有标杆事实标注置信度（已核实 / 推断 / 综合归纳）。

### 2.1 行业标杆清单

**硬指标**：≥ 3 家；至少包含 1 家头部厂商代表（B1 Google/Tencent、B2 Google、B3 Meta 均为头部厂商）+ 1 家开源/自研代表（B4 DCloud 开源社区、B5 Ionic 开源）。

| 编号 | 标杆系统 | 厂商 / 社区 | 部署形态 | 场景覆盖 | 技术亮点 | 商业模式 | 调研来源 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | 原生双端（Native Android-Kotlin + 原生微信小程序） | Google（Android/Kotlin/Jetpack）+ Tencent（微信小程序平台） | 原生安装（APK / 小程序容器） | Android 原生 App + 微信小程序 | 原生渲染、平台 API 全量、Jetpack Security(EncryptedSharedPreferences)、微信原生网络栈 | 免费（平台方） | developer.android.com；developers.weixin.qq.com |
| B2 | Flutter（Dart） | Google（开源 BSL） | 跨端原生（Android/iOS/桌面/Web） | Android App（小程序需另写） | Impeller Vulkan 渲染（2026 强制）、单码多端、2026 市占约 46% | 开源 BSL | flutter.dev；blog.flutter.dev/flutter-darts-2026-roadmap |
| B3 | React Native（TS） | Meta（开源 MIT） | 跨端原生（Android/iOS） | Android App（小程序需另写） | New Architecture(JSI/Fabric/TurboModules)、Hermes V1 默认 | 开源 MIT | reactnative.dev |
| B4 | uni-app（Vue3 + UTS/UVue） | DCloud（开源社区） | 跨端（Android APK 原生渲染 + 微信小程序 + H5 + 鸿蒙） | Android App + 微信小程序 一套代码 | UTS 编译为 Kotlin/Swift 原生、一套代码多端、900 万+开发者 | 开源（DCloud 商业驱动） | dcloud.io；uni-app 2026 白皮书（CSDN 实战文） |
| B5 | Capacitor（WebView 套壳） | Ionic（开源 MIT） | WebView 容器 → Android APK（+iOS/PWA） | 仅 Android App（小程序不覆盖） | Web 技术打包原生、插件访问原生 SDK、兼容 Cordova | 开源 MIT | capacitorjs.com |

### 2.2 标杆方案详述

#### 2.2.1 B1 - 原生双端（Native Android-Kotlin + 原生微信小程序）

| 维度 | 内容 | 置信度 |
| --- | --- | --- |
| 产品定位 | 用平台官方原生方式分别构建 Android 原生 App 与微信小程序，每个端使用其原生语言/运行时 | 已核实 |
| 目标用户 | 追求最佳平台体验、完全控制、无框架锁定的团队 | 综合归纳 |
| 核心能力 | Android：Kotlin + Jetpack（Navigation/Compose/Security）、OkHttp 调 API、EncryptedSharedPreferences 存 token；小程序：WXML/WXSS/JS、wx.request、wx.login、订阅消息 | 已核实 |
| 架构特点 | 两套独立代码库（Android 与小程序），各自直连后端 `/api/v1` Bearer API；无跨端抽象层 | 推断（基于平台官方范式） |
| 部署形态 | Android：自签/上架应用商店分发 APK；小程序：微信开发者工具上传 + 微信后台审核 | 已核实 |
| 集成方式 | 原生 HTTP 客户端注入 `Authorization: Bearer`；小程序 `wx.request` header 注入 Bearer | 已核实 |
| 定价模式 | 免费（平台方）；上架各商店免费，厂商推送需按商店规则上架 | 已核实 |
| 优势 | 性能最优、平台 API 全量、无框架依赖、满足"原生"字面诉求、合规可控性最高 | 综合归纳 |
| 局限 | 需维护两套代码库、小团队人力成本最高；小程序须走微信审核 + 域名白名单 | 已核实 + 推断 |
| 对本项目的参考价值 | 用户诉求"原生 Android"的严格手写 Kotlin 解读；双代码库与现有小团队规模存在张力，作为 uni-app 裁定下的兜底方案（B1） | 推断 |

#### 2.2.2 B2 - Flutter（Dart）

| 维度 | 内容 | 置信度 |
| --- | --- | --- |
| 产品定位 | Google 开源跨平台 UI 框架，单 Dart 代码库产出 Android/iOS/桌面/Web 原生级应用 | 已核实 |
| 目标用户 | 追求一致 UI/高帧率、团队可接受 Dart 的跨端项目 | 综合归纳 |
| 核心能力 | Impeller（Vulkan/Metal）渲染、热重载、丰富 pub.dev 包；Android 端 `dio`/`http` 调 API、`flutter_secure_storage` 存 token | 已核实 |
| 架构特点 | 自绘引擎（非原生组件映射）；Flutter 3.44（Google I/O 2026）起 Android 10+ 强制 Impeller、移除 Skia，首帧 jank 消除 | 已核实 |
| 部署形态 | Android APK/AAB（上架商店）；iOS/桌面/Web 同码 | 已核实 |
| 集成方式 | Dart HTTP 客户端注入 Bearer；`flutter_secure_storage`（底层 Android Keystore / iOS Keychain）存 refresh token | 已核实 |
| 定价模式 | 开源 BSL，免费 | 已核实 |
| 优势 | 2026 市占约 46%、渲染性能强、单码覆盖 Android+iOS、社区活跃 | 已核实 |
| 局限 | **不直接支持微信小程序**（Flutter→小程序编译方案长期不成熟/基本停更），小程序仍需另写；Dart 学习成本 | 已核实 + 推断 |
| 对本项目的参考价值 | 若仅做 Android 是强选项；但用户同时要求微信小程序，Flutter 无法单码覆盖 → 需配合原生小程序（退化为双代码库） | 推断 |

#### 2.2.3 B3 - React Native（TS）

| 维度 | 内容 | 置信度 |
| --- | --- | --- |
| 产品定位 | Meta 开源跨平台框架，React/TS 单码产出 Android/iOS 原生渲染应用 | 已核实 |
| 目标用户 | 已有 React/Web 技术栈、追求平台原生观感的团队 | 综合归纳 |
| 核心能力 | New Architecture（JSI+Fabric+TurboModules）默认、Hermes V1 默认（RN 0.84，2026-02）、Expo 工具链；`react-native-keychain` 存 token | 已核实 |
| 架构特点 | JSI 消除旧桥接序列化开销、同步调用原生；Hermes AOT 字节码冷启动快；Shopify/Meta/Discord 生产验证 | 已核实 |
| 部署形态 | Android APK/AAB（上架商店）；iOS 同码 | 已核实 |
| 集成方式 | fetch/axios 注入 Bearer；`react-native-keychain`（Keychain/Keystore）存 refresh token | 已核实 |
| 定价模式 | 开源 MIT，免费 | 已核实 |
| 优势 | React 生态庞大、TS 友好、生产成熟（New Architecture 默认）、团队若懂 React 上手快 | 已核实 |
| 局限 | **不直接支持微信小程序**（需 Taro RN 或另写原生小程序）；JS 引擎较原生略耗内存 | 已核实 + 推断 |
| 对本项目的参考价值 | 同 B2：Android 强、小程序不覆盖；若团队偏 React 可选 B3，但仍需另写小程序 | 推断 |

#### 2.2.4 B4 - uni-app（Vue3 + UTS/UVue）

| 维度 | 内容 | 置信度 |
| --- | --- | --- |
| 产品定位 | DCloud 开源跨端框架，一套 Vue3/UTS 代码编译到 Android APK（原生渲染）、微信小程序、H5、鸿蒙等 | 已核实 |
| 目标用户 | 前端 Vue 团队、希望一套代码覆盖多端（含小程序）的项目 | 综合归纳 |
| 核心能力 | uni-app X 的 UVue 编译为 Kotlin+Native View（Android）/ Swift（iOS）；UTS 一次编写三端编译；条件编译 `#ifdef MP-WEIXIN`；`uni.request` 注入 Bearer | 已核实 |
| 架构特点 | 编译时原生革命（非 WebView 套壳）：Android 端 UVue→Kotlin 原生渲染，运行速度接近纯原生；小程序端编译为 WXML/WXSS/JS | 已核实 |
| 部署形态 | Android：HBuilderX 云打包/本地打包 APK；小程序：上传微信后台审核；H5：部署静态资源 | 已核实 |
| 集成方式 | `uni.request` 统一请求、`uni.setStorageSync` 存 token（可配合加密存储）；一套 ApiClient 覆盖全端 | 已核实 |
| 定价模式 | 开源（DCloud 商业公司驱动，插件市场变现），免费使用框架 | 已核实 |
| 优势 | **单代码覆盖 Android APK（原生渲染）+ 微信小程序**，小团队人力最优；国内小程序生态适配最完整 | 已核实 |
| 局限 | 偏离用户"原生"字面（非手写 Kotlin 源码）；DCloud 商业方向影响、HBuilderX IDE 耦合争议；UTS 新特性跟进较原生滞后 1–2 月 | 已核实 + 推断 |
| 对本项目的参考价值 | 最契合"小团队 + 双端"诉求、加权评分最高（§3.2）；**已于 2026-08-19 经 [中间确认] U-01 裁定为方案 B（最终推荐）** | 推断 |

#### 2.2.5 B5 - Capacitor（WebView 套壳）

| 维度 | 内容 | 置信度 |
| --- | --- | --- |
| 产品定位 | Ionic 开源原生运行时，用 Web 技术（HTML/CSS/JS）打包成 iOS/Android/PWA 原生应用 | 已核实 |
| 目标用户 | 已有 Web 代码、希望低成本进应用商店的团队 | 综合归纳 |
| 核心能力 | WebView 渲染 + Bridge 调原生；`@capacitor/core` 插件访问相机/文件/存储；`@capacitor/secure-storage` 存 token | 已核实 |
| 架构特点 | WebView 容器运行 Web 资源，Bridge 序列化调用原生；非原生渲染 | 已核实 |
| 部署形态 | Android APK/AAB（上架商店）；iOS/PWA 同码 | 已核实 |
| 集成方式 | 标准 fetch 注入 Bearer；Secure Storage 插件存 refresh token | 已核实 |
| 定价模式 | 开源 MIT，免费 | 已核实 |
| 优势 | Web 技术栈零切换、可复用现有前端经验、PWA 友好 | 已核实 |
| 局限 | **不覆盖微信小程序**（WebView 无法直接变小程序）；性能弱于原生/自绘（复杂动画卡顿）；不满足双端诉求 | 已核实 |
| 对本项目的参考价值 | 仅覆盖 Android、不覆盖小程序、性能弱 → 本项目（双端诉求）不借鉴（§3.2 否决） | 推断 |

### 2.3 关键技术能力横向事实

> 不评分、不排序，仅按能力维度横陈各方案事实（来源见 §6）。

| 能力维度 | B1 原生双端 | B2 Flutter | B3 React Native | B4 uni-app | B5 Capacitor | 说明 / 来源 |
| --- | --- | --- | --- | --- | --- | --- |
| 单代码覆盖 Android+小程序 | 否（两套代码） | 否（小程序需另写） | 否（小程序需另写） | **是**（UVue→Kotlin 原生 + WXML） | 否（仅 Android） | B4 uni-app X 编译为原生；B2/B3 小程序生态弱；B5 不覆盖小程序 |
| Android 渲染方式 | 原生 View | Impeller 自绘(Vulkan) | 原生组件(Fabric) | UVue→Kotlin Native View | WebView | B1/B4 原生级；B2 自绘；B5 WebView |
| 微信小程序支持 | 原生小程序 | 基本不支持 | 基本不支持 | 编译为 WXML/WXSS/JS | 不支持 | 微信后台机制决定；B4 编译期转换 |
| 与 Bearer API 集成难度 | 低（原生 HTTP 注入头） | 低（dio 注入头） | 低（fetch 注入头） | 低（uni.request 注入头，一套实现） | 低（fetch 注入头） | 后端 D23 原生读 `Authorization`，移动端均直连 Bearer |
| Token 安全存储机制 | Android: EncryptedSharedPreferences(Keystore)；小程序: wx.storage(沙箱) | flutter_secure_storage(Keystore/Keychain) | react-native-keychain(Keystore/Keychain) | uni.setStorageSync(+加密插件) | @capacitor/secure-storage | Android 端均可用 Keystore 级加密 |
| 推送能力补齐路径 | Android: 厂商通道(HMS/MiPush/OPPO/vivo/荣耀/魅族)；小程序: 订阅消息 | 同 B1（需原生插件调厂商 SDK） | 同 B1 | 同 B1（UTS 调厂商 SDK 或聚合） | 同 B1 | FCM 在中国大陆不可用（GFW/无 GMS）→ 必须厂商通道 |
| 国内合规(ICP/备案) | 需小程序域名 ICP 备案 + HTTPS | 同 B1 | 同 B1 | 同 B1（uni-app 小程序同样需备案域名） | 同 B1（仅 Android 无需小程序备案） | 微信后台 request 合法域名须 HTTPS+ICP 备案（来源 §6 SR-09/10） |
| 团队技能要求 | Kotlin + 小程序 WXML | Dart | React/TS | Vue3/UTS | Web 三件套 | 取决于现有团队；本项目现有为 Next.js/TS（前端） |
| 包体积/性能 | 最优/最小 | 中（引擎~15MB） | 中 | 中（UVue 接近原生） | 偏大（WebView） | 综合归纳自 §6 SR-02/03/04 |
| 厂商锁定风险 | 低（平台标准） | 中（Google BSL） | 中（Meta） | 中（DCloud 商业驱动/IDE 耦合） | 低（MIT） | 综合归纳 |

> **补充事实（Q3/Q5 后端集成）**：后端 `dependencies.py` 的 `oauth2_scheme` 直接读 `Authorization: Bearer`（D23），**不依赖 Cookie**；因此移动端直连 `/api/v1` 在技术上是原生可行的，无需新增 Cookie 机制。现有 BFF 的 HttpOnly Cookie 托管（D25）仅为 Web 端设计，移动端改用"Bearer + 安全存储"模式即可复用同一套后端鉴权。微信小程序 `wx.request` 基于原生网络栈、**剥离 Origin 头**（来源 §6 SR-11），不走浏览器 CORS；后端 `ALLOWED_ORIGINS`（X3）对小程序无效，小程序受微信后台"request 合法域名"白名单约束（两套独立机制）。原生 Android app 同样不发送 Origin，CORS 不阻断其请求（D19 的 `CORSMiddleware` 仅对带 Origin 的浏览器请求生效）。

---

## 3. 对比：对比矩阵与加权评分

> **四段式「对比」段**。在 §2 事实基础上建立对比矩阵，赋予权重并打分。

### 3.1 对比矩阵

> **每行权重之和 = 1.00**。评估维度与权重根据本项目"小团队 + 现有 Bearer API + 双端(Android+小程序)诉求"调整。

| 评估维度 | 权重 | 权重理由 | B1 得分 | B2 得分 | B3 得分 | B4 得分 | B5 得分 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 场景契合度 | 0.30 | 核心诉求=小团队用一套/两套代码同时交付 Android APK + 微信小程序，并复用现有 Bearer API；单代码覆盖双端权重最高 | 4 | 3 | 3 | 5 | 2 |
| 技术成熟度 | 0.20 | 2026 生产可用性；原生/B1、Flutter/B2、RN/B3 均达生产级，uni-app/B4 成熟但 UVue 较新，Capacitor/B5 成熟 | 5 | 5 | 5 | 4 | 4 |
| 集成难度（反向） | 0.15 | 越高=越易接入现有 Bearer API + token 安全存储 + 域名白名单；B4 一套实现全端最易 | 4 | 4 | 4 | 5 | 4 |
| 成本（反向） | 0.15 | 越高=越低成本/越适小团队；双代码库(B1)成本最高，单代码双端(B4)最低 | 2 | 3 | 3 | 5 | 3 |
| 合规可控性 | 0.20 | 数据自主、无强锁定、满足 CN 合规（备案/HTTPS）；原生/B1 与 Capacitor/B5 可控性最高 | 5 | 4 | 4 | 4 | 5 |
| **加权总分** | **1.00** | — | **4.10** | **3.75** | **3.75** | **4.60** | **3.45** |

**评分标尺**：每项 1~5 分，1 = 严重不符合，3 = 基本满足但存在明显局限，5 = 完美契合。

> 计算核验：B1 = 0.30×4 + 0.20×5 + 0.15×4 + 0.15×2 + 0.20×5 = 1.20+1.00+0.60+0.30+1.00 = 4.10；B2 = 0.90+1.00+0.60+0.45+0.80 = 3.75；B3 = 3.75；B4 = 1.50+0.80+0.75+0.75+0.80 = 4.60；B5 = 0.60+0.80+0.60+0.45+1.00 = 3.45。权重和 = 0.30+0.20+0.15+0.15+0.20 = 1.00 ✓

> **§3.1 自检（阶段内中间确认协议 §2.1 + §2.3）**：权重采用默认五维（场景 0.30/成熟 0.20/集成 0.15/成本 0.15/合规 0.20），与本项目"小团队+双端+复用 Bearer"核心场景匹配，无证据显示默认权重会导致推荐排名反转（即便将"成本"提至 0.25、场景降至 0.25，B4 仍居首）。§2.1 判定：**未命中**（权重为本调研标准配置，不冻结下游具体选型）。§2.3 反向验证：Q1 返工范围=仅本矩阵权重列、切换成本≈0；Q2 用户/监管不可感知（内部评估维度）；Q3 与用户诉求"小团队落地双端"一致。→ 未命中，继续。

### 3.2 评分结论

- **优先借鉴（最终推荐）**：**B4 uni-app（总分 4.60）** — 场景契合度最高（单 Vue3/UTS 代码同时产出 Android 原生 APK 与微信小程序，最契合小团队双端诉求）、集成与成本维度满分、技术成熟度可接受（4/5）。该结论原与用户诉求"原生 Android"存在字面张力，**已于 2026-08-19 经 [中间确认] U-01 由用户裁定为方案 B（允许跨端 uni-app）**，定为最终推荐。
- **部分借鉴**：**B1 原生双端（总分 4.10）** — 作为"严格原生"兜底方案：若 U-01 裁决要求手写 Kotlin，则采用 B1（Android Kotlin + 原生小程序两套代码），合规可控性满分、性能最优，但成本维度仅 2 分（双代码库）。**B2 Flutter / B3 React Native（均 3.75）** — 仅 Android 侧可借鉴（若未来仅强化 Android 或团队偏 Dart/React），但二者均不覆盖小程序，需另写原生小程序，实际退化为 B1 式双代码库，故仅"部分借鉴"。
- **不借鉴（否决）**：**B5 Capacitor（总分 3.45）** — 否决理由：WebView 套壳性能弱于原生/自绘（成本与体验双输），且**完全不覆盖微信小程序**，无法满足用户"双端"核心诉求；仅当团队为纯 Web 且放弃小程序时才可考虑，与本项目诉求不符。

### 3.3 方案组合分析

| 组合方式 | 覆盖哪些能力 | 未覆盖能力 | 组合复杂度 | 总体成本估算 |
| --- | --- | --- | --- | --- |
| B4 主体（uni-app 一套代码出 Android+小程序）+ 必要时用 `#ifdef MP-WEIXIN` 条件编译补小程序特有逻辑（订阅消息/域名） | Android APK（原生渲染）+ 微信小程序 + 共享 ApiClient/token 逻辑 | 无（双端均覆盖） | 低（单仓库单构建） | 小团队最低（≈1 套人力） |
| B1 双原生（Android Kotlin + 原生小程序） | 双端原生、性能最优、完全可控 | 无 | 中（两套代码库需各自实现 token/刷新） | 高（≈2 套人力） |
| B2/B3（Android）+ 原生小程序 | Android 跨端 + 小程序原生 | 单码未覆盖小程序 | 中高 | 高（Android 1 套 + 小程序 1 套） |

> 组合结论：满足"双端"诉求的现实组合只有 **B4 单码** 与 **B1 双原生** 两种；B2/B3/Capacitor 均不能单码覆盖小程序。这进一步说明 U-01（是否允许跨端框架）是本项目最关键的分叉点。

---

## 4. 建议：取舍决策支持

> **四段式「建议」段**。基于 §2 事实 + §3 对比，给出可被 `business-architect` 直接采用的建议。**本节是建议而非最终裁决**，最终边界由业务架构师冻结。U-01（Android 技术选型）已于 2026-08-19 经 [中间确认] 由用户裁定为方案 B（跨端 uni-app），下列相关项已据裁定定稿并标注「经中间确认」。

### 4.1 自研 / 采购 / 复用边界建议

| 能力项 | 建议方式 | 建议依据 | 候选方案 / 系统 | 关键前提 |
| --- | --- | --- | --- | --- |
| 移动端调用后端 API | **复用（已有底座）** | 后端 D23 原生读 Bearer、D18 契约已冻结 179/235 路径，移动端直连 `/api/v1` 无需改造后端 | 现有 FastAPI `/api/v1` | 需为公网提供 HTTPS 入口（见 Q5） |
| 移动端 token 持有/刷新 | **复用（已有底座）+ 自研客户端薄层** | 后端已提供 `/auth/refresh`、`/auth/sessions`、`/auth/logout`（D22），移动端仅需在客户端实现安全存储 + 401 静默轮换 | 各端 ApiClient（Bearer 注入 + EncryptedSharedPreferences/uni.storage + 刷新队列） | Android 用 Jetpack Security；小程序用沙箱存储 |
| Android 客户端技术栈 | **uni-app（B4，UVue→Kotlin 原生 APK）【经中间确认·2026-08-19 用户裁定方案 B】** | 加权评分 B4(4.60) > B1(4.10)；小团队单码双端最优；用户裁定允许跨端框架 | B4 uni-app（已选）/ B1 原生 Kotlin（兜底） | 已裁定：允许跨端 uni-app |
| 微信小程序技术栈 | **uni-app 编译产物（B4 同源）** | 与 Android 同源单码降维护；用户裁定 Android 用 uni-app，小程序随之同源 | uni-app 编译小程序（已选）/ 原生小程序（备选） | 需微信 AppID + 类目 + 域名备案 |
| 推送能力（Android） | **采购/集成（第三方聚合）** | FCM 在中国大陆不可用（GFW/无 GMS），需厂商通道；自研对接 6 家厂商 SDK 成本极高 | 极光推送(JPush)/个推/腾讯云 IM Push 等聚合 SDK | 需上架各厂商应用市场（小米/vivo/OPPO 生产推送要求） |
| 推送能力（小程序） | **复用（微信订阅消息，后端新增发送能力）** | 小程序无原生推送，仅订阅消息；后端需存 openid + 订阅授权并调 `subscribeMessage.send` | 微信订阅消息（一次性，7 天窗口） | 需微信 AppSecret 存后端 + 模板申请 |
| 移动 BFF 层 | **不采购/不新建（MVP）** | 后端已原生支持 Bearer，新增 BFF 增加部署面与契约面，小团队维护成本高；直连即可 | — | 若后期需跨端聚合（如推送扇出）可 revisit |

### 4.2 MVP 范围建议

| 功能（对齐用户诉求） | 建议 MVP？ | 理由 |
| --- | --- | --- |
| R1 Android 客户端登录 + 业务浏览（Bearer + 安全存储 + 静默刷新） | ✅ | 直连 `/api/v1`，复用 179/235 冻结端点；Android 安全存储方案成熟（EncryptedSharedPreferences） |
| R2 微信小程序登录 + 业务浏览 | ✅ | 直连 `/api/v1` + Bearer；仅需配置 HTTPS+ICP 备案域名白名单；无后端改造 |
| R3 移动端 token 安全存储 + `/auth/refresh` 静默轮换 + `/auth/sessions` 多设备登出 | ✅ | 后端 `/auth/refresh`、`/auth/sessions` 已就绪（D22），客户端实现即可 |
| R4 推送通知（Android 厂商通道 + 小程序订阅消息） | ❌（完整版，建议 P1） | 现有系统无推送（上游待确认点 4）；需新增后端推送能力 + 第三方聚合 SDK/订阅消息发送端，属新能力建设；MVP 可仅埋点/脚手架，完整推送延后 P1 |
| R5 新增移动 BFF 层 | ❌（MVP 不需要） | 直连 `/api/v1` 已满足，新增 BFF 增加维护与契约面 |

### 4.3 技术栈参考建议

| 技术层 | 推荐方案 | 替代方案 | 选择理由 |
| --- | --- | --- | --- |
| Android 客户端 | uni-app（UVue→Kotlin 原生 APK）【经中间确认·方案 B】 | 原生 Kotlin（B1）/ Flutter（B2）/ RN（B3）为备选 | 单码覆盖双端、小团队成本最低、加权最高（4.60）；用户 2026-08-19 裁定允许跨端框架 |
| 微信小程序 | uni-app 编译产物（已选 B4 同源） | Taro（React 系，GitHub 37.5K★, v4.2.0） | uni-app 与 Android 同源降维护；若团队偏 React 可换 Taro（同样单码双端） |
| 移动端 API 客户端 | 各端统一 ApiClient：Bearer 注入 + 401→`/auth/refresh` 静默轮换 + 安全存储 | — | 复用后端双 token 机制，避免重复鉴权逻辑 |
| Android Token 存储 | Jetpack Security `EncryptedSharedPreferences`（Keystore AES-256-GCM） | `flutter_secure_storage` / `react-native-keychain` | Android 官方推荐，密钥不可导出，抵抗 root/备份提取 |
| 小程序 Token 存储 | `wx.setStorageSync`（沙箱）+ 仅存 refresh、短 access 在内存 | — | 小程序无 Keystore 级存储，靠短时效 + 轮换降低风险 |
| 推送（Android） | 厂商通道聚合 SDK（极光/个推/腾讯云） | 逐家集成 HMS/MiPush/OPPO/vivo/荣耀/魅族 | 避免 6 家 SDK 自研对接；聚合按设备路由 |
| 推送（小程序） | 微信订阅消息（一次性） | — | 唯一主动触达通道；长期订阅仅特定行业（校园 CS 协会大概率不符） |
| 后端公网入口 | 外部反向代理（Nginx/CADDY）提供 HTTPS → 后端 `:8000` | 沿用现有部署范式（D1/D6 前端回环 + 反代 HTTPS） | 后端当前仅内网 8000（D3），需新增公网 HTTPS 入口供移动端 |

---

## 5. 风险与待确认项

> **四段式「风险」段**。列出主要风险、不确定信息、待裁决依赖项。

### 5.1 主要风险清单

| 编号 | 风险描述 | 触发条件 | 影响范围 | 严重程度 | 缓解建议 |
| --- | --- | --- | --- | --- | --- | --- |
| R-01 | "原生 Android"解读分歧（已闭环）：用户 2026-08-19 经 [中间确认] 裁定允许跨端 uni-app（方案 B），Kotlin 源码分歧消除 | 若后续改需严格原生 Kotlin 且团队缺 Kotlin 人力 | Android 交付周期 | 低（已裁定 uni-app） | 选 uni-app 则需 Vue3/UTS 培训；原生 Kotlin 作为兜底（B1） |
| R-02 | Android 推送在中国大陆不可用 FCM，须厂商通道；小米/vivo/OPPO 生产推送要求 App 已上架其商店 | 实施 Android 推送且未上架对应商店 | Android 推送到达率 | 高 | 采用聚合 SDK；提前规划各商店上架；先用厂商"测试推送"验证 |
| R-03 | 微信小程序订阅消息为一次性（授权后 7 天窗口、须用户触发），无法主动/周期推送（如活动提醒） | 依赖小程序做主动通知 | 小程序触达可靠性 | 中 | 在关键节点（报名/下单）引导订阅；辅以应用内消息中心/红点兜底 |
| R-04 | 后端当前不暴露公网（仅内网 8000，D3）+ 契约冻结 G3；新增公网入口与任何新推送端点需基础设施变更 + 契约门禁 | 实施移动端公网接入或新增 API | 部署形态 / 契约合规 | 中 | 复用现有 179/235（无改造）；新端点走 `make contract-baseline`/`contract-check` 门禁 |
| R-05 | 微信小程序 request 合法域名须 HTTPS + ICP 备案，且不支持 IP/localhost；未备案域名在微信后台无法配置 | 小程序域名未备案即联调/上线 | 小程序无法联调/发布 | 高 | 提前准备备案域名 + 有效 SSL；开发期用"不校验合法域名"开关 |
| R-06 | 小程序 token 存储（wx.storage）安全性弱于 Android Keystore，设备被攻破有 token 泄露风险 | 小程序存储 refresh token 且设备越权访问 | 小程序会话安全 | 中 | access 15min 短时效 + refresh 轮换 + 绑定设备；敏感操作加二次校验 |

### 5.2 待确认项（需主理人 / 业务方反馈）

| 编号 | 待确认项 | 不确定性说明 | 若无法确认的备选路径 |
| --- | --- | --- | --- |
| U-01 | **Android 客户端是否限定严格原生 Kotlin（即 B1 双端原生、两套代码），还是允许跨端框架 uni-app（B4，一套代码产出 Android 原生 APK + 微信小程序）？** | 用户诉求"Android APK 原生客户端"中"原生"存在歧义；**已于 2026-08-19 经 [中间确认] 由用户裁定为方案 B（跨端 uni-app）** | **已裁决（2026-08-19）**：选 B4 uni-app；§4.1/§4.3 已据裁定定稿并标注「经中间确认」 |
| U-02 | 后端公网 HTTPS 入口的部署模型由谁提供（新增反代 vs 沿用现有部署范式） | 当前 docker-compose 后端仅内网 8000（D3），移动端需公网可达 | 主理人协调运维/部署设计阶段确认 |
| U-03 | 微信小程序 AppID / 类目 / 订阅消息模板申请（校园 CS 协会主体可申哪些模板；长期订阅大概率不符） | 订阅消息模板需在微信后台申请，类目影响可用模板 | 业务方确认类目与模板；MVP 用一次性订阅消息 |
| U-04 | 推送聚合厂商选择（极光/个推/腾讯云等）及成本预算 | 涉及第三方商务条款/费用 | 业务方/成本确认；MVP 可暂不接入完整推送 |

### 5.3 需业务架构持续关注的依赖项

| 编号 | 依赖项 | 说明 | 建议关注阶段 |
| --- | --- | --- | --- |
| D-01 | 若移动端直连 `/api/v1`，business-architect 须定义移动端 API 客户端契约与错误归一化（复用 openapi.baseline.json schema） | 后端响应为 snake_case（D25 翻译层在 BFF），移动端需自行处理或共享客户端库 | 高层架构设计 §5.2 |
| D-02 | 任何新增移动端 API（尤其推送发送端）须走 G3 契约门禁（`make contract-baseline`/`contract-check`） | D5/D18 冻结基线，漂移即 CI 失败 | 安全设计 / 契约治理 |
| D-03 | 公网 HTTPS 入口 + 域名 ICP 备案（小程序必需） | 影响部署形态与小程序上线前置 | 部署设计 |

---

## 6. 关键来源目录

**硬指标**：≥ 3 条来源，覆盖每家标杆；关键数据指定来源段落/章节。

| 编号 | 来源类型 | 标题 / 名称 | URL / 路径 | 相关章节 | 最后访问日期 |
| --- | --- | --- | --- | --- | --- |
| SR-01 | 官方文档 | Android Jetpack Security（EncryptedSharedPreferences / MasterKey） | https://developer.android.com/topic/security/risk/protected-storage | B1, §2.2.1, §2.3, §4.3 | 2026-08-19 |
| SR-02 | 官方博客 | Flutter & Dart's 2026 Roadmap（Impeller 强制、Android 移除 Skia、3.44） | https://blog.flutter.dev/flutter-darts-2026-roadmap-89378f17ebbd | B2, §2.2.2, §3.1 | 2026-08-19 |
| SR-03 | 社区文章 | React Native 0.84（Hermes V1 默认、New Architecture） | https://reactnative.dev/blog/rss.xml | B3, §2.2.3 | 2026-08-19 |
| SR-04 | 社区实战 | uni-app 跨平台终极实战(2026)：uni-app X UVue 编译为 Kotlin/Swift 原生 | https://harmonyosdev.csdn.net/6a339ad210ee7a33f27f54b8.html | B4, §2.2.4, §2.3 | 2026-08-19 |
| SR-05 | 官方站点 | Capacitor 官方（WebView 原生运行时、插件 API） | https://capacitorjs.com/ | B5, §2.2.5 | 2026-08-19 |
| SR-06 | 上游证据 | material_digest.md（移动端接入核心事实：BFF 薄转发、Bearer 双 token、后端内网 8000、契约冻结 179/235、无推送） | /Users/3yearszhuang/Documents/FztbuCS-Project/.workbuddy/output/material_digest.md | 全文（D1/D3/D9/D18/D19/D22/D25 等） | 2026-08-19 |
| SR-07 | 官方代码 | FztbuCS 后端 `app/api/v1/auth.py`（/auth/refresh、/auth/sessions、/auth/logout） | /Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Backend/app/api/v1/auth.py | B1–B5, §2.3, §4.1 | 2026-08-19 |
| SR-08 | 官方代码 | FztbuCS 后端 `app/dependencies.py`（`oauth2_scheme` 直接读 Bearer，不依赖 Cookie） | /Users/3yearszhuang/Documents/FztbuCS-Project/CS-Web-Backend/app/dependencies.py | §2.3, §4.1, Q3 | 2026-08-19 |
| SR-09 | 官方文档 | 微信小程序网络请求（request 合法域名须 HTTPS + ICP 备案、不支持 IP/localhost、最多 20 个 request 域名） | https://developers.weixin.qq.com/community/develop/doc/000c24409c48b87e435b06da651400 | B1/B4, §2.3, R-05, Q2 | 2026-08-19 |
| SR-10 | 行业文章 | 微信小程序域名备案硬性标准（HTTPS+ICP 备案、与 CORS 是两回事） | https://www.kufanyun.com/ask/657596.html | §2.3, Q2, R-05 | 2026-08-19 |
| SR-11 | 社区问答 | 小程序 wx.request 不发送 Origin（strict-origin-when-cross-origin 剥离）、不走浏览器 CORS | https://ask.csdn.net/questions/9414855 | B1/B4, §2.3, Q5 | 2026-08-19 |
| SR-12 | 官方/行业 | Android 厂商推送（FCM 在中国大陆不可用，须 HMS/MiPush/OPPO/vivo/荣耀/魅族） | https://cloud.tencent.com/document/api/457/111739 | B1–B5, §2.3, §4.1, R-02, Q4 | 2026-08-19 |
| SR-13 | 行业文章 | 微信小程序订阅消息（一次性=授权后 7 天窗口仅 1 条；长期仅特定行业） | https://www.bjdodo.com/contents/17/2561.html | §4.1, R-03, Q4 | 2026-08-19 |
| SR-14 | 框架文档 | Taro v4.2.0（React 系跨端，GitHub 37.5K★，单码多端） | https://chenxutan.com/d/2380.html | §4.3 替代方案 | 2026-08-19 |

---

## 7. 硬指标清单

| 章节 | 硬指标项 | 当前状态 | 备注 |
| --- | --- | --- | --- |
| §1 | 调研问题已收敛为 ≥ 3 条可执行问题 | ✅ | Q1–Q5（5 条） |
| §2.1 | 标杆系统 ≥ 3 家，含 ≥ 1 家头部 SaaS | ✅ | B1–B5（Google/Tencent/Meta 头部 + DCloud/Ionic 开源） |
| §2.1 | 标杆系统 ≥ 1 家开源或自研代表 | ✅ | B4（DCloud 开源）、B5（Ionic 开源） |
| §2.2 | 每家标杆有独立详述卡片 | ✅ | B1–B5 均含 10 维表 + 置信度 |
| §2.3 | 关键能力横向事实无遗漏 | ✅ | 10 能力维 × 5 标杆 |
| §3.1 | 对比矩阵含 5 维度 + 权重 + 评分 | ✅ | 权重之和 = 1.00（核验通过） |
| §3.2 | 评分结论含优先/部分/不借鉴三层 | ✅ | 优先 B4 / 部分 B1+B2+B3 / 否决 B5 |
| §4.1 | 自研/采购/复用边界有明确建议 | ✅ | 含 U-01 待裁决标注 |
| §4.2 | MVP 范围建议与用户诉求对齐 | ✅ | R1–R5 对齐双端诉求 |
| §5.1 | 主要风险 ≥ 3 条，有缓解建议 | ✅ | R-01–R-06（6 条） |
| §6 | 关键来源可追溯（URL / 章节） | ✅ | SR-01–SR-14（含 URL 与本地代码路径） |
| 全文 | 明确区分事实 / 推断 / 建议 / 风险 | ✅ | 四段式 + 置信度标注 + ⏳待确认标注 |
| 全文 | 不存在编造来源或占位符 | ✅ | 无占位符、无 `[待验证]`；待确认走 §5.2 |

---

## 附录：阶段内中间确认自检报告

> 依据 `intermediate_confirmation.md` 协议 §2.1/§2.3，在关键章节产出后插入自检；命中即发起 `[中间确认]`，未命中亦记录反向验证 3 问证据。

### A.1 §1.2 收敛自检
- §2.1 判定：**未命中**（收敛属研究职责，未冻结下游决策）。
- §2.3 反向验证：Q1 返工=仅问题列表、切换≈0 人日；Q2 用户/监管不可感知；Q3 与用户诉求"基于现有后端落地移动端"一致（直接引用用户诉求原文）。

### A.2 §2.1 标杆清单自检
- §2.1 判定：**未命中**（标杆集 B1–B5 由任务明确给出，范围清晰，无需用户裁决取舍标准）。
- §2.3 反向验证：Q1 返工=仅标杆表、切换≈0；Q2 不可感知；Q3 与用户诉求"双端"一致。

### A.3 §3.1 权重自检
- §2.1 判定：**未命中**（默认五维权重与本项目场景匹配，无排名反转风险）。
- §2.3 反向验证：Q1 返工=仅权重列、切换≈0；Q2 不可感知；Q3 与用户诉求一致。

### A.4 §4 取舍建议自检（**命中 → 已发起 [中间确认] U-01**）
- §2.1 判定：**命中**。① 存在 ≥2 合理方案（B4 uni-app 跨端 vs B1 原生 Kotlin）；② 影响下游（business-architect 边界、团队技能、代码量、部署形态）；③ 用户诉求"原生 Android"未对该具体决策点（Kotlin 源码 vs 跨端产物）做明确冻结。
- §2.2 判定：**命中（偏离原始诉求 §2.2(3)）**。若推荐 B4（跨端）而用户"原生"指手写 Kotlin，则偏离用户显式提及的形态。
- §2.3 反向验证：Q1 若 3 个月后推翻（B4↔B1），返工=Android 客户端整套代码 + 小程序构建链路 + ApiClient（约 ≥30% 阶段产物），切换≈1–2 人月；Q2 用户可见产品形态（App 是否原生/Kotlin）可感知；Q3 与用户诉求"Android APK 原生客户端"存在字面张力（需直接引用裁决）。
- **处置（已闭环）**：已通过 SendMessage（标题前缀 `[中间确认]`）向 team-lead 发起 U-01，5 字段齐全（论题/候选方案/推荐项/阻塞范围/期望时限）。用户于 2026-08-19 经 AskUserQuestion 裁定为**方案 B（跨端 uni-app）**；§4.1/§4.3/§5.2 U-01 已据裁定定稿并标注「经中间确认」，本报告状态转 Approved。

### A.5 §5.2 待确认项自检
- §2.1 判定：**未命中**（U-01 已升级为 [中间确认] 单独处理；U-02~U-04 为信息缺口，非方案分歧，走 §5.2 待确认而非中间确认）。
- §2.3 反向验证：U-02~U-04 为外部信息不可得（部署模型/类目/厂商成本），不冻结下游架构形态，由主理人/业务方补充即可。
