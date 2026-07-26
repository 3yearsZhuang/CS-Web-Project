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
 * 迁移：从 events 表中删除废弃的 category 和 sort_order 列
 *
 * SQLite 不支持 ALTER TABLE DROP COLUMN，通过重建表实现：
 * 1. 创建不含废弃列的新表
 * 2. 复制数据
 * 3. 删除旧表并重命名新表
 * 4. 重建索引
 */
function migrateEventsDropLegacyColumns(db: DB): void {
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
    `INSERT INTO events (id, month, date, title, description, status, year, topics, tags, content_markdown)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  const plans: Array<{
    month: string; date: string; title: string; desc: string;
    status: string; topics: string[]; content: string;
  }> = [
    {
      month: 'Sep', date: '2026.09.15', title: '秋季招新',
      desc: '面向全校新生与老生的招新活动。包含宣讲会、技术展示、自由交流三个环节。',
      status: 'upcoming', topics: ['Recruiting', 'Open House'],
      content: `## 活动介绍

秋季招新是协会一年中最重要的活动之一，面向全校所有对计算机技术感兴趣的同学。无论你是编程新手还是资深开发者，都能在这里找到属于你的位置。

## 活动流程

### 18:30 — 签到入场
领取协会宣传手册，自由参观各组展台

### 19:00 — 宣讲会
- 协会历史与愿景
- 各组介绍（Web / AI / System / Game / Security）
- 成员分享：在协会的成长故事

### 20:00 — 技术展示
各组展示代表性项目 Demo，包括：
- 校内课程评价平台
- 实时协作白板
- AI 论文阅读助手

### 20:40 — 自由交流
- 与各组导师面对面交流
- 现场提交入会申请
- 茶歇 & Networking

## 报名方式

无需提前报名，直接到场参加即可。如需提前了解各组详情，请访问各组专题页面。

## 联系我们

如有任何疑问，欢迎通过论坛或邮件联系我们。`,
    },
    {
      month: 'Oct', date: '2026.10.05', title: '迎新茶话会',
      desc: '新成员破冰活动，了解协会运作方式，认识各组导师与学长学姐。轻松愉快的氛围中建立你在协会的第一份连接。',
      status: 'upcoming', topics: ['Onboarding'],
      content: `## 活动介绍

迎新茶话会是新成员加入协会后的第一场集体活动。在这里，你将以最轻松的方式了解协会的运作模式、各组的项目方向，并结识你的导师和同伴。

## 活动流程

### 14:00 — 签到 & 自由组队
领取协会成员手册，随机分组就座

### 14:15 — 协会速览
由会长介绍：
- 协会的组织架构
- 技术组与职能组的分工
- 本学期活动预告
- 成员成长路径

### 14:45 — 导师亮相
- 各组导师自我介绍
- 导师-学员双向选择规则说明

### 15:15 — Ice Breaker
一系列轻松有趣的破冰游戏：
- 技术版「你画我猜」
- 最短路径找 Bug
- 限时编程挑战（娱乐向）

### 16:15 — 自由交流 & 茶歇
- 享用茶点
- 与导师和学长学姐自由交流
- 提交导师志愿表

## 温馨提示

请带上你的笔记本电脑，但不必紧张——这不是考试，只是一场轻松的聚会。`,
    },
    {
      month: 'Nov', date: '2026.11.20', title: '校内黑客松',
      desc: '24 小时限时开发竞赛，主题为「AI for Education」。开放全校学生参与，不限专业与年级。',
      status: 'upcoming', topics: ['Hackathon', '24h'],
      content: `## 主题：AI for Education

用代码让教育变得更智能、更公平、更有趣。本届黑客松围绕 AI 与教育的结合展开，鼓励参赛者探索从个性化学习到教育公平的一切可能。

## 赛制

| 项目 | 说明 |
|------|------|
| 时长 | 24 小时（11.20 09:00 — 11.21 09:00） |
| 队伍 | 1-4 人自由组队 |
| 评审 | 创新性 30% + 技术难度 30% + 实用性 40% |

## 赛程

### Day 1
- **09:00** — 开幕式 & 主题发布
- **10:00** — 开始开发
- **12:00** — 午餐
- **15:00** — 技术 Workshop：快速原型开发
- **18:00** — 晚餐
- **21:00** — 中场趣味活动

### Day 2
- **00:00** — 夜宵供应
- **07:00** — 早餐
- **09:00** — 提交截止
- **10:00** — Demo 展示（每队 5 分钟）
- **12:00** — 颁奖 & 闭幕

## 奖项

- 🥇 一等奖 ×1：¥2000 + 证书
- 🥈 二等奖 ×2：¥1000 + 证书
- 🥉 三等奖 ×3：¥500 + 证书
- 🌟 最佳创意奖 ×1：¥500
- 🎓 最佳教育 Impact 奖 ×1：¥500

## 准备建议

- 提前熟悉 AI API 调用（OpenAI、Claude 等）
- 思考一个你真正关心的教育场景
- 不必追求完美——Demo 只要能表达核心想法即可`,
    },
    {
      month: 'Dec', date: '2026.12.15', title: '年终技术分享',
      desc: '各组展示年度成果，评选优秀项目与新星成员。回顾一年的成长，展望来年的方向。',
      status: 'upcoming', topics: ['Showcase', 'Awards'],
      content: `## 活动介绍

年终技术分享是协会每年的收官活动，各组将在这一天集中展示一年来的项目成果与技术积累。这也是新星成员评选和年度表彰的时刻。

## 活动流程

### 14:00 — 会长年度回顾
- 年度数据：活动场次、参与人数、项目产出
- 亮点回顾：最具影响力的 5 个项目
- 来年规划：新方向与重点计划

### 14:30 — 各组展示（每组 15 分钟）

**Web 组**
- 课程评价平台 v3.0：支持实时数据分析
- 协会内部管理系统：提升运营效率

**AI 组**
- 论文阅读助手：基于 RAG 的论文理解工具
- 校内知识图谱：链接课程、项目与人才

**System 组**
- 分布式缓存系统：支持亿级 QPS
- 简易操作系统内核：从零实现

**Game 组**
- 2D 物理引擎 Demo
- 多人联机塔防游戏

**Security 组**
- CTF 复盘：年度最佳解题思路
- 安全工具链分享

### 17:00 — 年度评选

**新星成员** — 由各组导师提名，全员投票
**最佳项目** — 评审团打分 + 现场投票
**最佳贡献奖** — 表彰对协会建设有突出贡献的成员

### 17:30 — 自由交流 & 冷餐会

## 参与方式

所有协会成员均可参加，欢迎携带亲友。现场提供冷餐和饮品。`,
    },
    {
      month: 'May', date: '2026.05.10', title: '春季技术周',
      desc: '为期一周的技术讲座系列，邀请校内外工程师分享前沿话题。涵盖 AI、Web、系统、安全等多个领域。',
      status: 'ended', topics: ['Talks', 'Week-long'],
      content: `## 活动回顾

2026 年春季技术周于 5 月 10 日至 16 日成功举办，共 7 场高质量技术分享，累计参与超过 300 人次。

## 讲座回顾

### Day 1 — LLM 应用开发实战
**分享人**：张老师（AI 初创公司 CTO）
- 从 Prompt Engineering 到 Fine-tuning
- RAG 架构的工程实践
- [录播回放](https://example.com)

### Day 2 — Rust 在系统编程中的实战
**分享人**：李学长（协会 System 组导师）
- 所有权模型深度解析
- 用 Rust 写一个简易 TCP 栈
- [录播回放](https://example.com)

### Day 3 — 前端性能优化指南
**分享人**：王学姐（大厂前端工程师）
- Core Web Vitals 实战
- React 渲染优化技巧
- 性能监控体系搭建

### Day 4 — 密码学入门
**分享人**：赵老师（信息安全副教授）
- 对称加密与非对称加密
- 数字签名与证书
- CTF 密码题速解

### Day 5 — Docker & K8s 入门
**分享人**：陈学长（协会 DevOps 负责人）
- 容器化思维
- 从 Docker Compose 到 K8s
- 现场 Demo：部署一个微服务

### Day 6 — 开源贡献指南
**分享人**：刘学姐（Apache 项目 Committer）
- 如何找到适合的 Issue
- PR 提交流程与规范
- 开源社区生存法则

### Day 7 — Panel：我的技术之路
多位毕业学长学姐分享从校园到职场的成长经历。

## 数据统计

| 指标 | 数值 |
|------|------|
| 总参与人次 | 310+ |
| 校外嘉宾 | 4 人 |
| 平均满意度 | 4.6 / 5.0 |
| 录播观看量 | 1200+ |

## 致谢

感谢所有分享嘉宾的精彩演讲，感谢志愿者团队的辛勤付出。`,
    },
  ];

  const archives: Array<{
    year: string; date: string; title: string; desc: string; tags: string[]; content: string;
  }> = [
    {
      year: '2025', date: '2025.06.15', title: 'AI Hackathon 2025',
      desc: '48 小时 AI 应用开发竞赛，共 36 支队伍参与，产出 12 个可演示项目。',
      tags: ['Hackathon', 'AI', '48h'],
      content: `## 活动回顾

2025 年 AI Hackathon 以「AI for Good」为主题，吸引了全校 36 支队伍、共 140+ 名选手参加。经过 48 小时的紧张开发，最终产出了 12 个完整可演示的项目。

## 获奖项目

### 🥇 一等奖 — SignLingo
手语翻译助手：通过摄像头捕捉手语动作，实时翻译为文字和语音。使用 MediaPipe + Transformer 模型，识别准确率达到 92%。

### 🥈 二等奖 — EcoTrace
碳排放追踪 App：扫描购物小票，AI 自动识别商品并计算碳足迹，帮助用户做出更环保的消费决策。

### 🥈 二等奖 — StudyBuddy
AI 学习伙伴：结合 RAG 和知识图谱，为每个学生生成个性化学习路径和练习题。

### 🥉 三等奖项目
- **CampusSafe**：校园安全预警系统
- **MediScan**：皮肤病变 AI 初筛工具
- **CodeReviewer AI**：自动代码审查助手

## 评委阵容
- 计算机学院 ×2
- AI 初创公司 CTO ×1
- 硅谷工程师（远程）×1
- 上届冠军代表 ×1

## 精彩瞬间
> 「48 小时不睡觉是假的——我们睡了 4 个小时。但每一个小时都值得。」—— 冠军队队长

>「看到自己的项目从 idea 变成一个能跑起来的 Demo，这种成就感无法用语言形容。」—— 最佳创意奖得主`,
    },
    {
      year: '2025', date: '2025.04.20', title: 'Open Source Day',
      desc: '邀请开源项目维护者现场指导首次 PR 提交，当天共合并 28 个 PR。',
      tags: ['Open Source', 'PR', 'Mentoring'],
      content: `## 活动回顾

2025 Open Source Day 邀请了 5 位活跃的开源项目维护者，面对面指导同学们完成人生中的第一个 Pull Request。活动当天共有 80+ 人参加，最终成功合并 28 个 PR。

## 参与项目

| 项目 | 领域 | 维护者 | 合并 PR 数 |
|------|------|--------|------------|
| Apache Answer | 问答平台 | @linkinstar | 7 |
| Dify | AI 应用平台 | @charli117 | 6 |
| Casdoor | 身份认证 | @hsluoyz | 5 |
| Ant Design | UI 组件库 | @afc163 | 6 |
| VitePress | 文档框架 | 社区 Maintainer | 4 |

## 活动流程

### 10:00 — 开场 & 维护者介绍
每位维护者用 5 分钟介绍项目架构和贡献指南

### 10:30 — Workshop：如何提交你的第一个 PR？
- Git 基础速成
- Fork → Clone → Branch → Commit → PR 全流程
- 写好 Commit Message 的艺术

### 11:00 — 现场认领 Issue
维护者现场发布 "good first issue"，参与者根据自己的兴趣和技术栈认领

### 11:30-17:00 — Coding Time
维护者巡回指导，答疑解惑

### 17:00 — 成果展示
统计 PR 提交数和合并数，为成功提交者颁发证书和纪念品

## 参与者感言
>「以前总觉得开源很遥远，今天才发现，只需要迈出第一步。」—— 首次贡献者

>「能帮助新人成为开源贡献者，是我作为维护者最开心的时刻。」—— 项目维护者

## 持续贡献
活动结束后，我们建立了开源贡献者社群，持续追踪成员的开源贡献情况。截至目前，已有 15 位参与者成为了活跃的开源贡献者。`,
    },
    {
      year: '2024', date: '2024.09.01', title: 'CS Boot Camp',
      desc: '面向零基础新生的 7 天入门训练营，覆盖 Web、算法、Git 基础。从 Hello World 到个人主页，7 天开启编程之旅。',
      tags: ['Bootcamp', 'Beginner'],
      content: `## 活动回顾

2024 年 CS Boot Camp 是协会为新生量身打造的编程入门训练营，无需任何编程基础。7 天内，120+ 名新生从零开始，完成了从「变量是什么」到「搭建个人主页」的蜕变。

## 课程安排

### Day 1 — 编程是什么？
- 计算机如何工作（30 分钟讲清楚）
- 你的第一个程序：Hello World
- 变量、数据类型、条件判断
- **作业**：写一个简单的计算器

### Day 2 — 循环 & 函数
- for / while 循环
- 函数的定义与调用
- Debug 的艺术
- **作业**：打印九九乘法表

### Day 3 — 数据结构入门
- 列表与字典
- 文件读写
- 实战：分析你的微信聊天记录
- **作业**：统计词频

### Day 4 — Git & GitHub
- 为什么需要版本控制？
- Git 基本操作
- 你的第一个 GitHub 仓库
- **作业**：上传 Day 1-3 的代码

### Day 5 — Web 基础
- HTML：网页的骨架
- CSS：让网页变好看
- 实战：做一个自我介绍页面
- **作业**：完善你的个人页面

### Day 6 — 算法初探
- 什么是算法？
- 排序算法可视化
- 递归思维训练
- **作业**：完成 3 道 LeetCode Easy

### Day 7 — Hack Day
- 自由组队（2-3 人）
- 用学到的知识做一个小项目
- 作品展示 & 闭营典礼

## 成果

| 指标 | 数值 |
|------|------|
| 报名人数 | 150+ |
| 全程参与 | 120+ |
| 完课率 | 80% |
| Hack Day 作品 | 40+ 个 |
| 最受欢迎作品 | 「寝室电费计算器」 |

## 导师团队

训练营由协会核心成员担任导师，导师学员比约 1:8，确保每位学员都能获得充分的指导。`,
    },
    {
      year: '2024', date: '2024.11.10', title: 'ICPC Regional',
      desc: '承办 ICPC 亚洲区域赛分站，协会 3 支队伍获银奖。来自全国 60+ 所高校的 200+ 支队伍同场竞技。',
      tags: ['ICPC', 'Silver'],
      content: `## 活动回顾

2024 年 11 月，协会成功承办了 ICPC（国际大学生程序设计竞赛）亚洲区域赛分站。来自全国 60+ 所高校的 200+ 支队伍齐聚校园，展开了 5 小时的激烈角逐。

## 赛事数据

| 指标 | 数值 |
|------|------|
| 参赛高校 | 64 所 |
| 参赛队伍 | 210 支 |
| 总参赛人数 | 630+ 人 |
| 题目数量 | 13 题 |
| 金奖队伍 | 12 支 |
| 银奖队伍 | 21 支 |
| 铜奖队伍 | 32 支 |

## 协会成绩

协会派出 5 支队伍参赛，其中 3 支队伍获得银奖：

| 队名 | 成员 | 排名 | 奖项 |
|------|------|------|------|
| FZTBU_Omega | 张三, 李四, 王五 | 15 | 🥈 银奖 |
| FZTBU_Alpha | 赵六, 钱七, 孙八 | 28 | 🥈 银奖 |
| FZTBU_Beta | 周九, 吴十, 郑十一 | 33 | 🥈 银奖 |
| FZTBU_Gamma | — | 67 | 铜奖 |
| FZTBU_Delta | — | 89 | 荣誉提名 |

## 赛事组织

协会作为承办方，负责了以下工作：
- 竞赛环境搭建（200+ 台机器的评测环境）
- 志愿者调度（80+ 名志愿者）
- 餐饮与住宿协调
- 开幕式与闭幕式主持
- 气球配送系统（经典 ICPC 传统）

## 志愿者感言
>「作为 ICPC 的志愿者，从选手变成了组织者，体验完全不同。看到 200 多个气球升起的那一刻，感觉一切努力都值了。」—— 志愿者负责人

## 特别鸣谢
- 计算机学院提供场地与设备支持
- 华为赞助赛事奖金与纪念品
- 80+ 名志愿者的无私奉献`,
    },
  ];

  plans.forEach((p) => {
    insert.run(
      crypto.randomUUID(), p.month, p.date, p.title, p.desc, p.status,
      null, JSON.stringify(p.topics), null, p.content,
    );
  });
  archives.forEach((a) => {
    insert.run(
      crypto.randomUUID(), null, a.date, a.title, a.desc, 'ended',
      a.year, null, JSON.stringify(a.tags), a.content,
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

  // 版本化迁移（在 initSchema 之后执行，不破坏现有逻辑）
  const { runMigrations } = require('./migrations') as typeof import('./migrations');
  runMigrations(db);

  dbInstance = db;
  return db;
}
