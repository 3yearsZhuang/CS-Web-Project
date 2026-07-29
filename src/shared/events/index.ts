/**
 * @file shared/events 统一导出
 *
 * 集中导出全局事件总线的类型与单例。
 *
 * 使用：
 *   import { appBus } from '@/shared/events';
 *   import type { AppEventMap } from '@/shared/events';
 */

export { appBus } from './event-bus';
export type { AppEventMap } from './event-types';
