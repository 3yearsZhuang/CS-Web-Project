/**
 * CS-Mobile 客户端薄层 · 统一 ApiClient
 * 能力（对齐系统设计 §3 跨模块公共能力 X-01~06、UserStory US-6）：
 *  - 统一 Bearer 注入（Authorization: Bearer accessToken）
 *  - 401 静默刷新：调 /auth/refresh 换新双 token 并重试一次
 *  - 并发单飞：刷新中并发的请求合并等待同一次刷新（防令牌风暴）
 *  - 防循环：刷新自身失败/无 refresh 时不重试，清态并抛错
 *  - 错误归一化：统一抛出 ApiError
 */

import { API_BASE_URL, API_PATHS, REQUEST_TIMEOUT } from '@/shared/config'
import type { ApiError, RefreshRequest, TokenPair } from '@/shared/types/api'
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from '@/shared/utils/storage'

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: unknown
  /** 跳过鉴权（登录/注册/刷新等公开端点） */
  skipAuth?: boolean
  /** 禁止自动 401 刷新（刷新端点自身用） */
  noRefresh?: boolean
}

interface UniRequestResult {
  statusCode: number
  data: unknown
}

/** 刷新中共享的 Promise（并发单飞） */
let refreshPromise: Promise<string> | null = null

function requestRaw(options: RequestOptions & { path: string }): Promise<UniRequestResult> {
  const header: Record<string, string> = { 'Content-Type': 'application/json' }
  if (!options.skipAuth) {
    const token = getAccessToken()
    if (token) header.Authorization = `Bearer ${token}`
  }

  return new Promise((resolve, reject) => {
    uni.request({
      url: `${API_BASE_URL}${options.path}`,
      method: options.method ?? 'GET',
      data: options.data as never,
      header,
      timeout: REQUEST_TIMEOUT,
      success: (res) => resolve({ statusCode: res.statusCode, data: res.data }),
      fail: (err) => reject(normalizeTransportError(err)),
    })
  })
}

/** 统一刷新（单飞）：并发请求合并为一次 /auth/refresh */
function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise
  refreshPromise = (async () => {
    const refreshToken = getRefreshToken()
    if (!refreshToken) throw httpError(401, 'AUTH_NO_REFRESH', '登录态已失效，请重新登录')
    const res = await requestRaw({
      path: API_PATHS.refresh,
      method: 'POST',
      data: { refreshToken } satisfies RefreshRequest,
      skipAuth: true,
      noRefresh: true,
    })
    const body = res.data as Partial<TokenPair> & { error?: string }
    if (res.statusCode !== 200 || !body.accessToken || !body.refreshToken) {
      clearTokens()
      throw httpError(res.statusCode, 'AUTH_REFRESH_FAILED', body.error || '刷新令牌失败，请重新登录')
    }
    setTokens(body.accessToken, body.refreshToken)
    return body.accessToken
  })().finally(() => {
    refreshPromise = null
  })
  return refreshPromise
}

/** 主请求：鉴权 + 401 静默刷新重试一次 */
export async function request<T>(options: RequestOptions & { path: string }): Promise<T> {
  const doRequest = (): Promise<T> =>
    requestRaw(options).then((res) => {
      if (res.statusCode >= 200 && res.statusCode < 300) return res.data as T
      throw httpError(res.statusCode, undefined, (res.data as { message?: string })?.message || '请求失败')
    })

  try {
    return await doRequest()
  } catch (err) {
    const e = err as ApiError
    // 401 且允许刷新且存在 refresh → 静默刷新后重试一次
    if (e.status === 401 && !options.noRefresh && getRefreshToken()) {
      await refreshAccessToken()
      return doRequest()
    }
    // 401 且刷新不可用 → 清态（用户需重新登录）
    if (e.status === 401 && !options.skipAuth) clearTokens()
    throw err
  }
}

function normalizeTransportError(err: unknown): ApiError {
  return httpError(0, 'NETWORK_ERROR', (err as { errMsg?: string })?.errMsg || '网络异常，请稍后重试')
}

function httpError(status: number, code: string | undefined, message: string): ApiError {
  return { status, code, message }
}

export const api = {
  get<T>(path: string, options?: Omit<RequestOptions, 'method'>): Promise<T> {
    return request<T>({ ...options, path, method: 'GET' })
  },
  post<T>(path: string, data?: unknown, options?: Omit<RequestOptions, 'method' | 'data'>): Promise<T> {
    return request<T>({ ...options, path, method: 'POST', data })
  },
  put<T>(path: string, data?: unknown, options?: Omit<RequestOptions, 'method' | 'data'>): Promise<T> {
    return request<T>({ ...options, path, method: 'PUT', data })
  },
  delete<T>(path: string, options?: Omit<RequestOptions, 'method'>): Promise<T> {
    return request<T>({ ...options, path, method: 'DELETE' })
  },
}

/** 便捷导出：认证端点 */
export { API_PATHS, clearTokens, getRefreshToken, refreshAccessToken }
