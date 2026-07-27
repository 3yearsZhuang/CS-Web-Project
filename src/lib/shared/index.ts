/**
 * @file shared 模块 barrel — 前后端共用的类型、常量与工具函数
 *
 * 运行时边界：client + server（不含 'use server' 或 Node API）。
 */
export * from './types';
export * from './auth-constants';
export * from './forum-types';
export * from './user-fields';
export * from './pagination';
export * from './permissions';
