/**
 * @file SQLite 数据库连接与 schema 初始化
 *
 * 使用 better-sqlite3 打开/创建本地 SQLite 数据库文件，启动时自动初始化 schema。
 * 通过单例模式导出 db 实例，供 auth.ts 与 API 路由使用。
 *
 * 环境变量：
 * - SQLITE_DB_PATH — SQLite 文件路径（可选，默认 data/app.db）
 */
import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';

export type DB = Database.Database;

/** 数据库文件路径，优先读取 SQLITE_DB_PATH 环境变量，默认项目根目录下 data/app.db */
const DB_PATH = process.env.SQLITE_DB_PATH || path.join(process.cwd(), 'data', 'app.db');

let dbInstance: DB | null = null;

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
 * 清理过期的验证码与超时的密码重置申请
 *
 * - verification_codes：删除已过期记录（无论 used 与否）
 * - password_reset_requests：将超过 24 小时的 pending 申请标记为 rejected（防 DB 膨胀）
 *
 * 建议在相关入口（generateCode / verifyCode / createResetRequest / listResetRequests）调用。
 */
export function cleanupExpiredData(db: DB): void {
  // 清理过期验证码
  db.prepare("DELETE FROM verification_codes WHERE expires_at < datetime('now')").run();
  // 超时未处理的 pending 重置申请自动标记为 expired（用 rejected + admin_note 标识）
  db.prepare(
    `UPDATE password_reset_requests
     SET status = 'rejected', admin_note = COALESCE(admin_note, '系统自动过期（超过 24 小时未处理）'),
         resolved_at = datetime('now')
     WHERE status = 'pending' AND created_at < datetime('now', '-24 hours')`,
  ).run();
}

/**
 * 首次创建 forum_categories 表时，插入 4 个默认版块
 *
 * 幂等：仅当 forum_categories 表为空时执行。后续管理员可自由增删改。
 * 默认版块：Web 开发 / 算法与数据结构 / 开源项目 / 硬件与创客
 */
function seedForumCategoriesIfEmpty(db: DB): void {
  const count = db
    .prepare('SELECT COUNT(*) as cnt FROM forum_categories')
    .get() as { cnt: number };
  if (count.cnt > 0) return;

  const insert = db.prepare(
    `INSERT INTO forum_categories (id, slug, name, description, sort_order)
     VALUES (?, ?, ?, ?, ?)`,
  );

  const categories: Array<{ slug: string; name: string; description: string }> = [
    {
      slug: 'web',
      name: 'Web 开发',
      description: '前端、后端、全栈实践与前沿技术讨论',
    },
    {
      slug: 'algorithm',
      name: '算法与数据结构',
      description: '算法竞赛、刷题心得、数据结构深入',
    },
    {
      slug: 'opensource',
      name: '开源项目',
      description: '开源协作、PR 提交、项目维护经验',
    },
    {
      slug: 'hardware',
      name: '硬件与创客',
      description: '嵌入式、IoT、单片机、创客项目',
    },
  ];

  categories.forEach((c, i) => {
    insert.run(crypto.randomUUID(), c.slug, c.name, c.description, i);
  });
}

/**
 * 首次创建 events 表时，将 /events 页面的硬编码数据导入 DB
 *
 * 幂等：仅当 events 表为空时执行。后续管理员可自由增删改。
 */
