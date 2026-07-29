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
 * 运行时约束：
 *   - 仅在 Node.js 运行时执行（排除 edge runtime）
 *   - register() 在 Next.js 启动阶段被调用一次
 *
 * @see https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;

  const { initNotificationEvents } = await import(
    '@/modules/notification/server/notification-events'
  );
  initNotificationEvents();
  console.log('[instrumentation] notification events initialized');
}
