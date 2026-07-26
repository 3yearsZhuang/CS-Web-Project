/**
 * @file 考试系统服务层
 *
 * 提供题库管理、试卷编排、答卷提交与自动判分。
 *
 * 功能：
 *   - 考试 CRUD（管理员创建、发布、结束考试）
 *   - 题目管理（选择题 + 编程题，含选项管理）
 *   - 用户答题（选择题自动判分，编程题标记待批改）
 *   - 排名查询（按考试总分排名）
 *
 * 安全设计：
 *   - 所有写操作必须由管理员发起（路由层 requireAdmin 守卫）
 *   - 用户答题校验：考试必须在 published 状态、在时间窗口内
 *   - 防重复提交：UNIQUE(user_id, question_id)
 *   - 题目与选项级联删除（FK ON DELETE CASCADE）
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

// ============= 考试管理 =============

function examRowToExam(row: ExamRow): Exam {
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

interface ExamRow {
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

interface QuestionRow {
  id: string;
  exam_id: string;
  type: string;
  title: string;
  content_markdown: string | null;
  score: number;
  sort_order: number;
  created_at: string;
}

interface OptionRow {
  id: string;
  question_id: string;
  label: string;
  content: string;
  is_correct: number;
  sort_order: number;
}

interface AttemptRow {
  id: string;
  user_id: string;
  exam_id: string;
  question_id: string;
  answer: string | null;
  is_correct: number | null;
  score: number | null;
  submitted_at: string;
}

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

// ============= 题目管理 =============

/** 获取考试的所有题目（含选项） */
export function listQuestionsByExam(examId: string): ExamQuestion[] {
  const db = getDb();
  const questions = db.prepare('SELECT * FROM exam_questions WHERE exam_id = ? ORDER BY sort_order ASC').all(examId) as QuestionRow[];

  const questionIds = questions.map((q) => q.id);
  let optionsMap: Map<string, OptionRow[]> = new Map();
  if (questionIds.length > 0) {
    const placeholders = questionIds.map(() => '?').join(',');
    const optionRows = db.prepare(`SELECT * FROM exam_question_options WHERE question_id IN (${placeholders}) ORDER BY sort_order ASC`).all(...questionIds) as OptionRow[];
    for (const opt of optionRows) {
      const list = optionsMap.get(opt.question_id) || [];
      list.push(opt);
      optionsMap.set(opt.question_id, list);
    }
  }

  return questions.map((q) => ({
    id: q.id,
    examId: q.exam_id,
    type: q.type as QuestionType,
    title: q.title,
    contentMarkdown: q.content_markdown,
    score: q.score,
    sortOrder: q.sort_order,
    createdAt: q.created_at,
    options: (optionsMap.get(q.id) || []).map((o) => ({
      id: o.id,
      questionId: o.question_id,
      label: o.label,
      content: o.content,
      isCorrect: o.is_correct === 1,
      sortOrder: o.sort_order,
    })),
  }));
}

