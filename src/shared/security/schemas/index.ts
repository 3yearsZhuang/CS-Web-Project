/**
 * @file 输入校验 Schema 统一导出
 *
 * 使用 zod 对所有 API 入参进行结构化校验，替代分散在各路由中的手动词 typeof/if-else 验证。
 * Schema 按业务领域分组，可被路由层和服务层复用。
 *
 * 各域文件：
 *   - auth-schemas          认证（邮箱/密码/验证码、登录注册、密码重置）
 *   - forum-schemas         论坛（主题/回复/点赞/收藏/搜索/版块管理）
 *   - exam-schemas          考试（场次/题目/答题）
 *   - event-schemas         活动（场次/报名/批量）
 *   - announcement-schemas  公告与通知
 *   - resource-schemas      学习资源站
 *   - admin-schemas         用户资料、管理操作、工具函数
 */

export * from './auth-schemas';
export * from './forum-schemas';
export * from './exam-schemas';
export * from './event-schemas';
export * from './announcement-schemas';
export * from './resource-schemas';
export * from './admin-schemas';