function seedEventsIfEmpty(db: DB): void {
  const count = db.prepare('SELECT COUNT(*) as cnt FROM events').get() as { cnt: number };
  if (count.cnt > 0) return;

  const insert = db.prepare(
    `INSERT INTO events (id, category, month, date, title, description, status, year, topics, tags, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  const plans: Array<{
    month: string; date: string; title: string; desc: string;
    status: string; topics: string[];
  }> = [
    { month: 'Sep', date: '2026.09.15', title: '秋季招新', desc: '面向全校新生与老生的招新活动。包含宣讲会、技术展示、自由交流三个环节。', status: 'upcoming', topics: ['Recruiting', 'Open House'] },
    { month: 'Oct', date: '2026.10.05', title: '迎新茶话会', desc: '新成员破冰活动，了解协会运作方式，认识各组导师与学长学姐。', status: 'upcoming', topics: ['Onboarding'] },
    { month: 'Nov', date: '2026.11.20', title: '校内黑客松', desc: '24 小时限时开发竞赛，主题为「AI for Education」。开放全校学生参与。', status: 'upcoming', topics: ['Hackathon', '24h'] },
    { month: 'Dec', date: '2026.12.15', title: '年终技术分享', desc: '各组展示年度成果，评选优秀项目与新星成员。', status: 'upcoming', topics: ['Showcase', 'Awards'] },
    { month: 'May', date: '2026.05.10', title: '春季技术周', desc: '为期一周的技术讲座系列，邀请校内外工程师分享前沿话题。', status: 'ended', topics: ['Talks', 'Week-long'] },
  ];

  const archives: Array<{
    year: string; title: string; desc: string; tags: string[];
  }> = [
    { year: '2025', title: 'AI Hackathon 2025', desc: '48 小时 AI 应用开发竞赛，共 36 支队伍参与，产出 12 个可演示项目。', tags: ['Hackathon', 'AI', '48h'] },
    { year: '2025', title: 'Open Source Day', desc: '邀请开源项目维护者现场指导首次 PR 提交，当天共合并 28 个 PR。', tags: ['Open Source', 'PR', 'Mentoring'] },
    { year: '2024', title: 'CS Boot Camp', desc: '面向零基础新生的 7 天入门训练营，覆盖 Web、算法、Git 基础。', tags: ['Bootcamp', 'Beginner'] },
    { year: '2024', title: 'ICPC Regional', desc: '承办 ICPC 亚洲区域赛分站，协会 3 支队伍获银奖。', tags: ['ICPC', 'Silver'] },
  ];

  plans.forEach((p, i) => {
    insert.run(
      crypto.randomUUID(), 'plan', p.month, p.date, p.title, p.desc, p.status,
      null, JSON.stringify(p.topics), null, i,
    );
  });
  archives.forEach((a, i) => {
    insert.run(
      crypto.randomUUID(), 'archive', null, null, a.title, a.desc, null,
      a.year, null, JSON.stringify(a.tags), i,
    );
  });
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
function initSchema(db: DB): void {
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

    -- 活动表：统一存储「年度计划」(plan) 和「往期回顾」(archive)
    -- category 区分类型；month/date/status 用于 plan；year 用于 archive
    -- topics/tags 为 JSON 数组字符串；sort_order 控制排序
    -- capacity：活动容量上限（0 表示不限）；content_markdown：Markdown 格式详情内容
    -- created_by：创建活动的管理员 user id
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      month TEXT,
      date TEXT,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT,
      year TEXT,
      topics TEXT,
      tags TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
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
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_activity_participations_user_id ON activity_participations(user_id);
    CREATE INDEX IF NOT EXISTS idx_admin_actions_admin_id ON admin_actions(admin_id);
    CREATE INDEX IF NOT EXISTS idx_admin_actions_target_user_id ON admin_actions(target_user_id);
    CREATE INDEX IF NOT EXISTS idx_verification_codes_email ON verification_codes(email);
    CREATE INDEX IF NOT EXISTS idx_verification_codes_expires_at ON verification_codes(expires_at);
    CREATE INDEX IF NOT EXISTS idx_password_reset_requests_status ON password_reset_requests(status);
    CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);
    CREATE INDEX IF NOT EXISTS idx_events_sort_order ON events(sort_order);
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

  // 增量迁移：为已存在的 events 表添加新列
  const existingEventsCols = new Set(
    (db.prepare('PRAGMA table_info(events)').all() as Array<{ name: string }>).map(
      (row) => row.name,
    ),
  );

  const newEventCols: Array<{ name: string; def: string }> = [
    { name: 'capacity', def: 'INTEGER NOT NULL DEFAULT 0' },
    { name: 'content_markdown', def: 'TEXT' },
    { name: 'created_by', def: 'TEXT' },
  ];

  for (const col of newEventCols) {
    if (!existingEventsCols.has(col.name)) {
      db.exec(`ALTER TABLE events ADD COLUMN ${col.name} ${col.def};`);
    }
  }

  // 增量迁移之后创建索引（确保列已存在）
  // 使用唯一索引实现 github_id 的唯一性约束（SQLite ALTER TABLE 不支持 ADD COLUMN UNIQUE）
  // 超级管理员唯一约束：role='root' 的记录最多 1 条（partial unique index）
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_github_id ON users(github_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_root_unique ON users(id) WHERE role = 'root';
  `);
}

/**
 * 获取 SQLite 数据库单例
 *
 * 首次调用时确保 data/ 目录存在，打开数据库文件，初始化 schema，
 * 启用 WAL 模式与外键约束。后续调用直接返回缓存实例。
 */
export function getDb(): DB {
  if (dbInstance) {
    return dbInstance;
  }

  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  initSchema(db);

  dbInstance = db;
  return db;
}
