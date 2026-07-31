/**
 * @file 图片文件校验工具
 *
 * 提供基于魔数（magic bytes）的图片格式校验，防止攻击者上传恶意文件但伪造 MIME 类型。
 *
 * 运行时边界：server-only（需要 Buffer 类型）。
 * 被 profile.ts（头像上传）与 forum/uploads.ts（论坛图片上传）共用。
 */

import 'server-only';

/**
 * 验证图片文件的魔数（前几个字节）
 *
 * 支持格式：JPEG、PNG、GIF、WebP。
 * 通过检查文件头字节判断真实格式，不信任客户端声明的 MIME 类型。
 */
export function validateImageMagicBytes(buf: Buffer): boolean {
  if (buf.length < 4) return false;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  )
    return true;

  // GIF: 47 49 46 38 (GIF8)
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return true;

  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf.length >= 12 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  )
    return true;

  return false;
}
