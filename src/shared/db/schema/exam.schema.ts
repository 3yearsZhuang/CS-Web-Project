/**
 * @file exam.schema.ts — 考试模块 Drizzle schema 定义
 *
 * 设计原则：
 *   - 同一表结构同时定义 SQLite 和 PG 两个 provider 的 schema
 *   - 字段语义、索引、唯一约束在两个 provider 间保持一致
 *
 * 视觉层次：
 *   [exams]                   考试主表（时间窗口 + 防作弊规则）
 *   [exam_questions]          题目表（单选 + 编程两种类型）
 *   [exam_question_options]   选项表（仅选择题有）
 *   [exam_attempts]           答题记录表
 *
 * 数据流：
 *   - 出题：INSERT INTO exams → INSERT INTO exam_questions → INSERT INTO exam_question_options
 *   - 答题：INSERT INTO exam_attempts (user_id, question_id, answer) UNIQUE(user_id, question_id)
 *   - 批改：UPDATE exam_attempts SET is_correct = ?, score = ? WHERE id = ?
 *
 * 特殊约束：
 *   - exam_attempts UNIQUE(user_id, question_id) — 每道题每人只能答一次
 *
 * 字段说明：
 *   - exams.status: draft | published | ended
 *   - exam_questions.type: single_choice | coding
 *   - exam_attempts.is_correct: NULL = 未批改（编程题待批改）
 *   - exam_attempts.score: NULL = 未批改
 *
 * 环境变量：
 * - DATABASE_PROVIDER — sqlite | pg
 */
import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import {
  pgTable,
  text as pgText,
  integer as pgInteger,
  timestamp,
  index as pgIndex,
  uniqueIndex as pgUniqueIndex,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// ============================================================================
// exams — 考试主表
// ============================================================================

/**
 * exams 表字段说明：
 *   - status: draft | published | ended
 *   - startTime / endTime: 考试时间窗口（ISO 8601）
 *   - durationMinutes: 答题时长限制（0 表示不限）
 *   - techTags: 关联技术标签（JSON 数组）
 *   - createdBy: 创建管理员 ID（ON DELETE CASCADE）
 */
export const examsSqlite = sqliteTable(
  'exams',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    description: text('description'),
    status: text('status').notNull().default('draft'),
    startTime: text('start_time'),
    endTime: text('end_time'),
    durationMinutes: integer('duration_minutes'),
    techTags: text('tech_tags'),
    createdBy: text('created_by').notNull(),
    createdAt: text('created_at').default(sql`datetime('now')`),
    updatedAt: text('updated_at').default(sql`datetime('now')`),
  },
  (table) => ({
    statusIdx: index('idx_exams_status').on(table.status),
    startTimeIdx: index('idx_exams_start_time').on(table.startTime),
  }),
);

export const examsPg = pgTable(
  'exams',
  {
    id: pgText('id').primaryKey(),
    title: pgText('title').notNull(),
    description: pgText('description'),
    status: pgText('status').notNull().default('draft'),
    startTime: timestamp('start_time', { withTimezone: true }),
    endTime: timestamp('end_time', { withTimezone: true }),
    durationMinutes: pgInteger('duration_minutes'),
    techTags: pgText('tech_tags'),
    createdBy: pgText('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    statusIdx: pgIndex('idx_exams_status').on(table.status),
    startTimeIdx: pgIndex('idx_exams_start_time').on(table.startTime),
  }),
);

// ============================================================================
// exam_questions — 题目表
// ============================================================================

/**
 * exam_questions 表字段说明：
 *   - type: single_choice | coding
 *   - title: 题目标题（简短描述）
 *   - contentMarkdown: 题目描述（Markdown，编程题必填）
 *   - score: 题目分值（默认 5 分）
 *   - sortOrder: 题目在考试中的排序
 */
export const examQuestionsSqlite = sqliteTable(
  'exam_questions',
  {
    id: text('id').primaryKey(),
    examId: text('exam_id').notNull(),
    type: text('type').notNull().default('single_choice'),
    title: text('title').notNull(),
    contentMarkdown: text('content_markdown'),
    score: integer('score').notNull().default(5),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: text('created_at').default(sql`datetime('now')`),
  },
  (table) => ({
    examIdIdx: index('idx_exam_questions_exam_id').on(table.examId),
    sortOrderIdx: index('idx_exam_questions_sort_order').on(table.sortOrder),
  }),
);

export const examQuestionsPg = pgTable(
  'exam_questions',
  {
    id: pgText('id').primaryKey(),
    examId: pgText('exam_id').notNull(),
    type: pgText('type').notNull().default('single_choice'),
    title: pgText('title').notNull(),
    contentMarkdown: pgText('content_markdown'),
    score: pgInteger('score').notNull().default(5),
    sortOrder: pgInteger('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    examIdIdx: pgIndex('idx_exam_questions_exam_id').on(table.examId),
    sortOrderIdx: pgIndex('idx_exam_questions_sort_order').on(table.sortOrder),
  }),
);

