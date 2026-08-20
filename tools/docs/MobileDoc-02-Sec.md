# MobileDoc-02-Sec：移动端安全（Token 存储 / ApiClient / 双端差异 / 供应链）

> 更新人：3yearsZ
> 更新日：2026-08-20
> 版本：1.0.1（版本基线对齐 1.0.1；含 MVP scope 锚定：邮箱+密码登录、TOTP 2FA 可选、Android EncryptedSharedPreferences、小程序沙箱）
> Diátaxis：R（Reference · 规范参考 · 移动端运行时安全唯一权威 L2）
> 适用读者：移动端 uni-app x 贡献者、双端（Android APK + 微信小程序）reviewer、安全审计人员、APK 发布与小程序提审操作员
> 变更触发：ApiClient 签名变更 / storage.ts 加密策略修改 / SSL Pinning 证书更新 / 新增直连后端路径 / 条件编译边界变动 / 微信小程序权限声明 manifest.json 变动
>
> **SSOT（唯一权威）声明**：本文档是 CS-Mobile **移动端 L2 安全可执行红线**的唯一权威输入。所有约束 MUST 在 uni-app x 页面、ApiClient、storage、条件编译分支中落地。**通用安全红线（禁硬编码密钥、SQL 参数化、日志禁记 PII、RBAC enforce、全链路 HTTPS、冻结契约 /api/v1 不变量）以 [RootDoc-EngConv.md](../../../docs/RootDoc-EngConv.md) 和 [BackDoc-02-Sec.md](../../../CS-Web-Backend/tools/docs/BackDoc-02-Sec.md) 为权威，本文件不重述**。深层威胁模型（STRIDE 完整 14 项、OWASP Top10 映射、审计 5 维度）权威跳转 [arch/安全设计.md](arch/安全设计.md) G5。
>
> **关联索引**：移动端架构总览 → [MobileDoc-01-Arch.md](MobileDoc-01-Arch.md)；编码约定 → [MobileDoc-03-Conv.md](MobileDoc-03-Conv.md)；三端资源域命名门禁 → [RootDoc-ModuleMap.md](../../../docs/RootDoc-ModuleMap.md)；后端鉴权与限流权威 → [BackDoc-02-Sec.md](../../../CS-Web-Backend/tools/docs/BackDoc-02-Sec.md)

---

## 0. 文档速览：约束密度总表

| 章节 | 主题 | MUST 条数 | MUST NOT 条数 | SHOULD 条数 | MAY 条数 | 关键代码入口 |
|------|------|-----------|--------------|------------|----------|-------------|
| §1 | 安全基线 + STRIDE 威胁缓解 | 9 | 8 | 4 | 2 | `shared/utils/storage.ts`、`shared/api/client.ts` |
| §2 | 身份与会话管理（IAM） | 8 | 7 | 3 | 2 | `shared/api/client.ts` RefreshMutex、`pages/login` |
| §3 | 传输安全与 SSL Pinning | 6 | 5 | 3 | 2 | Android Network Security Config、`manifest.json` |
| §4 | 双端存储安全（Android/小程序） | 7 | 6 | 3 | 1 | `shared/utils/storage.ts` 条件编译分支 |
| §5 | 应用级安全 + 微信/AppSecret + 审计供应链 | 7 | 6 | 4 | 2 | `manifest.json`、小程序权限声明、CI 依赖扫描 |
| §6 | — | **37（合计）** | **32（合计）** | **17（合计）** | **9（合计）** | — |

---

## 1. 安全基线与 STRIDE 威胁缓解

### 1.1 概述（一句话定位）

FztbuCS 移动端 MVP 面向已登录用户与游客提供校园协作工具能力。端侧不持有业务密钥、不落地本地业务数据库（O4 铁律）、所有网络请求 MUST 经 `ApiClient`（Bearer 注入 + 401 静默刷新 + snake_case→camelCase 翻译 + 统一 ClientError），敏感凭证与 token 禁止明文落地、禁止写入日志/埋点/错误上报，禁止 URL 传参。本节同时给出 STRIDE 威胁 6 类在移动端的落地缓解对照。

### 1.2 基线红线与 STRIDE 映射清单

| 基线条目（N 编号） | 内容 | 对应 STRIDE 威胁对照 | arch G5 编号 |
|---|---|---|---|
| **N1：Token 只存安全存储** | 禁止明文存本地、禁止写入日志/埋点/错误上报 | S（Spoofing 仿冒）→ 短时效 + 撤销 + 加密存储 | T-S1、T-I2 |
| **N2：网络只走 ApiClient** | 统一 Bearer 注入 + 401 静默刷新；禁止页面直连后端、禁止 `uni.request` 绕过 | S + T（Tampering 篡改）→ 统一中间层 enforce | T-T1、BD-01 |
| **N3：全链路 HTTPS + SSL Pinning** | 禁止 HTTP 明文；Android 用 Network Security Config 固定公钥；小程序由微信容器强制 HTTPS | T（篡改 + 降级）+ E（信息泄露）| T-T1、SSL Pinning G5 §3 |
| **N4：敏感凭证不入客户端** | 微信 AppSecret、push_secret、OAuth secret 仅存后端 env | S（冒用）→ 服务端 code2session 校验 | T-S2 |
| **N5：无硬编码密钥 / 传参禁忌** | 禁止 URL query 携带 token / 密码 / 手机号 / 邮箱 / openid / AppSecret；敏感参数走请求体 | I（信息泄露）+ E（越权枚举） | G5 §3 传输红线 |
| **N6：日志/埋点脱敏** | 禁止记录 token、密码、手机号、邮箱；对齐通用 LOG-01/N3 | I + 审计合规 | G5 §7.2 5 维审计 |

