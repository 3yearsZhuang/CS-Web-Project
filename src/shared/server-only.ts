/**
 * @file server-only 标记模块（本地实现）
 *
 * 此模块用作 `import 'server-only'` 的解析目标，标记当前文件为服务端专用。
 *
 * 设计说明：
 *   - 官方 server-only 包依赖打包器的 react-server 条件导出，本项目自定义
 *     dev-server（tsx）无法正确解析，因此使用本地空实现。
 *   - 在 Next.js 生产构建中，turbopack/webpack 仍通过 tsconfig paths 解析到
 *     此空文件，import 语句作为文档标记存在，实际边界由模块目录结构
 *     （server/ vs ui/ vs types/）强制约束。
 *   - 客户端组件不应 import 任何 server/ 目录下的模块，这是架构约定。
 */
export {};
