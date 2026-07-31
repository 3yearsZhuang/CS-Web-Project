/**
 * @file Schema 初始化与增量迁移
 *
 * 包含所有 CREATE TABLE / CREATE INDEX / 触发器，以及增量迁移逻辑
 * （admin_actions 表重建、events 表废弃列清理、users/events/sessions/admin_actions
 *  新增列等）。
 *
 * 拆分自 src/server/db.ts 中的 initSchema / migrateAdminActionsForAuditIntegrity /
 * migrateEventsDropLegacyColumns。
 */
import type { Database as DB } from 'better-sqlite3';
import { seedEventsIfEmpty, seedForumCategoriesIfEmpty } from './seeds';
import { cleanupExpiredData } from './cleanup';

/**
 * 迁移 admin_actions 表：将旧 schema（admin_id NOT NULL + FK ON DELETE CASCADE）
 * 重建为 admin_id 可空 + FK ON DELETE SET NULL
 *
 * 安全目的：管理员被删除时审计记录不被级联删除，防止销毁证据。
 *
 * 检测方式：查询 admin_id 列的 notnull 标志。旧 schema 为 1（NOT NULL），新 schema 为 0。
 * 仅在检测到旧 schema 时执行重建，保证幂等。
 */
function migrateAdminActionsForAuditIntegrity(db: DB): void {
  const cols = db.prepare('PRAGMA table_info(admin_actions)').all() as Array<{
    name: string;
    notnull: number;
  }>;
  const adminIdCol = cols.find((c) => c.name === 'admin_id');
  // 新表或已迁移：admin_id 可空（notnull=0），无需迁移
  if (!adminIdCol || adminIdCol.notnull === 0) return;

  // 旧 schema 检测到 — 重建表
  db.exec('PRAGMA foreign_keys = OFF');
  try {
    db.exec('BEGIN');
    db.exec('ALTER TABLE admin_actions RENAME TO admin_actions_old');
    db.exec(`
      CREATE TABLE admin_actions (
        id TEXT PRIMARY KEY,
        admin_id TEXT,
        action TEXT NOT NULL,
        target_user_id TEXT,
        details TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE SET NULL
      )
    `);
    db.exec('INSERT INTO admin_actions SELECT * FROM admin_actions_old');
    db.exec('DROP TABLE admin_actions_old');
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  } finally {
    db.exec('PRAGMA foreign_keys = ON');
  }
}

/**
 * 迁移：从 events 表中删除废弃的 category 和 sort_order 列
 *
 * SQLite 不支持 ALTER TABLE DROP COLUMN，通过重建表实现：
 * 1. 创建不含废弃列的新表
 * 2. 复制数据
 * 3. 删除旧表并重命名新表
 * 4. 重建索引
 */
function migrateEventsDropLegacyColumns(db: DB): void {
  // 事务包裹：CREATE + INSERT + DROP + RENAME 必须原子，避免中途失败致 events 表缺失
  db.transaction(() => {
    db.exec(`
      CREATE TABLE IF NOT EXISTS events_new (
        id TEXT PRIMARY KEY,
        month TEXT,
        date TEXT,
        title TEXT NOT NULL,
        description TEXT,
        status TEXT,
        year TEXT,
        topics TEXT,
        tags TEXT,
        is_pinned INTEGER NOT NULL DEFAULT 0,
        capacity INTEGER NOT NULL DEFAULT 0,
        content_markdown TEXT,
        created_by TEXT,
        registration_fields TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
      );

      INSERT INTO events_new
        (id, month, date, title, description, status, year, topics, tags,
         is_pinned, capacity, content_markdown, created_by, registration_fields, created_at, updated_at)
      SELECT id, month, date, title, description, status, year, topics, tags,
             is_pinned, capacity, content_markdown, created_by, registration_fields, created_at, updated_at
      FROM events;

      DROP TABLE events;
      ALTER TABLE events_new RENAME TO events;

      CREATE INDEX IF NOT EXISTS idx_event_registrations_event_id ON event_registrations(event_id);
    `);
  })();
}