| STRIDE 类 | 移动端主要威胁 | 落地缓解 | G5 arch 编号 |
|---|---|---|---|
| S 仿冒 | token 仿冒/猜测 | access 15min 短时效 + refresh 7d 轮换复用检测 + 会话可撤销 + 设备绑定上报 | T-S1 |
| S 仿冒 | 微信登录 AppSecret/code2session 冒用 | AppSecret 仅存后端；code2session 服务端校验；登录态与邮箱密码体系解耦 | T-S2 |
| S 仿冒 | 登录暴力/撞库/凭证填充 | 后端 AuthRateLimit 5/60s/IP + 失败锁定 + 可选 TOTP 2FA（生产管理员强制）| T-S3 |
| T 篡改 | 中间人篡改数据 | TLS 1.2+ 全链路 + SSL Pinning（Android）+ 反代 WAF 请求清洗 | T-T1 |
| R 否认 | 用户否认操作（如报名、入社申请） | 后端审计日志 `admin_actions` + `login_history`；前端仅转发，不自造审计记录 | R-1 |
| I 信息泄露 | 本地存储泄露、root/越狱设备读取 | Android EncryptedSharedPreferences（Keystore AES-256-GCM 不可导出）；小程序沙箱 + 内存短 access 不落盘 | T-I2 |
| I 信息泄露 | 日志/埋点泄露 PII | N6 禁止 token/密码/手机/邮箱；统一异常仅消费 `ClientError`（无堆栈/SQL/内部路径）| LOG-01、G5 §7.2 |
| D/D 拒绝服务 | 限流/资源耗尽 | 后端 Redis 限流 + 认证 5/60s 严格限流；前端重试 MUST 带指数退避 | T-D1 |
| E 越权 | 水平/垂直越权（IDOR） | 后端 `require_permission` + 资源归属校验；前端仅做状态隐藏，**不替代后端 enforce** | T-E1 / T-E2 |

### 1.3 约束（RFC2119 分层）

**MUST（铁律红线，违反即安全漏洞）：**
1. **N1 MUST**：access/refresh token **MUST** 仅通过 `storage.ts` 的安全路径读写（Android → EncryptedSharedPreferences；小程序 → wx.setStorageSync 沙箱）；**MUST NOT** 明文写入 `uni.setStorageSync`、页面变量持久化、本地文件。
2. **N2 MUST**：所有业务 HTTP 请求 **MUST** 经 `shared/api/client.ts` 的 `ApiClient`；**MUST NOT** 页面/组件直接调用 `uni.request`、`fetch`、`wx.request`，**MUST NOT** 硬编码后端 `https://backend` 地址。
3. **N3 MUST**：生产请求 **MUST** 全链路 HTTPS；**MUST NOT** 接受 HTTP 明文；**MUST NOT** 接受 TLS 1.0/1.1；**MUST** 使用 `TLSv1.2 TLSv1.3` 白名单套件。
4. **N4 MUST**：微信 `AppSecret`、`GITHUB_CLIENT_SECRET`、推送服务密钥、任意 OAuth secret **MUST** 仅存后端 `.env`；**MUST NOT** 出现在 `manifest.json`、代码常量、CI 日志、小程序代码包。
5. **N5 MUST**：token / 密码 / 手机号 / 邮箱 / openid / unionid / AppSecret **MUST** 走 POST JSON body 传递；**MUST NOT** 出现在 URL query string、referer 头、浏览器历史、埋点 URL 维度。
6. **N6 MUST**：`console.log`、`uni.showToast`、全局错误上报 uni.onError **MUST** 被统一包装并脱敏；**MUST NOT** 在生产输出 token/密码/手机/邮箱/TOTP 验证码。
7. SSL Pinning（Android）**MUST** 通过 Network Security Config 锁定反代证书公钥哈希；**MUST NOT** 接受用户私装 CA 注入的中间人证书。
8. 微信小程序生产版 **MUST** 关闭「开发者工具→不校验合法域名/tls 版本/证书」开关；**MUST** 仅配置 ICP 备案域名于 request/uploadFile/downloadFile/socket 合法域列表。
9. 业务本地数据库（SQLite / uni.storage 业务表）**MUST NOT** 在 MVP 引入（O4 铁律）；**MUST** 所有持久化业务数据走 `/api/v1` 后端接口，端侧仅内存缓存。

