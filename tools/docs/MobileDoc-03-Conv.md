# 移动端编码规范（MobileDoc-03-Conv）

> 最后更新：2026-08-20｜类型：reference
> 更新人：3yearsZ
> 受众：移动端贡献者 / reviewer
> Source of truth：本文件为 CS-Mobile **前端专属·框架强相关编码规范（L2）**，只规定 uni-app / Vue3 / TS 的移动端落地纪律；框架无关的通用红线（命名 / DRY / 圈复杂度 / 文件与函数大小 / 错误处理 / 安全配置 / 测试 / Git）以根 [docs/RootDoc-EngConv.md](../../../docs/RootDoc-EngConv.md) 为权威，移动端**不重述**。
> 关联：目录与资源域命名权威见根 [docs/RootDoc-ModuleMap.md](../../../docs/RootDoc-ModuleMap.md)（SSOT）；架构见 [MobileDoc-01-Arch.md](MobileDoc-01-Arch.md)；安全见 [MobileDoc-02-Sec.md](MobileDoc-02-Sec.md)；移动端落地代码见 `src/modules/` 与 `src/shared/`
> 变更触发：目录约定、ApiClient 使用、条件编译边界的任一变化须同步更新
> Stale 信号：出现页面绕过 `ApiClient` 直接 `uni.request`、`modules/*` 反向依赖 `shared/`、双端差异散落到业务页面而非条件编译标注分支

---

## 1. 目录约定（资源域命名，强制）

- 业务模块一律进 `src/modules/<资源域>/`，资源域名 = API 资源名（复数，对齐后端 `/api/v1` 冻结契约），门禁 `make check-module-naming`（见根 [RootDoc-ModuleMap.md](../../../docs/RootDoc-ModuleMap.md)）。
- 跨域基础设施统一进 `src/shared/`（api / config / types / utils / security 等）。
- 页面壳（路由）与业务组件分离：`src/modules/<域>/pages/` 放页面，业务逻辑放该域的 `api.ts` / hooks（如有）。
- **依赖方向**：`modules/*` → `shared/`；**禁止 `shared/` 依赖具体业务域，禁止 `modules` 互相跨域直接依赖业务逻辑**（数据经 ApiClient 注入）。
- 新增业务模块流程：先入契约 → 三端目录同名 → `check-module-naming` 通过 → 在 [RootDoc-ModuleMap.md](../../../docs/RootDoc-ModuleMap.md) 登记。

## 2. ApiClient 使用纪律（强制）

1. **所有网络请求必须经 `shared/api/client.ts`**；禁止页面 / 组件直接 `uni.request`、`fetch` 或硬编码后端地址。
2. 公开/无需登录的端点用 `skipAuth: true`；登录态端点默认带 Bearer。
3. 401 由 ApiClient 静默刷新（RefreshMutex 全局单飞），页面**不各自处理刷新**。
4. token 读取 / 写入 / 清除一律走 `shared/utils/storage.ts`，禁止页面直接读写本地存储的 token。
5. 响应经翻译层统一 snake_case → camelCase；**业务代码只消费 camelCase 类型**，不手写解析后端 snake_case 字段。
6. 错误统一消费 `ClientError`（`code / message / retryable / source`），禁止页面直接处理后端原始错误体。

## 3. 条件编译纪律（双端差异，强制）

- 双端差异（token 存储 / 系统能力 / 分享 / 订阅）**只允许出现在条件编译标注的分支内**，统一收敛在 `src/shared/`（如 `utils/storage.ts`）或 `src/platform/`。
- 规范写法：
  - 小程序专属：`// #ifdef MP-WEIXIN ... // #endif`
  - App / APK 专属：`// #ifdef APP-PLUS ... // #endif`
- **禁止**把端差异散落到业务页面 / 组件正文；业务页面里出现无条件编译的 `wx.xxx` / `plus.xxx` 调用即为违约。
- 端差异实现必须收敛成统一函数签名（如 `storage.setAccessToken()` 在双端内部各自实现），上层调用方无 `#ifdef`。

## 4. 命名与代码约定

- 变量 / 函数：`camelCase`；常量：`UPPER_SNAKE_CASE`；组件文件/默认导出：`PascalCase`。
- 类型定义集中、从 `src/shared/types/` 导出，禁止在各页面散落重复的接口定义；与后端 `openapi.baseline.json` 生成类型对齐。
- 单文件规模、函数长度、DRY 三次法则、圈复杂度遵循根 [RootDoc-EngConv.md](../../../docs/RootDoc-EngConv.md) 通用红线。
- 中文排版（汉字间不留空格、中英/中数间留空格）与根规范一致；i18n 文案如有统一入 messages。

## 5. 安全编码（移动端要点）

- token / 密码 / 手机号 / 邮箱**禁止**写日志、埋点、错误上报、URL 传参（见 [MobileDoc-02-Sec.md](MobileDoc-02-Sec.md) 红线条目）。
- 无硬编码密钥；`manifest.json` 权限声明最小化；不引入未评审三方依赖（供应链见 Sec §8）。
- 前端仅做状态隐藏，**越权 enforce 始终在后端**（移动端不替代后端鉴权）。

## 6. 构建与版本

- 小程序：`pnpm run build:mp-weixin` → `dist/build/mp-weixin`；App：HBuilderX 云打包或 `build:custom`。
- `CS-Mobile/package.json` 为全项目第五处版本同步位，发布前与后端四处保持一致（见 [RootDoc-EngConv.md](../../../docs/RootDoc-EngConv.md) 版本同步）。
- 提交格式遵循根 Git 约定（`<type>(<scope>): <subject>`），不主动 commit / push。

## 7. 权威文档

- 通用规范 [docs/RootDoc-EngConv.md](../../../docs/RootDoc-EngConv.md)（框架无关红线）
- 模块命名 SSOT [docs/RootDoc-ModuleMap.md](../../../docs/RootDoc-ModuleMap.md)
- 移动端架构 [MobileDoc-01-Arch.md](MobileDoc-01-Arch.md) / 安全 [MobileDoc-02-Sec.md](MobileDoc-02-Sec.md)
- 前端编码参考 [CS-Web-Frontend/tools/docs/FrontDoc-03-Conv.md](../../../CS-Web-Frontend/tools/docs/FrontDoc-03-Conv.md)（对立 Vue 侧的 TS/Next 约定作方向参考，不照搬）
- 方案权威：`arch/` 下 G1~G5 设计（本文件仅承载移动端可执行的编码纪律）