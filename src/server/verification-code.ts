/**
 * @file 注册验证码服务
 *
 * 安全设计（identity-and-secrets specialist）：
 *   - 验证码为 6 位数字
 *   - 哈希存储（HMAC-SHA256），不存明文
 *   - 有效期 10 分钟
 *   - 使用后立即标记为 used（撤销）
 *   - 同一邮箱的未使用验证码在发送新验证码时自动失效
 *   - 过期验证码在查询/生成时自动清理
 *
 * 性能考量：
 *   使用 HMAC-SHA256（而非 scrypt）哈希验证码。验证码为 6 位数字（1M 种可能），
 *   有效期仅 10 分钟，且 send-code 接口有速率限制（3/min/IP+email），
 *   暴力破解不可行。HMAC-SHA256 是 O(1) 运算，避免 scrypt 的 CPU 密集特性
 *   被用于 DoS 放大攻击。
 */
import crypto from 'node:crypto';
import { getDb, cleanupExpiredData } from './db';
import { sendVerificationCode } from './mail';

/**
 * HMAC 签名密钥
 *
 * 复用 AUTH_SESSION_SECRET（与 session 签名同一密钥），未设置时使用进程级随机密钥。
 * 数据库泄露时，攻击者无法从 HMAC 值反推验证码（需密钥）。
 *
 * 使用 globalThis 缓存随机密钥，确保同一进程中所有模块实例使用同一密钥
 * （解决 Next.js dev mode 重新加载模块导致密钥不一致的问题）。
 */
const CODE_HMAC_SECRET = process.env.AUTH_SESSION_SECRET || (() => {
  const key = '__FZTBU_CODE_HMAC_SECRET__';
  const g = globalThis as Record<string, unknown>;
  if (typeof g[key] === 'string') return g[key] as string;
  const secret = crypto.randomBytes(32).toString('hex');
  g[key] = secret;
  return secret;
})();

/** 验证码记录行结构 */
interface VerificationCodeRow {
  id: string;
  email: string;
  code_hash: string;
  expires_at: string;
  used: number;
  created_at: string;
}

/**
 * 使用 HMAC-SHA256 哈希验证码
 *
 * @returns HMAC hex 字符串
 */
function hashCode(code: string): string {
  return crypto.createHmac('sha256', CODE_HMAC_SECRET).update(code).digest('hex');
}

/**
 * 校验验证码是否匹配哈希（恒定时间比较）
 */
function verifyHashCode(code: string, stored: string): boolean {
  const actual = hashCode(code);
  if (actual.length !== stored.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(actual), Buffer.from(stored));
  } catch {
    return false;
  }
}

/**
 * 生成 6 位随机数字验证码
 *
 * 流程：
 *   1. 清理过期验证码（控制表膨胀）
 *   2. 将该邮箱所有未使用验证码标记为 used（旧码失效）
 *   3. 生成 6 位随机数字
 *   4. 哈希后存 DB，有效期 10 分钟
 *   5. 调用 sendVerificationCode 发送邮件
 *
 * @returns 明文验证码（仅用于日志，开发环境会输出到控制台）
 */
export async function generateCode(email: string): Promise<string> {
  const db = getDb();
  const normalizedEmail = email.toLowerCase();

  // 1. 清理过期验证码（V8 修复：generateCode 也清理，不仅依赖 verifyCode）
  cleanupExpiredData(db);

  // 2. 旧码失效（同一邮箱的未使用验证码自动失效）
  db.prepare(
    'UPDATE verification_codes SET used = 1 WHERE email = ? AND used = 0',
  ).run(normalizedEmail);

  // 3. 生成 6 位随机数字（使用 crypto.randomInt 避免 Math.random 的非密码学安全性）
  const code = String(crypto.randomInt(100000, 1000000));

  // 4. 哈希存储
  const id = crypto.randomUUID();
  const codeHash = hashCode(code);
  db.prepare(
    `INSERT INTO verification_codes (id, email, code_hash, expires_at)
     VALUES (?, ?, ?, datetime('now', '+10 minutes'))`,
  ).run(id, normalizedEmail, codeHash);

  // 5. 发送邮件
  await sendVerificationCode(normalizedEmail, code);

  return code;
}

/**
 * 校验验证码
 *
 * 流程：
 *   1. 自动清理过期验证码
 *   2. 查询最新未使用且未过期的验证码
 *   3. 对比哈希
 *   4. 校验成功后标记为 used（撤销，防重放）
 *
 * @returns true 表示校验成功
 */
export function verifyCode(email: string, code: string): boolean {
  const db = getDb();
  const normalizedEmail = email.toLowerCase();

  // 1. 清理过期验证码
  db.prepare(
    "DELETE FROM verification_codes WHERE expires_at < datetime('now')",
  ).run();

  // 2. 查询最新未使用且未过期的验证码
  const row = db
    .prepare(
      `SELECT * FROM verification_codes
       WHERE email = ? AND used = 0 AND expires_at > datetime('now')
       ORDER BY created_at DESC LIMIT 1`,
    )
    .get(normalizedEmail) as VerificationCodeRow | undefined;

  if (!row) return false;

  // 3. 对比哈希
  const ok = verifyHashCode(code, row.code_hash);
  if (!ok) return false;

  // 4. 标记为 used（撤销，防重放）
  db.prepare('UPDATE verification_codes SET used = 1 WHERE id = ?').run(row.id);
  return true;
}
