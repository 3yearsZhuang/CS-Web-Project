/**
 * @file shared/hooks 统一导出
 *
 * 集中导出全局可复用的客户端 hooks。所有 hook 均为 'use client' 模块，
 * 消费方组件需自身标记 'use client'。
 *
 * 使用：
 *   import { useAuth, useDebounce, useFocusTrap, useCollapsingHero,
 *            useTopicDetail, useTopicActions, useReplyActions } from '@/shared/hooks';
 */

export { useAuth } from './use-auth';
export { useDebounce } from './use-debounce';
export { useFocusTrap } from './use-focus-trap';
export type { UseFocusTrapOptions } from './use-focus-trap';
export { useCollapsingHero } from './use-collapsing-hero';
export { useTopicDetail } from './use-topic-detail';
export type { TopicDetailState } from './use-topic-detail';
export { useTopicActions } from './use-topic-actions';
export type { TopicActions } from './use-topic-actions';
export { useReplyActions } from './use-reply-actions';
export type { ReplyActions } from './use-reply-actions';
