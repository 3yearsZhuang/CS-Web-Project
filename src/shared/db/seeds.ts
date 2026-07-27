/**
 * @file 数据库种子数据初始化
 *
 * 首次创建表时插入默认数据（幂等）：
 *   - events 表为空时导入 /events 页面硬编码数据
 *   - forum_categories 表为空时插入 4 个默认版块
 *
 * 拆分自 src/server/db.ts 中的 seedEventsIfEmpty / seedForumCategoriesIfEmpty。
 */
import crypto from 'node:crypto';
import type { Database as DB } from 'better-sqlite3';
import { SEED_EVENT_PLANS, SEED_EVENT_ARCHIVES } from './seed-events-data';

/**
 * 首次创建 events 表时，将 /events 页面的硬编码数据导入 DB
 *
 * 幂等：仅当 events 表为空时执行。后续管理员可自由增删改。
 */
export function seedEventsIfEmpty(db: DB): void {
  const count = db.prepare('SELECT COUNT(*) as cnt FROM events').get() as { cnt: number };
  if (count.cnt > 0) return;

  const insert = db.prepare(
    `INSERT INTO events (id, month, date, title, description, status, year, topics, tags, content_markdown)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  SEED_EVENT_PLANS.forEach((p) => {
    insert.run(
      crypto.randomUUID(), p.month, p.date, p.title, p.desc, p.status,
      null, JSON.stringify(p.topics), null, p.content,
    );
  });
  SEED_EVENT_ARCHIVES.forEach((a) => {
    insert.run(
      crypto.randomUUID(), null, a.date, a.title, a.desc, 'ended',
      a.year, null, JSON.stringify(a.tags), a.content,
    );
  });
}

/**
 * 首次创建 forum_categories 表时，插入 4 个默认版块
 *
 * 幂等：仅当 forum_categories 表为空时执行。后续管理员可自由增删改。
 * 默认版块：Web 开发 / 算法与数据结构 / 开源项目 / 硬件与创客
 */
export function seedForumCategoriesIfEmpty(db: DB): void {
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
