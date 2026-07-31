/**
 * @file Next.js instrumentation 启动钩子
 *
 * 在应用启动时执行一次性初始化逻辑，确保关键监听器在请求到达前已注册。
 *
 * 对应 ADR-013：事件监听器显式初始化
 *   - 替代 notification/server/index.ts 中的模块加载副作用（`_initEvents()`）
 *   - Next.js 按需加载可能导致副作用未触发，通知静默失效（R7）
 *   - 此处显式调用 `initNotificationEvents()`，幂等保护已存在于函数内部
 *
 * 全局错误兜底（O1）：
 *   - 注册 unhandledRejection / uncaughtException 监听器
 *   - 确保所有未捕获的异步 rejection 进入结构化日志（pino），而非仅走默认 console
 *   - 运维可经日志聚合捕获启动失败与运行时崩溃
 *
 * 运行时约束：
 *   - 仅在 Node.js 运行时执行（排除 edge runtime）
 *   - register() 在 Next.js 启动阶段被调用一次
 *
 * @see https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;

  // 全局未处理 rejection / 未捕获异常兜底 — 进入结构化日志
  const { logger } = await import('@/shared/logger');
  process.on('unhandledRejection', (reason) => {
    logger.fatal({ reason }, 'unhandledRejection');
  });
  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'uncaughtException');
    // uncaughtException 后进程状态不可预测，交给 Node 默认策略退出（exit code 1）
    // 不在此处 process.exit，让 Node 默认行为触发并经上方 logger 记录
  });

  const { initNotificationEvents } = await import(
    '@/modules/notification/server/notification-events'
  );
  initNotificationEvents();
  logger.info('[instrumentation] notification events initialized');
}
