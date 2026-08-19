/**
 * CS-Mobile 客户端薄层 · 认证服务
 * 对齐后端 /api/v1 冻结契约（D13/D22 认证端点）：
 *  - loginJson: POST /auth/login-json（username+password，2FA 感知）
 *  - logout: POST /auth/logout（撤销 refresh + access 黑名单）
 *  - me: GET /auth/me（当前用户）
 */

import { api, API_PATHS } from '@/shared/api/client'
import type { CurrentUser, LoginJsonRequest, TokenPair } from '@/shared/types/api'
import { clearTokens, setTokens } from '@/shared/utils/storage'

/** 登录（2FA 未启用直接返回双 token；已启用返回预认证 twoFactorToken） */
export async function login(credentials: LoginJsonRequest): Promise<TokenPair> {
  const pair = await api.post<TokenPair>(API_PATHS.loginJson, credentials, { skipAuth: true })
  if (pair.accessToken && pair.refreshToken && !pair.requires2fa) {
    setTokens(pair.accessToken, pair.refreshToken)
  }
  return pair
}

/** 登出：撤销 refresh + 当前 access 入黑名单；本地清态 */
export async function logout(): Promise<void> {
  try {
    await api.post<{ ok: boolean }>(API_PATHS.logout, {}, { noRefresh: true })
  } finally {
    clearTokens()
  }
}

/** 当前用户 */
export function fetchMe(): Promise<CurrentUser> {
  return api.get<CurrentUser>(API_PATHS.me)
}
