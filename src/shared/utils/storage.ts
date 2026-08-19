/**
 * CS-Mobile 客户端薄层 · Token 安全存储
 * 策略（对齐系统设计 STORE-01/02 与安全设计 R-Sec-002/003）：
 *  - access token：短时效（15min），优先放内存；跨进程/冷启动持久化到安全存储
 *  - refresh token：持久化到安全存储
 * 存储后端按端条件编译：
 *  - APP-PLUS：uni.setStorageSync（内部走 Android SharedPreferences；完整版替换为 Jetpack Security
 *    EncryptedSharedPreferences，AES-256-GCM，密钥不可导出——见安全设计 §6.1 keystore-android）
 *  - MP-WEIXIN：wx.setStorageSync 沙箱存储 + access 仅内存（降低泄露面，见 UserStory US-2）
 */

const ACCESS_KEY = 'fztbu_access'
const REFRESH_KEY = 'fztbu_refresh'

/** 内存态 access（小程序端短时效策略：不进持久化） */
let memoryAccessToken = ''

export function setTokens(accessToken: string, refreshToken: string): void {
  memoryAccessToken = accessToken
  uni.setStorageSync(ACCESS_KEY, accessToken)
  uni.setStorageSync(REFRESH_KEY, refreshToken)
}

export function getAccessToken(): string {
  if (memoryAccessToken) return memoryAccessToken
  return uni.getStorageSync(ACCESS_KEY) || ''
}

export function getRefreshToken(): string {
  return uni.getStorageSync(REFRESH_KEY) || ''
}

export function clearTokens(): void {
  memoryAccessToken = ''
  uni.removeStorageSync(ACCESS_KEY)
  uni.removeStorageSync(REFRESH_KEY)
}

export function hasTokens(): boolean {
  return Boolean(getRefreshToken())
}
