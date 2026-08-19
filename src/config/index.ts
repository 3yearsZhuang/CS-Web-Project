/**
 * CS-Mobile 客户端薄层 · 运行时配置
 * API base URL 按端条件编译：
 *  - APP-PLUS（Android APK）：直连公网 HTTPS 入口（部署设计 C-06，域名以 ICP 备案为准，依赖 U-02）
 *  - MP-WEIXIN（小程序）：request 合法域名（微信后台白名单，须 HTTPS + ICP 备案，依赖 U-02/U-03）
 *  - H5（开发预览）：走 dev 后端
 *
 * 注意：vue-tsc 不会剥离条件编译块，因此三块必须通过「唯一声明 + 各端覆盖」模式避免重复声明
 * （`let` 声明一次，条件编译块内分别赋值；编译器会剥离非当前端分支，最终只保留一份）。
 */

let API_BASE_URL = 'http://localhost:9000' // 默认：H5 开发

// #ifdef APP-PLUS
API_BASE_URL = 'https://api.<部署域名>' // TODO(U-02): 备案确认后替换；App 与小程序共用一个入口
// #endif

// #ifdef MP-WEIXIN
API_BASE_URL = 'https://api.<部署域名>' // TODO(U-03): 微信后台 request 合法域名白名单加入该域名
// #endif

export { API_BASE_URL }

/** 接口路径（对齐后端 /api/v1 冻结契约） */
export const API_PATHS = {
  loginJson: '/api/v1/auth/login-json',
  refresh: '/api/v1/auth/refresh',
  logout: '/api/v1/auth/logout',
  me: '/api/v1/auth/me',
} as const

/** 请求超时（ms） */
export const REQUEST_TIMEOUT = 15_000

/** access 有效期（与后端 ACCESS_TOKEN_EXPIRE_MINUTES=15 对齐，用于提前刷新判断，s） */
export const ACCESS_TOKEN_TTL = 15 * 60
