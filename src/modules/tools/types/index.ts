/**
 * @file 工具集模块 — 共享类型
 */

// ============= 考试系统 =============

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

// ============= 协会任务系统 =============

export type TaskStatus = 'draft' | 'published' | 'closed';
export type TaskCategory = 'general' | 'documentation' | 'event' | 'maintenance' | 'mentoring' | 'other';
export type ClaimStatus = 'claimed' | 'completed' | 'cancelled';

export interface TaskInput {
  title: string;
  description: string;
  contentMarkdown?: string;
  category?: TaskCategory;
  tags?: string[];
  points?: number;
  maxClaimants?: number;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  contentMarkdown: string | null;
  category: TaskCategory;
  tags: string[];
  points: number;
  maxClaimants: number;
  status: TaskStatus;
  createdBy: string;
  publishedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  claimCount: number;
}

export interface TaskClaim {
  id: string;
  taskId: string;
  userId: string;
  status: ClaimStatus;
  claimNote: string | null;
  completedAt: string | null;
  reviewedBy: string | null;
  reviewNote: string | null;
  createdAt: string;
  displayName?: string;
}

export interface TaskListOptions {
  status?: TaskStatus;
  category?: TaskCategory;
  page?: number;
  pageSize?: number;
}

// ============= 学习资源站 =============

export type ResourceType = 'article' | 'video' | 'course' | 'tool' | 'book' | 'other';
export type ResourceStatus = 'draft' | 'published' | 'hidden';

export interface Resource {
  id: string;
  title: string;
  url: string;
  description: string | null;
  resource_type: ResourceType;
  tech_tags: string | null;
  file_url: string | null;
  status: ResourceStatus;
  submitted_by: string;
  reviewed_by: string | null;
  review_note: string | null;
  view_count: number;
  like_count: number;
  created_at: string;
  updated_at: string;
}

export interface ResourceWithAuthor extends Resource {
  author_display_name: string | null;
  author_avatar_url: string | null;
  author_tech_tags: string | null;
  reviewer_display_name: string | null;
}

export interface CreateResourceInput {
  title: string;
  url: string;
  description?: string;
  resourceType?: ResourceType;
  techTags?: string[];
  fileUrl?: string;
}

export interface UpdateResourceInput {
  title?: string;
  url?: string;
  description?: string;
  resourceType?: ResourceType;
  techTags?: string[];
}

export interface ReviewResourceInput {
  status: 'published' | 'hidden';
  note?: string;
}

export interface ResourceQueryInput {
  resourceType?: string;
  techTag?: string;
  status?: ResourceStatus;
  sort?: 'latest' | 'popular';
  page: number;
  pageSize: number;
}

export interface ResourceListResult {
  resources: ResourceWithAuthor[];
  total: number;
  page: number;
  totalPages: number;
  techTagCounts: Record<string, number>;
}

// ============= Auxilio Agent =============

export interface WeaknessTag {
  tag: string;
  total: number;
  correct: number;
  accuracy: number;
}

export interface RecommendedResource {
  id: string;
  title: string;
  url: string;
  description: string | null;
  resourceType: string;
  techTags: string[];
  matchedTag: string;
}

export interface AuxilioAnalysis {
  summary: string;
  totalQuestions: number;
  totalCorrect: number;
  overallAccuracy: number;
  weaknesses: WeaknessTag[];
  recommendations: RecommendedResource[];
}

// ============= 积分系统 =============

export interface PointsTransaction {
  id: string;
  userId: string;
  amount: number;
  reason: string;
  sourceType: string;
  sourceId: string | null;
  balanceAfter: number;
  createdAt: string;
}

export const LEVEL_THRESHOLDS: Array<{ level: number; title: string; minPoints: number }> = [
  { level: 1, title: '新人学徒', minPoints: 0 },
  { level: 2, title: '初级成员', minPoints: 50 },
  { level: 3, title: '活跃成员', minPoints: 150 },
  { level: 4, title: '资深成员', minPoints: 400 },
  { level: 5, title: '核心骨干', minPoints: 1000 },
  { level: 6, title: '技术专家', minPoints: 2500 },
  { level: 7, title: '协会元老', minPoints: 5000 },
];