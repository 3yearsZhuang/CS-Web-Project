/**
 * @file shared/utils 统一导出
 *
 * 集中导出全局工具函数、UI 常量与服务封装。
 *
 * 注意：
 *   - image-utils / mail 为 server-only 模块，仅可在服务端代码中导入
 *   - utils / ui-constants / tech-tags / pagination / monitoring 为同构模块，前后端均可安全导入
 *
 * 使用：
 *   import { formatDate, EASE, INPUT_CLASS, computePagination } from '@/shared/utils';
 */

export { formatDate, formatDateTime, formatRelativeTime } from './utils';

export {
  computePagination,
  computeTotalPages,
} from './pagination';
export type { PaginationInput, PaginationMeta } from './pagination';

export { validateImageMagicBytes } from './image-utils';

export {
  TECH_TAGS,
  TECH_TAGS_MAX,
  validateTechTags,
} from './tech-tags';
export type { TechTag } from './tech-tags';

export {
  Z,
  INPUT_CLASS,
  FORM_LIMITS,
  EASE,
} from './ui-constants';

export {
  captureError,
  captureMessage,
  captureErrorSync,
  isMonitoringEnabled,
} from './monitoring';

export { sendVerificationCode } from './mail';

export {
  maskEmail,
  maskPhone,
  maskName,
  maskStudentId,
  maskString,
  maskSensitiveFields,
} from './mask';
