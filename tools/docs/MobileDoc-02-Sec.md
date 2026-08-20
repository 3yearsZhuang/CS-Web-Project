# 移动端安全（MobileDoc-02-Sec）

> 最后更新：2026-08-20｜类型：reference
> 更新人：3yearsZ
> 受众：移动端贡献者 / reviewer / 安全
> Source of truth：本文件为 CS-Mobile **移动端安全专项权威（L2）**，只沉淀移动端强相关安全约束；服务端/通用安全红线（禁止硬编码密钥、参数化查询、日志禁记 PII、RBAC enforce、传输全 HTTPS）以根 [docs/RootDoc-EngConv.md](../../../docs/RootDoc-EngConv.md) 与后端 [BackDoc-02-Sec.md](../../../CS-Web-Backend/tools/docs/BackDoc-02-Sec.md) 为权威，本文件不重述。
> 关联：安全细节、威胁模型全表与自检见 [arch/安全设计.md](arch/安全设计.md)（G5 唯一权威，本文件为其 L2 落地索引）；架构见 [MobileDoc-01-Arch.md](MobileDoc-01-Arch.md)；后端安全深潜见 [CS-Web-Backend/tools/docs/BackDoc-02-Sec.md](../../../CS-Web-Backend/tools/docs/BackDoc-02-Sec.md)
> 变更触发：移动端新增存储/加密/网络能力、APK 加固策略、微信登录或推送接入时须同步更新
> Stale 信号：`shared/utils/storage.ts` 出现明文 token 落库、页面绕过 ApiClient 直连后端、Android 端出现明文 SharedPreferences

---

## 1. 安全基线（移动端红线条目）

1. **token 只存安全存储**：不得明文存本地、不得写入日志/埋点/错误上报。
2. **网络只走 ApiClient**：统一 Bearer 注入 + 401 静默刷新；禁止页面直连后端地址，禁止 `uni.request` 绕过。
3. **传输全 HTTPS + 移动端 SSL Pinning**：禁止 HTTP 明文；Android 用 Network Security Config 固定证书/公钥；小程序由微信容器强制 HTTPS。
4. **敏感凭证不入客户端**：微信 AppSecret 等**仅存后端 env**；客户端不持有任何微信/推送敏感凭证。
5. **无硬编码密钥 / 传参禁忌**：禁止 URL query 携带 token / 密码 / 手机号 / 邮箱 / openid / AppSecret；敏感参数走请求体。
6. **日志/埋点脱敏**：禁止记录 token、密码、手机号、邮箱（对齐 N3 / LOG-01）。

## 2. STRIDE 威胁模型要点

信任边界：公网（不可信）→ 反代层（半可信）→ cs-net 内网（可信）→ 数据层；移动客户端（Android root 风险 / 小程序沙箱）→ 公网 API。移动端主要威胁及缓解：

| 威胁 | 落地缓解 | 对照 |
|---|---|---|
| token 仿冒 / 猜测（Spoofing） | access 15min 短时效 + refresh 7d 轮换/复用检测 + 设备绑定上报 + 会话可撤销 | arch 安全设计 T-S1 |
| 微信 AppSecret / code2session 冒用 | AppSecret 仅存后端；code2session 服务端校验；登录态与邮箱密码解耦 | T-S2 |
| 登录暴力破解 / 撞库 | AuthRateLimit 5/60s/IP + 失败锁定 + 可选 TOTP 2FA（生产管理员强制） | T-S3 |
| 中间人篡改（Tampering） | TLS 1.2+ 全链路 + SSL Pinning + 反代 WAF 请求清洗 | T-T1 |
| 本地存储泄露 | Android EncryptedSharedPreferences / 小程序沙箱 + 内存短 access；不落本地业务库 | T-I2 |
| 水平/垂直越权（IDOR） | 后端 `require_permission` + 资源归属校验（owner=当前用户）；前端隐藏不替代后端 enforce | T-E1/T-E2 |

> 完整 STRIDE 清单（14 项）与敏感数据流图见 [arch/安全设计.md](arch/安全设计.md) §1.2。

## 3. 身份与访问管理（IAM）