// ============================================================================
// exam_question_options — 选项表（仅选择题）
// ============================================================================

/**
 * exam_question_options 表字段说明：
 *   - label: A / B / C / D
 *   - content: 选项内容
 *   - isCorrect: 1 = 正确答案
 *   - sortOrder: 选项排序
 */
export const examQuestionOptionsSqlite = sqliteTable(
  'exam_question_options',
  {
    id: text('id').primaryKey(),
    questionId: text('question_id').notNull(),
    label: text('label').notNull(),
    content: text('content').notNull(),
    isCorrect: integer('is_correct').notNull().default(0),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => ({
    questionIdIdx: index('idx_exam_question_options_question_id').on(table.questionId),
  }),
);

export const examQuestionOptionsPg = pgTable(
  'exam_question_options',
  {
    id: pgText('id').primaryKey(),
    questionId: pgText('question_id').notNull(),
    label: pgText('label').notNull(),
    content: pgText('content').notNull(),
    isCorrect: pgInteger('is_correct').notNull().default(0),
    sortOrder: pgInteger('sort_order').notNull().default(0),
  },
  (table) => ({
    questionIdIdx: pgIndex('idx_exam_question_options_question_id').on(table.questionId),
  }),
);

// ============================================================================
// exam_attempts — 答题记录表
// ============================================================================

/**
 * exam_attempts 表字段说明：
 *   - answer: 用户答案（选择题存 label，编程题存代码文本）
 *   - isCorrect: 是否正确（NULL = 未批改/编程题待批改）
 *   - score: 得分（NULL = 未批改）
 *   - UNIQUE(user_id, question_id) — 每道题每人只能答一次
 */
export const examAttemptsSqlite = sqliteTable(
  'exam_attempts',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    examId: text('exam_id').notNull(),
    questionId: text('question_id').notNull(),
    answer: text('answer'),
    isCorrect: integer('is_correct'),
    score: integer('score'),
    submittedAt: text('submitted_at').default(sql`datetime('now')`),
  },
  (table) => ({
    userIdIdx: index('idx_exam_attempts_user_id').on(table.userId),
    examIdIdx: index('idx_exam_attempts_exam_id').on(table.examId),
    questionIdIdx: index('idx_exam_attempts_question_id').on(table.questionId),
    // UNIQUE(user_id, question_id) — 每道题每人只能答一次
    userQuestionUniqueIdx: uniqueIndex('idx_exam_attempts_unique').on(
      table.userId,
      table.questionId,
    ),
  }),
);

export const examAttemptsPg = pgTable(
  'exam_attempts',
  {
    id: pgText('id').primaryKey(),
    userId: pgText('user_id').notNull(),
    examId: pgText('exam_id').notNull(),
    questionId: pgText('question_id').notNull(),
    answer: pgText('answer'),
    isCorrect: pgInteger('is_correct'),
    score: pgInteger('score'),
    submittedAt: timestamp('submitted_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    userIdIdx: pgIndex('idx_exam_attempts_user_id').on(table.userId),
    examIdIdx: pgIndex('idx_exam_attempts_exam_id').on(table.examId),
    questionIdIdx: pgIndex('idx_exam_attempts_question_id').on(table.questionId),
    userQuestionUniqueIdx: pgUniqueIndex('idx_exam_attempts_unique').on(
      table.userId,
      table.questionId,
    ),
  }),
);

// ============================================================================
// Provider 工厂
// ============================================================================

/** 考试模块 schema 联合类型 — 由 provider 决定具体实例 */
export interface ExamSchemaSet {
  exams: typeof examsSqlite | typeof examsPg;
  examQuestions: typeof examQuestionsSqlite | typeof examQuestionsPg;
  examQuestionOptions: typeof examQuestionOptionsSqlite | typeof examQuestionOptionsPg;
  examAttempts: typeof examAttemptsSqlite | typeof examAttemptsPg;
}

/**
 * 获取当前 provider 对应的考试模块 schema 集合
 *
 * 调用方不需要关心是 SQLite 还是 PG，直接使用返回值的字段即可。
 */
export function getExamSchema(): ExamSchemaSet {
  if (process.env.DATABASE_PROVIDER === 'pg') {
    return {
      exams: examsPg,
      examQuestions: examQuestionsPg,
      examQuestionOptions: examQuestionOptionsPg,
      examAttempts: examAttemptsPg,
    };
  }
  return {
    exams: examsSqlite,
    examQuestions: examQuestionsSqlite,
    examQuestionOptions: examQuestionOptionsSqlite,
    examAttempts: examAttemptsSqlite,
  };
}
