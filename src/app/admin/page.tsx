/**
 * @file 管理员用户管理页面（/admin）
 *
 * 设计参考：明日方舟 ak.hypergryph.com 的工业终端质感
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

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  StaggerContainer,
  RevealTitle,
  RevealItem,
} from '@/components/motion-primitives';
import { Avatar } from '@/components/avatar';

/* ============= 类型定义 ============= */

type UserRole = 'user' | 'admin';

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
  capacity: number;
  contentMarkdown: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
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
  capacity: number;
  contentMarkdown: string;
}

/* ============= 常量与工具 ============= */

/** 表单字段长度限制（与后端 LIMITS 保持一致） */
const LIMITS = {
  DISPLAY_NAME_MAX: 32,
  BIO_MAX: 200,
  URL_MAX: 500,
  PASSWORD_MIN: 6,
} as const;

const PAGE_SIZE = 50;

/** 模态框输入框统一样式（与 profile 页输入框风格一致） */
const INPUT_CLASS =
  'w-full px-4 py-2.5 bg-transparent border border-[var(--border)] text-[var(--foreground)] text-[13px] font-mono placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)] focus-amber transition-colors';

/** 简单的 URL 格式校验 */
function isValidUrl(url: string): boolean {
  if (!url) return true;
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/** 格式化 ISO 日期为 YYYY.MM.DD */
function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}.${m}.${day}`;
  } catch {
    return iso;
  }
}

/** 角色中文标签 */
function roleLabel(role: UserRole): string {
  return role === 'admin' ? '管理员' : '普通用户';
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
  | { type: 'delete'; user: SafeUser }
  | { type: 'approve'; request: PasswordResetRequest }
  | { type: 'reject'; request: PasswordResetRequest }
  | { type: 'eventCreate' }
  | { type: 'eventEdit'; event: EventItem }
  | { type: 'eventDelete'; event: EventItem };

type AdminTab = 'users' | 'events' | 'notifications';
type UserSubView = 'list' | 'resets';
type ResetStatusFilter = 'all' | 'pending' | 'approved' | 'rejected';
type EventCategoryFilter = 'all' | 'plan' | 'archive';

interface Toast {
  id: number;
  type: 'success' | 'error';
  text: string;
}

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
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastIdRef = useRef(0);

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

  /** 推送一条 toast（3.5s 后自动清除） */
  const pushToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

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

  /** 切换 Tab（切到 events / notifications 时按需拉取） */
  const switchTab = useCallback(
    (tab: AdminTab) => {
      setActiveTab(tab);
      if (tab === 'events') {
        fetchEvents();
      } else if (tab === 'notifications') {
        fetchNotifHistory();
      }
    },
    [fetchEvents, fetchNotifHistory],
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
        if (data.user.role !== 'admin' || !data.user.isActive) {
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

  /** 打开编辑模态框 */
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

  /** 打开重置密码模态框 */
  const openReset = (u: SafeUser) => {
    setResetPassword('');
    setResetError(null);
    setModal({ type: 'reset', user: u });
  };

  /** 打开删除确认模态框 */
  const openDelete = (u: SafeUser) => {
    setDeleteError(null);
    setModal({ type: 'delete', user: u });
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
    capacity: e.capacity ?? 0,
    contentMarkdown: e.contentMarkdown ?? '',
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
      capacity: Number.isFinite(eventForm.capacity) ? eventForm.capacity : 0,
      contentMarkdown: eventForm.contentMarkdown || null,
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
          <span className="meta-mono text-[var(--muted-foreground)]">Verifying...</span>
        </div>
      </main>
    );
  }

  /* ============= 渲染：无权限 ============= */
  if (forbidden || !currentUser) {
    return (
      <main className="relative pt-16 min-h-screen flex items-center justify-center px-6">
        <div className="max-w-md w-full text-center">
          <div className="meta-mono text-[var(--destructive)] mb-4">[ Access Denied ]</div>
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
    <main className="relative pt-16">
      {/* ============ Section 01 — 用户管理 ============ */}
      <section className="px-4 sm:px-6 md:px-8 py-16 sm:py-24 min-h-[60vh]">
        <div className="max-w-[1600px] mx-auto w-full">
          <StaggerContainer>
            {/* 标题区 */}
            <div className="grid grid-cols-12 gap-0 items-end mb-10 sm:mb-16">
              <div className="col-span-12 md:col-span-2 mb-4 md:mb-0">
                {/* Tab 切换 — section-marker 风格 */}
                <div className="flex flex-col gap-4">
                  <button
                    type="button"
                    onClick={() => switchTab('users')}
                    className={`focus-amber text-left transition-opacity ${
                      activeTab === 'users' ? 'opacity-100' : 'opacity-40 hover:opacity-70'
                    }`}
                  >
                    <div className="section-marker">[ 01 ]</div>
                    <div className="meta-mono mt-2">Users</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchTab('events')}
                    className={`focus-amber text-left transition-opacity ${
                      activeTab === 'events' ? 'opacity-100' : 'opacity-40 hover:opacity-70'
                    }`}
                  >
                    <div className="section-marker">[ 02 ]</div>
                    <div className="meta-mono mt-2">Activities</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchTab('notifications')}
                    className={`focus-amber text-left transition-opacity ${
                      activeTab === 'notifications' ? 'opacity-100' : 'opacity-40 hover:opacity-70'
                    }`}
                  >
                    <div className="section-marker">[ 03 ]</div>
                    <div className="meta-mono mt-2">Notifications</div>
                  </button>
                </div>
              </div>
              <div className="col-span-12 md:col-span-10">
                <RevealTitle>
                  <h1 className="display-serif text-[clamp(32px,6vw,72px)] text-[var(--foreground)] leading-[1.05] sm:leading-[0.95]">
                    {activeTab === 'users'
                      ? '用户管理'
                      : activeTab === 'events'
                        ? '活动管理'
                        : '通知管理'}
                    <span className="text-[var(--muted-foreground)]"> / Admin</span>
                  </h1>
                </RevealTitle>
                <RevealItem>
                  <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 meta-mono text-[12px] text-[var(--muted-foreground)]">
                    <span className="ark-divider">RHODES ISLAND</span>
                    <span>当前管理员 {currentUser.email}</span>
                  </div>
                </RevealItem>
              </div>
            </div>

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
                [ 用户列表 ]
              </button>
              <button
                type="button"
                onClick={() => switchUserSubView('resets')}
                className={`focus-amber meta-mono text-[12px] tracking-wider transition-colors ${
                  userSubView === 'resets' ? 'text-[var(--primary)]' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                [ 重置申请 ]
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
                      [ Search ]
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
                    <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ Role ]</div>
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
                    <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ Status ]</div>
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
                    <span className="meta-mono text-[var(--muted-foreground)]">Loading users...</span>
                  </div>
                </div>
              )}

              {/* 空状态 */}
              {!listLoading && !listError && users.length === 0 && (
                <div className="py-20 text-center">
                  <div className="meta-mono text-[var(--muted-foreground)] mb-4">[ No Record ]</div>
                  <p className="text-[14px] text-[var(--muted-foreground)]">没有符合条件的用户。</p>
                </div>
              )}

              {/* 桌面表格（md+） */}
              {!listError && users.length > 0 && (
                <div className="hidden md:block">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border)]">
                        <th className="text-left meta-mono py-3 pr-4 w-[34%]">User</th>
                        <th className="text-left meta-mono py-3 pr-4">Role</th>
                        <th className="text-left meta-mono py-3 pr-4">Status</th>
                        <th className="text-left meta-mono py-3 pr-4">Created</th>
                        <th className="text-right meta-mono py-3 pl-4">Actions</th>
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
                                <button
                                  type="button"
                                  disabled={self}
                                  onClick={() => openEdit(u)}
                                  className="focus-amber meta-mono text-[var(--foreground)] hover:text-[var(--primary)] underline-grow disabled:opacity-30 disabled:cursor-not-allowed disabled:no-underline"
                                  title={self ? '不能编辑自己' : '编辑'}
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
                                  title={self ? '不能删除自己' : '删除'}
                                >
                                  删除
                                </button>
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
                            <div className="meta-mono text-[var(--muted-foreground)]">Role</div>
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
                            <div className="meta-mono text-[var(--muted-foreground)]">Status</div>
                            <div
                              className={`meta-mono mt-1 ${
                                u.isActive ? 'text-[var(--foreground)]' : 'text-[var(--destructive)]'
                              }`}
                            >
                              {u.isActive ? '启用' : '禁用'}
                            </div>
                          </div>
                          <div>
                            <div className="meta-mono text-[var(--muted-foreground)]">Created</div>
                            <div className="meta-mono mt-1 text-[var(--foreground)]">
                              {formatDate(u.createdAt)}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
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
                            className="focus-amber meta-mono text-[var(--muted-foreground)] hover:text-[var(--destructive)] underline-grow disabled:opacity-30 disabled:cursor-not-allowed disabled:no-underline ml-auto"
                          >
                            删除
                          </button>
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
                        <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ Status Filter ]</div>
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
                        <span className="meta-mono text-[var(--muted-foreground)]">Loading requests...</span>
                      </div>
                    </div>
                  )}

                  {/* 空状态 */}
                  {!resetListLoading && !resetListError && resetRequests.length === 0 && (
                    <div className="py-20 text-center">
                      <div className="meta-mono text-[var(--muted-foreground)] mb-4">[ No Request ]</div>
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
                                        className="focus-amber px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider border border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition-opacity"
                                      >
                                        批准并重置
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openReject(r)}
                                        className="focus-amber px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider border border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--destructive)]/60 hover:text-[var(--destructive)] transition-colors"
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
                              <div className="meta-mono text-[var(--muted-foreground)]">Status</div>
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
                              <div className="meta-mono text-[var(--muted-foreground)]">Created</div>
                              <div className="meta-mono mt-1 text-[var(--foreground)]">
                                {formatDate(r.created_at)}
                              </div>
                            </div>
                            <div>
                              <div className="meta-mono text-[var(--muted-foreground)]">Resolved</div>
                              <div className="meta-mono mt-1 text-[var(--foreground)]">
                                {r.resolved_at ? formatDate(r.resolved_at) : '—'}
                              </div>
                            </div>
                            <div>
                              <div className="meta-mono text-[var(--muted-foreground)]">Note</div>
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
                                className="focus-amber flex-1 px-3 py-2 text-[11px] font-mono uppercase tracking-wider border border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition-opacity"
                              >
                                批准并重置
                              </button>
                              <button
                                type="button"
                                onClick={() => openReject(r)}
                                className="focus-amber flex-1 px-3 py-2 text-[11px] font-mono uppercase tracking-wider border border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--destructive)]/60 hover:text-[var(--destructive)] transition-colors"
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
                {/* 工具栏：类别筛选 + 新建按钮 */}
                <RevealItem>
                  <div className="border-t border-[var(--border)] border-b border-[var(--border)] py-5 sm:py-6 mb-0">
                    <div className="grid grid-cols-12 gap-4 sm:gap-6 items-center">
                      {/* 类别筛选 */}
                      <div className="col-span-12 md:col-span-7">
                        <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ Category ]</div>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { v: 'all', label: '全部' },
                              { v: 'plan', label: '年度计划' },
                              { v: 'archive', label: '往期回顾' },
                            ] as { v: EventCategoryFilter; label: string }[]
                          ).map((c) => (
                            <button
                              key={c.v}
                              type="button"
                              onClick={() => setEventCategoryFilter(c.v)}
                              className={`focus-amber px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider border transition-colors ${
                                eventCategoryFilter === c.v
                                  ? 'border-[var(--primary)] bg-[var(--primary)]/[0.08] text-[var(--primary)]'
                                  : 'border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/60 hover:text-[var(--foreground)]'
                              }`}
                            >
                              {c.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* 新建 + 刷新 */}
                      <div className="col-span-12 md:col-span-5 flex items-center md:justify-end gap-4">
                        <button
                          type="button"
                          onClick={openEventCreate}
                          className="btn-glow focus-amber inline-flex items-center gap-2 px-4 py-2 bg-[var(--primary)] text-[var(--primary-foreground)] text-[11px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity"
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
                        <span className="meta-mono text-[var(--muted-foreground)]">Loading events...</span>
                      </div>
                    </div>
                  )}

                  {/* 空状态 */}
                  {!eventListLoading && !eventListError && events.length === 0 && (
                    <div className="py-20 text-center">
                      <div className="meta-mono text-[var(--muted-foreground)] mb-4">[ No Event ]</div>
                      <p className="text-[14px] text-[var(--muted-foreground)] mb-6">
                        还没有任何活动，点击下方按钮创建第一条。
                      </p>
                      <button
                        type="button"
                        onClick={openEventCreate}
                        className="btn-glow focus-amber inline-flex items-center gap-2 px-4 py-2 bg-[var(--primary)] text-[var(--primary-foreground)] text-[11px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity"
                      >
                        <span className="text-[14px] leading-none">+</span>
                        New Event
                      </button>
                    </div>
                  )}

                  {/* 桌面表格（md+） */}
                  {!eventListError && events.length > 0 && (
                    <div className="hidden md:block">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b border-[var(--border)]">
                            <th className="text-left meta-mono py-3 pr-4 w-[30%]">Title</th>
                            <th className="text-left meta-mono py-3 pr-4">Category</th>
                            <th className="text-left meta-mono py-3 pr-4">Month / Year</th>
                            <th className="text-left meta-mono py-3 pr-4">Status</th>
                            <th className="text-left meta-mono py-3 pr-4">Sort</th>
                            <th className="text-left meta-mono py-3 pr-4">Updated</th>
                            <th className="text-right meta-mono py-3 pl-4">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {events.map((ev) => (
                            <tr
                              key={ev.id}
                              className="border-b border-[var(--border)] card-minimal align-middle"
                            >
                              {/* Title */}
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
                              {/* Category */}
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
                              {/* Month / Year */}
                              <td className="py-4 pr-4 meta-mono">
                                {ev.category === 'plan' ? (
                                  <span>
                                    {ev.month || '—'}
                                    {ev.date && (
                                      <span className="block text-[var(--muted-foreground)] mt-0.5">
                                        {ev.date}
                                      </span>
                                    )}
                                  </span>
                                ) : (
                                  <span>{ev.year || '—'}</span>
                                )}
                              </td>
                              {/* Status */}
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
                              {/* Sort */}
                              <td className="py-4 pr-4 meta-mono text-[var(--muted-foreground)]">
                                {ev.sortOrder}
                              </td>
                              {/* Updated */}
                              <td className="py-4 pr-4 meta-mono">{formatDate(ev.updatedAt)}</td>
                              {/* Actions */}
                              <td className="py-4 pl-4">
                                <div className="flex items-center justify-end gap-3">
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
                  )}

                  {/* 移动端卡片列表（< md） */}
                  {!eventListError && events.length > 0 && (
                    <div className="md:hidden divide-y divide-[var(--border)] border-t border-[var(--border)]">
                      {events.map((ev) => (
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
                              <div className="meta-mono text-[var(--muted-foreground)]">
                                {ev.category === 'plan' ? 'Month' : 'Year'}
                              </div>
                              <div className="meta-mono mt-1 text-[var(--foreground)]">
                                {ev.category === 'plan'
                                  ? ev.month || '—'
                                  : ev.year || '—'}
                              </div>
                            </div>
                            <div>
                              <div className="meta-mono text-[var(--muted-foreground)]">Status</div>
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
                              <div className="meta-mono text-[var(--muted-foreground)]">Sort</div>
                              <div className="meta-mono mt-1 text-[var(--foreground)]">
                                {ev.sortOrder}
                              </div>
                            </div>
                            <div>
                              <div className="meta-mono text-[var(--muted-foreground)]">Updated</div>
                              <div className="meta-mono mt-1 text-[var(--foreground)]">
                                {formatDate(ev.updatedAt)}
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
                        <div className="meta-mono text-[var(--muted-foreground)] mb-2">[ Broadcast ]</div>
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
                          className="focus-amber meta-mono text-[11px] px-3 py-2 border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {notifHistoryLoading ? 'Refreshing...' : 'Refresh History'}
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
                        [ Title ]
                      </div>
                      <input
                        type="text"
                        value={notifForm.title}
                        maxLength={120}
                        onChange={(e) =>
                          setNotifForm((f) => ({ ...f, title: e.target.value }))
                        }
                        className={INPUT_CLASS}
                        placeholder="通知标题（必填，最多 120 字符）"
                        autoFocus
                      />
                      <p className="meta-mono mt-1.5 text-[10px] text-[var(--muted-foreground)]">
                        {notifForm.title.length}/120
                      </p>
                    </div>

                    <div>
                      <div className="meta-mono mb-2 text-[var(--muted-foreground)]">
                        [ Content ]
                      </div>
                      <textarea
                        value={notifForm.content}
                        maxLength={500}
                        rows={5}
                        onChange={(e) =>
                          setNotifForm((f) => ({ ...f, content: e.target.value }))
                        }
                        className={`${INPUT_CLASS} resize-none`}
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
                        className="btn-glow focus-amber inline-flex items-center gap-3 px-6 py-3 bg-[var(--primary)] text-[var(--primary-foreground)] text-[12px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        {notifSaving && (
                          <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                        )}
                        {notifSaving ? 'Sending...' : 'Broadcast →'}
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
          </StaggerContainer>
        </div>
      </section>

      {/* ============ Toast 反馈 ============ */}
      {toasts.length > 0 && (
        <div className="fixed top-20 right-4 sm:right-6 z-[60] flex flex-col gap-2 max-w-[90vw]">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-3 border-l-2 text-[12px] font-mono leading-relaxed backdrop-blur-sm ${
                t.type === 'success'
                  ? 'border-[var(--primary)] bg-[var(--background)]/[0.95] text-[var(--primary)]'
                  : 'border-[var(--destructive)] bg-[var(--background)]/[0.95] text-[var(--destructive)]'
              }`}
            >
              {t.type === 'success' ? '[ OK ] ' : '[ Error ] '}
              {t.text}
            </div>
          ))}
        </div>
      )}

      {/* ============ 模态框：编辑 ============ */}
      {modal.type === 'edit' && editForm && (
        <ModalShell title="[ Edit User ]" onClose={closeModal}>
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
                className={INPUT_CLASS}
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
                className={`${INPUT_CLASS} resize-none`}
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
                className={INPUT_CLASS}
                placeholder="https://github.com/your-name"
              />
            </Field>

            {/* Website */}
            <Field label="Website">
              <input
                type="url"
                value={editForm.websiteUrl}
                maxLength={LIMITS.URL_MAX}
                onChange={(e) => setEditForm((f) => ({ ...f!, websiteUrl: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="https://your-site.com"
              />
            </Field>

            {/* 角色切换 */}
            <div>
              <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ Role ]</div>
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
              <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ Status ]</div>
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
                className="btn-glow focus-amber inline-flex items-center gap-3 px-6 py-3 bg-[var(--primary)] text-[var(--primary-foreground)] text-[12px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {editSaving && (
                  <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                )}
                {editSaving ? 'Saving...' : 'Save Changes →'}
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

      {/* ============ 模态框：重置密码 ============ */}
      {modal.type === 'reset' && (
        <ModalShell title="[ Reset Password ]" onClose={closeModal}>
          <form onSubmit={handleResetSubmit} className="space-y-6">
            <div className="meta-mono text-[var(--muted-foreground)] break-all">
              目标用户：{modal.user.email}
            </div>

            <Field label="New Password" count={`≥ ${LIMITS.PASSWORD_MIN}`}>
              <input
                type="password"
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                autoFocus
                className={INPUT_CLASS}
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
                className="btn-glow focus-amber inline-flex items-center gap-3 px-6 py-3 bg-[var(--primary)] text-[var(--primary-foreground)] text-[12px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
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

      {/* ============ 模态框：删除确认 ============ */}
      {modal.type === 'delete' && (
        <ModalShell title="[ Delete User ]" onClose={closeModal}>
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
                className="btn-glow focus-amber inline-flex items-center gap-3 px-6 py-3 bg-[var(--destructive)] text-[var(--primary-foreground)] text-[12px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {deleteSaving && (
                  <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                )}
                {deleteSaving ? 'Deleting...' : 'Confirm Delete →'}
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
        <ModalShell title="[ Approve & Reset ]" onClose={closeModal}>
          <div className="space-y-6">
            <div className="meta-mono text-[var(--muted-foreground)] break-all">
              目标申请：{modal.request.email}
            </div>

            <div className="p-4 border-l-2 border-[var(--primary)] bg-[var(--primary)]/[0.04] text-[12px] font-mono leading-relaxed text-[var(--primary)]">
              批准后该用户密码将重置为 <span className="font-bold">FZTBU_CS</span>，用户可使用新密码登录。
            </div>

            <Field label="Admin Note (optional)">
              <textarea
                value={approveNote}
                onChange={(e) => setApproveNote(e.target.value)}
                rows={3}
                maxLength={200}
                className={`${INPUT_CLASS} resize-none`}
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
                className="btn-glow focus-amber inline-flex items-center gap-3 px-6 py-3 bg-[var(--primary)] text-[var(--primary-foreground)] text-[12px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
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
        <ModalShell title="[ Reject Request ]" onClose={closeModal}>
          <div className="space-y-6">
            <div className="meta-mono text-[var(--muted-foreground)] break-all">
              目标申请：{modal.request.email}
            </div>

            <Field label="Reject Note (optional)">
              <textarea
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                rows={3}
                maxLength={200}
                className={`${INPUT_CLASS} resize-none`}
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
                className="btn-glow focus-amber inline-flex items-center gap-3 px-6 py-3 bg-[var(--destructive)] text-[var(--primary-foreground)] text-[12px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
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

      {/* ============ 模态框：创建 / 编辑活动 ============ */}
      {(modal.type === 'eventCreate' || modal.type === 'eventEdit') && eventForm && (
        <ModalShell
          title={modal.type === 'eventCreate' ? '[ Create Event ]' : '[ Edit Event ]'}
          onClose={closeModal}
        >
          <form onSubmit={handleEventSubmit} className="space-y-6">
            {/* 类别切换 */}
            <div>
              <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ Category ]</div>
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

            {/* 标题 */}
            <Field label="Title" count={`${eventForm.title.length}/120`}>
              <input
                type="text"
                value={eventForm.title}
                maxLength={120}
                onChange={(e) => setEventForm((f) => ({ ...f!, title: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="例如：秋季招新"
                autoFocus
              />
            </Field>

            {/* 描述 */}
            <Field label="Description" count={`${eventForm.description.length}/500`}>
              <textarea
                value={eventForm.description}
                maxLength={500}
                rows={3}
                onChange={(e) => setEventForm((f) => ({ ...f!, description: e.target.value }))}
                className={`${INPUT_CLASS} resize-none`}
                placeholder="一句话介绍活动内容"
              />
            </Field>

            {/* 月份 / 日期（plan 专属） */}
            {eventForm.category === 'plan' && (
              <div className="grid grid-cols-2 gap-4">
                <Field label="Month" count={`${eventForm.month.length}/8`}>
                  <input
                    type="text"
                    value={eventForm.month}
                    maxLength={8}
                    onChange={(e) => setEventForm((f) => ({ ...f!, month: e.target.value }))}
                    className={INPUT_CLASS}
                    placeholder="Sep"
                  />
                </Field>
                <Field label="Date" count={`${eventForm.date.length}/32`}>
                  <input
                    type="text"
                    value={eventForm.date}
                    maxLength={32}
                    onChange={(e) => setEventForm((f) => ({ ...f!, date: e.target.value }))}
                    className={INPUT_CLASS}
                    placeholder="2026.09.15"
                  />
                </Field>
              </div>
            )}

            {/* 年份（archive 专属） */}
            {eventForm.category === 'archive' && (
              <Field label="Year" count={`${eventForm.year.length}/8`}>
                <input
                  type="text"
                  value={eventForm.year}
                  maxLength={8}
                  onChange={(e) => setEventForm((f) => ({ ...f!, year: e.target.value }))}
                  className={INPUT_CLASS}
                  placeholder="2025"
                />
              </Field>
            )}

            {/* 状态（plan 专属） */}
            {eventForm.category === 'plan' && (
              <div>
                <div className="meta-mono mb-2 text-[var(--muted-foreground)]">[ Status ]</div>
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
            <Field label="Topics" count={`${splitTags(eventForm.topicsStr).length}/10`}>
              <input
                type="text"
                value={eventForm.topicsStr}
                onChange={(e) => setEventForm((f) => ({ ...f!, topicsStr: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="Recruiting, Open House"
              />
              <p className="meta-mono mt-1.5 text-[10px] text-[var(--muted-foreground)]">
                多个主题用英文逗号分隔，单个不超过 40 字符
              </p>
            </Field>

            {/* 标签（逗号分隔） */}
            <Field label="Tags" count={`${splitTags(eventForm.tagsStr).length}/10`}>
              <input
                type="text"
                value={eventForm.tagsStr}
                onChange={(e) => setEventForm((f) => ({ ...f!, tagsStr: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="Hackathon, 24h"
              />
              <p className="meta-mono mt-1.5 text-[10px] text-[var(--muted-foreground)]">
                多个标签用英文逗号分隔，单个不超过 40 字符
              </p>
            </Field>

            {/* 活动详情（Details — Markdown） */}
            <Field label="Details (Markdown)" count={`${eventForm.contentMarkdown.length}/10000`}>
              <textarea
                value={eventForm.contentMarkdown}
                maxLength={10000}
                rows={8}
                onChange={(e) => setEventForm((f) => ({ ...f!, contentMarkdown: e.target.value }))}
                className={`${INPUT_CLASS} resize-y font-mono text-[12px] leading-[1.7]`}
                placeholder={'可选 — 活动详情 Markdown，渲染在活动详情页 Details 区\n\n## 示例\n- 时间地点\n- 议程安排\n- 注意事项'}
              />
              <p className="meta-mono mt-1.5 text-[10px] text-[var(--muted-foreground)]">
                支持 Markdown 语法，最多 10000 字符；不填则不显示 Details 区
              </p>
            </Field>

            {/* 排序 */}
            <Field label="Sort Order">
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
                className={INPUT_CLASS}
                placeholder="0"
              />
              <p className="meta-mono mt-1.5 text-[10px] text-[var(--muted-foreground)]">
                数字越小越靠前，同类别内按此值升序排列
              </p>
            </Field>

            {eventError && (
              <div className="p-3 border-l-2 border-[var(--destructive)] bg-[var(--destructive)]/[0.04] text-[12px] font-mono text-[var(--destructive)]">
                {eventError}
              </div>
            )}

            <div className="flex items-center gap-4 pt-2">
              <button
                type="submit"
                disabled={eventSaving}
                className="btn-glow focus-amber inline-flex items-center gap-3 px-6 py-3 bg-[var(--primary)] text-[var(--primary-foreground)] text-[12px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {eventSaving && (
                  <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                )}
                {eventSaving
                  ? 'Saving...'
                  : modal.type === 'eventCreate'
                    ? 'Create Event →'
                    : 'Save Changes →'}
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

      {/* ============ 模态框：删除活动确认 ============ */}
      {modal.type === 'eventDelete' && (
        <ModalShell title="[ Delete Event ]" onClose={closeModal}>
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
                className="btn-glow focus-amber inline-flex items-center gap-3 px-6 py-3 bg-[var(--destructive)] text-[var(--primary-foreground)] text-[12px] font-mono uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {eventDeleteSaving && (
                  <span className="w-3 h-3 border border-[var(--primary-foreground)] border-t-transparent rounded-full animate-spin" />
                )}
                {eventDeleteSaving ? 'Deleting...' : 'Confirm Delete →'}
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
