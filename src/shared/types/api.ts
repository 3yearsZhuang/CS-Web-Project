/**
 * CS-Mobile 客户端薄层 · 类型定义
 * 对齐后端 /api/v1 冻结契约（openapi.baseline.json 179/235），响应字段为 camelCase。
 */

/** 双 Token 对（后端 /auth/register /auth/login-json /auth/refresh 返回） */
export interface TokenPair {
  accessToken: string
  refreshToken: string
  tokenType: 'bearer'
  expiresIn: number
  requires2fa?: boolean
  twoFactorToken?: string
}

/** 当前用户响应（后端 /auth/me） */
export interface CurrentUser {
  user: {
    id: number
    email: string
    username: string
    // 其余字段按后端 MeResponse 扩展
    [key: string]: unknown
  }
  roles: string[]
  twoFactorEnabled: boolean
}

/** 登录请求（login-json：username + password） */
export interface LoginJsonRequest {
  username: string
  password: string
}

/** 刷新请求（/auth/refresh） */
export interface RefreshRequest {
  refreshToken: string
}

/** 统一错误体（对齐后端 normalizeError 约定） */
export interface ApiError {
  status: number
  code?: string
  message: string
  detail?: unknown
}
