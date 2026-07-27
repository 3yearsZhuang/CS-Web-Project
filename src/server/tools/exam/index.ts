/**
 * @file 考试系统服务层（入口 / barrel）
 *
 * 提供题库管理、试卷编排、答卷提交与自动判分。
 *
 * 本文件仅做 re-export，保持外部 `import { ... } from '@/server/tools/exam'` 路径不变。
 * 实现已拆分到：
 *   - exam/crud.ts       考试 CRUD + 共享类型与辅助函数
 *   - exam/questions.ts  题目 CRUD（含选项）
 *   - exam/attempts.ts   答题提交与判分、排名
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

// 共享类型与考试 CRUD
export {
  // 类型
  type ExamStatus,
  type QuestionType,
  type Exam,
  type ExamQuestion,
  type ExamOption,
  type ExamAttempt,
  type ExamRanking,
  type ExamInput,
  type QuestionInput,
  type OptionInput,
  type AnswerInput,
  // 考试 CRUD
  createExam,
  updateExam,
  publishExam,
  endExam,
  deleteExam,
  getExamById,
  listExams,
} from './crud';

// 题目管理
export {
  listQuestionsByExam,
  createQuestion,
  updateQuestion,
  deleteQuestion,
} from './questions';

// 答题与判分
export {
  submitAnswer,
  getUserAttempts,
  getExamRanking,
} from './attempts';
