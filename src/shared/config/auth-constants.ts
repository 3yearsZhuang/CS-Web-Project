/**
 * @file 认证相关常量（shared 层）
 *
 * 从 modules/auth/types/constants.ts 提取被 shared/ 层引用的常量，
 * 消除 shared → modules 的跨层依赖。
 * modules/auth/types/constants.ts 从此文件 re-export 以保持向后兼容。
 */

/**
 * 认证 cookie 名称
 *
 * 安全：生产环境使用 `__Host-` 前缀，浏览器将强制要求 Secure + Path=/ + 无 Domain，
 * 额外保障 cookie 属性不被篡改。开发环境因 HTTP（COOKIE_SECURE=false）无法满足
 * `__Host-` 前缀的 Secure 要求，使用无前缀名称。
 */
export const AUTH_COOKIE_NAME =
  process.env.NODE_ENV === 'production' ? '__Host-auth_session' : 'auth_session';

/** Session cookie 有效期（秒）— 7 天 */
export const AUTH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60;

/**
 * OAuth 2FA 预认证 cookie 名称
 *
 * 安全：OAuth 流程中 2FA 预认证 token 通过此 HttpOnly cookie 传递，
 * 而非 URL query，避免经 Referer 头、浏览器历史、服务端日志泄漏。
 * 使用 `__Host-` 前缀强制 Secure + Path=/ + 无 Domain，浏览器拒绝
 * 任何不满足该约束的写入。
 *
 * 有效期与 2FA token 一致（5 分钟），verify 后立即清除。
 */
export const OAUTH_2FA_COOKIE_NAME = '__Host-oauth_2fa';

/** OAuth 2FA 预认证 cookie 有效期（秒）— 5 分钟，与 TWO_FACTOR_TOKEN_TTL_MS 一致 */
export const OAUTH_2FA_COOKIE_MAX_AGE = 5 * 60;

/** 邮箱格式正则（RFC 5322 简化版） */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * 密码长度边界
 *
 * - MIN：最低长度，NIST SP 800-63B 推荐 ≥ 8，已从 6 提升至 8
 * - MAX：上限，防止 scryptSync 同步阻塞 DoS；1024 字节远超任何合理密码长度
 */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 1024;

/**
 * 密码复杂度策略
 *
 * - REQUIRE_UPPER：是否要求至少 1 个大写字母
 * - REQUIRE_LOWER：是否要求至少 1 个小写字母
 * - REQUIRE_DIGIT：是否要求至少 1 个数字
 * - REQUIRE_SYMBOL：是否要求至少 1 个特殊字符（非字母数字）
 *
 * 默认全部开启，符合 NIST SP 800-63B 附录 A 的基线建议。
 */
export const PASSWORD_COMPLEXITY = {
  requireUpper: true,
  requireLower: true,
  requireDigit: true,
  requireSymbol: true,
} as const;

/**
 * 历史密码复用检测
 *
 * PASSWORD_HISTORY_LIMIT：检查最近 N 次历史密码，新密码不能与其中任意一个相同。
 * 设为 0 可禁用历史检测。
 */
export const PASSWORD_HISTORY_LIMIT = 5;

/**
 * 允许的请求来源（Origin / Referer 白名单）
 *
 * 用于 POST 端点的 Login CSRF 防御。优先读取 ALLOWED_ORIGINS 环境变量（逗号分隔）。
 *
 * 生产环境（NODE_ENV=production）必须配置 ALLOWED_ORIGINS，否则服务拒绝启动。
 * 开发环境默认允许 localhost 与局域网 IP 地址。
 *
 * 示例：`ALLOWED_ORIGINS=https://example.com,https://www.example.com`
 */
export const ALLOWED_ORIGINS = ((): string[] => {
  const env = process.env.ALLOWED_ORIGINS;
  if (env) {
    return env.split(',').map((s) => s.trim()).filter(Boolean);
  }
  if (process.env.NODE_ENV === 'production') {
    console.error(
      '[FATAL] ALLOWED_ORIGINS 环境变量未配置。生产环境必须设置此变量以启用 Origin 白名单校验。\n' +
      '  示例: ALLOWED_ORIGINS=https://example.com,https://www.example.com'
    );
    process.exit(1);
  }
  const origins = ['http://localhost:2333', 'http://localhost:3000'];
  try {
    // 此文件被客户端代码（login/profile 页面）导入以获取 PASSWORD_MIN_LENGTH 等纯常量，
    // 因此不能用静态 `import 'node:os'`（浏览器 bundle 无法解析）。
    // require() 包在 try/catch 中：服务端成功获取网卡 IP，客户端静默失败回退默认白名单。
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const interfaces = (require('os') as typeof import('os')).networkInterfaces();
    for (const addrs of Object.values(interfaces)) {
      if (!addrs) continue;
      for (const addr of addrs) {
        if (addr.family === 'IPv4' && !addr.internal) {
          origins.push(`http://${addr.address}:2333`);
        }
      }
    }
  } catch {
    // 获取网络接口失败时保持默认白名单
  }
  return origins;
})();

/**
 * 是否启用生产环境 Cookie Secure 标志
 *
 * 仅在 NODE_ENV=production 时启用，dev 环境 HTTP 下不启用避免 cookie 永不写入。
 */
export const COOKIE_SECURE = process.env.NODE_ENV === 'production';