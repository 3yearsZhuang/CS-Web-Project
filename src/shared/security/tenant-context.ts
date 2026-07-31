/**
 * @file TenantContext — 多租户上下文占位接口
 *
 * 设计原则：
 *   - 当前为单租户模式（singleton），永远返回 public / global scope
 *   - 接口设计为未来多租户扩展预留，但不引入任何运行时复杂度
 *   - 所有 Repository 可读取此上下文，但默认实现是 no-op
 *
 * 评估结论（详见 docs/dev-docs/multi-tenant-evaluation.md）：
 *   当前项目是技术爱好者社区，非 SaaS 平台，不需要真正多租户。
 *   预留此接口的目的是：
 *     1. 未来若引入 organization / team 概念，只需替换 getCurrentTenant 实现
 *     2. Repository 层在 SQL 构造时通过此接口注入 WHERE org_id = ? 条件
 *     3. 避免到时候再重审 641 处数据库调用
 *
 * 迁移路径（若未来需要）：
 *   Phase A: 在 users / events / forum_topics 等表加 org_id 列（默认 NULL）
 *   Phase B: JWT claim 中加入 org_id，getCurrentTenant 从 claim 解析
 *   Phase C: Repository SQL 注入 `AND org_id = ?` 条件
 *   Phase D: 按 subdomain 路由到不同 org（如 acme.example.com → org_id=acme）
 *
 * 用法：
 *   import { getCurrentTenant } from '@/shared/security/tenant-context';
 *   const tenant = getCurrentTenant();
 *   // 单租户模式：tenant.tenantId === null, tenant.scopes === ['*']
 *   // 多租户模式（未来）：tenant.tenantId === 'org_xxx', tenant.scopes === ['org_xxx', 'public']
 */
import 'server-only';

/** 租户上下文 */
export interface TenantContext {
  /**
   * 当前租户 ID
   * - null：单租户模式（当前默认）
   * - string：多租户模式下从 JWT / subdomain 解析的组织 ID
   */
  tenantId: string | null;

  /**
   * 可访问的数据作用域
   * - ['*']：全局可见（当前默认，admin / root 角色）
   * - ['org_xxx', 'public']：组织私有 + 公开数据
   */
  readonly scopes: readonly string[];
}

/**
 * 获取当前请求的租户上下文
 *
 * 当前实现：单租户模式，永远返回 { tenantId: null, scopes: ['*'] }
 *
 * 未来多租户实现示例：
 * ```ts
 * import { cookies, headers } from 'next/headers';
 * export function getCurrentTenant(): TenantContext {
 *   const h = headers();
 *   const subdomain = h.get('x-tenant-subdomain');
 *   if (!subdomain) return SINGLE_TENANT;
 *   const orgId = resolveOrgBySubdomain(subdomain);
 *   return { tenantId: orgId, scopes: [orgId, 'public'] };
 * }
 * ```
 */
export function getCurrentTenant(): TenantContext {
  return SINGLE_TENANT;
}

/** 单租户模式的常量上下文（永远返回同一引用，避免 GC 压力） */
const SINGLE_TENANT: TenantContext = Object.freeze({
  tenantId: null,
  scopes: Object.freeze(['*']),
});

/**
 * 判断当前是否为多租户模式
 *
 * 用于条件分支（如是否在 SQL 中注入 org_id 条件）。
 * 当前永远返回 false。
 */
export function isMultiTenantEnabled(): boolean {
  return process.env.MULTI_TENANT_ENABLED === 'true';
}

/**
 * 为 SQL 查询注入租户过滤条件
 *
 * 当前实现：no-op，直接返回原始 SQL（单租户模式不需要过滤）
 *
 * 未来实现：
 * ```ts
 * export function withTenantFilter(sql: string, tenant: TenantContext): { sql: string; params: unknown[] } {
 *   if (tenant.tenantId === null) return { sql, params: [] };
 *   // 注入 AND org_id = ? 到 WHERE 子句
 *   ...
 * }
 * ```
 *
 * @param sql 原始 SQL
 * @returns 单租户模式返回原 SQL；多租户模式返回带 org_id 过滤的 SQL
 */
export function withTenantFilter(sql: string): string {
  if (!isMultiTenantEnabled()) return sql;
  // 多租户模式启用后在此实现
  // 当前为占位，避免误导
  return sql;
}
