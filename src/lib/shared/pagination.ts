/**
 * @file 分页计算工具
 *
 * 统一所有列表查询的分页数学计算，避免 7 处样板代码各自维护。
 * 仅做纯数学计算，不涉及 DB 查询 —— COUNT(*) 与 LIMIT/OFFSET 仍由各服务层
 * 在拿到结果后调用本工具填充元数据。
 *
 * 语义约定：
 *   - page 从 1 开始（非 0-based）
 *   - pageSize 上限由调用方按业务设定（论坛 100 / 用户与活动 200 / 通知 100）
 *   - totalPages 始终 ≥ 1（即使 total=0 也返回 1，避免前端渲染 0 页异常）
 */

/** 调用方传入的分页参数与业务约束 */
export interface PaginationInput {
  /** 页码（从 1 开始，缺省 1） */
  page?: number;
  /** 每页数量（缺省使用 defaultPageSize） */
  pageSize?: number;
  /** 业务默认每页数量 */
  defaultPageSize: number;
  /** 业务允许的每页数量上限 */
  maxPageSize: number;
}

/** 计算后的分页元数据，用于拼装 SQL LIMIT/OFFSET */
export interface PaginationMeta {
  /** 当前页码（≥ 1） */
  page: number;
  /** 当前每页数量（1..maxPageSize） */
  pageSize: number;
  /** SQL OFFSET 值 = (page - 1) * pageSize */
  offset: number;
}

/**
 * 计算分页元数据
 *
 * - page < 1 时归一为 1
 * - pageSize < 1 时归一为 1，超过 maxPageSize 时截断为 maxPageSize
 * - pageSize 缺省时使用 defaultPageSize
 *
 * 返回 `{ page, pageSize, offset }`，调用方据此拼装 `LIMIT ? OFFSET ?`。
 */
export function computePagination(input: PaginationInput): PaginationMeta {
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(
    input.maxPageSize,
    Math.max(1, input.pageSize ?? input.defaultPageSize),
  );
  const offset = (page - 1) * pageSize;
  return { page, pageSize, offset };
}

/**
 * 根据 total 与 pageSize 计算总页数
 *
 * 始终返回 ≥ 1：即使 total=0 也返回 1（"第 1 页，无数据"），
 * 与论坛模块原有行为一致，避免前端分页器在空结果集时渲染 0 页异常。
 */
export function computeTotalPages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}
