/**
 * @file 通知铃铛组件 — 编辑式工业风格
 *
 * 设计参考：明日方舟 ak.hypergryph.com 的工业终端质感
 *
 * 设计原则：
 *   - 铃铛图标 + 未读红点 + 数字角标，与 ThemeToggle 同尺寸
 *   - 点击展开下拉面板，展示最近 5 条通知
 *   - 未读通知左侧琥珀色竖条标记，已读无
 *   - 底部"查看全部"链接 + "全部已读"按钮
 *
 * 视觉层次：
 *   - 铃铛按钮：与 ThemeToggle 相同高度，hover 变 primary 色
 *   - 未读红点：绝对定位右上角，琥珀色背景 + 白色数字
 *   - 下拉面板：border + bg-background，最大高度 400px 可滚动
 *   - 通知项：未读左侧 2px 琥珀色竖条，hover 背景微变
 *   - 类型标签：system/admin/activity 不同颜色小标签
 *
 * 移动端兼容：
 *   - 下拉面板宽度自适应，最小宽度 280px
 *   - 点击外部 / Esc 关闭
 *   - 未登录时不显示组件
 */
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { Bell } from 'lucide-react';

/** 通知类型 */
type NotificationType = 'system' | 'admin' | 'activity';

/** 通知数据结构 */
interface Notification {
  id: string;
  title: string;
  content: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
  senderId: string;
}

/** 未读数量响应 */
interface UnreadCountResponse {
  unreadCount: number;
}

/** 通知列表响应 */
interface NotificationsResponse {
  notifications: Notification[];
}

/** 类型标签颜色映射 */
const TYPE_STYLES: Record<NotificationType, { label: string; className: string }> = {
  system: {
    label: 'SYS',
    className: 'text-[var(--primary)] bg-[var(--primary)]/10',
  },
  admin: {
    label: 'ADM',
    className: 'text-red-500 bg-red-500/10',
  },
  activity: {
    label: 'ACT',
    className: 'text-emerald-500 bg-emerald-500/10',
  },
};

/** 下拉面板 variants — 与 UserMenu 动画风格一致 */
const listVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.04, delayChildren: 0.04 },
  },
  exit: {
    opacity: 0,
    transition: { staggerChildren: 0.02, staggerDirection: -1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: -6, filter: 'blur(4px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const },
  },
  exit: {
    opacity: 0,
    y: -3,
    filter: 'blur(2px)',
    transition: { duration: 0.12 },
  },
};

/** 格式化相对时间 */
function formatRelativeTime(dateStr: string): string {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const diff = now - date;

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  if (hours < 24) return `${hours} 小时前`;
  if (days < 7) return `${days} 天前`;
  return new Date(dateStr).toLocaleDateString('zh-CN');
}

