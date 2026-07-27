/**
 * @file 考试 CRUD 与共享类型
 *
 * 提供考试 CRUD（管理员创建、发布、结束考试），以及考试模块共享的类型与辅助函数。
 *
 * 安全设计：
 *   - 所有写操作必须由管理员发起（路由层 requireAdmin 守卫）
 *
 * 拆分自 src/server/tools/exam/index.ts。questions.ts / attempts.ts 复用本文件导出的类型。
 */
import crypto from 'node:crypto';
import { getDb } from '../../db';
import { validateTechTags } from '@/lib/shared/tech-tags';
import { computePagination, computeTotalPages } from '@/lib/shared/pagination';

// ============= 类型定义 =============

export type ExamStatus = 'draft' | 'published' | 'ended';
export type QuestionType = 'single_choice' | 'coding';

export interface Exam {
  id: string;
  title: string;
  description: string | null;
  status: ExamStatus;
  startTime: string | null;
  endTime: string | null;
  durationMinutes: number;
  techTags: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExamQuestion {
  id: string;
  examId: string;
  type: QuestionType;
  title: string;
  contentMarkdown: string | null;
  score: number;
  sortOrder: number;
  createdAt: string;
  options?: ExamOption[];
}

export interface ExamOption {
  id: string;
  questionId: string;
  label: string;
  content: string;
  isCorrect: boolean;
  sortOrder: number;
}

export interface ExamAttempt {
  id: string;
  userId: string;
  examId: string;
  questionId: string;
  answer: string | null;
  isCorrect: boolean | null;
  score: number | null;
  submittedAt: string;
}

export interface ExamRanking {
  userId: string;
  displayName: string | null;
  email: string;
  totalScore: number;
  totalQuestions: number;
  correctCount: number;
  submittedAt: string | null;
}

export interface ExamInput {
  title: string;
  description?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  durationMinutes?: number;
  techTags?: string[];
}

export interface QuestionInput {
  type: QuestionType;
  title: string;
  contentMarkdown?: string | null;
  score?: number;
  sortOrder?: number;
  options?: OptionInput[];
}

export interface OptionInput {
  label: string;
  content: string;
  isCorrect?: boolean;
  sortOrder?: number;
}

export interface AnswerInput {
  questionId: string;
  answer: string;
}

// ============= DB 行类型（内部共享） =============

export interface ExamRow {
  id: string;
  title: string;
  description: string | null;
  status: string;
  start_time: string | null;
  end_time: string | null;
  duration_minutes: number;
  tech_tags: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface QuestionRow {
  id: string;
  exam_id: string;
  type: string;
  title: string;
  content_markdown: string | null;
  score: number;
  sort_order: number;
  created_at: string;
}

export interface OptionRow {
  id: string;
  question_id: string;
  label: string;
  content: string;
  is_correct: number;
  sort_order: number;
}

export interface AttemptRow {
  id: string;
  user_id: string;
  exam_id: string;
  question_id: string;
  answer: string | null;
  is_correct: number | null;
  score: number | null;
  submitted_at: string;
}

// ============= 辅助函数 =============

export function examRowToExam(row: ExamRow): Exam {
  let techTags: string[] = [];
  if (row.tech_tags) {
    try { techTags = JSON.parse(row.tech_tags); } catch { /* ignore */ }
  }
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status as ExamStatus,
    startTime: row.start_time,
    endTime: row.end_time,
    durationMinutes: row.duration_minutes,
    techTags,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ============= 考试管理 =============

/** 创建考试 — 校验失败抛 Error('VALIDATION_ERROR') */
export function createExam(createdBy: string, input: ExamInput): Exam {
  const db = getDb();

  if (!input.title || typeof input.title !== 'string' || input.title.trim().length === 0) {
    const err = new Error('考试标题不能为空');
    err.name = 'VALIDATION_ERROR';
    throw err;
  }

  let tagsJson: string | null = null;
  if (input.techTags) {
    const validation = validateTechTags(input.techTags);
    if (!validation.ok) {
      const err = new Error(validation.error);
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
    tagsJson = JSON.stringify(validation.tags);
  }

  const id = crypto.randomUUID();
  const duration = typeof input.durationMinutes === 'number' && input.durationMinutes > 0 ? input.durationMinutes : 0;

  db.prepare(
    `INSERT INTO exams (id, title, description, status, start_time, end_time, duration_minutes, tech_tags, created_by)
     VALUES (?, ?, ?, 'draft', ?, ?, ?, ?, ?)`,
  ).run(id, input.title.trim(), input.description ?? null, input.startTime ?? null, input.endTime ?? null, duration, tagsJson, createdBy);

  const row = db.prepare('SELECT * FROM exams WHERE id = ?').get(id) as ExamRow;
  return examRowToExam(row);
}

/** 更新考试 — 仅 draft 状态可编辑 */
export function updateExam(examId: string, input: Partial<ExamInput>): Exam {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM exams WHERE id = ?').get(examId) as ExamRow | undefined;
  if (!existing) {
    const err = new Error('考试不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }
  if (existing.status !== 'draft') {
    const err = new Error('仅草稿状态的考试可编辑');
    err.name = 'STATE_INVALID';
    throw err;
  }

  const sets: string[] = [];
  const values: unknown[] = [];

  if (input.title !== undefined) {
    if (!input.title || typeof input.title !== 'string' || input.title.trim().length === 0) {
      const err = new Error('考试标题不能为空');
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
    sets.push('title = ?');
    values.push(input.title.trim());
  }
  if (input.description !== undefined) {
    sets.push('description = ?');
    values.push(input.description ?? null);
  }
  if (input.startTime !== undefined) {
    sets.push('start_time = ?');
    values.push(input.startTime ?? null);
  }
  if (input.endTime !== undefined) {
    sets.push('end_time = ?');
    values.push(input.endTime ?? null);
  }
  if (input.durationMinutes !== undefined) {
    sets.push('duration_minutes = ?');
    values.push(typeof input.durationMinutes === 'number' && input.durationMinutes > 0 ? input.durationMinutes : 0);
  }
  if (input.techTags !== undefined) {
    const validation = validateTechTags(input.techTags);
    if (!validation.ok) {
      const err = new Error(validation.error);
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
    sets.push('tech_tags = ?');
    values.push(JSON.stringify(validation.tags));
  }

  if (sets.length > 0) {
    sets.push("updated_at = datetime('now')");
    values.push(examId);
    db.prepare(`UPDATE exams SET ${sets.join(', ')} WHERE id = ?`).run(...values);
  }

  const row = db.prepare('SELECT * FROM exams WHERE id = ?').get(examId) as ExamRow;
  return examRowToExam(row);
}

/** 发布考试 */
export function publishExam(examId: string): Exam {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM exams WHERE id = ?').get(examId) as ExamRow | undefined;
  if (!existing) {
    const err = new Error('考试不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }
  if (existing.status !== 'draft') {
    const err = new Error('仅草稿状态的考试可发布');
    err.name = 'STATE_INVALID';
    throw err;
  }

  db.prepare("UPDATE exams SET status = 'published', updated_at = datetime('now') WHERE id = ?").run(examId);
  const row = db.prepare('SELECT * FROM exams WHERE id = ?').get(examId) as ExamRow;
  return examRowToExam(row);
}

/** 结束考试 */
export function endExam(examId: string): Exam {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM exams WHERE id = ?').get(examId) as ExamRow | undefined;
  if (!existing) {
    const err = new Error('考试不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }
  if (existing.status !== 'published') {
    const err = new Error('仅已发布的考试可结束');
    err.name = 'STATE_INVALID';
    throw err;
  }

  db.prepare("UPDATE exams SET status = 'ended', updated_at = datetime('now') WHERE id = ?").run(examId);
  const row = db.prepare('SELECT * FROM exams WHERE id = ?').get(examId) as ExamRow;
  return examRowToExam(row);
}

/** 删除考试（级联删除题目、选项、答题记录） */
export function deleteExam(examId: string): void {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM exams WHERE id = ?').get(examId) as { id: string } | undefined;
  if (!existing) {
    const err = new Error('考试不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }
  db.prepare('DELETE FROM exams WHERE id = ?').run(examId);
}

/** 获取单个考试 */
export function getExamById(examId: string): Exam | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM exams WHERE id = ?').get(examId) as ExamRow | undefined;
  return row ? examRowToExam(row) : null;
}

/** 列出考试（分页） */
export function listExams(params: {
  status?: ExamStatus;
  page?: number;
  pageSize?: number;
} = {}): { exams: Exam[]; total: number; page: number; pageSize: number; totalPages: number } {
  const db = getDb();
  const { status, page = 1, pageSize = 20 } = params;

  const conditions: string[] = [];
  const args: unknown[] = [];
  if (status) {
    conditions.push('status = ?');
    args.push(status);
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const total = (db.prepare(`SELECT COUNT(*) as cnt FROM exams ${where}`).get(...args) as { cnt: number }).cnt;

  const { page: safePage, pageSize: safePageSize, offset } = computePagination({ page, pageSize, defaultPageSize: 20, maxPageSize: 100 });

  const rows = db.prepare(`SELECT * FROM exams ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...args, safePageSize, offset) as ExamRow[];

  return {
    exams: rows.map(examRowToExam),
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages: computeTotalPages(total, safePageSize),
  };
}