**MUST NOT（禁止事项）：**
1. **MUST NOT** 把 `SECRET_KEY`、`TOTP_ENCRYPTION_KEY`、后端 JWT 签名密钥以任何形式放入移动端代码/APK/小程序包；所有高敏密钥权威在后端 `.env`。
2. **MUST NOT** 允许在开发版/预览版外直接信任任何证书；调试期「关闭证书校验」开关 **MUST NOT** 进入正式发布包。
3. **MUST NOT** 允许 `ApiClient` 外任何路径自写 `setStorageSync('access_token', …)` 或 `getStorageSync('access_token')`；token 读写 **MUST** 唯一收口于 `storage.ts`。
4. **MUST NOT** 把用户手机号、邮箱、openid 作为 URL 路径片段 / query 传递；**MUST** 用后端 token 解析身份，客户端不传递用户标识明文。
5. **MUST NOT** 让页面层出现 `#ifdef MP-WEIXIN`/`#ifdef APP-PLUS` 业务逻辑散落；端差异 **MUST** 统一收敛于 `shared/` 或 `platform/` 并封装成无差异函数签名。
6. **MUST NOT** 在小程序 `manifest.json` 声明非必需权限（位置、录音、相册、通讯录、摄像头）；权限声明 **MUST** 最小化审核。
7. **MUST NOT** 把 `refresh_token` 放入非 HttpOnly 的存储位置（端侧 HttpOnly 不适用），因此 refresh **MUST** 配合短 access + 复用检测 + 后端撤销形成联合防线。
8. **MUST NOT** 在 CI 日志中打印 `manifest.json` 的 `appid`、`AppSecret`、APK 签名指纹密钥；所有 secret **MUST** 经 CI secrets manager 并 mask 输出。

**SHOULD（建议事项，偏离需 CR 说明理由）：**
1. **SHOULD** Android 发布正式包叠加 R8/ProGuard 代码混淆 + 资源混淆，降低逆向分析 token 读写路径；小程序版由微信容器沙箱兜底。
2. **SHOULD** 对连续 5 次 401 刷新失败叠加账号异常告警提示「检测到会话异常，请重新登录」，与后端 refresh 洪水检测联动。
3. **SHOULD** 小程序包体 **SHOULD** 通过「微信代码质量评分」≥ 90 分再提审；避免出现 `eval()`、`new Function()` 动态执行等高风险语法。
4. **SHOULD** 设备绑定上报 **SHOULD** 在登录时附带设备指纹（Android 实例 ID / 小程序 openid 绑定），便于会话列表区分「我的设备」与「陌生设备」，提升用户撤销能力。

**MAY（可选配置）：**
1. 调试联调期 **MAY** 临时开启「不校验合法域名/tls 版本」开关，但 MUST 通过条件编译（`process.env.NODE_ENV !== 'production'` + 手动开关）隔离，提审前 MUST 还原关闭。
2. **MAY** 对 root/越狱设备增加温和风险提示（「您的设备已 root/越狱，请注意账号安全」），不强制阻断；协会友好场景保留可用性，安全由短时效 + 可撤销兜底。

### 1.4 自检 CheckList

- [ ] N1–N6 六条基线红线：`shared/` grep 确认 0 违规；无明文 setStorage、无 uni.request 直连、无 URL query 带 token/密码
- [ ] STRIDE 映射表：9 类威胁均有落地缓解措施 + 对应后端 enforce 闭环验证
- [ ] Android Network Security Config 包含 Pinning 哈希；调试用户私装 CA 被拒绝
- [ ] 小程序合法域名列表只含 ICP 备案域；`manifest.json` 权限声明最小化，无位置/通讯录/摄像头等非必需项
- [ ] 生产包关闭「不校验合法域名/tls 版本/证书」开关；提审包已验证 HTTPS 正常

---

## 2. 身份与会话管理（IAM）

### 2.1 概述（一句话定位）

MVP 认证方式：**邮箱 + 密码** `/auth/login-email` + 可选 TOTP 2FA `/auth/2fa/verify` + 验证码辅助注册；微信登录为完整版预留。会话使用 Bearer JWT 双 token（access 15min / refresh 7d）；401 由 `ApiClient` RefreshMutex 全局单飞静默刷新；失败清 token 强制重登；会话互踢、多设备管理、自动登出复用后端 `/auth/sessions` 接口。

### 2.2 接口与配置清单

| 符号 / 路径 | 默认值 / 签名 | 用途 |
|---|---|---|
| `Authorization: Bearer <access>` | 所有已登录 ApiClient 请求 | Header 注入；**禁止 URL 传参** |
| `POST /auth/login-email` | 邮箱 + 密码 | MVP 主登录入口；返回双 token + 当前用户信息 |
| `POST /auth/2fa/verify` | twoFactorId + code（或 backup_code） | 启用 2FA 用户的二次验证；成功才写双 token |
| `POST /auth/refresh` | `Authorization: Bearer <refresh>` | 轮换双 token；复用检测：旧 refresh 立即失效 |
| `RefreshMutex`（全局单飞） | ApiClient 401 分支 | 并发多个 401 只触发一次 refresh，其余排队等待重试 |
| `storage.setAccessToken / setRefreshToken` | `shared/utils/storage.ts` 条件编译封装 | 唯一收口；禁止页面直接读写 |
| `GET /auth/me` | 前台恢复 / 启动时调用 | 鉴权会话探测；失败强制清 token 重登 |
| `GET /auth/sessions` | 设备列表 + `current=true` | 当前设备防误删；支持 `/auth/sessions/{token_id}` 与 `/all` 远程登出 |
| `POST /auth/logout` | 登出 | 清本地 + 后端撤销 refresh token |

### 2.3 约束（RFC2119 分层）

