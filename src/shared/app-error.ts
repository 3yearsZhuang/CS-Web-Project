/**
 * @file 应用错误类与权限校验工具
 *
 * 设计原则：
 *   - 统一错误抛出模式，替代 `const e = new Error(msg); e.name = 'XXX'; throw e;` 三行模板
 *   - 错误码与 HTTP 语义对齐，便于 API 路由层映射状态码
 *   - assertOwnership 集中处理"非作者且非管理员则抛错"的重复逻辑
 *
 * 使用方式：
 *   ```ts
 *   import { AppError, assertOwnership } from '@/shared/app-error';
 *
 *   if (!existing) throw new AppError('文章不存在', 'NOT_FOUND');
 *   assertOwnership(userId, existing.author_id, isAdmin, '文章', '编辑');
 *   ```
 */

/**
 * 应用错误基类
 *
 * 通过 `error.code` 标识错误类型（'NOT_FOUND' / 'FORBIDDEN' / 'VALIDATION_ERROR' 等），
 * API 路由层可据此映射 HTTP 状态码：
 *   - 'VALIDATION_ERROR' → 400
 *   - 'NOT_FOUND' → 404
 *   - 'FORBIDDEN' / 'NOT_OWNER' → 403
 *   - 'CONFLICT' / 'ALREADY_EXISTS' → 409
 */
export class AppError extends Error {
  readonly code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = code;
    this.code = code;
  }
}

/**
 * 权限校验：若当前用户既非资源作者也非管理员，则抛出 FORBIDDEN 错误
 *
 * @param currentUserId 当前操作用户 ID
 * @param authorId 资源作者 ID
 * @param isAdmin 当前用户是否为管理员
 * @param resourceName 资源名称（用于错误消息，如"文章"、"主题"）
 * @param action 操作动词（用于错误消息，如"编辑"、"删除"）
 */
export function assertOwnership(
  currentUserId: string,
  authorId: string,
  isAdmin: boolean,
  resourceName: string,
  action: string,
): void {
  if (isAdmin || currentUserId === authorId) return;
  throw new AppError(`无权${action}他人${resourceName}`, 'FORBIDDEN');
}
