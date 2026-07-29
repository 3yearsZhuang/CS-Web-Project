/**
 * @file 入社申请服务层
 *
 * 提供入社申请的提交、查询、审批功能。
 *
 * 安全设计：
 *   - 公开提交：任何人可提交申请（无需登录）
 *   - 审批操作：仅管理员（通过 requireAdmin 守卫在路由层校验）
 *   - 审计：审批操作记录到 admin_actions
 */
import crypto from 'node:crypto';
import { getDb } from '@/shared/db';
import { AppError } from '@/shared/app-error';
import { logAdminAction } from '@/shared/security/audit';
import type { JoinApplication, JoinApplicationInput, JoinApplicationStatus } from '../types';

export type { JoinApplication, JoinApplicationInput, JoinApplicationStatus };

interface JoinApplicationRow {
  id: string;
  applicant_name: string;
  student_id: string;
  major: string;
  tech_tags: string | null;
  reason: string;
  contact_qq: string | null;
  contact_phone: string | null;
  status: string;
  reviewed_by: string | null;
  review_note: string | null;
  created_at: string;
  updated_at: string;
}

function toJoinApplication(row: JoinApplicationRow): JoinApplication {
  let techTags: string[] = [];
  try {
    if (row.tech_tags) techTags = JSON.parse(row.tech_tags) as string[];
  } catch {
    // 忽略解析失败
  }
  return {
    id: row.id,
    applicantName: row.applicant_name,
    studentId: row.student_id,
    major: row.major,
    techTags,
    reason: row.reason,
    contactQq: row.contact_qq ?? null,
    contactPhone: row.contact_phone ?? null,
    status: row.status as JoinApplicationStatus,
    reviewedBy: row.reviewed_by ?? null,
    reviewNote: row.review_note ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const JOIN_LIMITS = {
  NAME_MAX: 20,
  STUDENT_ID_MAX: 20,
  MAJOR_MAX: 40,
  REASON_MAX: 500,
  QQ_MAX: 20,
  PHONE_MAX: 20,
  TAGS_MAX: 10,
  TAG_MAX: 20,
} as const;

function validateInput(input: JoinApplicationInput): string | null {
  if (!input.applicantName || !input.applicantName.trim()) return '姓名不能为空';
  if (input.applicantName.length > JOIN_LIMITS.NAME_MAX) return `姓名不能超过 ${JOIN_LIMITS.NAME_MAX} 字符`;
  if (!input.studentId || !input.studentId.trim()) return '学号不能为空';
  if (input.studentId.length > JOIN_LIMITS.STUDENT_ID_MAX) return `学号不能超过 ${JOIN_LIMITS.STUDENT_ID_MAX} 字符`;
  if (!input.major || !input.major.trim()) return '专业不能为空';
  if (input.major.length > JOIN_LIMITS.MAJOR_MAX) return `专业不能超过 ${JOIN_LIMITS.MAJOR_MAX} 字符`;
  if (!input.reason || !input.reason.trim()) return '申请理由不能为空';
  if (input.reason.length > JOIN_LIMITS.REASON_MAX) return `申请理由不能超过 ${JOIN_LIMITS.REASON_MAX} 字符`;
  if (input.contactQq && input.contactQq.length > JOIN_LIMITS.QQ_MAX) return `QQ 不能超过 ${JOIN_LIMITS.QQ_MAX} 字符`;
  if (input.contactPhone && input.contactPhone.length > JOIN_LIMITS.PHONE_MAX) return `手机号不能超过 ${JOIN_LIMITS.PHONE_MAX} 字符`;
  const tags = input.techTags ?? [];
  if (tags.length > JOIN_LIMITS.TAGS_MAX) return `技术标签不能超过 ${JOIN_LIMITS.TAGS_MAX} 个`;
  if (tags.some((t) => t.length > JOIN_LIMITS.TAG_MAX)) return `单个标签不能超过 ${JOIN_LIMITS.TAG_MAX} 字符`;
  return null;
}

/** 提交入社申请（公开） */
export function submitJoinApplication(input: JoinApplicationInput): JoinApplication {
  const validationErr = validateInput(input);
  if (validationErr) throw new AppError(validationErr, 'VALIDATION_ERROR');

  const db = getDb();
  const id = crypto.randomUUID();
  const techTagsStr = input.techTags?.length ? JSON.stringify(input.techTags) : null;

  db.prepare(
    `INSERT INTO join_applications (id, applicant_name, student_id, major, tech_tags, reason, contact_qq, contact_phone)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.applicantName.trim(),
    input.studentId.trim(),
    input.major.trim(),
    techTagsStr,
    input.reason.trim(),
    input.contactQq?.trim() || null,
    input.contactPhone?.trim() || null,
  );

  const row = db.prepare('SELECT * FROM join_applications WHERE id = ?').get(id) as JoinApplicationRow;
  return toJoinApplication(row);
}

/** 查询入社申请列表（管理员，支持按状态筛选） */
export function listJoinApplications(status?: JoinApplicationStatus): JoinApplication[] {
  const db = getDb();
  if (status) {
    const rows = db
      .prepare('SELECT * FROM join_applications WHERE status = ? ORDER BY created_at DESC')
      .all(status) as JoinApplicationRow[];
    return rows.map(toJoinApplication);
  }
  const rows = db
    .prepare('SELECT * FROM join_applications ORDER BY created_at DESC')
    .all() as JoinApplicationRow[];
  return rows.map(toJoinApplication);
}

/** 审批入社申请（管理员） */
export function reviewJoinApplication(
  adminId: string,
  applicationId: string,
  status: 'approved' | 'rejected',
  reviewNote?: string,
): JoinApplication {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM join_applications WHERE id = ?').get(applicationId) as
    | JoinApplicationRow
    | undefined;
  if (!existing) {
    const err = new Error('申请不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }
  if (existing.status !== 'pending') {
    const err = new Error('该申请已处理');
    err.name = 'ALREADY_REVIEWED';
    throw err;
  }

  db.prepare(
    `UPDATE join_applications SET status = ?, reviewed_by = ?, review_note = ?, updated_at = datetime('now')
     WHERE id = ?`,
  ).run(status, adminId, reviewNote ?? null, applicationId);

  logAdminAction(adminId, status === 'approved' ? 'approve_join_application' : 'reject_join_application', null, {
    applicationId,
    applicantName: existing.applicant_name,
    studentId: existing.student_id,
    reviewNote,
  });

  const row = db.prepare('SELECT * FROM join_applications WHERE id = ?').get(applicationId) as JoinApplicationRow;
  return toJoinApplication(row);
}