**MUST（铁律红线）：**
1. 所有认证接口（登录/refresh/2FA/登出）**MUST** 经过 `ApiClient` 统一链路；**MUST NOT** 页面单独发起 `uni.request` 到后端认证端点。
2. 401 静默刷新 **MUST** 由 RefreshMutex 全局单飞；**MUST NOT** 并发请求各自独立 `/auth/refresh`，导致 refresh 复用检测命中、用户被误登出。
3. refresh 轮换 **MUST** 每次都返回一对全新双 token（refresh 轮换 + 复用检测）；**MUST NOT** 允许旧 refresh 超过 1 次使用窗口。
4. `access_token` **MUST** 只内存短占（API 调用前取出、调用后丢弃引用），Android 写入 EncryptedSharedPreferences 仅 refresh；**MUST NOT** access 长期明文落盘。
5. 前台恢复（应用从后台返回前台）**MUST** 通过 `GET /auth/me` 探测会话有效性；失败 **MUST** 立即清本地 token 并强制跳转登录。
6. 远程登出（`DELETE /auth/sessions/{id}` / `/all`）成功后 **MUST** 更新本地设备列表；若被踢的是「当前设备」**MUST** 清 token 重登。
7. 密码重置成功后 **MUST** 撤销该用户所有 refresh token；用户 MUST 重新登录所有设备。
8. 验证码辅助注册（邮箱验证码）**MUST** 由后端限流（5/60s/IP+邮箱）、一次性、有效期 ≤ 10 分钟；**MUST NOT** 前端校验后跳过后端二次校验。

**MUST NOT（禁止事项）：**
1. **MUST NOT** 在页面变量、computed、pinia store 中以明文字符串保留 access/refresh；UI 层对 token **MUST** 零可见，只通过 `storage.ts` + `ApiClient` 协作。
2. **MUST NOT** 允许记住密码功能；记住的 MUST 只是最近使用邮箱（可保留于本地配置，非敏感），密码 **MUST NOT** 落本地。
3. **MUST NOT** 让 refresh token 生命周期 > 30 天；当前 7 天 **MUST NOT** 被放宽超过 30 天。
4. **MUST NOT** 把登录接口返回的 `password_hash`、TOTP secret、`roles` 数组可编辑副本暴露给客户端；客户端只能消费 SafeUser DTO（由后端 enforce 字段白名单）。
5. **MUST NOT** 允许 2FA backup_code 一次性 token 复用；成功登录后 **MUST** 把该 backup_code 标记为已使用，并在 UI 提示更换。
6. **MUST NOT** 前端存储任意「用户角色」的可编辑副本；角色信息 **MUST** 每次从 `/auth/me` 后端权威读取，UI 只做显示与按钮显隐。
7. **MUST NOT** 客户端实现「失败 5 次锁定账户」；该逻辑 MUST 由后端 AuthRateLimit + attempted_email 执行，客户端只能展示状态。

**SHOULD（建议事项）：**
1. **SHOULD** 登录页面同时展示「多设备管理入口路径指引」：登录成功后可在设置→安全中心查看会话列表、远程登出；提升用户安全感知。
2. **SHOULD** TOTP 2FA 用户，登录时仅允许连续 10 次错误验证码，之后 MUST 提示「2FA 尝试过多，请 30 分钟后再试」（后端 AuthRateLimit 兜底）。
3. **SHOULD** 静默刷新 3 次失败后，UI **SHOULD** 叠加「安全提醒：您的会话可能在其他设备登录，是否立即修改密码？」引导。

**MAY（可选配置）：**
1. **MAY** 为小程序提供「微信一键登录」（完整版），但 MUST 与邮箱密码体系解耦（不创建管理员、不授予额外角色），默认 member 角色；该功能 MUST 走服务端 code2session 校验（§4）。
2. MVP 内测期 **MAY** 临时把 `ACCESS_TOKEN_EXPIRE_MINUTES` 放宽至 60 分钟便于联调；但 MUST 生产回收至 ≤ 15 分钟。

### 2.4 自检 CheckList

- [ ] RefreshMutex 并发测试：并发 10 个 401 请求只触发 1 次 `/auth/refresh`
- [ ] access 只内存短占；grep 确认无 setStorage('access', 明文) 片段
- [ ] 前台恢复 `/auth/me` 失败后：清 token + 跳转登录，无残留受保护页面可见
- [ ] 远程登出当前设备后立即清 token；其他设备登出不影响当前设备登录态
- [ ] SafeUser DTO：不含 password_hash / TOTP seed / 邮箱密码登录原始字段；仅显示 user_id/email/name/avatar/roles 白名单字段

---

## 3. 传输安全与 SSL Pinning

### 3.1 概述（一句话定位）

端侧与后端 `/api/v1` 冻结契约之间 **MUST** 全链路 TLS 1.2+，Android 叠加 Network Security Config 固定反代公钥（SSL Pinning）；可信代理头 TRUST_PROXY 透传真实 IP 供后端限流/审计；防重放由 Bearer 短时效 + refresh 轮换 + 微信 code 一次性覆盖，**不额外引入 HMAC 签名层**以免破坏契约冻结。

### 3.2 接口与配置清单

| 项目 | 默认值 / 签名 | 说明 |
|---|---|---|
| TLS 版本白名单 | `TLSv1.2`、`TLSv1.3` | 禁止 SSLv3/TLS 1.0/1.1 |
| Android SSL Pinning | Network Security Config `<pin-set>` 固定 `sha256/<公钥指纹>` + `<pin-set expiration="YYYY-MM-DD">` | 到期前 MUST 提前 2 周更新指纹；过期则 Pinning 自动失效（不锁死用户） |
| 微信小程序 HTTPS 强制 | 微信容器层强制；合法域名白名单 in `manifest.json` | 仅 ICP 备案域名；开发期开关上线前 MUST 关 |
| `TRUST_PROXY=true` | compose 透传 `X-Forwarded-For` 给后端 | 后端据此限流/审计真实客户端 IP |
| 防重放（无 HMAC） | JWT 短时效（access 15min）+ refresh 轮换复用检测 + 微信 code 一次性 | 契约冻结约束：不新增 HMAC 层，避免三端签名算法漂移 |
| `ApiClient.timeout` | 15s（默认）；SSE 对话 MAY 放宽至 60s | 超时后 MUST 抛 ClientError（retryable=true），指数退避重试 |

