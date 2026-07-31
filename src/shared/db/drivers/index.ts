/**
 * @file 统一数据库接口抽象（Database Provider Abstraction）
 *
 * 设计原则：
 *   - 提供 engine-agnostic 的 Database 接口，屏蔽 SQLite/PG 底层差异
 *   - 现阶段 getDb() 仍返回 better-sqlite3 实例（兼容 641 处现有调用）
 *   - 新代码通过 getDbEngine() 获取统一接口，未来切 PG 不改调用方
 *   - 双引擎过渡期：env DATABASE_PROVIDER=sqlite|pg 切换
 *
 * 视觉层次：
 *   [getDb]         → 旧 API（返回 better-sqlite3 实例，兼容存量代码）
 *   [getDbEngine]   → 新 API（返回 DbEngine 接口，新 Repository 用）
 *
 * 迁移策略：
 *   Phase 0：定义接口 + SQLite driver 实现，PG driver 抛 NotImplemented
 *   Phase 1：补全 PG driver
 *   Phase 2：逐模块迁移调用点到 Repository 层
 *
 * 环境变量：
 * - DATABASE_PROVIDER — sqlite | pg（默认 sqlite）
 *
 * 用法：
 *   import { getDbEngine } from '@/shared/db/drivers';
 *   const engine = getDbEngine();
 *   await engine.execute('INSERT INTO ...', [params]);
 *   const rows = await engine.query<T>('SELECT ...', [params]);
 */
import 'server-only';

/** 统一查询参数类型 — 兼容 SQLite (?) 与 PG ($1) 占位符，由 driver 内部转换 */
export type QueryParam = string | number | boolean | null | Uint8Array;
export type QueryParams = QueryParam[];

/** 统一查询结果行 — driver 内部把 Row 转为 plain object */
export type QueryRow = Record<string, unknown>;

/** 数据库引擎接口 — 所有 Repository 通过此接口操作数据库 */
export interface DbEngine {
  /** 当前 provider 标识，用于条件分支（如 SQLite 不支持 RETURNING） */
  readonly provider: 'sqlite' | 'pg';

  /**
   * 执行写操作（INSERT/UPDATE/DELETE），不返回结果行
   * @returns 受影响行数
   */
  execute(sql: string, params?: QueryParams): Promise<number>;

  /**
   * 查询多行
   * @template T 行类型（由调用方断言）
   */
  query<T extends QueryRow = QueryRow>(sql: string, params?: QueryParams): Promise<T[]>;

  /**
   * 查询单行，无结果返回 null
   */
  queryOne<T extends QueryRow = QueryRow>(sql: string, params?: QueryParams): Promise<T | null>;

  /**
   * 事务执行（嵌套事务通过 SAVEPOINT 支持）
   * @param fn 事务体，抛错自动 ROLLBACK，正常返回自动 COMMIT
   */
  transaction<T>(fn: (tx: DbEngine) => Promise<T>): Promise<T>;
}

/** 单例缓存 — 全进程共享一个 engine 实例 */
let engineInstance: DbEngine | null = null;

/**
 * 获取数据库引擎单例
 *
 * 根据 DATABASE_PROVIDER 环境变量选择 driver：
 *   - 'sqlite'（默认）：better-sqlite3 引擎
 *   - 'pg'：PostgreSQL 引擎
 *
 * 首次调用会初始化 schema 与迁移，后续直接返回缓存实例。
 */
export async function getDbEngine(): Promise<DbEngine> {
  if (engineInstance) return engineInstance;

  const provider = process.env.DATABASE_PROVIDER ?? 'sqlite';
  if (provider === 'pg') {
    const { createPgEngine } = await import('./pg-driver');
    engineInstance = await createPgEngine();
  } else {
    const { createSqliteEngine } = await import('./sqlite-driver');
    engineInstance = createSqliteEngine();
  }

  return engineInstance;
}

/**
 * 测试专用：注入 mock engine（仅 vitest 使用，生产不调用）
 * @internal
 */
export function _setDbEngineForTest(engine: DbEngine | null): void {
  engineInstance = engine;
}
