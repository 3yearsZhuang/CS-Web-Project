/**
 * @file 管理员用户管理页面（/admin）
 *
 * 设计原则：
 *   - 极简编辑式 — 数字章节标记 + 12 栏栅格 + 工业双斜杠
 *   - 终端式表格 — 直角边框 + 等宽元数据 + 发丝线分隔
 *   - 就地管控 — 搜索 / 筛选 / 分页 / 行内操作，无跳转
 *   - 影院级动效 — StaggerContainer / RevealTitle / RevealItem 交错揭示
 *
 * 视觉层次：
 *   [01] — Users      →  标题 + 子视图切换（用户列表 / 重置申请）
 *   ─────────────────────────────────────────
 *   子视图 A：用户列表
 *     工具栏（搜索 / 角色筛选 / 状态筛选）
 *     表格（email / 显示名 / 角色 / 状态 / 创建时间 / 操作）
 *     分页（上一页 / 下一页 + 页码）
 *     模态框（编辑 / 重置密码 / 删除确认）
 *   子视图 B：密码重置申请
 *     工具栏（状态筛选）+ 表格（邮箱 / 状态 / 申请时间 / 处理时间 / 备注 / 操作）
 *     模态框（批准确认 / 拒绝备注）
 *
 *   [02] — Activities   →  工具栏（类别筛选 / 新建）+ 表格（标题 / 类别 / 月份年份 / 状态 / 排序 / 更新时间 / 操作）
 *   模态框（创建 / 编辑 / 删除确认 · 含 Details Markdown 详情）
 *
 *   [03] — Notifications →  群发表单（标题 / 正文）+ 群发历史列表（类型 / 收件人 / 时间）
 *
 *   [04] — Forum       →  版块管理（新建 / 编辑 / 删除）+ 主题审核（隐藏 / 恢复 / 置顶 / 加精 / 硬删除）
 *
 * 数据流：
 *   - GET /api/auth/me                      获取当前用户（管理员校验 + 自身 id）
 *   - GET /api/admin/users                  用户列表（搜索 / 筛选 / 分页）
 *   - PUT /api/admin/users/:id              更新用户资料 / 角色 / 启用状态
 *   - POST /api/admin/users/:id/reset-password   重置密码
 *   - DELETE /api/admin/users/:id           删除用户
 *   - GET /api/admin/password-resets        密码重置申请列表（状态筛选）
 *   - POST /api/admin/password-resets/:id/approve  批准（密码重置为 FZTBU_CS）
 *   - POST /api/admin/password-resets/:id/reject   拒绝
 *   - GET /api/admin/events                 活动列表（类别筛选）
 *   - POST /api/admin/events                创建活动（自动同步站内通知）
 *   - PUT /api/admin/events/:id             更新活动
 *   - DELETE /api/admin/events/:id          删除活动
 *   - GET /api/admin/notifications          群发历史
 *   - POST /api/admin/notifications         群发通知
 *   - GET    /api/admin/forum/categories    版块列表
 *   - POST   /api/admin/forum/categories    新建版块
 *   - PUT    /api/admin/forum/categories/[id]  更新版块
 *   - DELETE /api/admin/forum/categories/[id]  删除版块
 *   - GET    /api/admin/forum/topics        主题列表（含 hidden）
 *   - POST   /api/admin/forum/topics/[id]/hide|restore|pin|feature  主题操作
 *   - DELETE /api/admin/forum/topics/[id]   硬删除主题
 *
 * 访问控制：
 *   - 客户端组件，未登录（401）重定向到 /login
 *   - 非管理员（role !== 'admin'）显示无权限提示
 *   - 对自身禁用编辑 / 删除按钮（服务端亦做自我保护）
 *
 * 移动端兼容：
 *   - clamp 字号自适应
 *   - 12 栏栅格在小屏塌缩为单列
 *   - 表格在小屏退化为卡片列表
 *   - 模态框全屏适配，表单单列
 */
'use client';

import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { StaggerContainer, RevealTitle, RevealItem } from '@/components/motion-primitives';
import { FloatingCapsuleSidebar, type CapsuleTab } from '@/components/floating-capsule-sidebar';
import { Avatar } from '@/components/avatar';
import { AdminForumPanel } from '@/components/forum/admin-forum-panel';
import { MarkdownEditorBase } from '@/components/forum/markdown-editor-base';
import { MarkdownRenderer } from '@/components/forum/markdown-renderer';
import { useToast, ToastProvider } from '@/components/toast';
import { USER_LIMITS, isValidHttpUrl as isValidUrl } from '@/lib/shared/user-fields';
import { PASSWORD_MIN_LENGTH } from '@/lib/shared/auth-constants';
import { INPUT_CLASS } from '@/lib/shared/ui-constants';
import { formatDate } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';

/* ============= 类型定义 ============= */

type UserRole = 'user' | 'admin' | 'root';

interface SafeUser {
  id: string;
  email: string;
  displayName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  avatarType: string;
  githubUrl: string | null;
  websiteUrl: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface UserListResult {
  users: SafeUser[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** 密码重置申请记录 */
interface PasswordResetRequest {
  id: string;
  email: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_id: string | null;
  admin_note: string | null;
  created_at: string;
  resolved_at: string | null;
}

/** 审计日志项（与后端 AdminAction 一致） */
interface AdminAction {
  id: string;
  adminId: string;
  adminEmail: string | null;
  adminDisplayName: string | null;
  action: string;
  targetUserId: string | null;
  targetEmail: string | null;
  targetDisplayName: string | null;
  details: string | null;
  createdAt: string;
}

/** 活动项（与后端 EventItem 一致） */
interface EventItem {
  id: string;
  category: 'plan' | 'archive';
  month: string | null;
  date: string | null;
  title: string;
  description: string | null;
  status: 'upcoming' | 'ongoing' | 'ended' | null;
  year: string | null;
  topics: string[];
  tags: string[];
  sortOrder: number;
  isPinned: boolean;
  capacity: number;
  contentMarkdown: string | null;
  registrationFields: RegistrationFieldDef[];
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/** 自定义报名表单字段定义 */
interface RegistrationFieldDef {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox';
  required: boolean;
  options?: string[];
}

/** 活动编辑表单 */
interface EventForm {
  category: 'plan' | 'archive';
  month: string;
  date: string;
  title: string;
  description: string;
  status: 'upcoming' | 'ongoing' | 'ended' | '';
  year: string;
  topicsStr: string;
  tagsStr: string;
  sortOrder: number;
  isPinned: boolean;
  capacity: number;
  contentMarkdown: string;
  registrationFields?: RegistrationFieldDef[];
}

/** 报名记录 */
interface RegistrationRecord {
  id: string;
  userId: string;
  eventId: string;
  status: 'registered' | 'cancelled' | 'waitlisted';
  formData: Record<string, string> | null;
  registeredAt: string;
  cancelledAt: string | null;
  /** 报名者邮箱（JOIN 查询） */
  email?: string;
  /** 报名者显示名（JOIN 查询） */
  displayName?: string;
}

/** 年份分组 */
interface YearGroup {
  year: string;
  events: EventItem[];
}

/* ============= 常量与工具 ============= */

/** 表单字段长度限制（前后端共享 USER_LIMITS；密码长度沿用 auth-constants） */
const LIMITS = {
  ...USER_LIMITS,
  PASSWORD_MIN: PASSWORD_MIN_LENGTH,
} as const;

const PAGE_SIZE = 50;

/** 角色中文标签 */
function roleLabel(role: UserRole): string {
  return role === 'root' ? '超级管理员' : role === 'admin' ? '管理员' : '普通用户';
}

/** 密码重置申请状态中文标签 */
function resetStatusLabel(status: PasswordResetRequest['status']): string {
  return status === 'pending' ? '待处理' : status === 'approved' ? '已批准' : '已拒绝';
}

/* ============= 状态类型 ============= */

type RoleFilter = 'all' | UserRole;
type ActiveFilter = 'all' | 'active' | 'inactive';

interface EditForm {
  displayName: string;
  bio: string;
  githubUrl: string;
  websiteUrl: string;
  role: UserRole;
  isActive: boolean;
}

type Modal =
  | { type: 'none' }
  | { type: 'edit'; user: SafeUser }
  | { type: 'reset'; user: SafeUser }
  | { type: 'resetDefault'; user: SafeUser }
  | { type: 'delete'; user: SafeUser }
  | { type: 'disable'; user: SafeUser }
  | { type: 'approve'; request: PasswordResetRequest }
  | { type: 'reject'; request: PasswordResetRequest }
  | { type: 'eventCreate' }
  | { type: 'eventEdit'; event: EventItem }
  | { type: 'eventDelete'; event: EventItem }
  | { type: 'eventRegistrations'; event: EventItem }
  | { type: 'logDelete'; action: AdminAction }
  | { type: 'logDeleteBatch' };

type AdminTab = 'users' | 'events' | 'notifications' | 'forum' | 'logs';
type UserSubView = 'list' | 'resets';
type ResetStatusFilter = 'all' | 'pending' | 'approved' | 'rejected';
type EventCategoryFilter = 'all' | 'plan' | 'archive';

/* ============= 页面组件 ============= */

export default function AdminPage() {
  const router = useRouter();

  // 当前登录用户（管理员校验 + 自身 id）
  const [currentUser, setCurrentUser] = useState<SafeUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  // 列表数据
  const [users, setUsers] = useState<SafeUser[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  // 筛选 / 搜索
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('all');

  // 模态框
  const [modal, setModal] = useState<Modal>({ type: 'none' });
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [resetPassword, setResetPassword] = useState('');
  const [resetSaving, setResetSaving] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const [deleteSaving, setDeleteSaving] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Toast 反馈
  const { pushToast } = useToast();

  // Tab 切换（用户管理 / 活动管理）
  const [activeTab, setActiveTab] = useState<AdminTab>('users');

  // 用户管理子视图（用户列表 / 重置申请）
  const [userSubView, setUserSubView] = useState<UserSubView>('list');

  // 密码重置申请
  const [resetRequests, setResetRequests] = useState<PasswordResetRequest[]>([]);
  const [resetStatusFilter, setResetStatusFilter] = useState<ResetStatusFilter>('pending');
  const [resetListLoading, setResetListLoading] = useState(false);
  const [resetListError, setResetListError] = useState<string | null>(null);
  const [resetActionLoading, setResetActionLoading] = useState(false);
  const [resetActionError, setResetActionError] = useState<string | null>(null);
  const [approveNote, setApproveNote] = useState('');
  const [rejectNote, setRejectNote] = useState('');

  // 活动管理
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventCategoryFilter, setEventCategoryFilter] = useState<EventCategoryFilter>('all');
  const [eventListLoading, setEventListLoading] = useState(false);
  const [eventListError, setEventListError] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState<EventForm | null>(null);
  const [eventSaving, setEventSaving] = useState(false);
  const [eventError, setEventError] = useState<string | null>(null);
  const [eventDeleteSaving, setEventDeleteSaving] = useState(false);
  // 活动编辑模态框：Markdown 预览 Tab
  const [eventFormTab, setEventFormTab] = useState<'edit' | 'preview'>('edit');
  // 年份手风琴：展开的年份集合
  const [expandedYears, setExpandedYears] = useState<Set<string>>(new Set());
  // 报名列表
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [registrationsLoading, setRegistrationsLoading] = useState(false);

  // 报名统计
  const [eventStats, setEventStats] = useState<Array<{
    eventId: string;
    title: string;
    capacity: number;
    total: number;
    registered: number;
    cancelled: number;
    waitlisted: number;
  }>>([]);
  const [eventStatsLoading, setEventStatsLoading] = useState(false);

  // 通知管理（03 通知设置）
  const [notifForm, setNotifForm] = useState<{ title: string; content: string }>({
    title: '',
    content: '',
  });
  const [notifSaving, setNotifSaving] = useState(false);
  const [notifError, setNotifError] = useState<string | null>(null);
  const [notifHistory, setNotifHistory] = useState<
    Array<{
      title: string;
      content: string | null;
      type: 'system' | 'admin' | 'activity';
      createdAt: string;
      recipientCount: number;
    }>
  >([]);
  const [notifHistoryLoading, setNotifHistoryLoading] = useState(false);

  // 日志管理（04 Logs）— 仅 root 可访问
  const [logs, setLogs] = useState<AdminAction[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsError, setLogsError] = useState<string | null>(null);
  const [logsActionFilter, setLogsActionFilter] = useState<string>('');
  const [logDeleteSaving, setLogDeleteSaving] = useState(false);
  const [logDeleteError, setLogDeleteError] = useState<string | null>(null);
  // 批量删除：天数（删除早于 N 天前的日志）
  const [batchDeleteDays, setBatchDeleteDays] = useState<string>('30');

  /* ============= 数据获取 ============= */

  /** 拉取用户列表 */
  const fetchUsers = useCallback(
    async (opts?: { page?: number; search?: string; role?: RoleFilter; active?: ActiveFilter }) => {
      const p = opts?.page ?? page;
      const s = opts?.search ?? search;
      const r = opts?.role ?? roleFilter;
      const a = opts?.active ?? activeFilter;

      setListLoading(true);
      setListError(null);
      try {
        const params = new URLSearchParams({
          page: String(p),
          pageSize: String(PAGE_SIZE),
          role: r,
          active: a,
        });
        if (s) params.set('search', s);

        const res = await fetch(`/api/admin/users?${params.toString()}`, {
          cache: 'no-store',
        });

        if (res.status === 401) {
          router.replace('/login');
          return;
        }
        if (res.status === 403) {
          setForbidden(true);
          return;
        }
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(data?.error || '加载失败');
        }

        const data = (await res.json()) as UserListResult;
        setUsers(data.users);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setPage(data.page);
      } catch (err) {
        setListError(err instanceof Error ? err.message : '加载失败');
      } finally {
        setListLoading(false);
      }
    },
    [page, search, roleFilter, activeFilter, router],
  );

  /** 拉取密码重置申请列表 */
  const fetchPasswordResets = useCallback(
    async (status?: ResetStatusFilter) => {
      const s = status ?? resetStatusFilter;
      setResetListLoading(true);
      setResetListError(null);
      try {
        const params = new URLSearchParams();
        if (s !== 'all') params.set('status', s);
        const res = await fetch(`/api/admin/password-resets?${params.toString()}`, {
          cache: 'no-store',
        });
        if (res.status === 401) {
          router.replace('/login');
          return;
        }
        if (res.status === 403) {
          setForbidden(true);
          return;
        }
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(data?.error || '加载失败');
        }
        const data = (await res.json()) as { requests: PasswordResetRequest[] };
        setResetRequests(data.requests ?? []);
      } catch (err) {
        setResetListError(err instanceof Error ? err.message : '加载失败');
      } finally {
        setResetListLoading(false);
      }
    },
    [resetStatusFilter, router],
  );

  /** 拉取活动列表（GET /api/admin/events） */
  const fetchEvents = useCallback(
    async (category?: EventCategoryFilter) => {
      const c = category ?? eventCategoryFilter;
      setEventListLoading(true);
      setEventListError(null);
      try {
        const params = new URLSearchParams();
        if (c !== 'all') params.set('category', c);
        const res = await fetch(`/api/admin/events?${params.toString()}`, {
          cache: 'no-store',
        });
        if (res.status === 401) {
          router.replace('/login');
          return;
        }
        if (res.status === 403) {
          setForbidden(true);
          return;
        }
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(data?.error || '加载失败');
        }
        const data = (await res.json()) as { events: EventItem[] };
        setEvents(data.events ?? []);
      } catch (err) {
        setEventListError(err instanceof Error ? err.message : '加载失败');
      } finally {
        setEventListLoading(false);
      }
    },
    [eventCategoryFilter, router],
  );

  /** 按年份分组活动，分离未分类活动 */
  const { uncategorizedEvents, yearGroups } = useMemo(() => {
    const map = new Map<string, EventItem[]>();
    for (const e of events) {
      const y = e.year || '未分类';
      if (!map.has(y)) map.set(y, []);
      map.get(y)!.push(e);
    }
    const uncategorized = map.get('未分类') ?? [];
    map.delete('未分类');
    const sorted = Array.from(map.entries()).sort(([a], [b]) => {
      return b.localeCompare(a);
    });
    return {
      uncategorizedEvents: uncategorized,
      yearGroups: sorted.map(([year, events]) => ({ year, events })),
    };
  }, [events]);

  /** stats 查找表：eventId -> 统计 */
  const statsMap = useMemo(() => {
    const map = new Map<string, typeof eventStats[number]>();
    for (const s of eventStats) {
      map.set(s.eventId, s);
    }
    return map;
  }, [eventStats]);

  /** 拉取活动报名统计 */
  const fetchEventStats = useCallback(async () => {
    setEventStatsLoading(true);
    try {
      const res = await fetch('/api/admin/events/stats', {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        setEventStats(data.stats ?? []);
      }
    } catch {
      // 静默失败
    } finally {
      setEventStatsLoading(false);
    }
  }, []);

  const toggleYear = (year: string) => {
    setExpandedYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });
  };

  // 数据加载后自动展开所有年份
  const prevYearCountRef = useRef(0);
  useEffect(() => {
    if (events.length > 0) {
      const yearSet = new Set(events.map((e) => e.year || '未分类'));
      // 只有在数据变化（year 数量变化或首次加载）时自动展开
      if (yearSet.size !== prevYearCountRef.current) {
        prevYearCountRef.current = yearSet.size;
        setExpandedYears(yearSet);
      }
    }
  }, [events]);