### 3.3 约束（RFC2119 分层）

**MUST（铁律红线）：**
1. 生产 **MUST** 全链路 HTTPS；**MUST NOT** 接受明文 HTTP；**MUST** 最小化 TLS 1.2；1.3 优先。
2. Android 正式包 **MUST** 启用 Network Security Config SSL Pinning，锁定反代公钥 sha256 指纹；**MUST NOT** 使用过期 pin-set（过期= Pinning 自动关闭）。
3. Pin-set **MUST** 设置 expiration 日期；到期前 2 周 **MUST** 更新指纹并发布新版 APK；双重 Pin（主证书 + 备证书）**MUST** 至少准备 2 条 pin 避免单证书过期锁死用户。
4. 小程序合法域名白名单 **MUST** 仅包含 ICP 备案的 FztbuCS 反代域名；**MUST NOT** 包含第三方 CDN/测试 IP/任意域名 wildcard。
5. 重放防护 **MUST** 依赖「短 access + refresh 轮换 + 微信 code 一次性」三层组合；**MUST NOT** 由客户端自实现 HMAC 请求签名层（避免与 BFF/前端/后端契约冻结冲突）。
6. `ApiClient` 网络错误（超时、DNS、TLS）**MUST** 统一为 `retryable=true` 的 `ClientError`，UI **MUST** 展示指数退避（1s、2s、4s、8s）重试按钮；**MUST NOT** 100ms 狂刷重试风暴。

**MUST NOT（禁止事项）：**
1. **MUST NOT** 允许信任任何私装 CA（Android 7+ 默认行为），除非 `debuggable=true` 的 debug 包；**MUST NOT** 发布版 `debuggable=true`。
2. **MUST NOT** 把微信小程序的 socket / uploadFile / downloadFile 合法域名指向未备案的 IP 或第三方地址；所有上传下载 MUST 经 FztbuCS 反代统一白名单。
3. **MUST NOT** 在 CI 构建过程中明文打印 pin-set 指纹；配置文件 MUST 从 secrets 注入。
4. **MUST NOT** 前端为了「降低 TLS 握手开销」而缓存 session ticket > 24h；安全 > 性能。
5. **MUST NOT** 小程序版允许打开调试模式、vConsole 输出；正式版 MUST 关闭。

**SHOULD（建议事项）：**
1. **SHOULD** Android 发布版叠加 Certificate Transparency（CT 合规验证）策略；拦截无有效 SCT 的证书链。
2. **SHOULD** 小程序上线前用「微信安全扫描」+ 自有 CSP evaluator 跑一遍，定位弱 cipher、HSTS 缺失、CSP 等问题。
3. **SHOULD** 反代 WAF 层叠加南北向 20 QPS 限流（与后端限流分层），与 TRUST_PROXY 头联动正确解析真实 IP。

**MAY（可选配置）：**
1. **MAY** 对 Android 内测包临时关闭 Pinning（快速切换测试环境），但 MUST 通过 `debuggable=true` 条件编译隔离，正式版 MUST 自动开启。
2. **MAY** 引入 OCSP stapling（OCSP 装订）由反代 Nginx/Caddy 层统一启用，减少客户端 OCSP 校验网络开销。

### 3.4 自检 CheckList

- [ ] 生产 curl：TLS 1.2/1.3 协商成功；SSL Labs Test ≥ A
- [ ] Android Pin-set：至少 2 条 pin（主 + 备）+ expiration 日期合理；到期前 2 周纳入发布 checklist
- [ ] 小程序合法域名清单 ICP 均合规；无 wildcard、无第三方 CDN
- [ ] ApiClient 重试：1s → 2s → 4s → 8s 指数退避 + 最大 3 次
- [ ] debug 包 vs 发布包：差异检查（Pinning 开关、证书校验）已在提审清单中明确

---

## 4. 双端存储安全（Android APK + 微信小程序）

### 4.1 概述（一句话定位）

MVP 遵循 O4 铁律「不落本地业务数据库」；仅持久化 token（refresh→加密存储、access→内存短占）、非敏感 UI 配置（最近使用邮箱、主题、语言偏好）。本节明确双端差异化的落地存储方案与禁止事项。

### 4.2 数据与方案映射清单

| 数据类别 | 方案（Android / APP-PLUS） | 方案（MP-WEIXIN 小程序） |
|---|---|---|
| access token | 内存短占 + EncryptedSharedPreferences 备份（可选）；主流程直接从 storage 取出用后清空引用 | 内存短占；`wx.setStorageSync('fztbu_access', 加密 token 串)`；读取后尽快释放引用 |
| refresh token | AndroidX EncryptedSharedPreferences（Keystore AES-256-GCM，KeyStore 密钥不可导出） | `wx.setStorageSync('fztbu_refresh', 加密 token 串)`；由微信沙箱隔离 + storage 自动加密兜底 |
| 最近使用邮箱 / 主题 / 语言偏好 | SharedPreferences 普通（非敏感）明文 | `wx.setStorageSync` 普通存储 |
| 密码 / TOTP 种子 | ❌ **禁止存客户端**；仅在后端 bcrypt / AES 加密 | ❌ **禁止存客户端** |
| DB 密码 / SECRET_KEY / TOTP_ENCRYPTION_KEY | ❌ **禁止存客户端**；仅在后端 `.env` | ❌ **禁止存客户端** |
| 本地业务库（SQLite / uni.storage 业务表） | ❌ **O4 铁律：禁止引入**；所有业务数据 MUST 走 API | ❌ **O4 铁律：禁止引入** |
| 2FA backup_code（展示给用户下载） | UI 展示 + 用户自行下载保存 PDF/截图；**不落地端侧** | UI 展示 + 用户截图保存；**不落地端侧** |

