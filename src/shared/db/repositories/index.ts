/**
 * @file Repository 层聚合 barrel
 *
 * 集中导出所有模块的 Repository，作为业务层访问数据库的统一入口。
 *
 * 当前覆盖：
 *   - audit.repo.ts      审计日志
 *
 * Phase 2 计划补齐（按依赖顺序）：
 *   - user.repo.ts           用户基础（其他模块外键依赖）
 *   - session.repo.ts        会话
 *   - notification.repo.ts   通知
 *   - event.repo.ts          活动 + 报名
 *   - forum.repo.ts          论坛
 *   - exam.repo.ts           考试
 *   - task.repo.ts           任务
 *   - blog.repo.ts           博客
 *
 * 使用约定：
 *   - 业务层通过 getXxxRepository() 获取实例，不直接 import createXxxRepository
 *   - Repository 内部不持有状态，所有方法都是纯函数（除 SQL 执行外）
 *   - 事务通过 engine.transaction() 显式声明
 */
export * from './audit.repo';
