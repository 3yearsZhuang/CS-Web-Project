# 安全与权限设计

---

# Part 1: 安全审计

> **项目**: fztbucs-projects
> **审计日期**: 2026-07-27
> **审计范围**: 全量代码审查，对照 OWASP Top 10 (2021)
> **审计方法**: 静态代码分析 + 架构审查

---

## 风险总览

| 风险等级 | 数量 | 说明 |
|---------|------|------|
| 🔴 严重  | 0    | 无已知严重漏洞 |
| 🟠 高    | 4    | 需尽快修复 |
| 🟡 中    | 7    | 建议在下一迭代修复 |
| 🟢 低    | 5    | 加固建议 |

---

## OWASP Top 10 (2021) 逐项检查

### A01: 访问控制失效

#### 发现 1 — 2FA 相关端点缺少 Origin 校验 🟠高
- **位置**: [src/app/api/auth/2fa/verify/route.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/api/auth/2fa/verify/route.ts#L15-L69)
- **描述**: 2FA 验证（登录模式）和 2FA 禁用端点未执行 `assertAllowedOrigin()` 校验。登录 API (`/api/auth/login`) 有 Origin 白名单校验，但 2FA 验证作为登录流程的第二步，缺少同等防护。
- **影响**: 攻击者可能通过 CSRF 诱使已输入正确密码的用户完成 2FA 验证，劫持登录流程。
- **修复建议**: 在 `POST /api/auth/2fa/verify` 的 `mode='login'` 分支和 `POST /api/auth/2fa/disable` 中添加 `assertAllowedOrigin(req)` 调用。

#### 发现 2 — 2FA 设置端点缺少速率限制 🟡中
- **位置**: [src/app/api/auth/2fa/setup/route.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/api/auth/2fa/setup/route.ts#L15-L34), [src/app/api/auth/2fa/disable/route.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/api/auth/2fa/disable/route.ts#L12-L31)
- **描述**: 2FA 设置、禁用、备用码重新生成端点未实施速率限制。攻击者可频繁调用这些接口进行资源消耗攻击。
- **修复建议**: 对 2FA 相关敏感端点添加 `authRateLimiter` 限制。

#### 发现 3 — Admin 路由权限检查一致性良好 ✅
- **位置**: [src/modules/admin/server/require.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/admin/server/require.ts)
- **评价**: `requireAdmin` / `requireRoot` 每次都从 DB 实时读取 role 和 is_active，不依赖 session 缓存。高危操作有 `requirePasswordConfirmation` 二次确认。权限模型完善（root → admin → 细粒度角色）。

#### 发现 4 — 细粒度角色缺少模块级别 enforce 🟡中
- **位置**: [src/modules/auth/server/identity.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/auth/server/identity.ts#L80-L91)
- **描述**: `isAdminRole()` 将 `content_moderator` / `exam_admin` / `task_publisher` 全部视为管理员，`hasModulePermission()` 细粒度检查已定义但未在 API 路由层广泛使用。例如 `content_moderator` 可能访问 `exam` 管理接口。
- **修复建议**: 在各 admin API 路由中根据模块类型调用 `hasModulePermission()` 进行细粒度权限校验。

---

### A02: 加密失效

#### 发现 5 — TOTP Secret 加密密钥派生不够健壮 🟡中
- **位置**: [src/modules/auth/server/totp.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/auth/server/totp.ts#L127-L139)
- **描述**: TOTP secret 的加密密钥从 `TOTP_ENCRYPTION_KEY` 或 `AUTH_SESSION_SECRET` 通过 SHA-256 哈希派生。如果两者都未设置，生产环境会报错，但开发环境使用硬编码字符串 `'dev-only-insecure-key-do-not-use-in-production'`，这可能导致开发环境配置意外泄漏到生产。
- **影响**: 如果生产环境忘记设置密钥且未触发报错逻辑（NODE_ENV 设置错误），TOTP secret 将使用可预测的密钥加密。
- **修复建议**: 生产环境强制要求设置 `TOTP_ENCRYPTION_KEY` 环境变量，不依赖 `NODE_ENV` 判断；开发环境也应使用随机密钥并输出明确警告。

#### 发现 6 — 密码哈希实现良好 ✅
- **位置**: [src/modules/auth/server/identity.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/auth/server/identity.ts#L152-L172)
- **评价**: 使用 `scryptSync` + 随机 16 字节 salt，存储格式 `salt:hash`。验证使用 `timingSafeEqual` 防止时序攻击。`authenticateUser` 在用户不存在时执行 dummy scrypt 均衡时序。实现质量高。

#### 发现 7 — Session Token 存储设计良好 ✅
- **位置**: [src/modules/auth/server/identity.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/auth/server/identity.ts#L57-L59)
- **评价**: DB 存储 token 的 HMAC-SHA256 签名值而非原始 token，即使数据库泄露攻击者也无法直接复用。原始 token 仅存于 cookie。

#### 发现 8 — 生产环境 AUTH_SESSION_SECRET 缺失时仅警告 🟡中
- **位置**: [src/modules/auth/server/identity.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/auth/server/identity.ts#L45-L50)
- **描述**: 生产环境缺少 `AUTH_SESSION_SECRET` 时只输出 `console.warn`，服务仍继续运行。这会导致进程级随机密钥在重启后全部 session 失效，且密钥安全性不如静态环境变量。
- **修复建议**: 生产环境缺少 `AUTH_SESSION_SECRET` 时应拒绝启动（抛出错误或 `process.exit(1)`），而非仅警告。

---

### A03: 注入

#### 发现 9 — SQL 注入防护良好 ✅
- **位置**: 全部数据库查询代码
- **评价**: 项目统一使用 `better-sqlite3` 的参数化查询（`?` 占位符），未发现字符串拼接 SQL 的情况。所有用户输入均通过参数绑定传递。`listAdminActions` 中的动态 WHERE 子句使用参数化方式构建。

---

### A04: 不安全的设计

#### 发现 10 — 速率限制为单进程内存实现 🟡中
- **位置**: [src/lib/security.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/security.ts#L212-L265)
- **描述**: `RateLimiter` 基于内存 Map 实现，单实例部署时正常工作。但注释已指出多实例需替换为 Redis。如果未来扩展为多进程/多实例部署，限流将失效。
- **修复建议**: 暂无风险（当前为单实例），但应在架构文档中明确标注。多实例部署前必须迁移到 Redis 等共享存储。

#### 发现 11 — 输入校验良好 ✅
- **位置**: [src/lib/security.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/security.ts#L36-L55)
- **评价**: 所有 API 入口使用 Zod schema 校验，`validateBody` 组合 Content-Type 校验 + JSON 解析 + 结构校验。密码长度有上限（1024 字节）防 scrypt DoS。

#### 发现 12 — 速率限制覆盖全面 ✅
- **位置**: [src/lib/security.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/security.ts#L334-L353)
- **评价**: 覆盖登录、注册、论坛、上传、考试等 18 种场景，支持环境变量动态调整。限流粒度合理（登录按 IP+邮箱，注册按 IP）。

---

### A05: 安全配置错误

#### 发现 13 — 安全头配置良好，但 CSP 存在 unsafe-inline 🟢低
- **位置**: [next.config.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/next.config.ts#L27-L90)
- **描述**: CSP 中 `script-src` 包含 `'unsafe-inline'` 和 `'unsafe-eval'`，注释说明是为了支持 Next.js 内联脚本和开发热重载。这削弱了 CSP 对 XSS 的防护能力。
- **修复建议**: 生产环境考虑使用 nonce 或 hash 替代 `unsafe-inline`。Next.js 支持通过 `next/script` 的 `nonce` 属性实现严格的 CSP。

#### 发现 14 — 安全头配置总体良好 ✅
- **位置**: [next.config.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/next.config.ts#L27-L90)
- **评价**: HSTS max-age=2年含 includeSubDomains 和 preload，X-Frame-Options DENY，X-Content-Type-Options nosniff，Permissions-Policy 禁用敏感 API。CSP 中 frame-ancestors 'none'、base-uri 'self'、form-action 'self' 配置合理。

#### 发现 15 — 错误响应不泄露内部信息 ✅
- **位置**: [src/lib/security.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/security.ts#L115-L131)
- **评价**: `errorResponse` 对已知错误返回映射后的消息，未知错误返回通用 "请求失败，请稍后再试" 并记录日志。不会向客户端泄露堆栈信息。

#### 发现 16 — 生产环境 ALLOWED_ORIGINS 未配置时回退到 localhost 🟠高
- **位置**: [src/lib/shared/auth-constants.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/shared/auth-constants.ts#L33-L38)
- **描述**: `ALLOWED_ORIGINS` 默认值为 `http://localhost:2333,http://localhost:3000`。如果生产环境忘记配置 `ALLOWED_ORIGINS` 环境变量，Origin 白名单将回退到 localhost 地址，导致 Origin 校验形同虚设，Login CSRF 防护失效。
- **修复建议**: 生产环境应强制要求配置 `ALLOWED_ORIGINS`，未配置时拒绝启动或至少输出严重告警。或根据 `NODE_ENV` 区分默认值：生产环境无默认值。

---

### A06: 脆弱的组件

#### 发现 17 — 依赖版本较新但缺少自动化漏洞扫描 🟡中
- **位置**: [package.json](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/package.json)
- **描述**: 关键依赖版本：
  - `next`: 16.2.12（最新主版本）
  - `better-sqlite3`: ^12.11.1
  - `react`: 19.2.8
  - `react-markdown`: ^10.1.0
  - `rehype-sanitize`: ^6.0.0
  - `nodemailer`: ^9.0.3
  - `zod`: ^4.4.3
  
  版本较新，但未集成 `npm audit` 或 Dependabot/Snyk 等自动化漏洞扫描。
- **修复建议**: 
  1. 在 CI/CD 中集成 `pnpm audit` 并设置 `--audit-level=high` 阻断构建
  2. 考虑启用 GitHub Dependabot 自动提 PR 更新依赖
  3. 定期检查 `better-sqlite3` 的原生二进制安全性

---

### A07: 认证失效

#### 发现 18 — 登录尝试限制良好 ✅
- **位置**: [src/app/api/auth/login/route.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/api/auth/login/route.ts#L33-L84)
- **评价**: 登录端点的安全控制完善：Origin 校验 → Content-Type 校验 → Zod schema → IP+邮箱速率限制（10/min）→ 时序均衡密码验证 → 2FA 检查。`authenticateUser` 对不存在的用户执行 dummy scrypt 防枚举。

#### 发现 19 — 2FA 登录模式重新验证密码 🟠高
- **位置**: [src/app/api/auth/2fa/verify/route.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/api/auth/2fa/verify/route.ts#L37-L56)
- **描述**: 2FA 验证的登录模式要求客户端再次发送 email + password 明文，然后服务端重新执行 `authenticateUser`。这意味着密码在前端需要临时存储（或要求用户重新输入），且通过 HTTP 传输两次。更好的做法是登录成功后发放一个临时的、短有效期的 2FA 预认证 token，2FA 验证时只需传 token + TOTP 码。
- **影响**: 密码在前端存储/传输次数增加，扩大了密码泄露面。
- **修复建议**: 登录成功但未完成 2FA 时，发放一个短有效期（如 5 分钟）的一次性 2FA token（加密签名），2FA 验证接口只需 token + code，不再需要密码。

#### 发现 20 — 2FA 验证码无速率限制 🟠高
- **位置**: [src/app/api/auth/2fa/verify/route.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/api/auth/2fa/verify/route.ts#L15-L69)
- **描述**: 2FA 验证端点没有速率限制。攻击者获取到用户的临时凭据后，可在窗口期内暴力尝试 6 位 TOTP 码。虽然 TOTP 码每 30 秒变化且有 ±1 窗口（共 90 秒内 3 个有效码），但无限制尝试增加了暴力破解风险。
- **修复建议**: 对 2FA 验证端点添加严格的速率限制（如 5 次/分钟/IP+用户），并在连续失败后实施递增延迟。

#### 发现 21 — Cookie 安全属性 🟢低
- **位置**: [src/app/api/auth/login/route.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/app/api/auth/login/route.ts#L76-L82), [src/lib/shared/auth-constants.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/shared/auth-constants.ts#L45)
- **描述**: Cookie 配置：`httpOnly: true`, `sameSite: 'lax'`, `secure` 在生产环境启用。这些配置合理，但缺少 `__Host-` 前缀（需要 `path=/` 且 `secure` 且不含 `domain`）。使用 `__Host-` 前缀可让浏览器强制校验 cookie 的 secure 和 path 属性。
- **修复建议**: 考虑将 cookie 名称改为 `__Host-auth_session`，浏览器将自动拒绝不符合 secure + path=/ 的 cookie。

#### 发现 22 — Session 管理良好 ✅
- **位置**: [src/modules/auth/server/identity.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/auth/server/identity.ts#L258-L370)
- **评价**: 7 天 TTL，过期自动删除，禁用账号的 session 立即失效并清除所有 session。支持用户查看和远程注销其他 session。支持记录登录历史（IP、User-Agent）。

---

### A08: 软件和数据完整性故障

#### 发现 23 — 文件上传安全良好 ✅
- **位置**: [src/modules/community/community/forum/server/uploads.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/community/community/forum/server/uploads.ts#L46-L111)
- **评价**: 论坛图片上传实现了多层防护：
  - 文件大小校验（≤ 5MB）
  - MIME 类型白名单（JPEG/PNG/WebP/GIF）
  - 文件扩展名白名单
  - 魔数校验（`validateImageMagicBytes`）
  - 文件名使用 userId+timestamp+随机后缀
  - 存储路径限定在 `data/community/forum-images/`
  - 读取时有文件名正则校验和路径遍历防护

#### 发现 24 — 论坛图片读取端点无访问控制 🟡中
- **位置**: [src/modules/community/community/forum/server/uploads.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/community/community/forum/server/uploads.ts#L120-L155)
- **描述**: `readForumImage` 函数和对应的 API 路由 `/api/community/community/forum/images/[filename]` 没有访问控制——任何知道文件名的用户都可以读取。虽然文件名包含随机后缀难以猜测，但如果是敏感图片（如管理后台截图），缺少访问控制是潜在风险。
- **修复建议**: 如果未来上传非公开图片，需要添加访问控制。当前影响有限，因为论坛图片默认公开可见。

---

### A09: 安全日志和监控故障

#### 发现 25 — 审计日志设计良好但缺少失败尝试记录 🟢低
- **位置**: [src/modules/admin/server/audit.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/admin/server/audit.ts)
- **评价**: `logAdminAction` 记录管理员操作，包含操作者 ID、action 类型、目标用户、详情、IP、User-Agent。支持查询和删除。删除操作自我审计。

#### 发现 26 — 登录历史只记录成功登录 🟢低
- **位置**: [src/modules/auth/server/identity.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/modules/auth/server/identity.ts#L277-L288)
- **描述**: `recordLoginHistory` 只在成功登录时调用（`success=true`），不记录失败的登录尝试。缺少失败登录记录不利于检测暴力破解攻击和账户劫持尝试。
- **修复建议**: 在 `authenticateUser` 返回 null 时也记录失败登录历史（密码错误、用户不存在、账号禁用分别记录），用于安全监控和异常检测。

#### 发现 27 — 错误日志仅用 console.error 🟢低
- **位置**: 多个 API 路由
- **描述**: 错误日志使用 `console.error`，未集成结构化日志系统。对于生产环境，缺少集中式日志收集、告警和保留策略。
- **修复建议**: 考虑集成结构化日志库（如 pino、winston），并配置日志级别、格式化和输出目标。

---

### A10: SSRF

#### 发现 28 — 无明显 SSRF 风险 ✅
- **评价**: 未发现服务端发起用户可控 URL 请求的功能。项目为单体应用，无反向代理请求或 webhook 功能。`nodemailer` 用于发送邮件，连接的是预配置的 SMTP 服务器。

---

## 附加安全检查

### CSRF 防护

#### 发现 29 — Login CSRF 防护良好，但 SameSite=Lax 不是银弹 ✅
- **位置**: [src/lib/security.ts](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/src/lib/security.ts#L172-L202)
- **评价**: 所有 POST 端点实施 Origin/Referer 白名单校验，配合 `SameSite=Lax` cookie 双重防护。Origin 匹配使用精确 `new URL().origin` 比较而非前缀匹配，防子域名绕过。但 2FA 验证端点（登录模式）缺少此校验（见发现 1）。

### XSS 防护

#### 发现 30 — Markdown 渲染使用 rehype-sanitize ✅
- **位置**: [package.json](file:///Users/3yearszhuang/Documents/Zhuang's_Projects/fztbucs-projects/package.json#L37-L38)
- **评价**: 使用 `react-markdown` + `rehype-sanitize` + `rehype-highlight` 渲染 Markdown。`rehype-sanitize` 默认使用 GitHub 的 HTML 白名单，可有效防止 XSS 通过 Markdown 注入。但需注意 `rehype-sanitize` 的默认配置可能允许某些潜在危险的属性（如 `className`），建议确认 sanitize schema 是否足够严格。

---

## 加固清单（按优先级排序）

### 🔴 立即修复（本周内）

| # | 发现 | 行动 |
|---|------|------|
| 1 | 2FA 验证端点缺少 Origin 校验 | 在 `POST /api/auth/2fa/verify`（login 模式）和 `POST /api/auth/2fa/disable` 添加 `assertAllowedOrigin(req)` |
| 2 | 2FA 验证无速率限制 | 对 2FA 验证端点添加 `authRateLimiter`（5次/分钟/IP+用户） |
| 3 | 2FA 登录模式重复传密码 | 改为发放短期 2FA 预认证 token，避免密码二次传输 |
| 4 | 生产环境 ALLOWED_ORIGINS 未配置时回退 localhost | 生产环境强制要求配置 `ALLOWED_ORIGINS`，未配置时拒绝启动 |

### 🟠 尽快修复（下一迭代）

| # | 发现 | 行动 |
|---|------|------|
| 5 | 2FA 设置/禁用端点缺少速率限制 | 添加 `authRateLimiter` |
| 6 | 细粒度角色缺少模块级权限校验 | 在各 admin API 根据模块类型调用 `hasModulePermission()` |
| 7 | TOTP 加密密钥派生健壮性不足 | 生产环境强制 `TOTP_ENCRYPTION_KEY`，开发环境用随机密钥 |
| 8 | AUTH_SESSION_SECRET 缺失时仅警告 | 生产环境改为拒绝启动（`process.exit(1)`） |

### 🟡 计划修复（后续版本）

| # | 发现 | 行动 |
|---|------|------|
| 9 | 依赖缺少自动化漏洞扫描 | CI 集成 `pnpm audit --audit-level=high` |
| 10 | 论坛图片读取无访问控制 | 评估是否需要访问控制 |
| 11 | 速率限制为单进程内存实现 | 架构文档标注，多实例前迁移 Redis |

### 🟢 加固建议（持续改进）

| # | 发现 | 行动 |
|---|------|------|
| 12 | CSP 中 unsafe-inline | 生产环境迁移到 nonce 方式 |
| 13 | Cookie 使用 __Host- 前缀 | 改为 `__Host-auth_session` |
| 14 | 缺少失败登录记录 | 记录失败登录到 login_history |
| 15 | 错误日志仅 console.error | 集成结构化日志系统 |
| 16 | rehype-sanitize 配置审查 | 确认 HTML 白名单足够严格 |

---

## 总体评价

项目整体安全水平**较高**，在同类全栈项目中表现优秀。主要亮点：

1. **认证体系完善**: scrypt 密码哈希 + HMAC session token + 2FA + 细粒度角色 + 高危操作二次确认
2. **纵深防御**: Origin 校验 + Content-Type 校验 + Zod schema + 速率限制 + 魔数校验 多层防护
3. **安全头配置**: HSTS/CSP/X-Frame-Options/Permissions-Policy 配置完整
4. **SQL 注入防护**: 全部使用参数化查询
5. **文件上传安全**: 多层校验（大小/MIME/扩展名/魔数/文件名随机化）

主要短板集中在 **2FA 流程的安全加固**（缺少 Origin 校验和速率限制）和 **配置安全**（生产环境关键变量缺少强制校验）。

建议在下一个迭代重点修复 4 个高危发现，之后逐步推进加固清单中的其他项目。

---

*本报告由自动化代码审计工具生成，结合人工审查。如有疑问请联系安全团队。*

---

# Part 2: 角色权限设计

> 本文档描述系统中超级管理员（root）、普通管理员（admin）、细粒度角色与普通用户（user）的权限划分、数据库约束、API 行为变更、审计日志管理与安全约束。
>
> 状态：已实施
>
> 最后更新：2026-07-27

---

## 1. 角色层级

| 角色 | DB 字段值 | 数量限制 | 创建方式 | 用途 |
|------|----------|---------|---------|------|
| 超级管理员 | `role = 'root'` | 唯一（最多 1 个） | CLI `pnpm create-user --role root` | 系统级管控、审计日志、自定义重置密码 |
| 普通管理员 | `role = 'admin'` | 任意 | CLI `pnpm create-user --role admin` | 用户管理（受限）、活动管理、通知群发、论坛管理 |
| 内容管理员 | `role = 'content_moderator'` | 任意 | root 提权 | 论坛审核（主题/回复隐藏、恢复、置顶、加精） |
| 考试管理员 | `role = 'exam_admin'` | 任意 | root 提权 | 考试系统管理（组卷、发布、结束、排名） |
| 任务发布者 | `role = 'task_publisher'` | 任意 | root 提权 | 任务系统管理（发布、关闭、认领审核） |
| 普通用户 | `role = 'user'` | 任意 | 注册 | 站点功能使用 |

优先级：`root > admin > 细粒度角色 > user`

> **细粒度角色说明**：`content_moderator`/`exam_admin`/`task_publisher` 是第二期引入的专项管理角色，仅拥有对应模块的管理权限，不具备用户管理、活动管理、通知群发等通用管理员权限。`admin` 和 `root` 自动拥有细粒度角色的全部权限。

---

## 2. 数据库约束

### 2.1 users 表

复用现有 `role` 列（`TEXT NOT NULL DEFAULT 'user'`），取值扩展为 `{ 'user', 'admin', 'root' }`。

### 2.2 root 唯一性

通过 partial unique index 保证：

```sql
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_root_unique
  ON users(id) WHERE role = 'root';
```

### 2.3 当前 root 账号

`3yearszhuang@root.233`（仅 CLI 创建，不通过 HTTP 接口暴露）

---

## 3. 权限矩阵

### 3.1 用户管理

| 操作 | admin | root |
|------|-------|------|
| 查看用户列表/详情 | ✅ | ✅ |
| 编辑用户资料 | ❌ | ✅ |
| 删除用户（硬删除） | ❌ | ✅ |
| 禁用/启用用户 | ✅（仅普通用户） | ✅ |
| 重置为默认密码 | ✅（仅普通用户） | ✅ |
| 自定义重置密码 | ❌ | ✅ |
| 操作其他管理员 | ❌（跨级保护） | ✅ |

### 3.2 活动管理

| 操作 | admin | root |
|------|-------|------|
| 查看/创建/编辑/删除活动 | ✅ | ✅ |

### 3.3 通知管理

| 操作 | admin | root |
|------|-------|------|
| 群发通知 | ✅ | ✅ |
| 查看群发历史 | ✅ | ✅ |

### 3.4 论坛管理

| 操作 | admin | root |
|------|-------|------|
| 版块管理 | ✅ | ✅ |
| 主题审核（隐藏/恢复/置顶/加精/删除） | ✅ | ✅ |
| 回复审核（隐藏/恢复/删除） | ✅ | ✅ |

### 3.5 审计日志（root 专属）

| 操作 | admin | root |
|------|-------|------|
| 查看审计日志 | ❌ | ✅ |
| 删除审计日志 | ❌ | ✅ |

### 3.6 密码重置审批

| 操作 | admin | root |
|------|-------|------|
| 查看密码重置申请列表 | ✅ | ✅ |
| 批准/拒绝密码重置申请 | ✅（不能审批自己） | ✅ |

### 3.7 细粒度角色权限

> 细粒度角色仅拥有对应模块的管理权限，不具备通用管理员权限（用户管理、活动管理、通知群发等）。`admin` 和 `root` 自动拥有以下全部权限。

| 模块 | 操作 | content_moderator | exam_admin | task_publisher |
|------|------|:-:|:-:|:-:|
| 论坛 | 主题审核（隐藏/恢复/置顶/加精） | ✅ | ❌ | ❌ |
| 论坛 | 回复审核（隐藏/恢复/删除） | ✅ | ❌ | ❌ |
| 论坛 | 版块管理（创建/编辑/删除） | ❌ | ❌ | ❌ |
| 考试 | 创建/编辑/删除考试 | ❌ | ✅ | ❌ |
| 考试 | 发布/结束考试 | ❌ | ✅ | ❌ |
| 考试 | 题目管理 | ❌ | ✅ | ❌ |
| 考试 | 查看排名 | ❌ | ✅ | ❌ |
| 任务 | 创建/发布/关闭任务 | ❌ | ❌ | ✅ |
| 任务 | 认领审核（通过/拒绝） | ❌ | ❌ | ✅ |
| 博客 | 发文/编辑（所有登录用户） | ✅ | ✅ | ✅ |
| 资源 | 上传/审核 | ❌ | ❌ | ❌ |

---

## 4. 安全约束（6 种保护机制）

| 保护 | 说明 |
|------|------|
| SELF_DEMOTE | 管理员不能降级自己 |
| SELF_DISABLE | 管理员不能禁用自己 |
| SELF_DELETE | 管理员不能删除自己 |
| SELF_APPROVE | 管理员不能批准自己的密码重置申请 |
| LAST_ADMIN | 禁止降级/禁用/删除最后一个活跃管理员 |
| ADMIN_CROSS_PROTECT | 管理员不能禁用/重置其他管理员的密码 |

### root 额外保护

- root 不可降级、不可禁用、不可删除
- root 不可被任何角色重置密码
- root 账号唯一，重复创建被拒绝

---

## 5. 审计日志

所有管理员（含 root）的写操作均记录审计日志到 `admin_actions` 表。

| action | 说明 |
|--------|------|
| `update_user` | 编辑用户资料（root） |
| `delete_user` | 硬删除用户（root） |
| `disable_user` | 禁用用户 |
| `enable_user` | 启用用户 |
| `reset_password_default` | 重置为默认密码 |
| `reset_password_custom` | 自定义重置密码（root） |
| `broadcast_notification` | 群发通知 |
| `create_event` / `update_event` / `delete_event` | 活动管理 |
| `approve_password_reset` / `reject_password_reset` | 密码重置审批 |
| `delete_log` | 删除审计日志（root，自我审计） |
| `create_announcement` / `update_announcement` / `delete_announcement` | 公告管理 |
| `create_category` / `update_category` / `delete_category` | 论坛版块管理 |
| `forum_topic_hide` / `forum_topic_restore` / `forum_topic_pin` / `forum_topic_feature` | 论坛主题审核 |
| `forum_reply_hide` / `forum_reply_restore` | 论坛回复审核 |
| `review_join_application` | 入社申请审批 |
| `create_exam` / `update_exam` / `delete_exam` / `publish_exam` / `end_exam` | 考试管理 |
| `create_question` / `update_question` / `delete_question` | 题目管理 |
| `review_resource` | 资源审核 |
| `create_task` / `update_task` / `publish_task` / `close_task` | 任务管理 |
| `review_task_claim` | 任务认领审核 |
| `event_checkin` | 活动签到核销 |

---

## 6. API 端点权限

| 端点 | 鉴权 |
|------|------|
| `GET /api/admin/users` | admin / root |
| `GET /api/admin/users/[id]` | admin / root |
| `PUT /api/admin/users/[id]` | root only |
| `DELETE /api/admin/users/[id]` | root only |
| `POST /api/admin/users/[id]/disable` | admin / root |
| `POST /api/admin/users/[id]/enable` | admin / root |
| `POST /api/admin/users/[id]/reset-password` | root only |
| `POST /api/admin/users/[id]/reset-password-default` | admin / root |
| `GET /api/admin/actions` | root only |
| `DELETE /api/admin/actions` | root only |
| `DELETE /api/admin/actions/[id]` | root only |

---

## 7. 管理后台 Tab 结构

```
[ 01 ] Users         — 用户列表（按钮按角色显示）
[ 02 ] Activities    — 活动管理
[ 03 ] Notifications — 通知管理
[ 04 ] Forum         — 论坛管理
[ 05 ] Logs          — 审计日志（仅 root 可见）
```

---

## 8. 迁移影响

- 现有 `role = 'admin'` 账号自动成为普通管理员，权限收敛
- 旧审计日志记录保留兼容
- 数据库无破坏性变更（仅新增 partial index），可安全回滚