  /** 拉取活动报名列表 */
  const fetchRegistrations = useCallback(async (eventId: string) => {
    setRegistrationsLoading(true);
    try {
      const res = await fetch(`/api/admin/events/${eventId}/registrations`);
      if (!res.ok) throw new Error('加载失败');
      const data = await res.json();
      setRegistrations(data.registrations ?? []);
    } catch {
      setRegistrations([]);
    } finally {
      setRegistrationsLoading(false);
    }
  }, []);

  /** 导出报名列表为 CSV */
  const exportRegistrationsCsv = (event: EventItem, records: RegistrationRecord[]) => {
    // 获取活动的自定义字段定义
    const fieldDefs = event.registrationFields || [];
    const header =
      '姓名,邮箱,状态,报名时间' +
      (fieldDefs.length > 0 ? ',' + fieldDefs.map((f) => f.label).join(',') : '') +
      '\n';
    const rows = records
      .map((r) => {
        const base = `${r.displayName || '—'},${r.email || '—'},${r.status === 'registered' ? '已报名' : r.status === 'cancelled' ? '已取消' : '候补'},${r.registeredAt}`;
        if (fieldDefs.length > 0) {
          const formVals = fieldDefs.map((f) => r.formData?.[f.key] || '—').join(',');
          return base + ',' + formVals;
        }
        return base;
      })
      .join('\n');
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + header + rows], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `registrations-${event.title.slice(0, 20)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  /** 管理员手动修改报名状态 */
  const [regManageSaving, setRegManageSaving] = useState<string | null>(null);
  const adminUpdateRegistration = async (eventId: string, registrationId: string, status: 'cancelled' | 'waitlisted' | 'registered') => {
    setRegManageSaving(registrationId);
    try {
      const res = await fetch(`/api/admin/events/${eventId}/registrations/manage`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registrationId, status }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || '操作失败');
      }
      await fetchRegistrations(eventId);
    } catch (err) {
      alert(err instanceof Error ? err.message : '操作失败');
    } finally {
      setRegManageSaving(null);
    }
  };

  /** 拉取群发历史（GET /api/admin/notifications） */
  const fetchNotifHistory = useCallback(async () => {
    setNotifHistoryLoading(true);
    try {
      const res = await fetch('/api/admin/notifications?limit=20', {
        cache: 'no-store',
      });
      if (res.status === 401) {
        router.replace('/login');
        return;
      }
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      if (!res.ok) {
        return;
      }
      const data = (await res.json()) as {
        broadcasts?: Array<{
          title: string;
          content: string | null;
          type: 'system' | 'admin' | 'activity';
          createdAt: string;
          recipientCount: number;
        }>;
      };
      setNotifHistory(data.broadcasts ?? []);
    } catch {
      // 静默失败
    } finally {
      setNotifHistoryLoading(false);
    }
  }, [router]);

  /** 拉取审计日志（GET /api/admin/actions）— 仅 root 可访问 */
  const fetchLogs = useCallback(
    async (action?: string) => {
      setLogsLoading(true);
      setLogsError(null);
      try {
        const params = new URLSearchParams({ limit: '100' });
        if (action) params.set('action', action);
        const res = await fetch(`/api/admin/actions?${params.toString()}`, {
          cache: 'no-store',
        });
        if (res.status === 401) {
          router.replace('/login');
          return;
        }
        if (res.status === 403) {
          // 非 root — 不应进入此 tab，静默返回
          setForbidden(true);
          return;
        }
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(data?.error || '加载失败');
        }
        const data = (await res.json()) as { actions?: AdminAction[] };
        setLogs(data.actions ?? []);
      } catch (err) {
        setLogsError(err instanceof Error ? err.message : '加载失败');
      } finally {
        setLogsLoading(false);
      }
    },
    [router],
  );

  /** 单条日志删除 */
  const handleLogDelete = async () => {
    if (modal.type !== 'logDelete') return;
    const target = modal.action;

    setLogDeleteSaving(true);
    setLogDeleteError(null);
    try {
      const res = await fetch(`/api/admin/actions/${target.id}`, {
        method: 'DELETE',
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        setLogDeleteError(data?.error || '删除失败，请稍后再试');
        return;
      }
      pushToast('success', '已删除日志');
      setLogs((prev) => prev.filter((x) => x.id !== target.id));
      closeModal();
    } catch {
      setLogDeleteError('网络错误，请稍后再试');
    } finally {
      setLogDeleteSaving(false);
    }
  };

  /** 批量删除早于 N 天的日志 */
  const handleLogBatchDelete = async () => {
    setLogDeleteSaving(true);
    setLogDeleteError(null);
    try {
      const days = parseInt(batchDeleteDays, 10);
      if (!Number.isFinite(days) || days <= 0) {
        setLogDeleteError('请输入有效的天数');
        return;
      }
      const before = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
      const res = await fetch('/api/admin/actions', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ before }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; count?: number; error?: string }
        | null;
      if (!res.ok || !data?.ok) {
        setLogDeleteError(data?.error || '批量删除失败，请稍后再试');
        return;
      }
      pushToast('success', `已批量删除 ${data.count ?? 0} 条日志`);
      closeModal();
      fetchLogs(logsActionFilter);
    } catch {
      setLogDeleteError('网络错误，请稍后再试');
    } finally {
      setLogDeleteSaving(false);
    }
  };

  /** 切换 Tab（切到 events / notifications / logs 时按需拉取） */
  const switchTab = useCallback(
    (tab: AdminTab) => {
      setActiveTab(tab);
      if (tab === 'events') {
        fetchEvents();
        fetchEventStats();
      } else if (tab === 'notifications') {
        fetchNotifHistory();
      } else if (tab === 'logs') {
        fetchLogs(logsActionFilter);
      }
    },
    [fetchEvents, fetchNotifHistory, fetchLogs, logsActionFilter],
  );

  /** 切换用户管理子视图（切到重置申请时按需拉取） */
  const switchUserSubView = useCallback(
    (view: UserSubView) => {
      setUserSubView(view);
      if (view === 'resets') {
        fetchPasswordResets();
      }
    },
    [fetchPasswordResets],
  );

  /** 初次加载：校验管理员身份 */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (res.status === 401) {
          if (!cancelled) router.replace('/login');
          return;
        }
        if (!res.ok) {
          if (!cancelled) {
            setAuthLoading(false);
            setForbidden(true);
          }
          return;
        }
        const data = (await res.json()) as { user: SafeUser };
        if (cancelled) return;
        if ((data.user.role !== 'admin' && data.user.role !== 'root') || !data.user.isActive) {
          setForbidden(true);
          setAuthLoading(false);
          return;
        }
        setCurrentUser(data.user);
        setAuthLoading(false);
        // 首次拉取列表
        fetchUsers({ page: 1, search: '', role: 'all', active: 'all' });
      } catch {
        if (!cancelled) {
          setAuthLoading(false);
          setForbidden(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetch 函数已 useCallback 稳定化，仅依赖触发条件
  }, [router]);

  /** 搜索输入防抖（300ms） */
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  /** 筛选 / 搜索 / 分页变化时重新拉取 */
  useEffect(() => {
    if (!currentUser) return;
    fetchUsers({ page: 1, search, role: roleFilter, active: activeFilter });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetchUsers 已 useCallback 稳定化，仅依赖筛选条件
  }, [search, roleFilter, activeFilter]);

  /** 密码重置申请状态筛选变化时重新拉取（仅当在用户管理 > 重置申请子视图） */
  useEffect(() => {
    if (!currentUser) return;
    if (activeTab !== 'users' || userSubView !== 'resets') return;
    fetchPasswordResets();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetchPasswordResets 已 useCallback 稳定化，仅依赖筛选条件
  }, [resetStatusFilter]);

  /** 活动类别筛选变化时重新拉取（仅当已切到该 Tab） */
  useEffect(() => {
    if (!currentUser) return;
    if (activeTab !== 'events') return;
    fetchEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetchEvents 已 useCallback 稳定化，仅依赖筛选条件
  }, [eventCategoryFilter]);

  /* ============= 行内操作 ============= */

  const isSelf = useCallback(
    (u: SafeUser) => !!currentUser && u.id === currentUser.id,
    [currentUser],
  );

  /** 判断目标用户是否为 root（root 不可被任何角色操作） */
  const isRootTarget = useCallback((u: SafeUser) => u.role === 'root', []);

  /** 当前登录用户是否为 root（决定按钮可见性） */
  const isRootAdmin = currentUser?.role === 'root';

  // 悬浮胶囊侧边栏 Tab 配置
  const adminTabs: CapsuleTab[] = [
    { key: 'users', num: '01', label: '用户 / Users' },
    { key: 'events', num: '02', label: '活动 / Activities' },
    { key: 'notifications', num: '03', label: '通知 / Notifications' },
    { key: 'forum', num: '04', label: '论坛 / Forum' },
    ...(isRootAdmin ? [{ key: 'logs' as AdminTab, num: '05', label: '日志 / Logs' }] : []),
  ];

  /** 判断目标是否为普通管理员 admin（普通管理员不可操作其他管理员） */
  const isAdminTarget = useCallback((u: SafeUser) => u.role === 'admin', []);

  /**
   * 判断当前普通管理员是否不可操作该目标
   * 不可操作目标：root 目标 或 admin 目标（普通管理员只能操作普通用户）
   */
  const isForbiddenForAdmin = useCallback(
    (u: SafeUser) => isRootTarget(u) || isAdminTarget(u),
    [isRootTarget, isAdminTarget],
  );

  /** 打开编辑模态框 — 仅 root 可用 */
  const openEdit = (u: SafeUser) => {
    setEditForm({
      displayName: u.displayName ?? '',
      bio: u.bio ?? '',
      githubUrl: u.githubUrl ?? '',
      websiteUrl: u.websiteUrl ?? '',
      role: u.role,
      isActive: u.isActive,
    });
    setEditError(null);
    setModal({ type: 'edit', user: u });
  };

  /** 打开自定义重置密码模态框 — 仅 root 可用 */
  const openReset = (u: SafeUser) => {
    setResetPassword('');
    setResetError(null);
    setModal({ type: 'reset', user: u });
  };

  /** 打开默认密码重置确认模态框 — admin / root 均可用 */
  const openResetDefault = (u: SafeUser) => {
    setModal({ type: 'resetDefault', user: u });
  };

  /** 打开硬删除确认模态框 — 仅 root 可用 */
  const openDelete = (u: SafeUser) => {
    setDeleteError(null);
    setModal({ type: 'delete', user: u });
  };

  /** 打开禁用确认模态框 */
  const openDisable = (u: SafeUser) => {
    setModal({ type: 'disable', user: u });
  };

  /** 禁用 / 启用执行 — 仅在模态框确认后调用 */
  const handleToggleActive = async () => {
    if (modal.type !== 'disable') return;
    const u = modal.user;
    const endpoint = u.isActive ? 'disable' : 'enable';
    try {
      const res = await fetch(`/api/admin/users/${u.id}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = (await res.json().catch(() => null)) as
        | { user?: SafeUser; error?: string }
        | null;
      if (!res.ok || !data?.user) {
        pushToast('error', data?.error || '操作失败，请稍后再试');
        return;
      }
      setUsers((prev) => prev.map((x) => (x.id === data.user!.id ? data.user! : x)));
      pushToast('success', `已${u.isActive ? '禁用' : '启用'} ${u.email}`);
      closeModal();
    } catch {
      pushToast('error', '网络错误，请稍后再试');
    }
  };

  /** 关闭所有模态框 */
  const closeModal = () => {
    setModal({ type: 'none' });
    setEditForm(null);
    setEditError(null);
    setResetPassword('');
    setResetError(null);
    setDeleteError(null);
    setApproveNote('');
    setRejectNote('');
    setResetActionError(null);
    setEventForm(null);
    setEventError(null);
    setEventDeleteSaving(false);
    setNotifForm({ title: '', content: '' });
    setNotifError(null);
  };

  /** 提交编辑 */
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modal.type !== 'edit' || !editForm) return;
    const target = modal.user;

    // 客户端校验
    if (editForm.displayName.length > LIMITS.DISPLAY_NAME_MAX) {
      setEditError(`显示名不能超过 ${LIMITS.DISPLAY_NAME_MAX} 个字符`);
      return;
    }
    if (editForm.bio.length > LIMITS.BIO_MAX) {
      setEditError(`个人简介不能超过 ${LIMITS.BIO_MAX} 个字符`);
      return;
    }
    if (editForm.githubUrl && !isValidUrl(editForm.githubUrl)) {
      setEditError('GitHub 链接格式不正确');
      return;
    }
    if (editForm.websiteUrl && !isValidUrl(editForm.websiteUrl)) {
      setEditError('个人网站链接格式不正确');
      return;
    }

    setEditSaving(true);
    setEditError(null);
    try {
      const res = await fetch(`/api/admin/users/${target.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: editForm.displayName || null,
          bio: editForm.bio || null,
          githubUrl: editForm.githubUrl || null,
          websiteUrl: editForm.websiteUrl || null,
          role: editForm.role,
          isActive: editForm.isActive,
        }),
      });
      const data = (await res.json().catch(() => null)) as { user?: SafeUser; error?: string } | null;
      if (!res.ok || !data?.user) {
        setEditError(data?.error || '保存失败，请稍后再试');
        return;
      }
      // 就地更新列表
      setUsers((prev) => prev.map((u) => (u.id === data.user!.id ? data.user! : u)));
      pushToast('success', `已更新 ${data.user.email}`);
      closeModal();
    } catch {
      setEditError('网络错误，请稍后再试');
    } finally {
      setEditSaving(false);
    }
  };

  /** 提交重置密码 */
  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modal.type !== 'reset') return;
    const target = modal.user;

    if (resetPassword.length < LIMITS.PASSWORD_MIN) {
      setResetError(`密码至少 ${LIMITS.PASSWORD_MIN} 位`);
      return;
    }

    setResetSaving(true);
    setResetError(null);
    try {
      const res = await fetch(`/api/admin/users/${target.id}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: resetPassword }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        setResetError(data?.error || '重置失败，请稍后再试');
        return;
      }
      pushToast('success', `已重置 ${target.email} 的密码`);
      closeModal();
    } catch {
      setResetError('网络错误，请稍后再试');
    } finally {
      setResetSaving(false);
    }
  };

  /** 提交默认密码重置（admin / root 均可用，固定为 FZTBU_CS） */
  const handleResetDefaultSubmit = async () => {
    if (modal.type !== 'resetDefault') return;
    const target = modal.user;

    try {
      const res = await fetch(`/api/admin/users/${target.id}/reset-password-default`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        pushToast('error', data?.error || '重置失败，请稍后再试');
        return;
      }
      pushToast('success', `已重置 ${target.email} 的密码为默认密码`);
      closeModal();
    } catch {
      pushToast('error', '网络错误，请稍后再试');
    }
  };

  /** 提交删除 */
  const handleDelete = async () => {
    if (modal.type !== 'delete') return;
    const target = modal.user;

    setDeleteSaving(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/admin/users/${target.id}`, {
        method: 'DELETE',
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        setDeleteError(data?.error || '删除失败，请稍后再试');
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      setTotal((t) => Math.max(0, t - 1));
      pushToast('success', `已删除 ${target.email}`);
      closeModal();
    } catch {
      setDeleteError('网络错误，请稍后再试');
    } finally {
      setDeleteSaving(false);
    }
  };

  /* ============= 密码重置申请：行内操作 ============= */

  /** 打开批准确认模态框 */
  const openApprove = (request: PasswordResetRequest) => {
    setApproveNote('');
    setResetActionError(null);
    setModal({ type: 'approve', request });
  };

  /** 打开拒绝备注模态框 */
  const openReject = (request: PasswordResetRequest) => {
    setRejectNote('');
    setResetActionError(null);
    setModal({ type: 'reject', request });
  };

  /** 提交批准 — 调用 POST /api/admin/password-resets/[id]/approve */
  const handleApprove = async () => {
    if (modal.type !== 'approve') return;
    const target = modal.request;
    setResetActionLoading(true);
    setResetActionError(null);
    try {
      const res = await fetch(`/api/admin/password-resets/${target.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: approveNote || undefined }),
      });
      const data = (await res.json().catch(() => null)) as {
        user?: unknown;
        message?: string;
        error?: string;
      } | null;
      if (!res.ok) {
        setResetActionError(data?.error || '批准失败，请稍后再试');
        return;
      }
      pushToast('success', `已批准 ${target.email} 的重置申请，密码已重置为 FZTBU_CS`);
      closeModal();
      fetchPasswordResets();
    } catch {
      setResetActionError('网络错误，请稍后再试');
    } finally {
      setResetActionLoading(false);
    }
  };

  /** 提交拒绝 — 调用 POST /api/admin/password-resets/[id]/reject */
  const handleReject = async () => {
    if (modal.type !== 'reject') return;
    const target = modal.request;
    setResetActionLoading(true);
    setResetActionError(null);
    try {
      const res = await fetch(`/api/admin/password-resets/${target.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: rejectNote || undefined }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;
      if (!res.ok || !data?.ok) {
        setResetActionError(data?.error || '拒绝失败，请稍后再试');
        return;
      }
      pushToast('success', `已拒绝 ${target.email} 的重置申请`);
      closeModal();
      fetchPasswordResets();
    } catch {
      setResetActionError('网络错误，请稍后再试');
    } finally {
      setResetActionLoading(false);
    }
  };

  /* ============= 活动：行内操作 ============= */

  /** 活动类别中文标签 */
  const eventCategoryLabel = (c: 'plan' | 'archive'): string =>
    c === 'plan' ? '年度计划' : '往期回顾';

  /** 活动状态中文标签 */
  const eventStatusLabel = (s: EventItem['status']): string =>
    s === 'upcoming' ? '即将开始' : s === 'ongoing' ? '进行中' : s === 'ended' ? '已结束' : '—';

  /** 将审计日志翻译为自然语言 */
  const describeAction = (log: AdminAction): string => {
    const op = log.adminEmail || log.adminDisplayName || log.adminId.slice(0, 8);
    const target = log.targetEmail || log.targetDisplayName || log.targetUserId?.slice(0, 8) || '未知用户';
    let details = '';
    try {
      if (log.details) {
        const d = JSON.parse(log.details);
        if (log.action === 'update_user') {
          const changes: string[] = [];
          if (d.role) changes.push(`角色 → ${d.role.to}`);
          if (d.displayName) changes.push(`显示名 → ${d.displayName.to}`);
          if (d.bio) changes.push(`简介已更新`);
          if (d.isActive !== undefined) changes.push(d.isActive.to ? '已启用' : '已禁用');
          details = changes.length > 0 ? `（${changes.join('、')}）` : '';
        }
        if (log.action === 'enable_user') details = `（启用账号）`;
        if (log.action === 'disable_user') details = `（禁用账号）`;
        if (log.action === 'reset_password_default') details = `（重置为默认密码 FZTBU_CS）`;
        if (log.action === 'reset_password_custom') details = `（自定义重置密码）`;
        if (log.action === 'delete_user') {
          const email = d.email || target;
          details = `（硬删除用户 ${email}，含所有 sessions / 活动报名数据）`;
        }
        if (log.action === 'delete_log') {
          details = `（删除 ${d.before} 之前的审计日志，共 ${d.count} 条）`;
        }
        if (log.action === 'approve_password_reset') {
          details = `（批准了 ${d.email} 的忘记密码申请）`;
        }
      }
    } catch {
      /* ignore parse error */
    }
    switch (log.action) {
      case 'update_user': return `${op} 编辑了用户 ${target} 的资料${details}`;
      case 'enable_user': return `${op} 启用了用户 ${target} 的账号`;
      case 'disable_user': return `${op} 禁用了用户 ${target} 的账号`;
      case 'reset_password_default': return `${op} 将用户 ${target} 的密码重置为默认密码 FZTBU_CS`;
      case 'reset_password_custom': return `${op} 将用户 ${target} 的密码重置为自定义密码`;
      case 'delete_user': return `${op} 硬删除了用户 ${target}`;
      case 'delete_log': return `${op} 清除了审计日志`;
      case 'approve_password_reset': return `${op} 批准了用户 ${target} 的忘记密码申请`;
      default: return `${op} 执行了 ${log.action}，目标：${target}`;
    }
  };

  /** 格式化操作者名称：优先显示邮箱，被删除时显示 ID 片段 */
  const formatAdminName = (log: AdminAction): string => {
    if (log.adminEmail) return log.adminEmail;
    if (log.adminDisplayName) return log.adminDisplayName;
    return `${log.adminId.slice(0, 8)}…（已删除）`;
  };

  /** 默认活动表单 */
  const blankEventForm = (): EventForm => ({
    category: 'plan',
    month: '',
    date: '',
    title: '',
    description: '',
    status: '',
    year: '',
    topicsStr: '',
    tagsStr: '',
    sortOrder: 0,
    isPinned: false,
    capacity: 0,
    contentMarkdown: '',
  });

  /** 将 EventItem 转为表单值 */
  const eventToForm = (e: EventItem): EventForm => ({
    category: e.category,
    month: e.month ?? '',
    date: e.date ?? '',
    title: e.title,
    description: e.description ?? '',
    status: e.status ?? '',
    year: e.year ?? '',
    topicsStr: e.topics.join(', '),
    tagsStr: e.tags.join(', '),
    sortOrder: e.sortOrder,
    isPinned: e.isPinned,
    capacity: e.capacity ?? 0,
    contentMarkdown: e.contentMarkdown ?? '',
    registrationFields: e.registrationFields ?? [],
  });

  /** 将表单字符串切分为标签数组（trim + 去重 + 去空） */
  const splitTags = (s: string): string[] =>
    Array.from(
      new Set(
        s
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      ),
    );

  /** 打开创建活动模态框 */
  const openEventCreate = () => {
    setEventForm(blankEventForm());
    setEventError(null);
    setModal({ type: 'eventCreate' });
  };

  /** 打开编辑活动模态框 */
  const openEventEdit = (event: EventItem) => {
    setEventForm(eventToForm(event));
    setEventError(null);
    setModal({ type: 'eventEdit', event });
  };

  /** 打开删除活动确认模态框 */
  const openEventDelete = (event: EventItem) => {
    setEventDeleteSaving(false);
    setEventError(null);
    setModal({ type: 'eventDelete', event });
  };

  /** 打开报名列表模态框 */
  const openEventRegistrations = (event: EventItem) => {
    setRegistrations([]);
    setRegistrationsLoading(true);
    setModal({ type: 'eventRegistrations', event });
    fetchRegistrations(event.id);
  };

  /** 提交创建/编辑活动 */
  const handleEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modal.type !== 'eventCreate' && modal.type !== 'eventEdit') return;
    if (!eventForm) return;

    // 客户端校验
    if (!eventForm.title.trim()) {
      setEventError('标题不能为空');
      return;
    }
    if (eventForm.title.length > 120) {
      setEventError('标题不能超过 120 字符');
      return;
    }
    if (eventForm.description.length > 500) {
      setEventError('描述不能超过 500 字符');
      return;
    }
    if (eventForm.month.length > 8) {
      setEventError('月份不能超过 8 字符');
      return;
    }
    if (eventForm.date.length > 32) {
      setEventError('日期不能超过 32 字符');
      return;
    }
    if (eventForm.year.length > 8) {
      setEventError('年份不能超过 8 字符');
      return;
    }
    const topics = splitTags(eventForm.topicsStr);
    const tags = splitTags(eventForm.tagsStr);
    if (topics.length > 10) {
      setEventError('主题数量不能超过 10');
      return;
    }
    if (tags.length > 10) {
      setEventError('标签数量不能超过 10');
      return;
    }
    if (topics.some((t) => t.length > 40) || tags.some((t) => t.length > 40)) {
      setEventError('单个主题 / 标签不能超过 40 字符');
      return;
    }

    const payload = {
      category: eventForm.category,
      month: eventForm.month || null,
      date: eventForm.date || null,
      title: eventForm.title,
      description: eventForm.description || null,
      status: eventForm.status || null,
      year: eventForm.year || null,
      topics,
      tags,
      sortOrder: Number.isFinite(eventForm.sortOrder) ? eventForm.sortOrder : 0,
      isPinned: eventForm.isPinned,
      capacity: Number.isFinite(eventForm.capacity) ? eventForm.capacity : 0,
      contentMarkdown: eventForm.contentMarkdown || null,
      registrationFields: eventForm.registrationFields ?? [],
    };

    setEventSaving(true);
    setEventError(null);
    try {
      const url =
        modal.type === 'eventCreate'
          ? '/api/admin/events'
          : `/api/admin/events/${modal.event.id}`;
      const method = modal.type === 'eventCreate' ? 'POST' : 'PUT';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as {
        event?: EventItem;
        error?: string;
      } | null;
      if (!res.ok || !data?.event) {
        setEventError(data?.error || '保存失败，请稍后再试');
        return;
      }
      // 就地更新列表
      setEvents((prev) => {
        const idx = prev.findIndex((it) => it.id === data.event!.id);
        if (idx === -1) return [...prev, data.event!];
        const next = [...prev];
        next[idx] = data.event!;
        return next;
      });
      pushToast(
        'success',
        modal.type === 'eventCreate' ? `已创建活动「${data.event.title}」` : `已更新活动「${data.event.title}」`,
      );
      closeModal();
    } catch {
      setEventError('网络错误，请稍后再试');
    } finally {
      setEventSaving(false);
    }
  };

  /** 提交删除活动 */
  const handleEventDelete = async () => {
    if (modal.type !== 'eventDelete') return;
    const target = modal.event;
    setEventDeleteSaving(true);
    setEventError(null);
    try {
      const res = await fetch(`/api/admin/events/${target.id}`, { method: 'DELETE' });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        setEventError(data?.error || '删除失败，请稍后再试');
        return;
      }
      setEvents((prev) => prev.filter((it) => it.id !== target.id));
      pushToast('success', `已删除活动「${target.title}」`);
      closeModal();
    } catch {
      setEventError('网络错误，请稍后再试');
    } finally {
      setEventDeleteSaving(false);
    }
  };

  /* ============= 通知：行内操作 ============= */

  /** 通知类型样式 */
  const notifTypeClass = (t: 'system' | 'admin' | 'activity'): string =>
    t === 'system'
      ? 'text-[var(--primary)] bg-[var(--primary)]/10'
      : t === 'admin'
        ? 'text-red-500 bg-red-500/10'
        : 'text-emerald-500 bg-emerald-500/10';

  /** 提交群发通知 */
  const handleNotifSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifForm.title.trim()) {
      setNotifError('标题不能为空');
      return;
    }
    if (notifForm.title.length > 120) {
      setNotifError('标题不能超过 120 字符');
      return;
    }
    if (notifForm.content.length > 500) {
      setNotifError('内容不能超过 500 字符');
      return;
    }

    setNotifSaving(true);
    setNotifError(null);
    try {
      const res = await fetch('/api/admin/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: notifForm.title,
          content: notifForm.content || null,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        count?: number;
        error?: string;
      } | null;
      if (!res.ok || !data?.ok) {
        setNotifError(data?.error || '发送失败，请稍后再试');
        return;
      }
      pushToast('success', `已群发通知给 ${data.count ?? 0} 位用户`);
      setNotifForm({ title: '', content: '' });
      setNotifError(null);
      fetchNotifHistory();
    } catch {
      setNotifError('网络错误，请稍后再试');
    } finally {
      setNotifSaving(false);
    }
  };

  /* ============= 渲染：加载中 ============= */
  if (authLoading) {
    return (
      <main className="relative pt-16 min-h-screen flex items-center justify-center">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 border border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
          <span className="meta-mono text-[var(--muted-foreground)]">验证中 / Verifying...</span>
        </div>
      </main>
    );
  }

  /* ============= 渲染：无权限 ============= */
  if (forbidden || !currentUser) {
    return (
      <main className="relative pt-16 min-h-screen flex items-center justify-center px-6">
        <div className="max-w-md w-full text-center">
          <div className="meta-mono text-[var(--destructive)] mb-4">[ 拒绝访问 / Access Denied ]</div>
          <p className="text-[14px] text-[var(--muted-foreground)] mb-8">
            你没有访问该页面的权限。仅管理员可查看用户管理终端。
          </p>
          <Link href="/" className="meta-mono text-[var(--primary)] underline-grow">
            ← Back to Home
          </Link>
        </div>
      </main>
    );
  }

  /* ============= 渲染：主页面 ============= */
  return (
    <ToastProvider>
      <main className="relative pt-16">
      {/* ============ Section 01 — 用户管理 ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-16 sm:py-24 min-h-[60vh]">
        <div className="max-w-[1600px] mx-auto w-full md:pl-[72px] lg:pl-[88px]">
          <StaggerContainer>
            {/* 标题区 */}
            <div className="grid grid-cols-12 gap-0 items-end mb-10 sm:mb-16">
              <div className="col-span-12">
                <RevealTitle>
                  <h1 className="display-serif text-[clamp(32px,6vw,72px)] text-[var(--foreground)] leading-[1.05] sm:leading-[0.95]">
                    {activeTab === 'users'
                      ? '用户管理'
                      : activeTab === 'events'
                        ? '活动管理'
                        : activeTab === 'notifications'
                          ? '通知管理'
                          : activeTab === 'forum'
                            ? '论坛管理'
                            : '日志管理'}
                    <span className="text-[var(--muted-foreground)]"> / Admin</span>
                  </h1>
                </RevealTitle>
                <RevealItem>
                  <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 meta-mono text-[12px] text-[var(--muted-foreground)]">
                    <span className="ark-divider">3yearsZ Design</span>
                    <span>当前管理员 {currentUser.email}</span>
                  </div>
                </RevealItem>
              </div>
            </div>

            {/* 悬浮胶囊侧边栏（桌面端） + 移动端 Tab 条 */}
            <FloatingCapsuleSidebar
              tabs={adminTabs}
              activeKey={activeTab}
              onTabChange={(key) => switchTab(key as AdminTab)}
            />

            {/* ============ Tab 01 — 用户管理 ============ */}
            {activeTab === 'users' && (
              <>
            {/* 子视图切换：用户列表 / 重置申请 */}
            <div className="flex items-center gap-6 mb-6 border-b border-[var(--border)] pb-4">
              <button
                type="button"
                onClick={() => switchUserSubView('list')}
                className={`focus-amber meta-mono text-[12px] tracking-wider transition-colors ${
                  userSubView === 'list' ? 'text-[var(--primary)]' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                [ 用户列表 / List ]
              </button>
              <button
                type="button"
                onClick={() => switchUserSubView('resets')}
                className={`focus-amber meta-mono text-[12px] tracking-wider transition-colors ${
                  userSubView === 'resets' ? 'text-[var(--primary)]' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                [ 重置申请 / Resets ]
              </button>
            </div>

            {/* 子视图 A：用户列表 */}
            {userSubView === 'list' && (
              <>
            {/* 工具栏 */}
            <RevealItem>
              <div className="border-t border-[var(--border)] border-b border-[var(--border)] py-5 sm:py-6 mb-0">
                <div className="grid grid-cols-12 gap-4 sm:gap-6 items-center">
                  {/* 搜索框 */}
                  <div className="col-span-12 md:col-span-5">
                    <label htmlFor="admin-search" className="meta-mono mb-2 block text-[var(--muted-foreground)]">
                      [ 搜索 / Search ]
                    </label>
                    <input
                      id="admin-search"
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      className="w-full px-4 py-2.5 bg-transparent border border-[var(--border)] text-[var(--foreground)] text-[13px] font-mono placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)] focus-amber transition-colors"
                      placeholder="搜索 email 或显示名..."
                    />
                  </div>

                  {/* 角色筛选 */}
                  <div className="col-span-6 md:col-span-3">
                    <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ 角色 / Role ]</div>
                    <div className="flex gap-1.5">
                      {(['all', 'admin', 'user'] as RoleFilter[]).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRoleFilter(r)}
                          className={`focus-amber px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                            roleFilter === r
                              ? 'border-[var(--primary)] bg-[var(--primary)]/[0.08] text-[var(--primary)]'
                              : 'border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/60 hover:text-[var(--foreground)]'
                          }`}
                        >
                          {r === 'all' ? '全部' : r === 'admin' ? '管理员' : '用户'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 状态筛选 */}
                  <div className="col-span-6 md:col-span-3">
                    <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ 状态 / Status ]</div>
                    <div className="flex gap-1.5">
                      {(
                        [
                          { v: 'all', label: '全部' },
                          { v: 'active', label: '启用' },
                          { v: 'inactive', label: '禁用' },
                        ] as { v: ActiveFilter; label: string }[]
                      ).map((s) => (
                        <button
                          key={s.v}
                          type="button"
                          onClick={() => setActiveFilter(s.v)}
                          className={`focus-amber px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                            activeFilter === s.v
                              ? 'border-[var(--primary)] bg-[var(--primary)]/[0.08] text-[var(--primary)]'
                              : 'border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/60 hover:text-[var(--foreground)]'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 刷新 */}
                  <div className="col-span-12 md:col-span-1 flex md:justify-end">
                    <button
                      type="button"
                      onClick={() => fetchUsers()}
                      disabled={listLoading}
                      className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] underline-grow disabled:opacity-30"
                    >
                      {listLoading ? 'Loading' : 'Refresh'}
                    </button>
                  </div>
                </div>
              </div>
            </RevealItem>

            {/* 列表区 */}
            <RevealItem>
              {/* 错误状态 */}
              {listError && (
                <div className="p-4 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono leading-relaxed text-[var(--destructive)]">
                  [ Error ] {listError}
                  <button
                    type="button"
                    onClick={() => fetchUsers()}
                    className="focus-amber ml-3 underline hover:opacity-80"
                  >
                    重试
                  </button>
                </div>
              )}

              {/* 加载中（首次 / 无数据时占位） */}
              {listLoading && users.length === 0 && (
                <div className="py-20 flex items-center justify-center">
                  <div className="flex items-center gap-3">
                    <span className="w-3 h-3 border border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
                    <span className="meta-mono text-[var(--muted-foreground)]">加载用户中 / Loading...</span>
                  </div>
                </div>
              )}

              {/* 空状态 */}
              {!listLoading && !listError && users.length === 0 && (
                <div className="py-20 text-center">
                  <div className="meta-mono text-[var(--muted-foreground)] mb-4">[ 暂无记录 / No Record ]</div>
                  <p className="text-[14px] text-[var(--muted-foreground)]">没有符合条件的用户。</p>
                </div>
              )}

              {/* 桌面表格（md+） */}
              {!listError && users.length > 0 && (
                <div className="hidden md:block">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border)]">
                        <th className="text-left meta-mono py-3 pr-4 w-[34%]">用户 / User</th>
                        <th className="text-left meta-mono py-3 pr-4">角色 / Role</th>
                        <th className="text-left meta-mono py-3 pr-4">状态 / Status</th>
                        <th className="text-left meta-mono py-3 pr-4">创建 / Created</th>
                        <th className="text-right meta-mono py-3 pl-4">操作 / Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => {
                        const self = isSelf(u);
                        return (
                          <tr
                            key={u.id}
                            className="border-b border-[var(--border)] card-minimal align-middle"
                          >
                            {/* User */}
                            <td className="py-4 pr-4">
                              <div className="flex items-center gap-3">
                                <Avatar
                                  email={u.email}
                                  displayName={u.displayName}
                                  avatarUrl={u.avatarUrl}
                                  avatarType={u.avatarType}
                                  size={36}
                                />
                                <div className="min-w-0">
                                  <div className="text-[14px] text-[var(--foreground)] truncate font-mono">
                                    {u.displayName || (
                                      <span className="text-[var(--muted-foreground)]">未命名</span>
                                    )}
                                  </div>
                                  <div className="meta-mono mt-0.5 truncate">{u.email}</div>
                                </div>
                              </div>
                            </td>
                            {/* Role */}
                            <td className="py-4 pr-4">
                              <span
                                className={`meta-mono ${
                                  u.role === 'admin'
                                    ? 'text-[var(--primary)]'
                                    : 'text-[var(--muted-foreground)]'
                                }`}
                              >
                                {u.role === 'admin' ? '● Admin' : '○ User'}
                              </span>
                            </td>
                            {/* Status */}
                            <td className="py-4 pr-4">
                              <span
                                className={`meta-mono ${
                                  u.isActive
                                    ? 'text-[var(--foreground)]'
                                    : 'text-[var(--destructive)]'
                                }`}
                              >
                                {u.isActive ? '● Active' : '● Disabled'}
                              </span>
                            </td>
                            {/* Created */}
                            <td className="py-4 pr-4 meta-mono">{formatDate(u.createdAt)}</td>
                            {/* Actions */}
                            <td className="py-4 pl-4">
                              <div className="flex items-center justify-end gap-3">
                                {isRootTarget(u) ? (
                                  <span className="meta-mono text-[var(--muted-foreground)]">
                                    — 不可操作 —
                                  </span>
                                ) : isRootAdmin ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={self}
                                      onClick={() => openEdit(u)}
                                      className="focus-amber meta-mono text-[var(--foreground)] hover:text-[var(--primary)] underline-grow disabled:opacity-30 disabled:cursor-not-allowed disabled:no-underline"
                                      title={self ? '不能编辑自己' : '编辑（仅超级管理员）'}
                                    >
                                      编辑
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openReset(u)}
                                      className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] underline-grow"
                                      title="自定义重置密码（仅超级管理员）"
                                    >
                                      重置密码
                                    </button>
                                    <button
                                      type="button"
                                      disabled={self}
                                      onClick={() => openDelete(u)}
                                      className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--destructive)] underline-grow disabled:opacity-30 disabled:cursor-not-allowed disabled:no-underline"
                                      title={self ? '不能删除自己' : '硬删除（仅超级管理员）'}
                                    >
                                      删除
                                    </button>
                                    <button
                                      type="button"
                                      disabled={self}
                                      onClick={() => openDisable(u)}
                                      className={`focus-amber meta-mono underline-grow disabled:opacity-30 disabled:cursor-not-allowed disabled:no-underline ${
                                        u.isActive
                                          ? 'text-[var(--muted-foreground)] hover:text-[var(--destructive)]'
                                          : 'text-[var(--foreground)] hover:text-[var(--primary)]'
                                      }`}
                                      title={self ? '不能禁用自己' : u.isActive ? '禁用' : '启用'}
                                    >
                                      {u.isActive ? '禁用' : '启用'}
                                    </button>
                                  </>
                                ) : isForbiddenForAdmin(u) ? (
                                  <span className="meta-mono text-[var(--muted-foreground)]">
                                    — 不可操作 —
                                  </span>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => openResetDefault(u)}
                                      className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] underline-grow"
                                      title="重置为默认密码 FZTBU_CS"
                                    >
                                      重置密码
                                    </button>
                                    <button
                                      type="button"
                                      disabled={self}
                                      onClick={() => openDisable(u)}
                                      className={`focus-amber meta-mono underline-grow disabled:opacity-30 disabled:cursor-not-allowed disabled:no-underline ${
                                        u.isActive
                                          ? 'text-[var(--muted-foreground)] hover:text-[var(--destructive)]'
                                          : 'text-[var(--foreground)] hover:text-[var(--primary)]'
                                      }`}
                                      title={self ? '不能禁用自己' : u.isActive ? '禁用' : '启用'}
                                    >
                                      {u.isActive ? '禁用' : '启用'}
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* 移动端卡片列表（< md） */}
              {!listError && users.length > 0 && (
                <div className="md:hidden divide-y divide-[var(--border)] border-t border-[var(--border)]">
                  {users.map((u) => {
                    const self = isSelf(u);
                    return (
                      <div key={u.id} className="p-4 card-minimal">
                        <div className="flex items-center gap-3 mb-3">
                          <Avatar
                            email={u.email}
                            displayName={u.displayName}
                            avatarUrl={u.avatarUrl}
                            avatarType={u.avatarType}
                            size={40}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-[14px] text-[var(--foreground)] truncate font-mono">
                              {u.displayName || (
                                <span className="text-[var(--muted-foreground)]">未命名</span>
                              )}
                            </div>
                            <div className="meta-mono mt-0.5 truncate">{u.email}</div>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 mb-3">
                          <div>
                            <div className="meta-mono text-[var(--muted-foreground)]">角色 / Role</div>
                            <div
                              className={`meta-mono mt-1 ${
                                u.role === 'admin'
                                  ? 'text-[var(--primary)]'
                                  : 'text-[var(--foreground)]'
                              }`}
                            >
                              {roleLabel(u.role)}
                            </div>
                          </div>
                          <div>
                            <div className="meta-mono text-[var(--muted-foreground)]">状态 / Status</div>
                            <div
                              className={`meta-mono mt-1 ${
                                u.isActive ? 'text-[var(--foreground)]' : 'text-[var(--destructive)]'
                              }`}
                            >
                              {u.isActive ? '启用' : '禁用'}
                            </div>
                          </div>
                          <div>
                            <div className="meta-mono text-[var(--muted-foreground)]">创建 / Created</div>
                            <div className="meta-mono mt-1 text-[var(--foreground)]">
                              {formatDate(u.createdAt)}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-4">
                          {isRootTarget(u) ? (
                            <span className="meta-mono text-[var(--muted-foreground)] ml-auto">
                              — 不可操作 —
                            </span>
                          ) : isRootAdmin ? (
                            <>
                              <button
                                type="button"
                                disabled={self}
                                onClick={() => openEdit(u)}
                                className="focus-amber meta-mono text-[var(--foreground)] hover:text-[var(--primary)] underline-grow disabled:opacity-30 disabled:cursor-not-allowed disabled:no-underline"
                              >
                                编辑
                              </button>
                              <button
                                type="button"
                                onClick={() => openReset(u)}
                                className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] underline-grow"
                              >
                                重置密码
                              </button>
                              <button
                                type="button"
                                disabled={self}
                                onClick={() => openDelete(u)}
                                className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--destructive)] underline-grow disabled:opacity-30 disabled:cursor-not-allowed disabled:no-underline"
                              >
                                删除
                              </button>
                              <button
                                type="button"
                                disabled={self}
                                onClick={() => openDisable(u)}
                                className={`focus-amber meta-mono underline-grow disabled:opacity-30 disabled:cursor-not-allowed disabled:no-underline ml-auto ${
                                  u.isActive
                                    ? 'text-[var(--muted-foreground)] hover:text-[var(--destructive)]'
                                    : 'text-[var(--foreground)] hover:text-[var(--primary)]'
                                }`}
                              >
                                {u.isActive ? '禁用' : '启用'}
                              </button>
                            </>
                          ) : isForbiddenForAdmin(u) ? (
                            <span className="meta-mono text-[var(--muted-foreground)] ml-auto">
                              — 不可操作 —
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => openResetDefault(u)}
                                className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] underline-grow"
                              >
                                重置密码
                              </button>
                              <button
                                type="button"
                                disabled={self}
                                onClick={() => openDisable(u)}
                                className={`focus-amber meta-mono underline-grow disabled:opacity-30 disabled:cursor-not-allowed disabled:no-underline ml-auto ${
                                  u.isActive
                                    ? 'text-[var(--muted-foreground)] hover:text-[var(--destructive)]'
                                    : 'text-[var(--foreground)] hover:text-[var(--primary)]'
                                }`}
                              >
                                {u.isActive ? '禁用' : '启用'}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 分页 */}
              {!listError && users.length > 0 && (
                <div className="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-5">
                  <div className="meta-mono text-[var(--muted-foreground)]">
                    共 {total} 条 · 第 {page} / {Math.max(1, totalPages)} 页
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={page <= 1 || listLoading}
                      onClick={() => fetchUsers({ page: page - 1 })}
                      className="focus-amber meta-mono px-3 py-1.5 border border-[var(--border)] text-[var(--foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      ← 上一页
                    </button>
                    <button
                      type="button"
                      disabled={page >= totalPages || listLoading}
                      onClick={() => fetchUsers({ page: page + 1 })}
                      className="focus-amber meta-mono px-3 py-1.5 border border-[var(--border)] text-[var(--foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      下一页 →
                    </button>
                  </div>
                </div>
              )}
            </RevealItem>
              </>
            )}

            {/* 子视图 B：密码重置申请 */}
            {userSubView === 'resets' && (
              <>
                {/* 工具栏：状态筛选 */}
                <RevealItem>
                  <div className="border-t border-[var(--border)] border-b border-[var(--border)] py-5 sm:py-6 mb-0">
                    <div className="grid grid-cols-12 gap-4 sm:gap-6 items-center">
                      <div className="col-span-12 md:col-span-8">
                        <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ 状态筛选 / Status Filter ]</div>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { v: 'pending', label: '待处理' },
                              { v: 'approved', label: '已批准' },
                              { v: 'rejected', label: '已拒绝' },
                              { v: 'all', label: '全部' },
                            ] as { v: ResetStatusFilter; label: string }[]
                          ).map((s) => (
                            <button
                              key={s.v}
                              type="button"
                              onClick={() => setResetStatusFilter(s.v)}
                              className={`focus-amber px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                                resetStatusFilter === s.v
                                  ? 'border-[var(--primary)] bg-[var(--primary)]/[0.08] text-[var(--primary)]'
                                  : 'border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/60 hover:text-[var(--foreground)]'
                              }`}
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="col-span-12 md:col-span-4 flex md:justify-end">
                        <button
                          type="button"
                          onClick={() => fetchPasswordResets()}
                          disabled={resetListLoading}
                          className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] underline-grow disabled:opacity-30"
                        >
                          {resetListLoading ? 'Loading' : 'Refresh'}
                        </button>
                      </div>
                    </div>
                  </div>
                </RevealItem>

                {/* 列表区 */}
                <RevealItem>
                  {/* 错误状态 */}
                  {resetListError && (
                    <div className="p-4 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono leading-relaxed text-[var(--destructive)]">
                      [ Error ] {resetListError}
                      <button
                        type="button"
                        onClick={() => fetchPasswordResets()}
                        className="focus-amber ml-3 underline hover:opacity-80"
                      >
                        重试
                      </button>
                    </div>
                  )}

                  {/* 加载中 */}
                  {resetListLoading && resetRequests.length === 0 && (
                    <div className="py-20 flex items-center justify-center">
                      <div className="flex items-center gap-3">
                        <span className="w-3 h-3 border border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
                        <span className="meta-mono text-[var(--muted-foreground)]">加载申请中 / Loading...</span>
                      </div>
                    </div>
                  )}

                  {/* 空状态 */}
                  {!resetListLoading && !resetListError && resetRequests.length === 0 && (
                    <div className="py-20 text-center">
                      <div className="meta-mono text-[var(--muted-foreground)] mb-4">[ 暂无申请 / No Request ]</div>
                      <p className="text-[14px] text-[var(--muted-foreground)]">没有符合条件的密码重置申请。</p>
                    </div>
                  )}

                  {/* 桌面表格（md+） */}
                  {!resetListError && resetRequests.length > 0 && (
                    <div className="hidden md:block">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b border-[var(--border)]">
                            <th className="text-left meta-mono py-3 pr-4 w-[28%]">Email</th>
                            <th className="text-left meta-mono py-3 pr-4">Status</th>
                            <th className="text-left meta-mono py-3 pr-4">Created</th>
                            <th className="text-left meta-mono py-3 pr-4">Resolved</th>
                            <th className="text-left meta-mono py-3 pr-4">Note</th>
                            <th className="text-right meta-mono py-3 pl-4">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {resetRequests.map((r) => (
                            <tr
                              key={r.id}
                              className="border-b border-[var(--border)] card-minimal align-middle"
                            >
                              {/* Email */}
                              <td className="py-4 pr-4">
                                <div className="text-[14px] text-[var(--foreground)] truncate font-mono break-all">
                                  {r.email}
                                </div>
                              </td>
                              {/* Status */}
                              <td className="py-4 pr-4">
                                <span
                                  className={`meta-mono ${
                                    r.status === 'pending'
                                      ? 'text-[var(--primary)]'
                                      : r.status === 'approved'
                                        ? 'text-[var(--foreground)]'
                                        : 'text-[var(--destructive)]'
                                  }`}
                                >
                                  {r.status === 'pending'
                                    ? '● Pending'
                                    : r.status === 'approved'
                                      ? '● Approved'
                                      : '● Rejected'}
                                </span>
                              </td>
                              {/* Created */}
                              <td className="py-4 pr-4 meta-mono">{formatDate(r.created_at)}</td>
                              {/* Resolved */}
                              <td className="py-4 pr-4 meta-mono">
                                {r.resolved_at ? formatDate(r.resolved_at) : '—'}
                              </td>
                              {/* Note */}
                              <td className="py-4 pr-4">
                                <span className="meta-mono text-[var(--muted-foreground)] break-all">
                                  {r.admin_note || '—'}
                                </span>
                              </td>
                              {/* Actions */}
                              <td className="py-4 pl-4">
                                <div className="flex items-center justify-end gap-2">
                                  {r.status === 'pending' ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => openApprove(r)}
                                        className="btn-primary-sm focus-amber"
                                      >
                                        批准并重置
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openReject(r)}
                                        className="btn-outline-sm focus-amber hover:text-[var(--destructive)] hover:border-[var(--destructive)]/60"
                                      >
                                        拒绝
                                      </button>
                                    </>
                                  ) : (
                                    <span className="meta-mono text-[var(--muted-foreground)]">—</span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* 移动端卡片列表（< md） */}
                  {!resetListError && resetRequests.length > 0 && (
                    <div className="md:hidden divide-y divide-[var(--border)] border-t border-[var(--border)]">
                      {resetRequests.map((r) => (
                        <div key={r.id} className="p-4 card-minimal">
                          <div className="text-[14px] text-[var(--foreground)] truncate font-mono break-all mb-3">
                            {r.email}
                          </div>
                          <div className="grid grid-cols-2 gap-2 mb-3">
                            <div>
                              <div className="meta-mono text-[var(--muted-foreground)]">状态 / Status</div>
                              <div
                                className={`meta-mono mt-1 ${
                                  r.status === 'pending'
                                    ? 'text-[var(--primary)]'
                                    : r.status === 'approved'
                                      ? 'text-[var(--foreground)]'
                                      : 'text-[var(--destructive)]'
                                }`}
                              >
                                {resetStatusLabel(r.status)}
                              </div>
                            </div>
                            <div>
                              <div className="meta-mono text-[var(--muted-foreground)]">创建 / Created</div>
                              <div className="meta-mono mt-1 text-[var(--foreground)]">
                                {formatDate(r.created_at)}
                              </div>
                            </div>
                            <div>
                              <div className="meta-mono text-[var(--muted-foreground)]">处理 / Resolved</div>
                              <div className="meta-mono mt-1 text-[var(--foreground)]">
                                {r.resolved_at ? formatDate(r.resolved_at) : '—'}
                              </div>
                            </div>
                            <div>
                              <div className="meta-mono text-[var(--muted-foreground)]">备注 / Note</div>
                              <div className="meta-mono mt-1 text-[var(--foreground)] break-all">
                                {r.admin_note || '—'}
                              </div>
                            </div>
                          </div>
                          {r.status === 'pending' && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openApprove(r)}
                                className="btn-primary-sm focus-amber flex-1"
                              >
                                批准并重置
                              </button>
                              <button
                                type="button"
                                onClick={() => openReject(r)}
                                className="btn-outline-sm focus-amber flex-1 hover:text-[var(--destructive)] hover:border-[var(--destructive)]/60"
                              >
                                拒绝
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </RevealItem>
              </>
            )}
              </>
            )}

            {/* ============ Tab 02 — 活动管理 ============ */}
            {activeTab === 'events' && (
              <>
                {/* 工具栏：新建按钮 */}
                <RevealItem>
                  <div className="border-t border-[var(--border)] border-b border-[var(--border)] py-5 sm:py-6 mb-0">
                    <div className="grid grid-cols-12 gap-4 sm:gap-6 items-center">
                      <div className="col-span-12 md:col-span-7">
                        <div className="meta-mono text-[var(--muted-foreground)] mb-2">[ 活动管理 / Events ]</div>
                        <p className="text-[13px] text-[var(--foreground)] leading-[1.7]">
                          按年份分组管理活动 · 已结束的计划将自动归档
                        </p>
                      </div>
                      <div className="col-span-12 md:col-span-5 flex items-center md:justify-end gap-4">
                        <button
                          type="button"
                          onClick={openEventCreate}
                          className="btn-primary-sm focus-amber"
                        >
                          <span className="text-[14px] leading-none">+</span>
                          New Event
                        </button>
                        <button
                          type="button"
                          onClick={() => fetchEvents()}
                          disabled={eventListLoading}
                          className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] underline-grow disabled:opacity-30"
                        >
                          {eventListLoading ? 'Loading' : 'Refresh'}
                        </button>
                      </div>
                    </div>
                  </div>
                </RevealItem>

                {/* 列表区 */}
                <RevealItem>
                  {/* 错误状态 */}
                  {eventListError && (
                    <div className="p-4 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono leading-relaxed text-[var(--destructive)]">
                      [ Error ] {eventListError}
                      <button
                        type="button"
                        onClick={() => fetchEvents()}
                        className="focus-amber ml-3 underline hover:opacity-80"
                      >
                        重试
                      </button>
                    </div>
                  )}

                  {/* 加载中 */}
                  {eventListLoading && events.length === 0 && (
                    <div className="py-20 flex items-center justify-center">
                      <div className="flex items-center gap-3">
                        <span className="w-3 h-3 border border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
                        <span className="meta-mono text-[var(--muted-foreground)]">加载活动中 / Loading...</span>
                      </div>
                    </div>
                  )}

                  {/* 空状态 */}
                  {!eventListLoading && !eventListError && events.length === 0 && (
                    <div className="py-20 text-center">
                      <div className="meta-mono text-[var(--muted-foreground)] mb-4">[ 暂无活动 / No Event ]</div>
                      <p className="text-[14px] text-[var(--muted-foreground)] mb-6">
                        还没有任何活动，点击下方按钮创建第一条。
                      </p>
                      <button
                        type="button"
                        onClick={openEventCreate}
                        className="btn-primary focus-amber"
                      >
                        <span className="text-[14px] leading-none">+</span>
                        New Event
                      </button>
                    </div>
                  )}

                  {/* 年份手风琴活动列表 */}
                  {!eventListError && events.length > 0 && (
                    <div>
                      {/* 未分类活动 — 直接平铺，不包裹年份手风琴 */}
                      {uncategorizedEvents.length > 0 && (
                        <div>
                          <div className="border-b border-[var(--border)] py-4">
                            <span className="display-serif text-[clamp(20px,3vw,28px)] text-[var(--primary)]">
                              Unclassified
                            </span>
                            <span className="meta-mono text-[11px] text-[var(--muted-foreground)] ml-3">
                              {uncategorizedEvents.length} 活动
                            </span>
                          </div>
                          <div className="hidden md:block">
                            <table className="w-full border-collapse">
                              <thead>
                                <tr className="border-b border-[var(--border)]">
                                  <th className="text-left meta-mono py-3 pr-4 w-[25%]">Title</th>
                                  <th className="text-left meta-mono py-3 pr-4">Category</th>
                                  <th className="text-left meta-mono py-3 pr-4">Date</th>
                                  <th className="text-left meta-mono py-3 pr-4">Status</th>
                                  <th className="text-left meta-mono py-3 pr-4">Sort</th>
                                  <th className="text-left meta-mono py-3 pr-4">Updated</th>
                                  <th className="text-left meta-mono py-3 pr-4">Regs</th>
                                  <th className="text-right meta-mono py-3 pl-4">Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {uncategorizedEvents.map((ev) => (
                                  <tr
                                    key={ev.id}
                                    className="border-b border-[var(--border)] card-minimal align-middle"
                                  >
                                    <td className="py-4 pr-4">
                                      <div className="text-[14px] text-[var(--foreground)] truncate font-mono break-all">
                                        {ev.title}
                                      </div>
                                      {ev.description && (
                                        <div className="meta-mono mt-1 text-[var(--muted-foreground)] line-clamp-2 break-all">
                                          {ev.description}
                                        </div>
                                      )}
                                      {(ev.topics.length > 0 || ev.tags.length > 0) && (
                                        <div className="mt-2 flex flex-wrap gap-1">
                                          {ev.topics.map((t) => (
                                            <span
                                              key={`t-${t}`}
                                              className="meta-mono px-1.5 py-0.5 border border-[var(--border)] text-[10px] text-[var(--muted-foreground)]"
                                            >
                                              {t}
                                            </span>
                                          ))}
                                          {ev.tags.map((t) => (
                                            <span
                                              key={`g-${t}`}
                                              className="meta-mono px-1.5 py-0.5 border border-[var(--primary)]/30 text-[10px] text-[var(--primary)]"
                                            >
                                              #{t}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                    </td>
                                    <td className="py-4 pr-4">
                                      <span
                                        className={`meta-mono ${
                                          ev.category === 'plan'
                                            ? 'text-[var(--primary)]'
                                            : 'text-[var(--muted-foreground)]'
                                        }`}
                                      >
                                        {ev.category === 'plan' ? '● Plan' : '○ Archive'}
                                      </span>
                                    </td>
                                    <td className="py-4 pr-4 meta-mono">
                                      {ev.category === 'plan' ? (
                                        <span>
                                          {ev.date || ev.month || '—'}
                                        </span>
                                      ) : (
                                        <span>{ev.year || '—'}</span>
                                      )}
                                    </td>
                                    <td className="py-4 pr-4">
                                      <span
                                        className={`meta-mono ${
                                          ev.status === 'upcoming'
                                            ? 'text-[var(--primary)]'
                                            : ev.status === 'ongoing'
                                              ? 'text-[var(--foreground)]'
                                              : ev.status === 'ended'
                                                ? 'text-[var(--muted-foreground)]'
                                                : 'text-[var(--muted-foreground)]'
                                        }`}
                                      >
                                        {ev.status === 'upcoming'
                                          ? '● Upcoming'
                                          : ev.status === 'ongoing'
                                            ? '● Ongoing'
                                            : ev.status === 'ended'
                                              ? '● Ended'
                                              : '—'}
                                      </span>
                                    </td>
                                    <td className="py-4 pr-4 meta-mono text-[var(--muted-foreground)]">
                                      {ev.sortOrder}
                                    </td>
                                    <td className="py-4 pr-4 meta-mono">{formatDate(ev.updatedAt)}</td>
                                    <td className="py-4 pr-4 meta-mono">
                                      {(() => {
                                        const s = statsMap.get(ev.id);
                                        if (!s) return <span className="text-[var(--muted-foreground)]">—</span>;
                                        const cap = s.capacity > 0 ? `/${s.capacity}` : '';
                                        return (
                                          <span className={`${s.total > 0 ? 'text-[var(--primary)]' : 'text-[var(--muted-foreground)]'}`}>
                                            {s.total}{cap}
                                          </span>
                                        );
                                      })()}
                                    </td>
                                    <td className="py-4 pl-4">
                                      <div className="flex items-center justify-end gap-3 flex-wrap">
                                        <button
                                          type="button"
                                          onClick={() => openEventRegistrations(ev)}
                                          className="focus-amber meta-mono text-[var(--primary)] hover:text-[var(--primary)]/70 underline-grow"
                                        >
                                          报名
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => openEventEdit(ev)}
                                          className="focus-amber meta-mono text-[var(--foreground)] hover:text-[var(--primary)] underline-grow"
                                        >
                                          编辑
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => openEventDelete(ev)}
                                          className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--destructive)] underline-grow"
                                        >
                                          删除
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          {/* 移动端卡片列表 */}
                          <div className="md:hidden divide-y divide-[var(--border)]">
                            {uncategorizedEvents.map((ev) => (
                              <div key={ev.id} className="p-4 card-minimal">
                                <div className="flex items-start justify-between gap-3 mb-2">
                                  <div className="text-[14px] text-[var(--foreground)] truncate font-mono break-all">
                                    {ev.title}
                                  </div>
                                  <span
                                    className={`meta-mono shrink-0 ${
                                      ev.category === 'plan'
                                        ? 'text-[var(--primary)]'
                                        : 'text-[var(--muted-foreground)]'
                                    }`}
                                  >
                                    {eventCategoryLabel(ev.category)}
                                  </span>
                                </div>
                                {ev.description && (
                                  <div className="meta-mono mb-3 text-[var(--muted-foreground)] line-clamp-2 break-all">
                                    {ev.description}
                                  </div>
                                )}
                                <div className="grid grid-cols-2 gap-2 mb-3">
                                  <div>
                                    <div className="meta-mono text-[var(--muted-foreground)]">Date</div>
                                    <div className="meta-mono mt-1 text-[var(--foreground)]">
                                      {ev.date || ev.month || ev.year || '—'}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="meta-mono text-[var(--muted-foreground)]">状态 / Status</div>
                                    <div
                                      className={`meta-mono mt-1 ${
                                        ev.status === 'upcoming'
                                          ? 'text-[var(--primary)]'
                                          : ev.status === 'ended'
                                            ? 'text-[var(--muted-foreground)]'
                                            : 'text-[var(--foreground)]'
                                      }`}
                                    >
                                      {eventStatusLabel(ev.status)}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="meta-mono text-[var(--muted-foreground)]">排序 / Sort</div>
                                    <div className="meta-mono mt-1 text-[var(--foreground)]">
                                      {ev.sortOrder}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="meta-mono text-[var(--muted-foreground)]">更新 / Updated</div>
                                    <div className="meta-mono mt-1 text-[var(--foreground)]">
                                      {formatDate(ev.updatedAt)}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="meta-mono text-[var(--muted-foreground)]">报名 / Regs</div>
                                    <div className="meta-mono mt-1">
                                      {(() => {
                                        const s = statsMap.get(ev.id);
                                        if (!s) return <span className="text-[var(--muted-foreground)]">—</span>;
                                        const cap = s.capacity > 0 ? `/${s.capacity}` : '';
                                        return (
                                          <span className={`${s.total > 0 ? 'text-[var(--primary)]' : 'text-[var(--muted-foreground)]'}`}>
                                            {s.total}{cap}
                                          </span>
                                        );
                                      })()}
                                    </div>
                                  </div>
                                </div>
                                {(ev.topics.length > 0 || ev.tags.length > 0) && (
                                  <div className="flex flex-wrap gap-1 mb-3">
                                    {ev.topics.map((t) => (
                                      <span
                                        key={`m-t-${t}`}
                                        className="meta-mono px-1.5 py-0.5 border border-[var(--border)] text-[10px] text-[var(--muted-foreground)]"
                                      >
                                        {t}
                                      </span>
                                    ))}
                                    {ev.tags.map((t) => (
                                      <span
                                        key={`m-g-${t}`}
                                        className="meta-mono px-1.5 py-0.5 border border-[var(--primary)]/30 text-[10px] text-[var(--primary)]"
                                      >
                                        #{t}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                <div className="flex items-center gap-4">
                                  <button
                                    type="button"
                                    onClick={() => openEventRegistrations(ev)}
                                    className="focus-amber meta-mono text-[var(--primary)] hover:text-[var(--primary)]/70 underline-grow"
                                  >
                                    报名
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEventEdit(ev)}
                                    className="focus-amber meta-mono text-[var(--foreground)] hover:text-[var(--primary)] underline-grow"
                                  >
                                    编辑
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEventDelete(ev)}
                                    className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--destructive)] underline-grow ml-auto"
                                  >
                                    删除
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                          {yearGroups.length > 0 && (
                            <div className="border-b border-[var(--border)] py-2" />
                          )}
                        </div>
                      )}

                      {yearGroups.map((group) => {
                        const isExpanded = expandedYears.has(group.year);
                        const pastCount = group.events.filter(
                          (e) => e.status === 'ended' || e.category === 'archive',
                        ).length;
                        const activeCount = group.events.length - pastCount;

                        return (
                          <div key={group.year}>
                            {/* 年份分割线 */}
                            <button
                              type="button"
                              onClick={() => toggleYear(group.year)}
                              className="w-full flex items-center gap-4 py-5 group cursor-pointer focus-amber border-b border-[var(--border)]"
                            >
                              <span className="display-serif text-[clamp(20px,3vw,28px)] transition-colors duration-300 text-[var(--foreground)] group-hover:text-[var(--primary)]">
                                {group.year}
                              </span>
                              <span className="meta-mono text-[11px] text-[var(--muted-foreground)]">
                                {group.events.length} 活动
                              </span>
                              {activeCount > 0 && (
                                <span className="meta-mono text-[10px] text-[var(--primary)] px-2 py-0.5 border border-[var(--primary)]/30">
                                  {activeCount} active
                                </span>
                              )}
                              {pastCount > 0 && (
                                <span className="meta-mono text-[10px] text-[var(--muted-foreground)] px-2 py-0.5 border border-[var(--border)]">
                                  {pastCount} archived
                                </span>
                              )}
                              <span
                                className={`meta-mono text-[10px] ml-auto transition-transform duration-300 ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              >
                                ▼
                              </span>
                            </button>

                            {/* 手风琴展开内容 */}
                            <AnimatePresence initial={false}>
                              {isExpanded && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                                  className="overflow-hidden"
                                >
                                  {/* 桌面表格 */}
                                  <div className="hidden md:block">
                                    <table className="w-full border-collapse">
                                      <thead>
                                        <tr className="border-b border-[var(--border)]">
                                          <th className="text-left meta-mono py-3 pr-4 w-[25%]">Title</th>
                                          <th className="text-left meta-mono py-3 pr-4">Category</th>
                                          <th className="text-left meta-mono py-3 pr-4">Date</th>
                                          <th className="text-left meta-mono py-3 pr-4">Status</th>
                                          <th className="text-left meta-mono py-3 pr-4">Sort</th>
                                          <th className="text-left meta-mono py-3 pr-4">Updated</th>
                                          <th className="text-left meta-mono py-3 pr-4">Regs</th>
                                          <th className="text-right meta-mono py-3 pl-4">Actions</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {group.events.map((ev) => (
                                          <tr
                                            key={ev.id}
                                            className="border-b border-[var(--border)] card-minimal align-middle"
                                          >
                                            <td className="py-4 pr-4">
                                              <div className="text-[14px] text-[var(--foreground)] truncate font-mono break-all">
                                                {ev.title}
                                              </div>
                                              {ev.description && (
                                                <div className="meta-mono mt-1 text-[var(--muted-foreground)] line-clamp-2 break-all">
                                                  {ev.description}
                                                </div>
                                              )}
                                              {(ev.topics.length > 0 || ev.tags.length > 0) && (
                                                <div className="mt-2 flex flex-wrap gap-1">
                                                  {ev.topics.map((t) => (
                                                    <span
                                                      key={`t-${t}`}
                                                      className="meta-mono px-1.5 py-0.5 border border-[var(--border)] text-[10px] text-[var(--muted-foreground)]"
                                                    >
                                                      {t}
                                                    </span>
                                                  ))}
                                                  {ev.tags.map((t) => (
                                                    <span
                                                      key={`g-${t}`}
                                                      className="meta-mono px-1.5 py-0.5 border border-[var(--primary)]/30 text-[10px] text-[var(--primary)]"
                                                    >
                                                      #{t}
                                                    </span>
                                                  ))}
                                                </div>
                                              )}
                                            </td>
                                            <td className="py-4 pr-4">
                                              <span
                                                className={`meta-mono ${
                                                  ev.category === 'plan'
                                                    ? 'text-[var(--primary)]'
                                                    : 'text-[var(--muted-foreground)]'
                                                }`}
                                              >
                                                {ev.category === 'plan' ? '● Plan' : '○ Archive'}
                                              </span>
                                            </td>
                                            <td className="py-4 pr-4 meta-mono">
                                              {ev.category === 'plan' ? (
                                                <span>
                                                  {ev.date || ev.month || '—'}
                                                </span>
                                              ) : (
                                                <span>{ev.year || '—'}</span>
                                              )}
                                            </td>
                                            <td className="py-4 pr-4">
                                              <span
                                                className={`meta-mono ${
                                                  ev.status === 'upcoming'
                                                    ? 'text-[var(--primary)]'
                                                    : ev.status === 'ongoing'
                                                      ? 'text-[var(--foreground)]'
                                                      : ev.status === 'ended'
                                                        ? 'text-[var(--muted-foreground)]'
                                                        : 'text-[var(--muted-foreground)]'
                                                }`}
                                              >
                                                {ev.status === 'upcoming'
                                                  ? '● Upcoming'
                                                  : ev.status === 'ongoing'
                                                    ? '● Ongoing'
                                                    : ev.status === 'ended'
                                                      ? '● Ended'
                                                      : '—'}
                                              </span>
                                            </td>
                                            <td className="py-4 pr-4 meta-mono text-[var(--muted-foreground)]">
                                              {ev.sortOrder}
                                            </td>
                                            <td className="py-4 pr-4 meta-mono">{formatDate(ev.updatedAt)}</td>
                                            <td className="py-4 pr-4 meta-mono">
                                              {(() => {
                                                const s = statsMap.get(ev.id);
                                                if (!s) return <span className="text-[var(--muted-foreground)]">—</span>;
                                                const cap = s.capacity > 0 ? `/${s.capacity}` : '';
                                                return (
                                                  <span className={`${s.total > 0 ? 'text-[var(--primary)]' : 'text-[var(--muted-foreground)]'}`}>
                                                    {s.total}{cap}
                                                  </span>
                                                );
                                              })()}
                                            </td>
                                            <td className="py-4 pl-4">
                                              <div className="flex items-center justify-end gap-3 flex-wrap">
                                                <button
                                                  type="button"
                                                  onClick={() => openEventRegistrations(ev)}
                                                  className="focus-amber meta-mono text-[var(--primary)] hover:text-[var(--primary)]/70 underline-grow"
                                                >
                                                  报名
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => openEventEdit(ev)}
                                                  className="focus-amber meta-mono text-[var(--foreground)] hover:text-[var(--primary)] underline-grow"
                                                >
                                                  编辑
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => openEventDelete(ev)}
                                                  className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--destructive)] underline-grow"
                                                >
                                                  删除
                                                </button>
                                              </div>
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>

                                  {/* 移动端卡片列表 */}
                                  <div className="md:hidden divide-y divide-[var(--border)]">
                                    {group.events.map((ev) => (
                                      <div key={ev.id} className="p-4 card-minimal">
                                        <div className="flex items-start justify-between gap-3 mb-2">
                                          <div className="text-[14px] text-[var(--foreground)] truncate font-mono break-all">
                                            {ev.title}
                                          </div>
                                          <span
                                            className={`meta-mono shrink-0 ${
                                              ev.category === 'plan'
                                                ? 'text-[var(--primary)]'
                                                : 'text-[var(--muted-foreground)]'
                                            }`}
                                          >
                                            {eventCategoryLabel(ev.category)}
                                          </span>
                                        </div>
                                        {ev.description && (
                                          <div className="meta-mono mb-3 text-[var(--muted-foreground)] line-clamp-2 break-all">
                                            {ev.description}
                                          </div>
                                        )}
                                        <div className="grid grid-cols-2 gap-2 mb-3">
                                          <div>
                                            <div className="meta-mono text-[var(--muted-foreground)]">Date</div>
                                            <div className="meta-mono mt-1 text-[var(--foreground)]">
                                              {ev.date || ev.month || ev.year || '—'}
                                            </div>
                                          </div>
                                          <div>
                                            <div className="meta-mono text-[var(--muted-foreground)]">状态 / Status</div>
                                            <div
                                              className={`meta-mono mt-1 ${
                                                ev.status === 'upcoming'
                                                  ? 'text-[var(--primary)]'
                                                  : ev.status === 'ended'
                                                    ? 'text-[var(--muted-foreground)]'
                                                    : 'text-[var(--foreground)]'
                                              }`}
                                            >
                                              {eventStatusLabel(ev.status)}
                                            </div>
                                          </div>
                                          <div>
                                            <div className="meta-mono text-[var(--muted-foreground)]">排序 / Sort</div>
                                            <div className="meta-mono mt-1 text-[var(--foreground)]">
                                              {ev.sortOrder}
                                            </div>
                                          </div>
                                          <div>
                                            <div className="meta-mono text-[var(--muted-foreground)]">更新 / Updated</div>
                                            <div className="meta-mono mt-1 text-[var(--foreground)]">
                                              {formatDate(ev.updatedAt)}
                                            </div>
                                          </div>
                                          <div>
                                            <div className="meta-mono text-[var(--muted-foreground)]">报名 / Regs</div>
                                            <div className="meta-mono mt-1">
                                              {(() => {
                                                const s = statsMap.get(ev.id);
                                                if (!s) return <span className="text-[var(--muted-foreground)]">—</span>;
                                                const cap = s.capacity > 0 ? `/${s.capacity}` : '';
                                                return (
                                                  <span className={`${s.total > 0 ? 'text-[var(--primary)]' : 'text-[var(--muted-foreground)]'}`}>
                                                    {s.total}{cap}
                                                  </span>
                                                );
                                              })()}
                                            </div>
                                          </div>
                                        </div>
                                        {(ev.topics.length > 0 || ev.tags.length > 0) && (
                                          <div className="flex flex-wrap gap-1 mb-3">
                                            {ev.topics.map((t) => (
                                              <span
                                                key={`m-t-${t}`}
                                                className="meta-mono px-1.5 py-0.5 border border-[var(--border)] text-[10px] text-[var(--muted-foreground)]"
                                              >
                                                {t}
                                              </span>
                                            ))}
                                            {ev.tags.map((t) => (
                                              <span
                                                key={`m-g-${t}`}
                                                className="meta-mono px-1.5 py-0.5 border border-[var(--primary)]/30 text-[10px] text-[var(--primary)]"
                                              >
                                                #{t}
                                              </span>
                                            ))}
                                          </div>
                                        )}
                                        <div className="flex items-center gap-4">
                                          <button
                                            type="button"
                                            onClick={() => openEventRegistrations(ev)}
                                            className="focus-amber meta-mono text-[var(--primary)] hover:text-[var(--primary)]/70 underline-grow"
                                          >
                                            报名
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => openEventEdit(ev)}
                                            className="focus-amber meta-mono text-[var(--foreground)] hover:text-[var(--primary)] underline-grow"
                                          >
                                            编辑
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => openEventDelete(ev)}
                                            className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--destructive)] underline-grow ml-auto"
                                          >
                                            删除
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </RevealItem>
              </>
            )}

            {/* ============ Tab 03 — 通知管理 ============ */}
            {activeTab === 'notifications' && (
              <>
                {/* 说明条 */}
                <RevealItem>
                  <div className="border-t border-[var(--border)] border-b border-[var(--border)] py-5 sm:py-6 mb-0">
                    <div className="grid grid-cols-12 gap-4 sm:gap-6 items-center">
                      <div className="col-span-12 md:col-span-8">
                        <div className="meta-mono text-[var(--muted-foreground)] mb-2">[ 群发 / Broadcast ]</div>
                        <p className="text-[13px] sm:text-[14px] text-[var(--foreground)] leading-[1.7]">
                          群发通知会即时推送给所有
                          <span className="text-[var(--primary)] meta-mono"> 活跃用户 </span>
                          （未禁用）。新活动发布时也会自动生成一条活动通知，无需手动触发。
                        </p>
                      </div>
                      <div className="col-span-12 md:col-span-4 flex md:justify-end">
                        <button
                          type="button"
                          onClick={() => fetchNotifHistory()}
                          disabled={notifHistoryLoading}
                          className="btn-outline-sm focus-amber"
                        >
                          {notifHistoryLoading ? '刷新中...' : '刷新历史 / Refresh'}
                        </button>
                      </div>
                    </div>
                  </div>
                </RevealItem>

                {/* 群发表单 */}
                <RevealItem>
                  <form
                    onSubmit={handleNotifSubmit}
                    className="py-8 sm:py-10 border-b border-[var(--border)] space-y-6"
                  >
                    <div>
                      <div className="meta-mono mb-2 text-[var(--muted-foreground)]">
                        [ 标题 / Title ]
                      </div>
                      <input
                        type="text"
                        value={notifForm.title}
                        maxLength={120}
                        onChange={(e) =>
                          setNotifForm((f) => ({ ...f, title: e.target.value }))
                        }
                        className={`${INPUT_CLASS} px-4 py-2.5 text-[13px]`}
                        autoFocus
                      />
                      <p className="meta-mono mt-1.5 text-[10px] text-[var(--muted-foreground)]">
                        {notifForm.title.length}/120
                      </p>
                    </div>

                    <div>
                      <div className="meta-mono mb-2 text-[var(--muted-foreground)]">
                        [ 正文 / Content ]
                      </div>
                      <textarea
                        value={notifForm.content}
                        maxLength={500}
                        rows={5}
                        onChange={(e) =>
                          setNotifForm((f) => ({ ...f, content: e.target.value }))
                        }
                        className={`${INPUT_CLASS} px-4 py-2.5 text-[13px] resize-none`}
                        placeholder="通知正文（可选，最多 500 字符，支持纯文本）"
                      />
                      <p className="meta-mono mt-1.5 text-[10px] text-[var(--muted-foreground)]">
                        {notifForm.content.length}/500
                      </p>
                    </div>

                    {notifError && (
                      <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono text-[var(--destructive)]">
                        {notifError}
                      </div>
                    )}

                    <div className="flex items-center gap-4">
                      <button
                        type="submit"
                        disabled={notifSaving}
                        className="btn-primary focus-amber"
                      >
                        {notifSaving && (
                          <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                        )}
                        {notifSaving ? '发送中 / Sending...' : '群发 / Broadcast →'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifForm({ title: '', content: '' });
                          setNotifError(null);
                        }}
                        className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline-grow"
                      >
                        清空
                      </button>
                    </div>
                  </form>
                </RevealItem>

                {/* 群发历史 */}
                <RevealItem>
                  <div className="py-8 sm:py-10">
                    <div className="flex items-center justify-between mb-6">
                      <div className="meta-mono text-[var(--muted-foreground)]">
                        [ Recent Broadcasts ]
                      </div>
                      <div className="meta-mono text-[11px] text-[var(--muted-foreground)]">
                        {notifHistory.length} 条记录
                      </div>
                    </div>

                    {notifHistoryLoading && notifHistory.length === 0 ? (
                      <div className="flex items-center gap-3 py-8">
                        <span className="w-3 h-3 border border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
                        <span className="meta-mono text-[var(--muted-foreground)]">
                          Loading...
                        </span>
                      </div>
                    ) : notifHistory.length === 0 ? (
                      <div className="py-8 text-center">
                        <p className="meta-mono text-[12px] text-[var(--muted-foreground)]">
                          暂无群发记录
                        </p>
                      </div>
                    ) : (
                      <div className="border-t border-[var(--border)]">
                        {notifHistory.map((h, idx) => (
                          <article
                            key={`${h.title}-${idx}`}
                            className="grid grid-cols-12 gap-2 sm:gap-4 py-5 sm:py-6 border-b border-[var(--border)]"
                          >
                            <div className="col-span-12 md:col-span-8">
                              <div className="flex items-center gap-2 mb-2">
                                <span
                                  className={`meta-mono text-[10px] px-2 py-0.5 ${notifTypeClass(
                                    h.type,
                                  )}`}
                                >
                                  {h.type}
                                </span>
                                <h3 className="text-[14px] sm:text-[15px] text-[var(--foreground)] tracking-tight break-words">
                                  {h.title}
                                </h3>
                              </div>
                              {h.content && (
                                <p className="text-[12px] sm:text-[13px] text-[var(--muted-foreground)] leading-[1.7] mt-1 line-clamp-2">
                                  {h.content}
                                </p>
                              )}
                            </div>
                            <div className="col-span-6 md:col-span-2 meta-mono text-[11px] text-[var(--muted-foreground)]">
                              {h.recipientCount} 收件人
                            </div>
                            <div className="col-span-6 md:col-span-2 meta-mono text-[11px] text-[var(--muted-foreground)] text-right">
                              {formatDate(h.createdAt)}
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                </RevealItem>
              </>
            )}

            {/* ============ Tab 04 — 论坛管理 ============ */}
            {activeTab === 'forum' && (
              <RevealItem>
                <AdminForumPanel />
              </RevealItem>
            )}

            {/* ============ Tab 05 — 日志管理（仅 root）============ */}
            {activeTab === 'logs' && isRootAdmin && (
              <>
                {/* 工具栏：action 筛选 + 批量删除 */}
                <RevealItem>
                  <div className="border-t border-b border-[var(--border)] py-5 sm:py-6 mb-0">
                    <div className="grid grid-cols-12 gap-4 sm:gap-6 items-center">
                      <div className="col-span-12 md:col-span-7">
                        <div className="meta-mono mb-2 text-[var(--muted-foreground)]">
                          [ 操作类型筛选 / Action Filter ]
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { v: '', label: '全部' },
                              { v: 'update_user', label: '编辑用户' },
                              { v: 'delete_user', label: '删除用户' },
                              { v: 'disable_user', label: '禁用' },
                              { v: 'enable_user', label: '启用' },
                              { v: 'reset_password_default', label: '重置默认密码' },
                              { v: 'reset_password_custom', label: '重置自定义密码' },
                              { v: 'delete_log', label: '删除日志' },
                              { v: 'broadcast_notification', label: '群发通知' },
                            ] as { v: string; label: string }[]
                          ).map((s) => (
                            <button
                              key={s.v}
                              type="button"
                              onClick={() => {
                                setLogsActionFilter(s.v);
                                fetchLogs(s.v);
                              }}
                              className={`focus-amber px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                                logsActionFilter === s.v
                                  ? 'border-[var(--primary)] bg-[var(--primary)]/[0.08] text-[var(--primary)]'
                                  : 'border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/60 hover:text-[var(--foreground)]'
                              }`}
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="col-span-12 md:col-span-5 flex md:justify-end items-end gap-3">
                        <button
                          type="button"
                          onClick={() => fetchLogs(logsActionFilter)}
                          disabled={logsLoading}
                          className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--primary)] underline-grow disabled:opacity-30"
                        >
                          {logsLoading ? 'Loading' : 'Refresh'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setModal({ type: 'logDeleteBatch' })}
                          className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--destructive)] underline-grow"
                        >
                          批量删除
                        </button>
                      </div>
                    </div>
                    {logsError && (
                      <div className="mt-4 p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono text-[var(--destructive)]">
                        [ Error ] {logsError}
                      </div>
                    )}
                  </div>
                </RevealItem>

                {/* 列表区 */}
                <RevealItem>
                  {/* 加载中 */}
                  {logsLoading && logs.length === 0 && (
                    <div className="py-20 flex items-center justify-center">
                      <div className="flex items-center gap-3">
                        <span className="w-3 h-3 border border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
                        <span className="meta-mono text-[var(--muted-foreground)]">
                          加载日志中 / Loading...
                        </span>
                      </div>
                    </div>
                  )}

                  {/* 空状态 */}
                  {!logsLoading && !logsError && logs.length === 0 && (
                    <div className="py-20 text-center">
                      <div className="meta-mono text-[var(--muted-foreground)] mb-4">
                        [ 暂无日志 / No Logs ]
                      </div>
                      <p className="text-[14px] text-[var(--muted-foreground)]">
                        没有符合条件的审计日志记录。
                      </p>
                    </div>
                  )}

                  {/* 桌面表格（md+） */}
                  {!logsError && logs.length > 0 && (
                    <div className="hidden md:block">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b border-[var(--border)]">
                            <th className="text-left meta-mono py-3 pr-4 w-[18%]">时间 / Time</th>
                            <th className="text-left meta-mono py-3 pr-4 w-[44%]">操作描述 / Description</th>
                            <th className="text-left meta-mono py-3 pr-4 w-[20%]">操作者 / Admin</th>
                            <th className="text-right meta-mono py-3 pl-4 w-[8%]">操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          {logs.map((log) => (
                            <tr
                              key={log.id}
                              className="border-b border-[var(--border)] hover:bg-[var(--foreground)]/[0.02]"
                            >
                              <td className="py-4 pr-4 meta-mono text-[11px] text-[var(--muted-foreground)]">
                                {formatDate(log.createdAt)}
                                <div className="text-[10px] opacity-60 mt-0.5">
                                  {new Date(log.createdAt).toLocaleTimeString('zh-CN', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </div>
                              </td>
                              <td className="py-4 pr-4">
                                <div className="text-[12px] text-[var(--foreground)] leading-relaxed">
                                  {describeAction(log)}
                                </div>
                                <div className="meta-mono text-[10px] text-[var(--muted-foreground)] mt-1">
                                  [{log.action}] {log.details ? ` — ${log.details.slice(0, 120)}${log.details.length > 120 ? '…' : ''}` : ''}
                                </div>
                              </td>
                              <td className="py-4 pr-4">
                                <span className="meta-mono text-[11px] text-[var(--foreground)]" title={log.adminId}>
                                  {formatAdminName(log)}
                                </span>
                              </td>
                              <td className="py-4 pl-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => setModal({ type: 'logDelete', action: log })}
                                  className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--destructive)] underline-grow"
                                >
                                  删除
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* 移动端卡片列表（< md） */}
                  {!logsError && logs.length > 0 && (
                    <div className="md:hidden divide-y divide-[var(--border)] border-t border-[var(--border)]">
                      {logs.map((log) => (
                        <div key={log.id} className="p-4 card-minimal">
                          <div className="text-[12px] text-[var(--foreground)] leading-relaxed mb-2">
                            {describeAction(log)}
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="meta-mono text-[10px] text-[var(--muted-foreground)]">
                              {formatDate(log.createdAt)}
                            </span>
                            <span className="meta-mono text-[10px] text-[var(--foreground)]">
                              {formatAdminName(log)}
                            </span>
                          </div>
                          <div className="meta-mono text-[10px] text-[var(--muted-foreground)] mt-1">
                            [{log.action}] {log.details ? ` — ${log.details.slice(0, 80)}${log.details.length > 80 ? '…' : ''}` : ''}
                          </div>
                          <div className="mt-3 flex justify-end">
                            <button
                              type="button"
                              onClick={() => setModal({ type: 'logDelete', action: log })}
                              className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--destructive)] underline-grow"
                            >
                              删除
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </RevealItem>
              </>
            )}
          </StaggerContainer>
        </div>
      </section>

      

      {/* ============ 模态框：编辑 ============ */}
      {modal.type === 'edit' && editForm && (
        <ModalShell title="[ 编辑用户 / Edit User ]" onClose={closeModal}>
          <form onSubmit={handleEditSubmit} className="space-y-6">
            <div className="meta-mono text-[var(--muted-foreground)] break-all">
              {modal.user.email}
            </div>

            {/* 显示名 */}
            <Field
              label="Display Name"
              count={`${editForm.displayName.length}/${LIMITS.DISPLAY_NAME_MAX}`}
            >
              <input
                type="text"
                value={editForm.displayName}
                maxLength={LIMITS.DISPLAY_NAME_MAX}
                onChange={(e) => setEditForm((f) => ({ ...f!, displayName: e.target.value }))}
                className={`${INPUT_CLASS} px-4 py-2.5 text-[13px]`}
                placeholder="如何称呼？"
              />
            </Field>

            {/* 简介 */}
            <Field
              label="Bio"
              count={`${editForm.bio.length}/${LIMITS.BIO_MAX}`}
            >
              <textarea
                value={editForm.bio}
                maxLength={LIMITS.BIO_MAX}
                rows={3}
                onChange={(e) => setEditForm((f) => ({ ...f!, bio: e.target.value }))}
                className={`${INPUT_CLASS} px-4 py-2.5 text-[13px] resize-none`}
                placeholder="一句话介绍"
              />
            </Field>

            {/* GitHub */}
            <Field label="GitHub">
              <input
                type="url"
                value={editForm.githubUrl}
                maxLength={LIMITS.URL_MAX}
                onChange={(e) => setEditForm((f) => ({ ...f!, githubUrl: e.target.value }))}
                className={`${INPUT_CLASS} px-4 py-2.5 text-[13px]`}
                placeholder="https://github.com/your-name"
              />
            </Field>

            {/* Website */}
            <Field label="网站 / Website">
              <input
                type="url"
                value={editForm.websiteUrl}
                maxLength={LIMITS.URL_MAX}
                onChange={(e) => setEditForm((f) => ({ ...f!, websiteUrl: e.target.value }))}
                className={`${INPUT_CLASS} px-4 py-2.5 text-[13px]`}
                placeholder="https://your-site.com"
              />
            </Field>

            {/* 角色切换 */}
            <div>
              <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ 角色 / Role ]</div>
              <div className="flex gap-1.5">
                {(['user', 'admin'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setEditForm((f) => ({ ...f!, role: r }))}
                    className={`focus-amber px-4 py-2 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                      editForm.role === r
                        ? 'border-[var(--primary)] bg-[var(--primary)]/[0.08] text-[var(--primary)]'
                        : 'border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/60 hover:text-[var(--foreground)]'
                    }`}
                  >
                    {roleLabel(r)}
                  </button>
                ))}
              </div>
            </div>

            {/* 启用状态切换 */}
            <div>
              <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ 状态 / Status ]</div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditForm((f) => ({ ...f!, isActive: true }))}
                  className={`focus-amber px-4 py-2 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                    editForm.isActive
                      ? 'border-[var(--primary)] bg-[var(--primary)]/[0.08] text-[var(--primary)]'
                      : 'border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/60 hover:text-[var(--foreground)]'
                  }`}
                >
                  启用
                </button>
                <button
                  type="button"
                  onClick={() => setEditForm((f) => ({ ...f!, isActive: false }))}
                  className={`focus-amber px-4 py-2 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                    !editForm.isActive
                      ? 'border-[var(--destructive)] bg-[var(--destructive)]/[0.06] text-[var(--destructive)]'
                      : 'border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--destructive)]/60 hover:text-[var(--foreground)]'
                  }`}
                >
                  禁用
                </button>
              </div>
            </div>

            {editError && (
              <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono text-[var(--destructive)]">
                {editError}
              </div>
            )}

            <div className="flex items-center gap-4 pt-2">
              <button
                type="submit"
                disabled={editSaving}
                className="btn-primary focus-amber"
              >
                {editSaving && (
                  <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                )}
                {editSaving ? '保存中 / Saving...' : '保存更改 / Save Changes →'}
              </button>
              <button
                type="button"
                onClick={closeModal}
                className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline-grow"
              >
                取消
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* ============ 模态框：报名列表 ============ */}
      {modal.type === 'eventRegistrations' && (
        <ModalShell
          title={`[ 报名列表 / Registrations · ${modal.event.title} ]`}
          onClose={closeModal}
        >
          <div className="space-y-6">
            {/* 工具栏：导出 CSV */}
            <div className="flex items-center justify-between">
              <div className="meta-mono text-[12px] text-[var(--muted-foreground)]">
                {registrationsLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-3 border border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
                    Loading...
                  </span>
                ) : (
                  `${registrations.length} 人已报名`
                )}
              </div>
              {registrations.length > 0 && (
                <button
                  type="button"
                  onClick={() => exportRegistrationsCsv(modal.event, registrations)}
                  className="btn-primary-sm focus-amber"
                >
                  CSV 导出 / Export
                </button>
              )}
            </div>

            {/* 报名列表 */}
            {registrationsLoading && registrations.length === 0 ? (
              <div className="py-12 flex items-center justify-center">
                <span className="meta-mono text-[var(--muted-foreground)]">加载报名数据中...</span>
              </div>
            ) : registrations.length === 0 ? (
              <div className="py-12 text-center border border-[var(--border)]">
                <p className="meta-mono text-[var(--muted-foreground)]">暂无报名记录</p>
              </div>
            ) : (
              <div className="border border-[var(--border)] overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--muted)]/[0.3]">
                      <th className="text-left meta-mono py-3 px-4 text-[11px]">#</th>
                      <th className="text-left meta-mono py-3 px-4 text-[11px]">姓名 / Name</th>
                      <th className="text-left meta-mono py-3 px-4 text-[11px]">邮箱 / Email</th>
                      <th className="text-left meta-mono py-3 px-4 text-[11px]">状态 / Status</th>
                      <th className="text-left meta-mono py-3 px-4 text-[11px]">报名时间</th>
                      {modal.event.registrationFields && modal.event.registrationFields.length > 0 &&
                        modal.event.registrationFields.map((f) => (
                          <th key={f.key} className="text-left meta-mono py-3 px-4 text-[11px]">{f.label}</th>
                        ))
                      }
                      <th className="text-right meta-mono py-3 px-4 text-[11px]">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {registrations.map((r, idx) => (
                      <tr key={r.id} className="border-b border-[var(--border)] last:border-0 card-minimal">
                        <td className="py-3 px-4 meta-mono text-[var(--muted-foreground)]">{idx + 1}</td>
                        <td className="py-3 px-4 text-[14px] text-[var(--foreground)] font-mono">
                          {r.displayName || '—'}
                        </td>
                        <td className="py-3 px-4 meta-mono text-[var(--muted-foreground)]">
                          {r.email || '—'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`meta-mono text-[10px] px-2 py-0.5 border ${
                              r.status === 'registered'
                                ? 'border-[var(--primary)]/30 text-[var(--primary)]'
                                : r.status === 'cancelled'
                                  ? 'border-[var(--destructive)]/30 text-[var(--destructive)]'
                                  : 'border-[var(--border)] text-[var(--muted-foreground)]'
                            }`}
                          >
                            {r.status === 'registered' ? '已报名' : r.status === 'cancelled' ? '已取消' : '候补'}
                          </span>
                        </td>
                        <td className="py-3 px-4 meta-mono text-[var(--muted-foreground)]">
                          {formatDate(r.registeredAt)}
                        </td>
                        {modal.event.registrationFields && modal.event.registrationFields.length > 0 &&
                          modal.event.registrationFields.map((f) => (
                            <td key={f.key} className="py-3 px-4 meta-mono text-[var(--muted-foreground)] text-[12px]">
                              {r.formData?.[f.key] || '—'}
                            </td>
                          ))
                        }
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-2">
                            {r.status !== 'cancelled' && (
                              <button
                                type="button"
                                disabled={regManageSaving === r.id}
                                onClick={() => adminUpdateRegistration(modal.event.id, r.id, 'cancelled')}
                                className="meta-mono text-[10px] text-[var(--destructive)] hover:text-[var(--destructive)]/70 underline-grow focus-amber"
                              >
                                {regManageSaving === r.id ? '...' : '取消'}
                              </button>
                            )}
                            {r.status !== 'registered' && r.status !== 'waitlisted' && (
                              <button
                                type="button"
                                disabled={regManageSaving === r.id}
                                onClick={() => adminUpdateRegistration(modal.event.id, r.id, 'registered')}
                                className="meta-mono text-[10px] text-[var(--primary)] hover:text-[var(--primary)]/70 underline-grow focus-amber"
                              >
                                {regManageSaving === r.id ? '...' : '恢复'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </ModalShell>
      )}

      {/* ============ 模态框：重置密码 ============ */}
      {modal.type === 'reset' && (
        <ModalShell title="[ 重置密码 / Reset Password ]" onClose={closeModal}>
          <form onSubmit={handleResetSubmit} className="space-y-6">
            <div className="meta-mono text-[var(--muted-foreground)] break-all">
              目标用户：{modal.user.email}
            </div>

            <Field label="新密码 / New Password" count={`≥ ${LIMITS.PASSWORD_MIN}`}>
              <input
                type="password"
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                autoFocus
                className={`${INPUT_CLASS} px-4 py-2.5 text-[13px]`}
                placeholder={`至少 ${LIMITS.PASSWORD_MIN} 位`}
              />
            </Field>

            <div className="p-3 border-l-2 border-[var(--primary)] bg-[var(--primary)]/[0.04] text-[11px] font-mono leading-relaxed text-[var(--muted-foreground)]">
              重置后该用户的所有登录会话将立即失效，需使用新密码重新登录。
            </div>

            {resetError && (
              <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono text-[var(--destructive)]">
                {resetError}
              </div>
            )}

            <div className="flex items-center gap-4 pt-2">
              <button
                type="submit"
                disabled={resetSaving}
                className="btn-primary focus-amber"
              >
                {resetSaving && (
                  <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                )}
                {resetSaving ? 'Resetting...' : 'Reset Password →'}
              </button>
              <button
                type="button"
                onClick={closeModal}
                className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline-grow"
              >
                取消
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* ============ 模态框：默认密码重置确认 ============ */}
      {modal.type === 'resetDefault' && (
        <ModalShell title="[ 重置为默认密码 / Reset to Default ]" onClose={closeModal}>
          <div className="space-y-6">
            <div className="meta-mono text-[var(--muted-foreground)] break-all">
              目标用户：{modal.user.email}
            </div>
            <p className="text-[14px] text-[var(--foreground)] leading-relaxed">
              确认将该用户密码重置为默认密码？
            </p>
            <div className="p-3 border-l-2 border-[var(--primary)] bg-[var(--primary)]/[0.04] text-[11px] font-mono leading-relaxed text-[var(--muted-foreground)]">
              重置后密码将变为 <span className="font-bold text-[var(--primary)]">FZTBU_CS</span>，
              该用户的所有登录会话将立即失效，需使用默认密码重新登录。
            </div>

            <div className="flex items-center gap-4 pt-2">
              <button
                type="button"
                onClick={handleResetDefaultSubmit}
                className="btn-primary focus-amber"
              >
                确认重置 / Confirm →
              </button>
              <button
                type="button"
                onClick={closeModal}
                className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline-grow"
              >
                取消
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      {/* ============ 模态框：删除确认 ============ */}
      {modal.type === 'delete' && (
        <ModalShell title="[ 删除用户 / Delete User ]" onClose={closeModal}>
          <div className="space-y-6">
            <p className="text-[14px] text-[var(--foreground)] leading-relaxed">
              确认删除该用户？此操作不可撤销。
            </p>
            <div className="p-3 border border-[var(--border)] bg-[var(--muted)]/[0.3]">
              <div className="text-[13px] font-mono text-[var(--foreground)] break-all">
                {modal.user.displayName || '未命名'}
              </div>
              <div className="meta-mono mt-1 break-all">{modal.user.email}</div>
            </div>
            <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[11px] font-mono leading-relaxed text-[var(--destructive)]">
              将级联清理该用户的登录会话与活动参与记录。
            </div>

            {deleteError && (
              <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono text-[var(--destructive)]">
                {deleteError}
              </div>
            )}

            <div className="flex items-center gap-4 pt-2">
              <button
                type="button"
                disabled={deleteSaving}
                onClick={handleDelete}
                className="btn-danger focus-amber"
              >
                {deleteSaving && (
                  <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                )}
                {deleteSaving ? '删除中 / Deleting...' : '确认删除 / Confirm Delete →'}
              </button>
              <button
                type="button"
                onClick={closeModal}
                className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline-grow"
              >
                取消
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      {/* ============ 模态框：禁用确认 ============ */}
      {modal.type === 'disable' && (
        <ModalShell title={modal.user.isActive ? '[ 禁用用户 / Disable User ]' : '[ 启用用户 / Enable User ]'} onClose={closeModal}>
          <div className="space-y-6">
            <div className="p-3 border border-[var(--border)] bg-[var(--muted)]/[0.3]">
              <div className="text-[13px] font-mono text-[var(--foreground)] break-all">
                {modal.user.displayName || '未命名'}
              </div>
              <div className="meta-mono mt-1 break-all">{modal.user.email}</div>
            </div>
            {modal.user.isActive && (
              <div className="p-4 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono leading-relaxed text-[var(--destructive)]">
                <div className="mb-2 font-semibold">禁用后果 / Consequences：</div>
                <ul className="list-disc pl-4 space-y-1">
                  <li>该用户将无法登录系统</li>
                  <li>该用户将无法创建新帖或发表回复</li>
                  <li>该用户已发布的内容仍保留，不会删除</li>
                  <li>该用户的活动报名将保持有效</li>
                </ul>
              </div>
            )}
            {!modal.user.isActive && (
              <div className="p-4 border-l-2 border-[var(--primary)] bg-[var(--primary)]/[0.04] text-[12px] font-mono leading-relaxed text-[var(--primary)]">
                <div className="mb-2 font-semibold">启用说明 / Notes：</div>
                <ul className="list-disc pl-4 space-y-1">
                  <li>该用户将恢复登录权限</li>
                  <li>该用户将恢复发帖和回复权限</li>
                  <li>已发布的内容不会受影响</li>
                </ul>
              </div>
            )}

            <div className="flex items-center gap-4 pt-2">
              <button
                type="button"
                onClick={handleToggleActive}
                className={modal.user.isActive ? 'btn-danger focus-amber' : 'btn-primary focus-amber'}
              >
                {modal.user.isActive ? '确认禁用 / Confirm Disable →' : '确认启用 / Confirm Enable →'}
              </button>
              <button
                type="button"
                onClick={closeModal}
                className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline-grow"
              >
                取消
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      {/* ============ 模态框：批准确认 ============ */}
      {modal.type === 'approve' && (
        <ModalShell title="[ 批准并重置 / Approve & Reset ]" onClose={closeModal}>
          <div className="space-y-6">
            <div className="meta-mono text-[var(--muted-foreground)] break-all">
              目标申请：{modal.request.email}
            </div>

            <div className="p-4 border-l-2 border-[var(--primary)] bg-[var(--primary)]/[0.04] text-[12px] font-mono leading-relaxed text-[var(--primary)]">
              批准后该用户密码将重置为 <span className="font-bold">FZTBU_CS</span>，用户可使用新密码登录。
            </div>

            <Field label="管理员备注（可选）/ Admin Note">
              <textarea
                value={approveNote}
                onChange={(e) => setApproveNote(e.target.value)}
                rows={3}
                maxLength={200}
                className={`${INPUT_CLASS} px-4 py-2.5 text-[13px] resize-none`}
                placeholder="管理员备注（可选）"
              />
            </Field>

            {resetActionError && (
              <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono text-[var(--destructive)]">
                {resetActionError}
              </div>
            )}

            <div className="flex items-center gap-4 pt-2">
              <button
                type="button"
                disabled={resetActionLoading}
                onClick={handleApprove}
                className="btn-primary focus-amber"
              >
                {resetActionLoading && (
                  <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                )}
                {resetActionLoading ? 'Processing...' : 'Confirm Approve →'}
              </button>
              <button
                type="button"
                onClick={closeModal}
                className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline-grow"
              >
                取消
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      {/* ============ 模态框：拒绝备注 ============ */}
      {modal.type === 'reject' && (
        <ModalShell title="[ 拒绝申请 / Reject Request ]" onClose={closeModal}>
          <div className="space-y-6">
            <div className="meta-mono text-[var(--muted-foreground)] break-all">
              目标申请：{modal.request.email}
            </div>

            <Field label="拒绝备注（可选）/ Reject Note">
              <textarea
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                rows={3}
                maxLength={200}
                className={`${INPUT_CLASS} px-4 py-2.5 text-[13px] resize-none`}
                placeholder="拒绝备注（可选）"
                autoFocus
              />
            </Field>

            {resetActionError && (
              <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono text-[var(--destructive)]">
                {resetActionError}
              </div>
            )}

            <div className="flex items-center gap-4 pt-2">
              <button
                type="button"
                disabled={resetActionLoading}
                onClick={handleReject}
                className="btn-danger focus-amber"
              >
                {resetActionLoading && (
                  <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                )}
                {resetActionLoading ? 'Processing...' : 'Confirm Reject →'}
              </button>
              <button
                type="button"
                onClick={closeModal}
                className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline-grow"
              >
                取消
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      {/* ============ 模态框：创建 / 编辑活动（桌面端双列布局） ============ */}
      {(modal.type === 'eventCreate' || modal.type === 'eventEdit') && eventForm && (
        <div
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-sm overflow-y-auto"
          onClick={closeModal}
        >
          <div
            className="relative w-full max-w-2xl my-8 bg-[var(--background)] border border-[var(--border)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[var(--border)]">
              <div className="meta-mono text-[var(--primary)]">
                {modal.type === 'eventCreate' ? '[ Create Event ]' : '[ Edit Event ]'}
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] text-[14px] leading-none"
                aria-label="关闭"
              >
                ✕
              </button>
            </div>
            <div className="px-5 sm:px-6 py-6">
          <form onSubmit={handleEventSubmit} className="space-y-6">
            {/* 类别切换 */}
            <div>
              <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ 分类 / Category ]</div>
              <div className="flex gap-1.5">
                {(['plan', 'archive'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setEventForm((f) => ({ ...f!, category: c }))}
                    className={`focus-amber px-4 py-2 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                      eventForm.category === c
                        ? 'border-[var(--primary)] bg-[var(--primary)]/[0.08] text-[var(--primary)]'
                        : 'border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/60 hover:text-[var(--foreground)]'
                    }`}
                  >
                    {eventCategoryLabel(c)}
                  </button>
                ))}
              </div>
            </div>

            {/* ===== 双列布局 ===== */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">

              {/* 标题 — 跨两列 */}
              <div className="md:col-span-2">
                <Field label="标题 / Title" count={`${eventForm.title.length}/120`}>
                  <input
                    type="text"
                    value={eventForm.title}
                    maxLength={120}
                    onChange={(e) => setEventForm((f) => ({ ...f!, title: e.target.value }))}
                    className={`${INPUT_CLASS} px-4 py-2.5 text-[13px]`}
                    placeholder="例如：秋季招新"
                    autoFocus
                  />
                </Field>
              </div>

              {/* 描述 — 跨两列 */}
              <div className="md:col-span-2">
                <Field label="描述 / Description" count={`${eventForm.description.length}/500`}>
                  <textarea
                    value={eventForm.description}
                    maxLength={500}
                    rows={3}
                    onChange={(e) => setEventForm((f) => ({ ...f!, description: e.target.value }))}
                    className={`${INPUT_CLASS} px-4 py-2.5 text-[13px] resize-none`}
                    placeholder="一句话介绍活动内容"
                  />
                </Field>
              </div>

              {/* 月份 / 日期（plan 专属） */}
              {eventForm.category === 'plan' && (
                <>
                  <Field label="月份 / Month" count={`${eventForm.month.length}/8`}>
                    <input
                      type="text"
                      value={eventForm.month}
                      maxLength={8}
                      onChange={(e) => setEventForm((f) => ({ ...f!, month: e.target.value }))}
                      className={`${INPUT_CLASS} px-4 py-2.5 text-[13px]`}
                      placeholder="Sep"
                    />
                  </Field>
                  <Field label="日期 / Date" count={`${eventForm.date.length}/32`}>
                    <input
                      type="text"
                      value={eventForm.date}
                      maxLength={32}
                      onChange={(e) => setEventForm((f) => ({ ...f!, date: e.target.value }))}
                      className={`${INPUT_CLASS} px-4 py-2.5 text-[13px]`}
                      placeholder="2026.09.15"
                    />
                  </Field>
                </>
              )}

              {/* 年份（archive 专属） */}
              {eventForm.category === 'archive' && (
                <div className="md:col-span-2">
                  <Field label="年份 / Year" count={`${eventForm.year.length}/8`}>
                    <input
                      type="text"
                      value={eventForm.year}
                      maxLength={8}
                      onChange={(e) => setEventForm((f) => ({ ...f!, year: e.target.value }))}
                      className={`${INPUT_CLASS} px-4 py-2.5 text-[13px]`}
                      placeholder="2025"
                    />
                  </Field>
                </div>
              )}

              {/* 状态（plan 专属） */}
              {eventForm.category === 'plan' && (
                <div className="md:col-span-2">
                  <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ 状态 / Status ]</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { v: '', label: '未设置' },
                        { v: 'upcoming', label: '即将开始' },
                        { v: 'ongoing', label: '进行中' },
                        { v: 'ended', label: '已结束' },
                      ] as { v: EventForm['status']; label: string }[]
                    ).map((s) => (
                      <button
                        key={s.v || 'none'}
                        type="button"
                        onClick={() => setEventForm((f) => ({ ...f!, status: s.v }))}
                        className={`focus-amber px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                          eventForm.status === s.v
                            ? 'border-[var(--primary)] bg-[var(--primary)]/[0.08] text-[var(--primary)]'
                            : 'border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/60 hover:text-[var(--foreground)]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 主题（逗号分隔） */}
              <Field label="主题 / Topics" count={`${splitTags(eventForm.topicsStr).length}/10`}>
                <input
                  type="text"
                  value={eventForm.topicsStr}
                  onChange={(e) => setEventForm((f) => ({ ...f!, topicsStr: e.target.value }))}
                  className={`${INPUT_CLASS} px-4 py-2.5 text-[13px]`}
                  placeholder="Recruiting, Open House"
                />
                <p className="meta-mono mt-1.5 text-[10px] text-[var(--muted-foreground)]">
                  逗号分隔，单主题≤40字符
                </p>
              </Field>

              {/* 标签（逗号分隔） */}
              <Field label="标签 / Tags" count={`${splitTags(eventForm.tagsStr).length}/10`}>
                <input
                  type="text"
                  value={eventForm.tagsStr}
                  onChange={(e) => setEventForm((f) => ({ ...f!, tagsStr: e.target.value }))}
                  className={`${INPUT_CLASS} px-4 py-2.5 text-[13px]`}
                  placeholder="Hackathon, 24h"
                />
                <p className="meta-mono mt-1.5 text-[10px] text-[var(--muted-foreground)]">
                  逗号分隔，单标签≤40字符
                </p>
              </Field>

              {/* 排序 */}
              <Field label="排序 / Sort Order">
                <input
                  type="number"
                  value={eventForm.sortOrder}
                  onChange={(e) =>
                    setEventForm((f) => ({
                      ...f!,
                      sortOrder: Number.isNaN(e.target.valueAsNumber)
                        ? 0
                        : e.target.valueAsNumber,
                    }))
                  }
                  className={`${INPUT_CLASS} px-4 py-2.5 text-[13px]`}
                  placeholder="0"
                />
                <p className="meta-mono mt-1.5 text-[10px] text-[var(--muted-foreground)]">
                  数字越小越靠前
                </p>
              </Field>

              {/* 置顶 */}
              <div>
                <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ 置顶 / Pinned ]</div>
                <button
                  type="button"
                  onClick={() => setEventForm((f) => f ? { ...f, isPinned: !f.isPinned } : f)}
                  className={`focus-amber px-4 py-2.5 text-[11px] font-mono uppercase tracking-wider border transition-colors w-full ${
                    eventForm.isPinned
                      ? 'border-[var(--primary)] bg-[var(--primary)]/[0.08] text-[var(--primary)]'
                      : 'border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/60 hover:text-[var(--foreground)]'
                  }`}
                >
                  {eventForm.isPinned ? '📌 已置顶' : '置顶 / Pin'}
                </button>
                <p className="meta-mono mt-1.5 text-[10px] text-[var(--muted-foreground)]">
                  置顶活动将始终排在最前
                </p>
              </div>

              {/* 活动容量 */}
              <Field label="容量 / Capacity">
                <input
                  type="number"
                  value={eventForm.capacity}
                  min={0}
                  onChange={(e) =>
                    setEventForm((f) => ({
                      ...f!,
                      capacity: Number.isNaN(e.target.valueAsNumber)
                        ? 0
                        : Math.max(0, e.target.valueAsNumber),
                    }))
                  }
                  className={`${INPUT_CLASS} px-4 py-2.5 text-[13px]`}
                  placeholder="0 = 不限"
                />
                <p className="meta-mono mt-1.5 text-[10px] text-[var(--muted-foreground)]">
                  0 表示不限名额
                </p>
              </Field>

              {/* 活动详情 Markdown — 跨两列 */}
              <div className="md:col-span-2">
                <div className="flex items-center gap-0 mb-2">
                  <button
                    type="button"
                    onClick={() => setEventFormTab('edit')}
                    className={`focus-amber px-4 py-1.5 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                      eventFormTab === 'edit'
                        ? 'border-[var(--primary)] bg-[var(--primary)]/[0.08] text-[var(--primary)]'
                        : 'border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/60 hover:text-[var(--foreground)]'
                    }`}
                  >
                    编辑 / Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setEventFormTab('preview')}
                    className={`focus-amber px-4 py-1.5 text-[11px] font-mono uppercase tracking-wider border transition-colors -ml-px ${
                      eventFormTab === 'preview'
                        ? 'border-[var(--primary)] bg-[var(--primary)]/[0.08] text-[var(--primary)]'
                        : 'border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/60 hover:text-[var(--foreground)]'
                    }`}
                  >
                    预览 / Preview
                  </button>
                  <span className="meta-mono text-[10px] text-[var(--muted-foreground)] ml-auto">
                    {eventForm.contentMarkdown.length}/10000
                  </span>
                </div>
                {eventFormTab === 'edit' ? (
                  <MarkdownEditorBase
                    value={eventForm.contentMarkdown}
                    onChange={(v) => setEventForm((f) => ({ ...f!, contentMarkdown: v }))}
                    placeholder={'可选 — 活动详情 Markdown，渲染在活动详情页 Details 区\n\n## 示例\n- 时间地点\n- 议程安排\n- 注意事项'}
                    rows={6}
                  />
                ) : (
                  <div className="border border-[var(--border)] p-4 min-h-[120px] max-h-[300px] overflow-y-auto">
                    {eventForm.contentMarkdown.trim() ? (
                      <MarkdownRenderer content={eventForm.contentMarkdown} />
                    ) : (
                      <p className="meta-mono text-[var(--muted-foreground)] text-center py-8">
                        暂无内容 — 切换到「编辑」Tab 写入 Markdown
                      </p>
                    )}
                  </div>
                )}
                <p className="meta-mono mt-1.5 text-[10px] text-[var(--muted-foreground)]">
                  支持 Markdown 语法，最多 10000 字符；不填则不显示 Details 区
                </p>
              </div>
            </div>

            {eventError && (
              <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono text-[var(--destructive)]">
                {eventError}
              </div>
            )}

            <div className="flex items-center gap-4 pt-2">
              <button
                type="submit"
                disabled={eventSaving}
                className="btn-primary focus-amber"
              >
                {eventSaving && (
                  <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                )}
                {eventSaving
                  ? '保存中 / Saving...'
                  : modal.type === 'eventCreate'
                    ? '创建活动 / Create Event →'
                    : '保存更改 / Save Changes →'}
              </button>
              <button
                type="button"
                onClick={closeModal}
                className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline-grow"
              >
                取消
              </button>
            </div>
          </form>
            </div>
          </div>
        </div>
      )}

      {/* ============ 模态框：删除活动确认 ============ */}
      {modal.type === 'eventDelete' && (
        <ModalShell title="[ 删除活动 / Delete Event ]" onClose={closeModal}>
          <div className="space-y-6">
            <p className="text-[14px] text-[var(--foreground)] leading-relaxed">
              确认删除该活动？此操作不可撤销。
            </p>
            <div className="p-3 border border-[var(--border)] bg-[var(--muted)]/[0.3]">
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={`meta-mono ${
                    modal.event.category === 'plan'
                      ? 'text-[var(--primary)]'
                      : 'text-[var(--muted-foreground)]'
                  }`}
                >
                  [{eventCategoryLabel(modal.event.category)}]
                </span>
                <div className="text-[13px] font-mono text-[var(--foreground)] break-all">
                  {modal.event.title}
                </div>
              </div>
              {modal.event.description && (
                <div className="meta-mono text-[var(--muted-foreground)] break-all">
                  {modal.event.description}
                </div>
              )}
            </div>
            <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[11px] font-mono leading-relaxed text-[var(--destructive)]">
              公开活动页（/events）将立即移除该条目。
            </div>

            {eventError && (
              <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono text-[var(--destructive)]">
                {eventError}
              </div>
            )}

            <div className="flex items-center gap-4 pt-2">
              <button
                type="button"
                disabled={eventDeleteSaving}
                onClick={handleEventDelete}
                className="btn-danger focus-amber"
              >
                {eventDeleteSaving && (
                  <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                )}
                {eventDeleteSaving ? '删除中 / Deleting...' : '确认删除 / Confirm Delete →'}
              </button>
              <button
                type="button"
                onClick={closeModal}
                className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline-grow"
              >
                取消
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      {/* ============ 模态框：删除单条日志 ============ */}
      {modal.type === 'logDelete' && (
        <ModalShell title="[ 删除日志 / Delete Log ]" onClose={closeModal}>
          <div className="space-y-6">
            <p className="text-[14px] text-[var(--foreground)] leading-relaxed">
              确认删除该条审计日志？此操作不可撤销。
            </p>
            <div className="p-3 border border-[var(--border)] bg-[var(--muted)]/[0.3]">
              <div className="flex items-center gap-2 mb-1">
                <span className="meta-mono text-[var(--primary)]">{modal.action.action}</span>
                <span className="meta-mono text-[10px] text-[var(--muted-foreground)]">
                  {formatDate(modal.action.createdAt)}
                </span>
              </div>
              {modal.action.details && (
                <div className="meta-mono text-[11px] text-[var(--muted-foreground)] break-all">
                  {modal.action.details}
                </div>
              )}
            </div>
            <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[11px] font-mono leading-relaxed text-[var(--destructive)]">
              删除操作本身也会记录一条审计日志（自我审计）。
            </div>

            {logDeleteError && (
              <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono text-[var(--destructive)]">
                {logDeleteError}
              </div>
            )}

            <div className="flex items-center gap-4 pt-2">
              <button
                type="button"
                disabled={logDeleteSaving}
                onClick={handleLogDelete}
                className="btn-danger focus-amber"
              >
                {logDeleteSaving && (
                  <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                )}
                {logDeleteSaving ? '删除中 / Deleting...' : '确认删除 / Confirm Delete →'}
              </button>
              <button
                type="button"
                onClick={closeModal}
                className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline-grow"
              >
                取消
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      {/* ============ 模态框：批量删除日志 ============ */}
      {modal.type === 'logDeleteBatch' && (
        <ModalShell title="[ 批量删除日志 / Batch Delete ]" onClose={closeModal}>
          <div className="space-y-6">
            <p className="text-[14px] text-[var(--foreground)] leading-relaxed">
              删除早于指定天数的审计日志。
            </p>
            <Field label="保留最近 N 天的日志 / Keep logs within N days">
              <input
                type="number"
                min={1}
                value={batchDeleteDays}
                onChange={(e) => setBatchDeleteDays(e.target.value)}
                className={`${INPUT_CLASS} px-4 py-2.5 text-[13px]`}
                placeholder="30"
              />
            </Field>
            <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[11px] font-mono leading-relaxed text-[var(--destructive)]">
              此操作将删除 {batchDeleteDays || '30'} 天前的所有审计日志，且不可撤销。
              批量删除本身也会记录一条审计日志。
            </div>

            {logDeleteError && (
              <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono text-[var(--destructive)]">
                {logDeleteError}
              </div>
            )}

            <div className="flex items-center gap-4 pt-2">
              <button
                type="button"
                disabled={logDeleteSaving}
                onClick={handleLogBatchDelete}
                className="btn-danger focus-amber"
              >
                {logDeleteSaving && (
                  <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                )}
                {logDeleteSaving ? '删除中 / Deleting...' : '确认批量删除 / Confirm →'}
              </button>
              <button
                type="button"
                onClick={closeModal}
                className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline-grow"
              >
                取消
              </button>
            </div>
          </div>
        </ModalShell>
      )}
    </main>
    </ToastProvider>
  );
}

/* ============= 模态框外壳 ============= */

function ModalShell({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  // Esc 关闭
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    // 锁定滚动
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg my-8 bg-[var(--background)] border border-[var(--border)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题栏 */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[var(--border)]">
          <div className="meta-mono text-[var(--primary)]">{title}</div>
          <button
            type="button"
            onClick={onClose}
            className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--foreground)] text-[14px] leading-none"
            aria-label="关闭"
          >
            ✕
          </button>
        </div>
        {/* 内容 */}
        <div className="px-5 sm:px-6 py-6">{children}</div>
      </div>
    </div>
  );
}

/* ============= 表单字段容器 ============= */

function Field({
  label,
  count,
  children,
}: {
  label: string;
  count?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="meta-mono mb-2 flex items-center justify-between text-[var(--muted-foreground)]">
        <span>[ {label} ]</span>
        {count && <span>{count}</span>}
      </label>
      {children}
    </div>
  );
}