/** 创建题目（含选项） */
export function createQuestion(examId: string, input: QuestionInput): ExamQuestion {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM exams WHERE id = ?').get(examId) as { id: string } | undefined;
  if (!existing) {
    const err = new Error('考试不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }

  if (!input.title || typeof input.title !== 'string' || input.title.trim().length === 0) {
    const err = new Error('题目标题不能为空');
    err.name = 'VALIDATION_ERROR';
    throw err;
  }
  if (input.type !== 'single_choice' && input.type !== 'coding') {
    const err = new Error('题目类型必须为 single_choice 或 coding');
    err.name = 'VALIDATION_ERROR';
    throw err;
  }
  const score = typeof input.score === 'number' && input.score > 0 ? input.score : 5;
  const sortOrder = typeof input.sortOrder === 'number' ? input.sortOrder : 0;

  const id = crypto.randomUUID();
  db.prepare(
    'INSERT INTO exam_questions (id, exam_id, type, title, content_markdown, score, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(id, examId, input.type, input.title.trim(), input.contentMarkdown ?? null, score, sortOrder);

  if (input.options && input.options.length > 0) {
    for (const opt of input.options) {
      if (!opt.label || !opt.content) continue;
      const optId = crypto.randomUUID();
      db.prepare(
        'INSERT INTO exam_question_options (id, question_id, label, content, is_correct, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      ).run(optId, id, opt.label, opt.content, opt.isCorrect ? 1 : 0, opt.sortOrder ?? 0);
    }
  }

  const row = db.prepare('SELECT * FROM exam_questions WHERE id = ?').get(id) as QuestionRow;
  return {
    id: row.id,
    examId: row.exam_id,
    type: row.type as QuestionType,
    title: row.title,
    contentMarkdown: row.content_markdown,
    score: row.score,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    options: [],
  };
}

/** 更新题目 */
export function updateQuestion(questionId: string, input: Partial<QuestionInput>): ExamQuestion {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM exam_questions WHERE id = ?').get(questionId) as QuestionRow | undefined;
  if (!existing) {
    const err = new Error('题目不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }

  const sets: string[] = [];
  const values: unknown[] = [];

  if (input.title !== undefined) {
    if (!input.title || typeof input.title !== 'string' || input.title.trim().length === 0) {
      const err = new Error('题目标题不能为空');
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
    sets.push('title = ?');
    values.push(input.title.trim());
  }
  if (input.contentMarkdown !== undefined) {
    sets.push('content_markdown = ?');
    values.push(input.contentMarkdown ?? null);
  }
  if (input.score !== undefined) {
    const score = typeof input.score === 'number' && input.score > 0 ? input.score : 5;
    sets.push('score = ?');
    values.push(score);
  }
  if (input.sortOrder !== undefined) {
    sets.push('sort_order = ?');
    values.push(input.sortOrder);
  }

  if (sets.length > 0) {
    values.push(questionId);
    db.prepare(`UPDATE exam_questions SET ${sets.join(', ')} WHERE id = ?`).run(...values);
  }

  // 如果传入了选项，先删后插（全量替换）
  if (input.options !== undefined) {
    db.prepare('DELETE FROM exam_question_options WHERE question_id = ?').run(questionId);
    for (const opt of input.options) {
      if (!opt.label || !opt.content) continue;
      const optId = crypto.randomUUID();
      db.prepare(
        'INSERT INTO exam_question_options (id, question_id, label, content, is_correct, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      ).run(optId, questionId, opt.label, opt.content, opt.isCorrect ? 1 : 0, opt.sortOrder ?? 0);
    }
  }

  const row = db.prepare('SELECT * FROM exam_questions WHERE id = ?').get(questionId) as QuestionRow;
  return {
    id: row.id,
    examId: row.exam_id,
    type: row.type as QuestionType,
    title: row.title,
    contentMarkdown: row.content_markdown,
    score: row.score,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    options: [],
  };
}

/** 删除题目 */
export function deleteQuestion(questionId: string): void {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM exam_questions WHERE id = ?').get(questionId) as { id: string } | undefined;
  if (!existing) {
    const err = new Error('题目不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }
  db.prepare('DELETE FROM exam_questions WHERE id = ?').run(questionId);
}

// ============= 答题与判分 =============

/** 提交答案（自动判分选择题） */
export function submitAnswer(userId: string, examId: string, questionId: string, answer: string): ExamAttempt {
  const db = getDb();

  const exam = db.prepare('SELECT id, status, start_time, end_time, duration_minutes FROM exams WHERE id = ?').get(examId) as
    | { id: string; status: string; start_time: string | null; end_time: string | null; duration_minutes: number }
    | undefined;
  if (!exam) {
    const err = new Error('考试不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }
  if (exam.status !== 'published') {
    const err = new Error('考试未开放');
    err.name = 'STATE_INVALID';
    throw err;
  }

  const now = new Date();
  if (exam.start_time && new Date(exam.start_time) > now) {
    const err = new Error('考试尚未开始');
    err.name = 'STATE_INVALID';
    throw err;
  }
  if (exam.end_time && new Date(exam.end_time) < now) {
    const err = new Error('考试已结束');
    err.name = 'STATE_INVALID';
    throw err;
  }

  // 如果有时长限制，检查用户首次提交时间
  if (exam.duration_minutes > 0) {
    const firstAttempt = db.prepare(
      "SELECT MIN(submitted_at) as first_at FROM exam_attempts WHERE user_id = ? AND exam_id = ?",
    ).get(userId, examId) as { first_at: string | null } | undefined;
    if (firstAttempt?.first_at) {
      const elapsed = now.getTime() - new Date(firstAttempt.first_at).getTime();
      if (elapsed > exam.duration_minutes * 60 * 1000) {
        const err = new Error('答题时间已超时');
        err.name = 'STATE_INVALID';
        throw err;
      }
    }
  }

  const question = db.prepare('SELECT type, score FROM exam_questions WHERE id = ? AND exam_id = ?').get(questionId, examId) as
    | { type: string; score: number }
    | undefined;
  if (!question) {
    const err = new Error('题目不属于该考试');
    err.name = 'NOT_FOUND';
    throw err;
  }

  // 选择题：自动判分
  let isCorrect: boolean | null = null;
  let score: number | null = null;
  if (question.type === 'single_choice') {
    const correctOption = db.prepare(
      'SELECT label FROM exam_question_options WHERE question_id = ? AND is_correct = 1',
    ).get(questionId) as { label: string } | undefined;
    isCorrect = correctOption ? correctOption.label === answer : false;
    score = isCorrect ? question.score : 0;
  }

  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO exam_attempts (id, user_id, exam_id, question_id, answer, is_correct, score)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, question_id) DO UPDATE SET answer = excluded.answer, is_correct = excluded.is_correct, score = excluded.score, submitted_at = excluded.submitted_at`,
  ).run(id, userId, examId, questionId, answer, isCorrect !== null ? (isCorrect ? 1 : 0) : null, score);

  const row = db.prepare('SELECT * FROM exam_attempts WHERE id = ?').get(id) as AttemptRow;
  return {
    id: row.id,
    userId: row.user_id,
    examId: row.exam_id,
    questionId: row.question_id,
    answer: row.answer,
    isCorrect: row.is_correct !== null ? row.is_correct === 1 : null,
    score: row.score,
    submittedAt: row.submitted_at,
  };
}

/** 获取用户在某考试中的所有答题记录 */
export function getUserAttempts(userId: string, examId: string): ExamAttempt[] {
  const db = getDb();
  const rows = db.prepare(
    'SELECT * FROM exam_attempts WHERE user_id = ? AND exam_id = ? ORDER BY submitted_at ASC',
  ).all(userId, examId) as AttemptRow[];

  return rows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    examId: row.exam_id,
    questionId: row.question_id,
    answer: row.answer,
    isCorrect: row.is_correct !== null ? row.is_correct === 1 : null,
    score: row.score,
    submittedAt: row.submitted_at,
  }));
}

/** 获取考试排名 */
export function getExamRanking(examId: string): ExamRanking[] {
  const db = getDb();
  const rows = db.prepare(`
    SELECT
      u.id AS user_id,
      u.display_name,
      u.email,
      COALESCE(SUM(ea.score), 0) AS total_score,
      COUNT(ea.id) AS total_questions,
      COALESCE(SUM(CASE WHEN ea.is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct_count,
      MAX(ea.submitted_at) AS submitted_at
    FROM exam_attempts ea
    JOIN users u ON ea.user_id = u.id
    WHERE ea.exam_id = ?
    GROUP BY u.id
    ORDER BY total_score DESC, submitted_at ASC
  `).all(examId) as Array<{
    user_id: string;
    display_name: string | null;
    email: string;
    total_score: number;
    total_questions: number;
    correct_count: number;
    submitted_at: string | null;
  }>;

  return rows.map((r) => ({
    userId: r.user_id,
    displayName: r.display_name,
    email: r.email,
    totalScore: r.total_score,
    totalQuestions: r.total_questions,
    correctCount: r.correct_count,
    submittedAt: r.submitted_at,
  }));
}