/**
 * 初始化 schema（幂等，使用 CREATE TABLE IF NOT EXISTS）
 *
 * - users：用户表，存储邮箱、密码哈希与个人资料
 * - sessions：会话表，存储 session token 与过期时间
 * - activity_participations：活动参与记录
 * - admin_actions：管理员操作审计日志（admin_id 可空，FK ON DELETE SET NULL，
 *                  确保 admin 被删除后审计记录仍保留，防销毁证据）
 * - verification_codes：注册验证码（哈希存储，10 分钟有效期）
 * - password_reset_requests：忘记密码申请（管理员审批制）
 */
export function initSchema(db: DB): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      ip TEXT,
      user_agent TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS login_history (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      ip TEXT,
      user_agent TEXT,
      success INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity_participations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      activity_title TEXT NOT NULL,
      activity_date TEXT NOT NULL,
      role TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- 审计日志表：admin_id 可空 + FK ON DELETE SET NULL
    -- 当管理员被删除时，审计记录保留（admin_id 置 NULL），防止销毁证据
    CREATE TABLE IF NOT EXISTS admin_actions (
      id TEXT PRIMARY KEY,
      admin_id TEXT,
      action TEXT NOT NULL,
      target_user_id TEXT,
      details TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS verification_codes (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS password_reset_requests (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      admin_id TEXT,
      admin_note TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      resolved_at TEXT,
      FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE SET NULL
    );

    -- 活动表：统一存储所有活动
    -- month/date/status 用于活动时间与状态；year 从 date 中提取作为冗余字段
    -- topics/tags 为 JSON 数组字符串
    -- capacity：活动容量上限（0 表示不限）；content_markdown：Markdown 格式详情内容
    -- created_by：创建活动的管理员 user id
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      month TEXT,
      date TEXT,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT,
      year TEXT,
      topics TEXT,
      tags TEXT,
      is_pinned INTEGER NOT NULL DEFAULT 0,
      capacity INTEGER NOT NULL DEFAULT 0,
      content_markdown TEXT,
      created_by TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );

    -- 活动报名表：用户-活动多对多
    -- UNIQUE(user_id, event_id) 防止重复报名
    CREATE TABLE IF NOT EXISTS event_registrations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      event_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'registered', -- 'registered' | 'cancelled' | 'waitlisted'
      registered_at TEXT DEFAULT (datetime('now')),
      cancelled_at TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
      UNIQUE(user_id, event_id)
    );

    -- 站内通知表
    -- type: 'system' | 'admin' | 'activity'
    -- read: 是否已读
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      sender_id TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
    CREATE INDEX IF NOT EXISTS idx_login_history_user_id ON login_history(user_id);
    CREATE INDEX IF NOT EXISTS idx_login_history_created_at ON login_history(created_at);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_activity_participations_user_id ON activity_participations(user_id);
    CREATE INDEX IF NOT EXISTS idx_admin_actions_admin_id ON admin_actions(admin_id);
    CREATE INDEX IF NOT EXISTS idx_admin_actions_target_user_id ON admin_actions(target_user_id);
    CREATE INDEX IF NOT EXISTS idx_verification_codes_email ON verification_codes(email);
    CREATE INDEX IF NOT EXISTS idx_verification_codes_expires_at ON verification_codes(expires_at);
    CREATE INDEX IF NOT EXISTS idx_password_reset_requests_status ON password_reset_requests(status);
    CREATE INDEX IF NOT EXISTS idx_event_registrations_event_id ON event_registrations(event_id);
    CREATE INDEX IF NOT EXISTS idx_event_registrations_user_id ON event_registrations(user_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);

    -- ============= 论坛模块（7 张表） =============
    -- 设计参见 docs/forum-plan.md

    -- 版块表：管理员维护，作为主题的分类容器
    CREATE TABLE IF NOT EXISTS forum_categories (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      icon TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      topic_count INTEGER NOT NULL DEFAULT 0,
      post_count INTEGER NOT NULL DEFAULT 0,
      created_by TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );

    -- 主题表：用户在版块下发布的讨论
    CREATE TABLE IF NOT EXISTS forum_topics (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL,
      author_id TEXT NOT NULL,
      title TEXT NOT NULL,
      content_markdown TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      is_pinned INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 0,
      view_count INTEGER NOT NULL DEFAULT 0,
      reply_count INTEGER NOT NULL DEFAULT 0,
      like_count INTEGER NOT NULL DEFAULT 0,
      favorite_count INTEGER NOT NULL DEFAULT 0,
      last_reply_at TEXT,
      last_reply_id TEXT,
      hidden_by TEXT,
      hidden_at TEXT,
      hidden_reason TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES forum_categories(id) ON DELETE CASCADE,
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (hidden_by) REFERENCES users(id) ON DELETE SET NULL
    );

    -- 回复表：两层结构（主回复 parent_reply_id=NULL，楼中楼指向主回复）
    CREATE TABLE IF NOT EXISTS forum_replies (
      id TEXT PRIMARY KEY,
      topic_id TEXT NOT NULL,
      author_id TEXT NOT NULL,
      parent_reply_id TEXT,
      content_markdown TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      like_count INTEGER NOT NULL DEFAULT 0,
      reply_count INTEGER NOT NULL DEFAULT 0,
      hidden_by TEXT,
      hidden_at TEXT,
      hidden_reason TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (topic_id) REFERENCES forum_topics(id) ON DELETE CASCADE,
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (parent_reply_id) REFERENCES forum_replies(id) ON DELETE CASCADE,
      FOREIGN KEY (hidden_by) REFERENCES users(id) ON DELETE SET NULL
    );

    -- 点赞表：主题与回复共用，UNIQUE 防重复
    CREATE TABLE IF NOT EXISTS forum_likes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, target_type, target_id)
    );

    -- 收藏表：仅主题
    CREATE TABLE IF NOT EXISTS forum_favorites (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      topic_id TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (topic_id) REFERENCES forum_topics(id) ON DELETE CASCADE,
      UNIQUE(user_id, topic_id)
    );

    -- 浏览记录表：登录用户按 user_id 去重，匿名按 ip_hash 去重
    CREATE TABLE IF NOT EXISTS forum_topic_views (
      id TEXT PRIMARY KEY,
      topic_id TEXT NOT NULL,
      user_id TEXT,
      ip_hash TEXT,
      viewed_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (topic_id) REFERENCES forum_topics(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- @ 提及记录表：触发站内通知
    CREATE TABLE IF NOT EXISTS forum_mentions (
      id TEXT PRIMARY KEY,
      mentioned_user_id TEXT NOT NULL,
      source_type TEXT NOT NULL,
      source_id TEXT NOT NULL,
      source_author_id TEXT,
      is_notified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (mentioned_user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (source_author_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_forum_categories_sort_order ON forum_categories(sort_order);
    CREATE INDEX IF NOT EXISTS idx_forum_topics_category_id ON forum_topics(category_id);
    CREATE INDEX IF NOT EXISTS idx_forum_topics_status ON forum_topics(status);
    CREATE INDEX IF NOT EXISTS idx_forum_topics_author_id ON forum_topics(author_id);
    CREATE INDEX IF NOT EXISTS idx_forum_topics_last_reply_at ON forum_topics(last_reply_at);
    CREATE INDEX IF NOT EXISTS idx_forum_topics_is_pinned ON forum_topics(is_pinned);
    CREATE INDEX IF NOT EXISTS idx_forum_replies_topic_id ON forum_replies(topic_id);
    CREATE INDEX IF NOT EXISTS idx_forum_replies_parent_reply_id ON forum_replies(parent_reply_id);
    CREATE INDEX IF NOT EXISTS idx_forum_replies_author_id ON forum_replies(author_id);
    CREATE INDEX IF NOT EXISTS idx_forum_replies_status ON forum_replies(status);
    CREATE INDEX IF NOT EXISTS idx_forum_likes_target ON forum_likes(target_type, target_id);
    CREATE INDEX IF NOT EXISTS idx_forum_likes_user_id ON forum_likes(user_id);
    CREATE INDEX IF NOT EXISTS idx_forum_favorites_user_id ON forum_favorites(user_id);
    CREATE INDEX IF NOT EXISTS idx_forum_favorites_topic_id ON forum_favorites(topic_id);
    CREATE INDEX IF NOT EXISTS idx_forum_topic_views_topic_id ON forum_topic_views(topic_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_forum_topic_views_unique_user
      ON forum_topic_views(topic_id, user_id) WHERE user_id IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_forum_topic_views_unique_ip
      ON forum_topic_views(topic_id, ip_hash) WHERE user_id IS NULL;
    CREATE INDEX IF NOT EXISTS idx_forum_mentions_mentioned_user_id ON forum_mentions(mentioned_user_id);
    CREATE INDEX IF NOT EXISTS idx_forum_mentions_is_notified ON forum_mentions(is_notified);

    -- ============= 全站公告 =============
    -- 管理员创建，在 Navbar 下方以横幅形式展示
    -- level: 'info' | 'warning' | 'success' | 'error' — 影响横幅颜色
    -- is_active: 是否当前生效（管理员可手动关闭）
    -- is_dismissible: 是否允许用户关闭（关闭后存储在 localStorage）
    -- priority: 排序权重（数字越大越靠前）
    -- expires_at: 过期时间（NULL 表示永不过期，除非手动关闭）
    -- target_roles: JSON 数组 — 可见角色，NULL 表示所有人可见
    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT,
      level TEXT NOT NULL DEFAULT 'info',
      is_active INTEGER NOT NULL DEFAULT 1,
      is_dismissible INTEGER NOT NULL DEFAULT 1,
      priority INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT,
      target_roles TEXT,
      created_by TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_announcements_is_active ON announcements(is_active);
    CREATE INDEX IF NOT EXISTS idx_announcements_priority ON announcements(priority);

    -- ============= 考试系统（5 张表） =============

    -- 考试表：一次考试包含多道题目，有时间窗口和防作弊规则
    CREATE TABLE IF NOT EXISTS exams (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'draft', -- 'draft' | 'published' | 'ended'
      start_time TEXT,            -- 考试开始时间（ISO 8601）
      end_time TEXT,              -- 考试结束时间（ISO 8601）
      duration_minutes INTEGER,   -- 答题时长限制（分钟，0 表示不限）
      tech_tags TEXT,             -- 关联技术标签（JSON 数组）
      created_by TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
    );

    -- 题目表：每道题属于一场考试，支持单选和编程两种类型
    CREATE TABLE IF NOT EXISTS exam_questions (
      id TEXT PRIMARY KEY,
      exam_id TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'single_choice', -- 'single_choice' | 'coding'
      title TEXT NOT NULL,        -- 题目标题
      content_markdown TEXT,      -- 题目描述（Markdown，编程题必填）
      score INTEGER NOT NULL DEFAULT 5,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
    );

    -- 选项表：选择题的选项（编程题无选项）
    CREATE TABLE IF NOT EXISTS exam_question_options (
      id TEXT PRIMARY KEY,
      question_id TEXT NOT NULL,
      label TEXT NOT NULL,        -- A / B / C / D
      content TEXT NOT NULL,      -- 选项内容
      is_correct INTEGER NOT NULL DEFAULT 0, -- 1 = 正确答案
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (question_id) REFERENCES exam_questions(id) ON DELETE CASCADE
    );

    -- 答题记录表：每次答题提交一道题的答案
    CREATE TABLE IF NOT EXISTS exam_attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      exam_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      answer TEXT,                -- 用户答案（选择题存 label，编程题存代码文本）
      is_correct INTEGER,         -- 是否正确（NULL = 未批改/编程题待批改）
      score INTEGER,              -- 得分（NULL = 未批改）
      submitted_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
      FOREIGN KEY (question_id) REFERENCES exam_questions(id) ON DELETE CASCADE,
      UNIQUE(user_id, question_id)
    );

    CREATE INDEX IF NOT EXISTS idx_exams_status ON exams(status);
    CREATE INDEX IF NOT EXISTS idx_exams_start_time ON exams(start_time);
    CREATE INDEX IF NOT EXISTS idx_exam_questions_exam_id ON exam_questions(exam_id);
    CREATE INDEX IF NOT EXISTS idx_exam_questions_sort_order ON exam_questions(sort_order);
    CREATE INDEX IF NOT EXISTS idx_exam_question_options_question_id ON exam_question_options(question_id);
    CREATE INDEX IF NOT EXISTS idx_exam_attempts_user_id ON exam_attempts(user_id);
    CREATE INDEX IF NOT EXISTS idx_exam_attempts_exam_id ON exam_attempts(exam_id);
    CREATE INDEX IF NOT EXISTS idx_exam_attempts_question_id ON exam_attempts(question_id);

    -- ============= 论坛全文搜索（FTS5） =============
    -- 使用 content=forum_topics 的外部内容模式，避免数据重复存储
    -- tokenize="porter unicode61"：支持英文词干提取 + Unicode 分词
    CREATE VIRTUAL TABLE IF NOT EXISTS forum_topics_fts USING fts5(
      title,
      content_markdown,
      content=forum_topics,
      content_rowid=rowid,
      tokenize="porter unicode61"
    );

    -- ============= 学习资源站 =============
    -- 复用论坛审核状态机（draft → published / hidden）
    -- resource_type: article | video | course | tool | book | other
    CREATE TABLE IF NOT EXISTS resources (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      description TEXT,
      resource_type TEXT NOT NULL DEFAULT 'article',
      tech_tags TEXT,
      status TEXT NOT NULL DEFAULT 'draft',
      submitted_by TEXT NOT NULL,
      reviewed_by TEXT,
      review_note TEXT,
      view_count INTEGER NOT NULL DEFAULT 0,
      like_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (submitted_by) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_resources_status ON resources(status);
    CREATE INDEX IF NOT EXISTS idx_resources_resource_type ON resources(resource_type);
    CREATE INDEX IF NOT EXISTS idx_resources_submitted_by ON resources(submitted_by);
    CREATE INDEX IF NOT EXISTS idx_resources_created_at ON resources(created_at);

    -- ============= 入社申请 =============
    -- status: pending | approved | rejected
    CREATE TABLE IF NOT EXISTS join_applications (
      id TEXT PRIMARY KEY,
      applicant_name TEXT NOT NULL,
      student_id TEXT NOT NULL,
      major TEXT NOT NULL,
      tech_tags TEXT,
      reason TEXT NOT NULL,
      contact_qq TEXT,
      contact_phone TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      reviewed_by TEXT,
      review_note TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_join_applications_status ON join_applications(status);
    CREATE INDEX IF NOT EXISTS idx_join_applications_created_at ON join_applications(created_at);

    -- ============= 活动签到 =============
    CREATE TABLE IF NOT EXISTS event_checkins (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL,
      registration_id TEXT,
      user_id TEXT,
      checkin_code TEXT NOT NULL,
      checked_in_at TEXT,
      checked_in_by TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
      FOREIGN KEY (registration_id) REFERENCES event_registrations(id) ON DELETE SET NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (checked_in_by) REFERENCES users(id) ON DELETE SET NULL,
      UNIQUE(registration_id)
    );

    CREATE INDEX IF NOT EXISTS idx_event_checkins_event_id ON event_checkins(event_id);
    CREATE INDEX IF NOT EXISTS idx_event_checkins_code ON event_checkins(checkin_code);

    -- ============= 协会任务 =============
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      content_markdown TEXT,
      category TEXT NOT NULL DEFAULT 'general',
      tags TEXT DEFAULT '[]',
      points INTEGER NOT NULL DEFAULT 10,
      max_claimants INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'draft',
      created_by TEXT NOT NULL,
      published_at TEXT,
      closed_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    CREATE INDEX IF NOT EXISTS idx_tasks_category ON tasks(category);
    CREATE INDEX IF NOT EXISTS idx_tasks_created_by ON tasks(created_by);

    -- 任务认领
    CREATE TABLE IF NOT EXISTS task_claims (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'claimed',
      claim_note TEXT,
      completed_at TEXT,
      reviewed_by TEXT,
      review_note TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
      UNIQUE(task_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_task_claims_task_id ON task_claims(task_id);
    CREATE INDEX IF NOT EXISTS idx_task_claims_user_id ON task_claims(user_id);
    CREATE INDEX IF NOT EXISTS idx_task_claims_status ON task_claims(status);

    -- ============= 积分系统 =============
    CREATE TABLE IF NOT EXISTS points_transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      amount INTEGER NOT NULL DEFAULT 0,
      reason TEXT NOT NULL,
      source_type TEXT NOT NULL DEFAULT 'system',
      source_id TEXT,
      balance_after INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_points_user ON points_transactions(user_id);
    CREATE INDEX IF NOT EXISTS idx_points_created ON points_transactions(created_at);

    -- ============= 组件注册表（组件可视化管理平台） =============
    -- component_registry_items：组件条目（名称、分类、迁移状态等）
    -- component_registry_variants：变体记录（size × color × state 组合，可启用/禁用）
    -- component_registry_guides：使用规范（适用场景与反模式，1:1 与 items）
    CREATE TABLE IF NOT EXISTS component_registry_items (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL DEFAULT 'general',
      description TEXT,
      migration_status TEXT NOT NULL DEFAULT 'legacy',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS component_registry_variants (
      id TEXT PRIMARY KEY,
      item_id TEXT NOT NULL,
      size TEXT NOT NULL,
      color TEXT NOT NULL,
      state TEXT NOT NULL,
      is_enabled INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (item_id) REFERENCES component_registry_items(id) ON DELETE CASCADE,
      UNIQUE(item_id, size, color, state)
    );

    CREATE TABLE IF NOT EXISTS component_registry_guides (
      id TEXT PRIMARY KEY,
      item_id TEXT NOT NULL UNIQUE,
      use_cases TEXT NOT NULL DEFAULT '[]',
      anti_patterns TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (item_id) REFERENCES component_registry_items(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_component_registry_items_category ON component_registry_items(category);
    CREATE INDEX IF NOT EXISTS idx_component_registry_items_migration_status ON component_registry_items(migration_status);
    CREATE INDEX IF NOT EXISTS idx_component_registry_variants_item_id ON component_registry_variants(item_id);
    CREATE INDEX IF NOT EXISTS idx_component_registry_guides_item_id ON component_registry_guides(item_id);

    -- ============= 博客系统 =============
    CREATE TABLE IF NOT EXISTS blog_posts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      excerpt TEXT,
      content_markdown TEXT NOT NULL,
      cover_image TEXT,
      category TEXT NOT NULL DEFAULT 'general',
      tags TEXT DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'draft',
      author_id TEXT NOT NULL,
      series_id TEXT,
      series_order INTEGER DEFAULT 0,
      view_count INTEGER NOT NULL DEFAULT 0,
      like_count INTEGER NOT NULL DEFAULT 0,
      published_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (series_id) REFERENCES blog_series(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_blog_posts_status ON blog_posts(status);
    CREATE INDEX IF NOT EXISTS idx_blog_posts_category ON blog_posts(category);
    CREATE INDEX IF NOT EXISTS idx_blog_posts_author ON blog_posts(author_id);
    CREATE INDEX IF NOT EXISTS idx_blog_posts_published ON blog_posts(published_at);

    -- 博客系列
    CREATE TABLE IF NOT EXISTS blog_series (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      slug TEXT UNIQUE NOT NULL,
      created_by TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
    );

    -- 博客点赞
    CREATE TABLE IF NOT EXISTS blog_likes (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (post_id) REFERENCES blog_posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(post_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_blog_likes_post ON blog_likes(post_id);
    CREATE INDEX IF NOT EXISTS idx_blog_likes_user ON blog_likes(user_id);

    -- ============= 系统设置（key-value 配置） =============
    -- module: 模块标识（如 events、forum、users 等）
    -- key: 设置项 key（如 title_max、capacity_limit 等）
    -- value: 设置值（JSON 序列化）
    CREATE TABLE IF NOT EXISTS settings (
      id TEXT PRIMARY KEY,
      module TEXT NOT NULL,
      key TEXT NOT NULL,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(module, key)
    );

    CREATE INDEX IF NOT EXISTS idx_settings_module ON settings(module);
  `);

  // 迁移：将 /events 页面原有硬编码数据导入 DB（仅首次创建 events 表时执行）
  seedEventsIfEmpty(db);

  // 论坛模块：首次创建 forum_categories 表时插入 4 个默认版块
  seedForumCategoriesIfEmpty(db);

  // 迁移：若 admin_actions 表使用旧 schema（admin_id NOT NULL + CASCADE），
  // 重建为 admin_id 可空 + SET NULL，保留审计记录不被级联删除
  migrateAdminActionsForAuditIntegrity(db);

  // 启动时清理过期数据（验证码 + 超时重置申请）
  cleanupExpiredData(db);

  // 增量迁移：为已存在的 users 表添加个人资料列
  // SQLite 不支持 ADD COLUMN IF NOT EXISTS，需先查询现有列
  const existingUsersCols = new Set(
    (db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>).map(
      (row) => row.name,
    ),
  );

  const newUserCols: Array<{ name: string; def: string }> = [
    { name: 'display_name', def: 'TEXT' },
    { name: 'bio', def: 'TEXT' },
    { name: 'avatar_url', def: 'TEXT' },
    { name: 'avatar_type', def: "TEXT DEFAULT 'initial'" },
    { name: 'github_url', def: 'TEXT' },
    { name: 'website_url', def: 'TEXT' },
    { name: 'role', def: "TEXT NOT NULL DEFAULT 'user'" },
    { name: 'is_active', def: 'INTEGER NOT NULL DEFAULT 1' },
    // SQLite 不支持 ALTER TABLE ADD COLUMN 时加 UNIQUE，
    // github_id 列先以普通 TEXT 添加，再通过索引实现唯一性约束。
    { name: 'github_id', def: 'TEXT' },
  ];

  for (const col of newUserCols) {
    if (!existingUsersCols.has(col.name)) {
      db.exec(`ALTER TABLE users ADD COLUMN ${col.name} ${col.def};`);
    }
  }

  // 增量迁移：为已存在的 events 表添加新列 / 删除废弃列
  const existingEventsCols = new Set(
    (db.prepare('PRAGMA table_info(events)').all() as Array<{ name: string }>).map(
      (row) => row.name,
    ),
  );

  const newEventCols: Array<{ name: string; def: string }> = [
    { name: 'capacity', def: 'INTEGER NOT NULL DEFAULT 0' },
    { name: 'content_markdown', def: 'TEXT' },
    { name: 'created_by', def: 'TEXT' },
    { name: 'registration_fields', def: 'TEXT' },
    { name: 'is_pinned', def: 'INTEGER NOT NULL DEFAULT 0' },
  ];

  for (const col of newEventCols) {
    if (!existingEventsCols.has(col.name)) {
      db.exec(`ALTER TABLE events ADD COLUMN ${col.name} ${col.def};`);
    }
  }

  // 清理废弃列：category 和 sort_order（如果存在则迁移数据后删除）
  // SQLite 不支持 ALTER TABLE DROP COLUMN，采用重建表策略
  if (existingEventsCols.has('category') || existingEventsCols.has('sort_order')) {
    migrateEventsDropLegacyColumns(db);
  }

  // 增量迁移：为已存在的 event_registrations 表添加 form_data 列
  const existingRegsCols = new Set(
    (db.prepare('PRAGMA table_info(event_registrations)').all() as Array<{ name: string }>).map(
      (row) => row.name,
    ),
  );

  if (!existingRegsCols.has('form_data')) {
    db.exec('ALTER TABLE event_registrations ADD COLUMN form_data TEXT;');
  }

  // 增量迁移：为已存在的 sessions 表添加 ip / user_agent 列
  const existingSessionCols = new Set(
    (db.prepare('PRAGMA table_info(sessions)').all() as Array<{ name: string }>).map(
      (row) => row.name,
    ),
  );
  if (!existingSessionCols.has('ip')) {
    db.exec('ALTER TABLE sessions ADD COLUMN ip TEXT;');
  }
  if (!existingSessionCols.has('user_agent')) {
    db.exec('ALTER TABLE sessions ADD COLUMN user_agent TEXT;');
  }

  // 增量迁移：为已存在的 admin_actions 表添加 ip / user_agent 列
  const existingActionCols = new Set(
    (db.prepare('PRAGMA table_info(admin_actions)').all() as Array<{ name: string }>).map(
      (row) => row.name,
    ),
  );
  if (!existingActionCols.has('ip')) {
    db.exec('ALTER TABLE admin_actions ADD COLUMN ip TEXT;');
  }
  if (!existingActionCols.has('user_agent')) {
    db.exec('ALTER TABLE admin_actions ADD COLUMN user_agent TEXT;');
  }

  // 增量迁移：为已存在的 users 表添加 tech_tags 列
  if (!existingUsersCols.has('tech_tags')) {
    db.exec("ALTER TABLE users ADD COLUMN tech_tags TEXT DEFAULT '[]';");
  }

  // 增量迁移：为已存在的 resources 表添加 file_url 列
  const existingResourceCols = new Set(
    (db.prepare('PRAGMA table_info(resources)').all() as Array<{ name: string }>).map(
      (row) => row.name,
    ),
  );
  if (!existingResourceCols.has('file_url')) {
    db.exec('ALTER TABLE resources ADD COLUMN file_url TEXT;');
  }

  // 增量迁移：确保 settings 表存在（首次创建使用 CREATE TABLE IF NOT EXISTS，
  // 此处为已在运行的旧数据库补充表结构，idempotent）
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      id TEXT PRIMARY KEY,
      module TEXT NOT NULL,
      key TEXT NOT NULL,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(module, key)
    );
    CREATE INDEX IF NOT EXISTS idx_settings_module ON settings(module);
  `);

  // 增量迁移之后创建索引（确保列已存在）
  // 使用唯一索引实现 github_id 的唯一性约束（SQLite ALTER TABLE 不支持 ADD COLUMN UNIQUE）
  // 超级管理员唯一约束：role='root' 的记录最多 1 条（partial unique index）
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_github_id ON users(github_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_root_unique ON users(id) WHERE role = 'root';
  `);

  // ============= FTS5 触发器：自动同步 forum_topics ↔ forum_topics_fts =============
  // 检查 forum_topics_fts 表是否存在（避免重复创建触发器）
  const ftsExists = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='forum_topics_fts'")
    .get();
  if (ftsExists) {
    const triggerExists = db
      .prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND name='forum_topics_fts_ai'")
      .get();
    if (!triggerExists) {
      db.exec(`
        CREATE TRIGGER IF NOT EXISTS forum_topics_fts_ai AFTER INSERT ON forum_topics BEGIN
          INSERT INTO forum_topics_fts(rowid, title, content_markdown)
          VALUES (new.rowid, new.title, new.content_markdown);
        END;

        CREATE TRIGGER IF NOT EXISTS forum_topics_fts_ad AFTER DELETE ON forum_topics BEGIN
          INSERT INTO forum_topics_fts(forum_topics_fts, rowid, title, content_markdown)
          VALUES ('delete', old.rowid, old.title, old.content_markdown);
        END;

        CREATE TRIGGER IF NOT EXISTS forum_topics_fts_au AFTER UPDATE ON forum_topics BEGIN
          INSERT INTO forum_topics_fts(forum_topics_fts, rowid, title, content_markdown)
          VALUES ('delete', old.rowid, old.title, old.content_markdown);
          INSERT INTO forum_topics_fts(rowid, title, content_markdown)
          VALUES (new.rowid, new.title, new.content_markdown);
        END;
      `);
    }

    // 增量迁移：若 FTS 表为空但 forum_topics 有数据，执行全量回填
    const ftsCount = db.prepare('SELECT COUNT(*) as cnt FROM forum_topics_fts').get() as { cnt: number };
    if (ftsCount.cnt === 0) {
      db.exec(`
        INSERT INTO forum_topics_fts(rowid, title, content_markdown)
        SELECT rowid, title, content_markdown FROM forum_topics;
      `);
    }
  }
}