### 4.3 约束（RFC2119 分层）

**MUST（铁律红线）：**
1. Android 端 refresh token **MUST** 使用 EncryptedSharedPreferences（MasterKey AES256_GCM 不可导出）；**MUST NOT** 普通 SharedPreferences 明文存储。
2. 小程序端 access/refresh **MUST** 仅存储于 `wx.setStorageSync` 沙箱隔离路径；**MUST NOT** 使用 `wx.setStorage`（异步 + 回调嵌套易造成竞态）或 `FileSystemManager` 自写文件。
3. O4 铁律 **MUST**：MVP 端侧 **MUST NOT** 落地业务数据库（SQLite、realm、indexedDB、uni.storage 业务表）；所有业务数据 **MUST** 通过 `/api/v1` 实时获取 + 内存短缓存。
4. 所有 `storage.ts` 读写 **MUST** 封装为一致签名函数（`get/set/clearAccessToken`、`get/set/clearRefreshToken`、`get/setRecentEmail`）；**MUST NOT** 业务代码中出现裸 `uni.setStorageSync` / `wx.setStorageSync` 带敏感 key。
5. 登出时 **MUST** 清所有 token；清完 MUST 验证 `getAccessToken() === null && getRefreshToken() === null`。
6. 账号切换/卸载应用/清空缓存后 **MUST** 所有持久化 token 被清空；**MUST NOT** 留残留副本。
7. 敏感密钥（LLM 用户级 Key 等，如有）**MUST** 与 refresh 同级加密存储；**MUST NOT** 普通 SharedPreferences/`wx.setStorageSync` 明文。

**MUST NOT（禁止事项）：**
1. **MUST NOT** 把 refresh token 存储到外部 SD 卡、全局文件、备份快照；Android EncryptedSharedPreferences 默认在应用私有目录内。
2. **MUST NOT** 开启 `android:allowBackup=true` 导致 ADB 备份明文导出 token；**MUST** `AndroidManifest.xml` 显式 `allowBackup=false`。
3. **MUST NOT** 小程序开启「数据同步到云端」或「迁移数据到新手机」的用户隐私开关，默认 MUST 关闭，避免 token 随微信云同步流出。
4. **MUST NOT** 在 UI 层以 any 方式可展示 `access/refresh` 明文字符串；安全中心只展示「已登录、设备名、登录时间」，不能展示 token 片段。
5. **MUST NOT** 端侧保留旧版本 token 字段名（如 `token_str`、`jwt_token`）；统一 MUST 收敛为 `fztbu_access` / `fztbu_refresh` 一对 key，提审前清理遗留字段。
6. **MUST NOT** 以明文 JSON 序列化整个 SafeUser 对象到 storage；只允许存最近邮箱、主题、语言等非敏感配置。

**SHOULD（建议事项）：**
1. **SHOULD** Android 叠加 `FLAG_SECURE` window 参数，禁止系统截屏/录屏捕获登录/2FA 验证码输入界面。
2. **SHOULD** 对连续 3 次 storage 解密失败（可能篡改或设备降级）触发告警并清 token，避免持久化损坏导致的无限循环。
3. **SHOULD** token 存储 key 名称不含 "token"/"password" 等显式敏感词，使用模糊命名（`fztbu_access` / `fztbu_refresh`）可降低自动化脚本命中率。

**MAY（可选配置）：**
1. 完整版 **MAY** 引入端侧生物识别解锁（Android BiometricPrompt / 小程序面容指纹），解锁成功后再读出 refresh；但 **MUST** 生物失败可回退为重新登录，不能让生物失败锁死用户。

### 4.4 自检 CheckList

- [ ] Android `allowBackup=false`；EncryptedSharedPreferences 仅 refresh；access 内存短占（grep 0 明文落盘）
- [ ] 小程序 storage key 统一 `fztbu_access` / `fztbu_refresh`；无遗留 `token_str` 字段
- [ ] O4 铁律：grep 确认端侧 0 次引入 SQLite / uni.storage 业务表 / indexedDB 业务表
- [ ] 登出后 `getAccessToken` / `getRefreshToken` 均为 null；残留字段 0 命中
- [ ] 登录/2FA 输入界面：`FLAG_SECURE` 防截屏生效（Android）；小程序由微信容器截屏限制兜底

---

## 5. 应用级安全 + 微信/AppSecret + 审计供应链

### 5.1 概述（一句话定位）

本节覆盖：Android APK 加固/Root 检测/反调试/防重打包；小程序权限最小化与提审合规；微信开放平台 AppSecret 仅存后端（code2session 校验）；关键事件埋点 → 后端审计；统一异常 `ClientError` 不泄露堆栈；供应链 CI 扫描与 uni-app SDK 版本锁定。

