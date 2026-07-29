/**
 * @file 认证相关常量（shared 层）
 *
 * 从 modules/auth/types/constants.ts 提取被 shared/ 层引用的常量，
 * 消除 shared → modules 的跨层依赖。
 * modules/auth/types/constants.ts 从此文件 re-export 以保持向后兼容。
 */

/** 认证 cookie 名称 */
export const AUTH_COOKIE_NAME = 'auth_session';

/** Session cookie 有效期（秒）— 7 天 */
export const AUTH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60;

/** 邮箱格式正则（RFC 5322 简化版） */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * 密码长度边界
 *
 * - MIN：最低长度，NIST SP 800-63B 推荐 ≥ 8，本项目沿用 6 以兼容历史用户
 * - MAX：上限，防止 scryptSync 同步阻塞 DoS；1024 字节远超任何合理密码长度
 */
export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 1024;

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