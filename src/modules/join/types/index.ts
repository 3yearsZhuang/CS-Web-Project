/**
 * @file 入社申请模块 — 共享类型
 */

export type JoinApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface JoinApplicationInput {
  applicantName: string;
  studentId: string;
  major: string;
  techTags?: string[];
  reason: string;
  contactQq?: string;
  contactPhone?: string;
}

export interface JoinApplication {
  id: string;
  applicantName: string;
  studentId: string;
  major: string;
  techTags: string[];
  reason: string;
  contactQq: string | null;
  contactPhone: string | null;
  status: JoinApplicationStatus;
  reviewedBy: string | null;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
}