### 5.2 控制点与职责清单

| 项 | 控制点 | 责任层 | 权威文档 |
|---|---|---|---|
| APK 加固 | R8/ProGuard 混淆 + 资源混淆；可选第三方加固（腾云盾/360，按成本）；APK 签名校验防重打包 | 发布工程 | 本节 5.3 |
| Root 检测 | 检测 root 设备并温和风险提示；协会友好不强制阻断；安全由短 access + 可撤销兜底 | 端侧条件编译 | arch G5 §2.2 设备信任 |
| 反调试 / 防抓包 | 生产版可选开启反调试；日志禁记 PII 已覆盖抓包泄露面 | 端侧条件编译 | Backend Sec §5 §1 配合 |
| 小程序合法域名/权限 | 仅 HTTPS + ICP 备案；`manifest.json` 权限声明最小化审核 | 小程序 manifest | 本节 5.3 |
| 推送安全（完整版） | push_token 视为设备级凭证：仅 HTTPS 上报、服务端校验、失效置 invalid；订阅消息一次性授权记录 remain_count/expire_at | 后端 + 端侧配合 | 后端 Sec（待完整版本） |
| 关键事件埋点 → 审计 | 登录 / 登出 / 远程登出 / 报名 / 入社申请 → 后端审计；管理员审计不丢（1.0.0 门槛 #2） | 端侧转发 → 后端落库 | arch G5 §7.2 5 维审计 |
| 统一异常消费 | 客户端只消费归一化 `ClientError`（code/message/retryable/source）；禁止暴露堆栈/SQL/内部路径 | 端侧 ApiClient 翻译 | Backend Sec §2 统一响应 |
| 供应链安全 | CI 依赖/镜像漏洞扫描（锁文件 + trivy/grype），中危以上阻断；uni-app SDK / 三方库版本锁定 | CI 门禁 | RootEngConv §4 安全 |

### 5.3 约束（RFC2119 分层）

**MUST（铁律红线）：**
1. APK 签名密钥 **MUST** 离线存储（加密磁盘/硬件密钥）；**MUST NOT** 进 Git/CI/个人电脑未加密目录；签名证书指纹 MUST 与应用商店登记一致，防重打包。
2. 微信 `AppSecret` **MUST** 仅存后端 `.env`（或 Vault）；**MUST NOT** 出现在小程序代码、`manifest.json`、CI 日志、提审包。
3. MVP 小程序版 **MUST** 使用邮箱+密码登录，**不做 openid 绑定**；完整版 code2session **MUST** 走**服务端校验** + openid 绑定审计，客户端 **MUST NOT** 持有 code2session 中间凭证。
4. 关键事件（登录/登出/远程登出/报名/入社申请/管理员操作）**MUST** 经由 ApiClient 转发后端，后端 MUST 落入 `admin_actions` 审计；**MUST NOT** 端侧自写「事件报告」JSON 本地缓存延迟上传。
5. 客户端统一异常 **MUST** 只消费 `ClientError`（code/message/retryable/source）四个字段；**MUST NOT** 向用户展示堆栈、内部路径、SQL 错误、环境变量值、内部 IP。
6. uni-app x SDK / HBuilderX CLI / 所有第三方 npm 依赖 **MUST** 版本锁定（`pnpm-lock.yaml`、`package.json` 精确版本号）；**MUST NOT** 用 `^`/`~` 浮动升级。
7. CI **MUST** 执行依赖漏洞扫描（trivy 镜像 / grype sbom / `pnpm audit` 三选二），中危以上 MUST 阻断合并。

**MUST NOT（禁止事项）：**
1. **MUST NOT** 在小程序 `app.json` / `manifest.json` 声明 `scope.userLocation`、`scope.record`、`scope.camera`、`scope.addressBook` 等非必须权限；提审时 MUST 说明用途，无用途 MUST 删除。
2. **MUST NOT** 允许 Android 发布版 `debuggable=true` / `android:testOnly=true`；grep + aapt dump 双重检查。
3. **MUST NOT** 第三方加固（腾云盾/360 等）后直接上生产；加固后 MUST 全量 E2E 回归（登录、报名、考试、社区发帖等核心路径）+ 性能回归。
4. **MUST NOT** 把 `push_token` / `unionid` / 通讯录 / 位置等用户隐私明文写入 `wx.setStorageSync` 或上传到除后端以外的任何第三方服务。
5. **MUST NOT** 端侧自实现 SQL 注入防护（参数化）、XSS 过滤；这些 MUST 由后端 enforce（SQLAlchemy + DOMPurify 后端过滤），端侧只做 UX 级提示。
6. **MUST NOT** 在小程序包内引入 `eval`、`new Function`、`setTimeout('string code')`；会触发微信代码安全审计高风险提示。

**SHOULD（建议事项）：**
1. **SHOULD** 小程序提审前「微信安全扫描」+ 自审 checklist（权限、合法域名、敏感 API 调用、隐私协议文本）全部通过；提审说明 MUST 附 3 分钟功能演示视频。
2. **SHOULD** Android 发布版 **SHOULD** 附带 APK 哈希（sha256）到发布说明，便于用户侧校验；配合签名校验防重打包。
3. **SHOULD** 依赖升级流程：先在 UAT 跑 CI + 全量回归，确认无 breaking change 再合并；不要跨大版本跳跃升级 uni-app SDK。
4. **SHOULD** 统一异常界面 **SHOULD** 提供「复制错误码 + 反馈」入口，错误码 MUST 对应后端 `ErrorCode` 注册表，便于管理员快速定位。