export function NotificationBell() {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const bellRef = useRef<HTMLDivElement>(null);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications/unread-count');
      if (!res.ok) {
        if (res.status === 401) {
          setIsLoggedIn(false);
          return;
        }
        return;
      }
      const data: UnreadCountResponse = await res.json();
      setUnreadCount(data.unreadCount ?? 0);
      setIsLoggedIn(true);
    } catch {
      // 静默失败
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await fetch('/api/notifications?page_size=5');
      if (!res.ok) return;
      const data: NotificationsResponse = await res.json();
      setNotifications(data.notifications ?? []);
    } catch {
      // 静默失败
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount]);

  useEffect(() => {
    if (open) {
      fetchNotifications();
    }
  }, [open, fetchNotifications]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open]);

  const handleToggle = () => {
    setOpen((v) => !v);
  };

  const handleMarkRead = async (id: string) => {
    const notification = notifications.find((n) => n.id === id);
    if (!notification || notification.isRead) return;

    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      await fetch(`/api/notifications/${id}/read`, { method: 'POST' });
    } catch {
      // 失败回滚
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: false } : n)),
      );
      setUnreadCount((prev) => prev + 1);
    }
  };

  const handleMarkAllRead = async () => {
    const unreadNotifications = notifications.filter((n) => !n.isRead);
    if (unreadNotifications.length === 0) return;

    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    const prevCount = unreadCount;
    setUnreadCount(0);

    try {
      const res = await fetch('/api/notifications/read-all', { method: 'POST' });
      if (!res.ok) throw new Error('failed');
    } catch {
      setNotifications((prev) =>
        prev.map((n) =>
          unreadNotifications.some((u) => u.id === n.id)
            ? { ...n, isRead: false }
            : n,
        ),
      );
      setUnreadCount(prevCount);
    }
  };

  const displayCount = unreadCount > 99 ? '99+' : unreadCount;

  if (isLoggedIn === false) {
    return null;
  }

  if (isLoggedIn === null) {
    return (
      <button
        type="button"
        className="flex items-center justify-center w-8 h-8 text-[var(--muted-foreground)] opacity-50"
        aria-hidden
      >
        <Bell className="w-3.5 h-3.5" strokeWidth={1.5} />
      </button>
    );
  }

  return (
    <div ref={bellRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        className="relative flex items-center justify-center w-8 h-8 text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors focus-amber"
        aria-label="通知"
        aria-expanded={open}
        title="通知"
      >
        <Bell className="w-3.5 h-3.5" strokeWidth={1.5} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] px-[3px] flex items-center justify-center bg-[var(--primary)] text-[var(--primary-foreground)] text-[9px] meta-mono leading-none rounded-full">
            {displayCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={listVariants}
            className="absolute right-0 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 top-[calc(100%+8px)] z-50 w-[85vw] sm:w-auto sm:min-w-[320px] sm:max-w-[380px] max-h-[70vh] border border-[var(--border)] bg-[var(--background)] shadow-lg"
          >
            <motion.div
              variants={itemVariants}
              className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]"
            >
              <div className="meta-mono text-[10px] text-[var(--muted-foreground)]">
                [ Notifications ]
              </div>
              <span className="meta-mono text-[10px] text-[var(--primary)]">
                {unreadCount} 未读
              </span>
            </motion.div>

            <div className="max-h-[400px] overflow-y-auto">
              {loadingList ? (
                <motion.div
                  variants={itemVariants}
                  className="px-4 py-8 text-center text-[var(--muted-foreground)] text-[12px]"
                >
                  加载中...
                </motion.div>
              ) : notifications.length === 0 ? (
                <motion.div
                  variants={itemVariants}
                  className="px-4 py-8 text-center text-[var(--muted-foreground)] text-[12px]"
                >
                  暂无通知
                </motion.div>
              ) : (
                notifications.map((notification) => {
                  const typeStyle = TYPE_STYLES[notification.type];
                  return (
                    <motion.button
                      key={notification.id}
                      variants={itemVariants}
                      onClick={() => handleMarkRead(notification.id)}
                      className={`w-full text-left px-4 py-3 hover:bg-[var(--primary)]/[0.06] transition-colors border-b border-[var(--border)] last:border-b-0 relative ${
                        !notification.isRead ? 'pl-[18px]' : ''
                      }`}
                    >
                      {!notification.isRead && (
                        <span className="absolute left-0 top-0 bottom-0 w-[2px] bg-[var(--primary)]" />
                      )}
                      <div className="flex items-start gap-2">
                        <span
                          className={`meta-mono text-[9px] px-1.5 py-0.5 shrink-0 ${typeStyle.className}`}
                        >
                          {typeStyle.label}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-[13px] text-[var(--foreground)] truncate">
                            {notification.title}
                          </div>
                          <div className="mt-1 meta-mono text-[10px] text-[var(--muted-foreground)]">
                            {formatRelativeTime(notification.createdAt)}
                          </div>
                        </div>
                      </div>
                    </motion.button>
                  );
                })
              )}
            </div>

            <motion.div
              variants={itemVariants}
              className="flex items-center justify-between px-4 py-2 border-t border-[var(--border)]"
            >
              <Link
                href="/notifications"
                className="meta-mono text-[11px] text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors"
                onClick={() => setOpen(false)}
              >
                查看全部 →
              </Link>
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={unreadCount === 0}
                className="meta-mono text-[11px] text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                全部已读
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