- 认证方式（MVP）：**邮箱 + 密码**（`/auth/login-email`）+ 可选 **TOTP 2FA**（`/auth/2fa/*`）；验证码辅助注册；微信登录为完整版预留。
- 会话：Bearer JWT 双 token（access 15min / refresh 7d，refresh 以 sha256 存库）；`Authorization: Bearer`，**禁止 URL 携带**。
- 静默刷新：401 → RefreshMutex 全局单飞 → `/auth/refresh` 轮换 → 重试一次；失败清 token 重登（BD-01）。
- 互踢 + 多设备：复用 `/auth/sessions` 设备列表 / `DELETE /auth/sessions/{token_id}` / `/auth/sessions/all`；当前设备标 `current` 防误删。
- 自动登出：access 15min 过期 + 前台恢复 `/auth/me` 探测，未通过强制重登。

## 4. 传输安全

- 全链路 **TLS 1.2+**；禁 SSLv3 / TLS 1.0/1.1，密码套件白名单（`TLSv1.2 TLSv1.3`）。
- 移动端 **SSL Pinning / 证书校验**：Android 用 Network Security Config 锁定反代证书公钥（降低中间人/私有 CA 攻击面）；小程序由微信容器强制 HTTPS，无需自配。
- `TRUST_PROXY=true`：反代透传 `X-Forwarded-For`，后端据此限流/审计。
- 防重放：Bearer 短时效 + refresh 轮换/复用检测；微信 code 一次性；**不额外引入 HMAC 签名层**（契约冻结 + JWT 已覆盖）。

## 5. 存储安全（双端）

| 数据 | 方案 |
|---|---|
| access token | 仅内存（Android 亦内存短占，EncryptedSharedPreferences 存 refresh） |
| refresh token | Android `EncryptedSharedPreferences`（Keystore AES-256-GCM，密钥不可导出）；小程序 `wx.setStorageSync` 沙箱 + 内存短 access |
| 密码 / TOTP / DB 密码 | 后端 bcrypt / TOTP_ENCRYPTION_KEY AES / .env（0600）+ compose 注入；客户端不涉及 |
| 本地业务数据 | 不落本地业务库（O4 铁律） |

## 6. 移动端特有应用安全

| 项 | 控制点 |
|---|---|
| APK 加固 | 发布正式包开启 R8/ProGuard 代码混淆 + 资源混淆；可选第三方加固（腾云盾/360，按成本）；APK 签名校验防重打包 |
| Root 检测 | 检测 root 设备并提示风险（不强制阻断，协会友好场景）；root 设备 token 风险由短时效 + 可撤销兜底 |
| SSL Pinning | Android Network Security Config 固定反代证书/公钥 |
| 小程序域名 | 仅 HTTPS + ICP 备案；开发期「不校验合法域名」开关上线前强制关闭 |
| 反调试/防抓包 | 生产版可选开启反调试；日志禁记 token/PII 已覆盖抓包泄露面 |
| 推送安全（完整版） | push_token 视为设备级凭证：仅 HTTPS 上报、服务端校验、失效置 invalid；订阅消息一次性授权记录 remain_count/expire_at |

## 7. 微信开放平台与 AppSecret 约定

- `AppSecret` **仅存后端 env**（`GITHUB_*` / 微信 secret 等一律不进客户端）。
- MVP 小程序用邮箱+密码登录，**不做 openid 绑定**；完整版 code2session 走**服务端校验** + openid 绑定审计，客户端不持有 code2session 中间凭证。
- 小程序 `request` 合法域名 / AppID / 类目依赖 U-03；`manifest.json` 权限声明最小化审核。

## 8. 审计与监控（移动端视角）

- 关键事件埋点：登录 / 登出 / 远程登出 / 报名 / 入社申请 → 后端审计；管理员审计不丢（1.0.0 门槛 #2）。
- 统一异常：客户端只消费归一化 `ClientError`（code/message/retryable/source），禁止暴露堆栈 / SQL / 内部路径；生产 debug/stacktrace 严禁出现。
- 供应链：CI 依赖/镜像漏洞扫描（锁文件 + trivy/grype），中危以上阻断；uni-app SDK / 三方库版本锁定。
- 审计 5 维度（基础设施 / 业务操作 / 数据库 / 管理入口 / WAF 防火墙）见 [arch/安全设计.md](arch/安全设计.md) §7.2。

## 9. 权威文档

> 完整威胁模型、密钥分级 5 类、OWASP Top 10 映射、审计 5 维度与全部控制编号见 [arch/安全设计.md](arch/安全设计.md)（G5 唯一权威）。遇冲突以 `arch/安全设计.md` 为准，本文件仅承载移动端可执行的红线汇总。