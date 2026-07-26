/**
 * @file 共享工具函数 — 日期格式化、字符串工具等
 *
 * 原则：
 *   - 纯函数，无副作用
 *   - 前后端均可安全导入（不依赖浏览器 API）
 *   - 统一项目中所有重复的日期格式化逻辑
 */

/**
 * 格式化 ISO 日期为 YYYY.MM.DD
 *
 * 用法：formatDate('2025-01-15T12:00:00Z') → '2025.01.15'
 */
export function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}.${m}.${day}`;
  } catch {
    return iso;
  }
}

/**
 * 格式化 ISO 日期为 YYYY.MM.DD HH:MM
 *
 * 用法：formatDateTime('2025-01-15T12:30:00Z') → '2025.01.15 20:30'
 */
export function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${y}.${m}.${day} ${hh}:${mm}`;
  } catch {
    return iso;
  }
}

/**
 * 格式化 ISO 日期为相对时间描述
 *
 * 用法：
 *   formatRelativeTime('2025-01-15T12:30:00Z') → '刚刚' / '5 分钟前' / '3 小时前' / '2 天前' / '2025/01/15'
 */
export function formatRelativeTime(dateStr: string): string {
  try {
    const now = Date.now();
    const date = new Date(dateStr).getTime();
    if (isNaN(date)) return dateStr;

    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes} 分钟前`;
    if (hours < 24) return `${hours} 小时前`;
    if (days < 7) return `${days} 天前`;

    return new Date(dateStr).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    return dateStr;
  }
}