# 项目重构规划总结报告

> 生成日期：2026-07-27
> 范围：全量代码审查 + 架构分析 + 安全审计 + 代码简化分析

---

## 一、项目概况

**fztbucs-projects** — 高校计算机协会门户网站，基于 Next.js 16 App Router 的全栈应用。

| 指标 | 数值 |
|------|------|
| 总文件数（src/） | ~220 个 |
| 页面路由 | 23 个 |
| API 端点 | ~100 个 |
| React 组件 | ~38 个 |
| Server 模块 | ~40 个文件 |
| 数据库表 | 18 张 |
| 代码总行数（估算） | ~15,000+ |

---

## 二、配套文档索引

| 文档 | 路径 | 说明 |
|------|------|------|
| **新开发者入职指南** | [onboarding-guide.md](onboarding-guide.md) | 第一天快速上手 |
| **模块化分离分析** | [modular-analysis.md](modular-analysis.md) | 12 个业务模块 · 10 个耦合问题 · 4 阶段迁移方案 |
| **代码简化分析** | [code-simplification.md](code-simplification.md) | 5 大维度 · 16 项行动清单 |
| **安全审计报告** | [security-audit.md](security-audit.md) | OWASP Top 10 · 4 高 7 中 5 低 · 16 项加固清单 |
| 项目结构文档 | [Devdocs-project-structure.md](Devdocs-project-structure.md) | 目录结构速查 |
| API 接口参考 | [Devdocs-api-reference.md](Devdocs-api-reference.md) | 全部端点 + 速率限制 |
| 部署指南 | [Devdocs-deployment-guide.md](Devdocs-deployment-guide.md) | Docker + Caddy + Litestream |
| 设计规范 | [Devdocs-design-spec.md](Devdocs-design-spec.md) | 编辑式技术极简设计系统 |
| 角色权限 | [Devdocs-role-permissions.md](Devdocs-role-permissions.md) | RBAC 权限矩阵 |
| 迭代路线图 | [Devdocs-iteration-roadmap.md](Devdocs-iteration-roadmap.md) | 4 阶段路线图 + ADR |

---

## 三、重构优先级矩阵

### 第一优先级：安全修复（本周）

| # | 风险 | 问题 | 文档引用 |
|---|------|------|----------|
| 1 | 🟠 高 | 2FA 验证端点缺少 Origin CSRF 防护 | [security-audit.md](security-audit.md) 发现1 |
| 2 | 🟠 高 | 2FA 验证无速率限制 | [security-audit.md](security-audit.md) 发现2 |
| 3 | 🟠 高 | 生产环境 ALLOWED_ORIGINS 回退 localhost | [security-audit.md](security-audit.md) 发现4 |
| 4 | 🟠 高 | 2FA 登录模式重复传输密码 | [security-audit.md](security-audit.md) 发现3 |

### 第二优先级：代码简化（本月）

| # | 严重度 | 问题 | 文档引用 |
|---|--------|------|----------|
| 5 | 🔴 高 | Forum 类型定义完全重复（forum-types.ts ↔ shared.ts） | [code-simplification.md](code-simplification.md) 1.1 |
| 6 | 🔴 高 | TopicDetail 页面 812 行、14 个 useState | [code-simplification.md](code-simplification.md) 3.1 |
| 7 | 🔴 高 | 3 个页面未使用 CollapsingHero 组件，各自内联 ~100 行 | [code-simplification.md](code-simplification.md) 1.7 |
| 8 | 🟡 中 | EASE 缓动常量在 4 个文件中重复定义 | [code-simplification.md](code-simplification.md) 1.3 |
| 9 | 🟡 中 | EventItem 类型两端重复定义 | [code-simplification.md](code-simplification.md) 1.2 |

### 第三优先级：架构优化（下季度）

| # | 模块 | 问题 | 文档引用 |
|---|------|------|----------|
| 10 | 通知模块 | 被 events/forum/auth 直接 import，应事件总线解耦 | [modular-analysis.md](modular-analysis.md) 耦合3 |
| 11 | 审计模块 | logAdminAction 被非 admin 模块引用 | [modular-analysis.md](modular-analysis.md) 耦合4 |
| 12 | admin API | 公开和管理 API 混合在同一文件系统 | [modular-analysis.md](modular-analysis.md) 耦合6 |
| 13 | 认证模块 | 将模块移至 src/modules/auth/ 独立包 | [modular-analysis.md](modular-analysis.md) 迁移阶段3 |

---

## 四、架构健康度评分

| 维度 | 评分 | 说明 |
|------|:----:|------|
| **安全性** | ⭐⭐⭐⭐☆ 8/10 | scrypt + 参数化查询 + 安全头 + 审计日志；4 个高危待修复 |
| **模块化** | ⭐⭐⭐☆☆ 6/10 | forum/tools 模块化好；blog/announcements 单文件过大；跨模块耦合需解耦 |
| **代码质量** | ⭐⭐⭐⭐☆ 7/10 | TypeScript 全覆盖、Zod 校验；存在类型重复、Hero 内联复制 |
| **可维护性** | ⭐⭐⭐⭐☆ 7/10 | 结构清晰、文档完善（12 份）；少数超长文件需拆分 |
| **可扩展性** | ⭐⭐⭐☆☆ 6/10 | 同构直连模式简单但缺乏模块边界；新功能需在现有文件中追加 |

---

## 五、快速修复清单（预计 3 天工作量）

### 安全（预计 1 天）

1. **2FA verify endpoint 添加 CSRF 防护**（30 分钟）
2. **2FA 端点添加速率限制**（30 分钟）
3. **ALLOWED_ORIGINS 生产硬失效**（15 分钟）
4. **2FA 登录模式用短期 token 替代密码传输**（2 小时）

### 代码简化（预计 2 天）

5. **统一 Forum 类型定义**（2 小时）
6. **EventItem 类型提取到 lib/shared/**（1 小时）
7. **CollapsingHero 组件普及使用**（3 小时）
8. **EASE 常量提取到 lib/shared/ui-constants.ts**（30 分钟）
9. **TopicDetail 页面拆分为子组件**（4 小时）

---

## 六、下一步建议

1. **立即**：修复 4 个高危安全问题
2. **本周**：完成 5 个代码简化项
3. **本月**：完成剩余中低优先级的简化和安全加固
4. **下季度**：启动模块化迁移（阶段 1：低风险模块先行 → tools/task）
5. **持续**：每次新功能开发时参考 [modular-analysis.md](modular-analysis.md) 的模块边界设计

---

*本报告与以下文档配套使用：[onboarding-guide.md](onboarding-guide.md) · [modular-analysis.md](modular-analysis.md) · [code-simplification.md](code-simplification.md) · [security-audit.md](security-audit.md)*
