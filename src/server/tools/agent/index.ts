/**
 * @file Auxilio 学习成长 Agent — 规则引擎
 *
 * 阶段 1（规则引擎）：基于考试结果计算知识薄弱点 → 从资源站检索推荐资源。
 * 阶段 2（可选）：LLM 增强 — 接入 LLM API 提供自然语言交互。
 *
 * 数据流：
 *   - exam_attempts（用户考试答卷）→ 按 tech_tags 计算正确率 → 薄弱标签列表
 *   - resources（学习资源站）→ 匹配薄弱标签 → 推荐资源排序
 *
 * 安全设计：
 *   - 所有查询基于 auth cookie 获取 userId
 *   - 只读查询，不修改任何数据
 */

import { getDb } from '../../db';

// ============= 类型定义 =============

/** 薄弱标签分析结果 */
export interface WeaknessTag {
  tag: string;
  total: number;       // 该标签相关题目总数
  correct: number;     // 正确数
  accuracy: number;    // 正确率（0-1）
}

/** 推荐资源 */
export interface RecommendedResource {
  id: string;
  title: string;
  url: string;
  description: string | null;
  resourceType: string;
  techTags: string[];
  matchedTag: string;  // 匹配到的薄弱标签
}

/** 完整分析结果 */
export interface AuxilioAnalysis {
  summary: string;
  totalQuestions: number;
  totalCorrect: number;
  overallAccuracy: number;
  weaknesses: WeaknessTag[];
  recommendations: RecommendedResource[];
}

// ============= 规则引擎实现 =============

/** 薄弱阈值：正确率低于此值的标签视为薄弱 */
const WEAKNESS_THRESHOLD = 0.6;

/** 推荐资源最大数量 */
const MAX_RECOMMENDATIONS = 10;

/** 资源行类型 */
interface ResourceRow {
  id: string;
  title: string;
  url: string;
  description: string | null;
  resource_type: string;
  tech_tags: string | null;
  view_count: number;
  like_count: number;
  created_at: string;
}

/**
 * 计算用户考试薄弱标签
 *
 * 从所有已提交的考试答卷中提取题目的 tech_tags，
 * 按标签聚合计算正确率，低于阈值的标签标记为薄弱。
 */
function calculateWeaknesses(userId: string): WeaknessTag[] {
  const db = getDb();

  // 获取用户所有答题记录，关联题目
  const rows = db.prepare(`
    SELECT
      ea.is_correct,
      eq.title AS question_title,
      e.tech_tags AS exam_tags
    FROM exam_attempts ea
    JOIN exam_questions eq ON ea.question_id = eq.id
    JOIN exams e ON ea.exam_id = e.id
    WHERE ea.user_id = ? AND ea.is_correct IS NOT NULL
  `).all(userId) as Array<{
    is_correct: number;
    question_title: string;
    exam_tags: string | null;
  }>;

  if (rows.length === 0) return [];

  // 按标签聚合
  const tagStats = new Map<string, { total: number; correct: number }>();

  for (const row of rows) {
    let tags: string[] = [];
    try {
      if (row.exam_tags) tags = JSON.parse(row.exam_tags) as string[];
    } catch {
      // 忽略解析失败
    }
    for (const tag of tags) {
      const existing = tagStats.get(tag) || { total: 0, correct: 0 };
      existing.total++;
      if (row.is_correct === 1) existing.correct++;
      tagStats.set(tag, existing);
    }
  }

  // 筛选薄弱标签
  const weaknesses: WeaknessTag[] = [];
  for (const [tag, stats] of tagStats) {
    const accuracy = stats.total > 0 ? stats.correct / stats.total : 0;
    if (accuracy < WEAKNESS_THRESHOLD) {
      weaknesses.push({ tag, total: stats.total, correct: stats.correct, accuracy });
    }
  }

  // 按正确率升序排列（最薄弱在前）
  weaknesses.sort((a, b) => a.accuracy - b.accuracy);

  return weaknesses;
}

/**
 * 根据薄弱标签推荐学习资源
 *
 * 从 resources 表中查找 tech_tags 包含薄弱标签的已发布资源。
 * 按浏览量 + 点赞数加权排序。
 */
function recommendResources(weaknessTags: string[]): RecommendedResource[] {
  if (weaknessTags.length === 0) return [];

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM resources WHERE status = 'published' ORDER BY view_count DESC, like_count DESC LIMIT 500`,
    )
    .all() as ResourceRow[];

  const results: RecommendedResource[] = [];

  for (const row of rows) {
    let resourceTags: string[] = [];
    try {
      if (row.tech_tags) resourceTags = JSON.parse(row.tech_tags) as string[];
    } catch {
      // 忽略解析失败
    }

    for (const wt of weaknessTags) {
      if (resourceTags.some((rt) => rt.toLowerCase() === wt.toLowerCase())) {
        results.push({
          id: row.id,
          title: row.title,
          url: row.url,
          description: row.description,
          resourceType: row.resource_type,
          techTags: resourceTags,
          matchedTag: wt,
        });
        break; // 每个资源只匹配一次
      }
    }

    if (results.length >= MAX_RECOMMENDATIONS) break;
  }

  return results;
}

/**
 * 执行用户学习分析
 *
 * 返回弱点标签和推荐资源。
 * 如果用户没有答题记录，返回空分析。
 */
export function analyzeLearningProfile(userId: string): AuxilioAnalysis {
  const db = getDb();

  // 获取用户总体答题统计
  const statsRow = db.prepare(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct
    FROM exam_attempts
    WHERE user_id = ? AND is_correct IS NOT NULL
  `).get(userId) as { total: number; correct: number };

  const weaknesses = calculateWeaknesses(userId);
  const recommendations = recommendResources(weaknesses.map((w) => w.tag));

  const total = statsRow.total || 0;
  const correct = statsRow.correct || 0;
  const accuracy = total > 0 ? correct / total : 0;

  let summary: string;
  if (total === 0) {
    summary = '你还没有参加过考试。完成考试后，Auxilio 将为你分析薄弱点并推荐学习资源。';
  } else if (weaknesses.length === 0) {
    summary = '表现不错！所有技术方向正确率都在 60% 以上。继续保持！';
  } else {
    summary = `在 ${weaknesses.length} 个方向有待加强：${weaknesses.map((w) => `${w.tag}（${Math.round(w.accuracy * 100)}%）`).join('、')}。`;
  }

  return {
    summary,
    totalQuestions: total,
    totalCorrect: correct,
    overallAccuracy: accuracy,
    weaknesses,
    recommendations,
  };
}