/**
 * @file 邮件发送服务
 *
 * 使用 nodemailer 发送邮件。开发环境（SMTP_HOST 为空时）回退到 console.log，
 * 将验证码输出到服务器终端，便于本地开发调试。
 *
 * 安全：
 *   - SMTP 凭据从环境变量读取，不硬编码
 *   - 邮件内容纯文本，不含 HTML（防 XSS）
 *   - 发件人地址由环境变量 SMTP_FROM 控制
 */
import nodemailer from 'nodemailer';
import 'server-only';

/**
 * SMTP transporter
 *
 * 当 SMTP_HOST 为空时返回 null，使用 console.log 回退（开发环境）。
 * 生产环境必须配置 SMTP_HOST 等环境变量。
 *
 * TLS 说明：
 *   macOS 上 Node.js 可能缺少系统 CA 证书链，导致 SMTP 连接时报
 *   "unable to get local issuer certificate"。设置 SMTP_TLS_SKIP_VERIFY=true
 *   可跳过证书验证（仅用于本地开发，生产环境必须通过 NODE_EXTRA_CA_CERTS
 *   正确配置 CA 证书）。
 */
const transporter = (() => {
  const host = process.env.SMTP_HOST;
  if (!host) return null;

  const tlsSkipVerify = process.env.SMTP_TLS_SKIP_VERIFY === 'true';

  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS || '',
        }
      : undefined,
    tls: tlsSkipVerify
      ? { rejectUnauthorized: false }
      : undefined,
  });
})();

/** 发件人地址，优先读取环境变量 */
const SMTP_FROM = process.env.SMTP_FROM || 'no-reply@fztbu.example';

/**
 * 发送纯文本邮件
 *
 * 开发环境（transporter 为 null）回退到 console.log，不实际发送邮件。
 */
async function sendMail(
  to: string,
  subject: string,
  text: string,
): Promise<void> {
  if (!transporter) {
    console.log(`[Mail] 验证码发送至 ${to}: ${text.match(/验证码是：(\d+)/)?.[1] ?? ''}`);
    return;
  }
  await transporter.sendMail({
    from: SMTP_FROM,
    to,
    subject,
    text,
  });
}

/**
 * 发送 6 位注册验证码邮件
 *
 * 邮件为纯文本，包含验证码与 10 分钟有效期提示。
 */
export async function sendVerificationCode(
  email: string,
  code: string,
): Promise<void> {
  const subject = '【FZTBU】注册验证码';
  const text = `您的注册验证码是：${code}

验证码有效期为 10 分钟，请尽快完成注册。

如非本人操作，请忽略此邮件。`;
  await sendMail(email, subject, text);
}