**MAY（可选配置）：**
1. **MAY** 引入微信「订阅消息一次性授权」功能（完整版）：用户主动订阅 → 后端记录 `remain_count`/`expire_at` → 到期自动失效；避免推送骚扰。
2. 小型内测版 **MAY** 临时关闭 trivy/grype 镜像扫描以加速构建，但 **MUST** 在生产发布流水线 MUST 恢复。

### 5.4 自检 CheckList

- [ ] APK 发布：签名校验通过（aapt dump）、debuggable=false、testOnly=false、R8/ProGuard 混淆、allowBackup=false；6 项全绿
- [ ] 微信 AppSecret：grep 端侧代码 + `manifest.json` + CI log 0 命中
- [ ] 关键事件（登录/登出/远程登出/报名/入社申请）后端审计 100% 覆盖；管理员写操作无遗漏（1.0.0 门槛 #2）
- [ ] 统一异常：ClientError 只展示 4 字段；堆栈/SQL/内部路径 0 出现在 UI
- [ ] CI 供应链：pnpm audit（中危 0）+ grype/trivy 至少一种；依赖版本锁定，无 `^`/`~` 浮动

---

## 6. 变更门禁 + Pre-commit 必查清单（Reference 型文档强制尾章）

> 每次提交涉及 ApiClient、storage、SSL Pinning、权限声明、manifest、微信小程序配置、发布工程的任何变更前，提交人 MUST 逐项自查并在 PR 描述打钩；CR 审核人 MUST 核对并在未打钩时打回。

### §6.1 通用门禁（所有移动端安全变更适用）

- [ ] 变更是否影响 §1–§5 任一 MUST/MUST NOT 约束？若是本节约束文字 MUST 已同步更新
- [ ] ApiClient 签名与后端 `/api/v1` 冻结契约一致；`pnpm ts-check`（或 uni-app x 对应 tsc）0 errors
- [ ] 新增/修改配置项已同步：根 `.env.example` + 后端 `.env.example`（涉及 AppSecret/推送）+ `manifest.json`（双端）三处对齐
- [ ] 6 行元数据头：版本号、变更日期已同步更新
- [ ] `gen_doc_facts.py` 派生事实同步：`make gen-doc-facts`（版本一致性 / 模块契约对齐 / 测试存在）无漂移

### §6.2 基线红线与 STRIDE 门禁（§1 相关）

- [ ] N1–N6 六红线 grep 0 违规；无明文 setStorage、无 uni.request 直连、无 URL query 带敏感字段
- [ ] STRIDE 9 威胁映射全部有对应落地缓解 + 后端 enforce 串联
- [ ] 小程序权限声明最小化；无位置/通讯录/摄像头等非必需项
- [ ] 条件编译：`#ifdef` 端差异全部收敛到 `shared/` / `platform/`；业务页面 0 散落

### §6.3 IAM 门禁（§2 相关）

- [ ] RefreshMutex 并发 10 请求只触发一次 `/auth/refresh`；行为有反向测试
- [ ] access 内存短占 + refresh 加密存储；grep 0 明文 token 落盘
- [ ] 前台恢复 `/auth/me` 失败后清 token + 跳转登录；无残留受保护页面
- [ ] 远程登出当前设备后立即清 token；SafeUser DTO 字段白名单正确

### §6.4 传输与 Pinning 门禁（§3 相关）

- [ ] 生产 HTTPS + TLS 1.2/1.3；SSL Labs ≥ A；SSL Pinning pin-set ≥ 2 条 pin + expiration 合理
- [ ] 小程序合法域名 ICP 合规；无 wildcard/第三方 CDN 白名单
- [ ] 防重放三层（短 access + refresh 轮换 + 微信 code 一次性）正确；无额外 HMAC 层破坏契约冻结
- [ ] ApiClient 重试 1s→2s→4s→8s 指数退避；无重试风暴

### §6.5 存储门禁（§4 相关）

- [ ] O4 铁律：0 次引入端侧业务数据库；所有业务数据走 API
- [ ] Android EncryptedSharedPreferences refresh；`allowBackup=false`；`FLAG_SECURE` 对高敏输入页生效
- [ ] 小程序 storage key 统一 `fztbu_access` / `fztbu_refresh`；无遗留字段
- [ ] 登出后 token 清空验证；grep 0 残留 key

### §6.6 应用级 + 微信/审计/供应链门禁（§5 相关）

- [ ] APK 发布 6 检查（签名、debuggable、testOnly、混淆、allowBackup、加固后 E2E）全通过
- [ ] AppSecret 端侧 0 命中；完整版 code2session 必须服务端校验
- [ ] 关键事件审计 100% 覆盖；统一异常 UI 无堆栈泄露
- [ ] CI 依赖漏洞扫描：pnpm audit + trivy/grype 至少一种；无中危以上进入 main 分支

---

> ↩ **返回移动端架构总览**：[MobileDoc-01-Arch.md](MobileDoc-01-Arch.md) · **移动端编码约定**：[MobileDoc-03-Conv.md](MobileDoc-03-Conv.md) · **后端安全权威**：[BackDoc-02-Sec.md](../../../CS-Web-Backend/tools/docs/BackDoc-02-Sec.md) · **深层威胁模型 G5 唯一权威**：[arch/安全设计.md](arch/安全设计.md)
