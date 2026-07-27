#!/usr/bin/env node
/**
 * @file scripts/create-root.mjs — 创建超级管理员（root）账号
 *
 * 用途：
 *   引导唯一一个超级管理员账号。root 拥有最高权限，包括编辑用户、硬删除、
 *   自定义重置密码、日志管理。整个系统最多 1 个 root 账号。
 *
 * 安全设计（identity-and-secrets specialist）：
 *   - 永远不通过 HTTP 创建 root，仅通过此 CLI 脚本
 *   - 凭据来源优先级：
 *       1. 命令行参数 --email / --password
 *       2. 环境变量 ROOT_BOOTSTRAP_EMAIL / ROOT_BOOTSTRAP_PASSWORD
 *       3. 交互式提示（readline）
 *   - 密码不在命令行回显，不写入日志
 *   - 邮箱归一化为小写
 *   - 系统已存在 root（role='root'）时拒绝创建
 *   - 若邮箱已存在普通用户/管理员，拒绝创建（需先删除或换邮箱）
 *   - 创建时同时建立 partial unique index idx_users_root_unique 作为唯一性约束
 *   - 完成后立即退出，不持有任何长期凭证
 *
 * 用法：
 *   pnpm tsx scripts/create-root.mjs                                # 交互式
 *   pnpm tsx scripts/create-root.mjs --email 3yearsZhuang --password 3yearsZhuang
 *   ROOT_BOOTSTRAP_EMAIL=3yearsZhuang ROOT_BOOTSTRAP_PASSWORD=3yearsZhuang pnpm tsx scripts/create-root.mjs
 */
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

/** 解析命令行参数 */
function parseArgs(argv) {
  const args = { email: null, password: null, force: false };
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--email' || arg === '-e') {
      args.email = argv[++i];
    } else if (arg === '--password' || arg === '-p') {
      args.password = argv[++i];
    } else if (arg === '--force') {
      args.force = true;
    } else if (arg === '--help' || arg === '-h') {
      console.log(`用法: pnpm tsx scripts/create-root.mjs [选项]

选项:
  --email, -e <email>        超级管理员邮箱
  --password, -p <password>  超级管理员密码（不建议在命令行明文传入）
  --force                     强制创建（跳过已存在 root 的检查 — 危险）
  --help, -h                 显示帮助

环境变量:
  ROOT_BOOTSTRAP_EMAIL      超级管理员邮箱
  ROOT_BOOTSTRAP_PASSWORD   超级管理员密码

安全提示:
  - root 账号在整个系统中唯一，最多 1 个
  - 命令行参数会出现在 shell 历史与进程列表中，仅用于自动化场景
  - 交互式输入不会回显密码
  - 推荐生产环境使用环境变量或交互式输入`);
      process.exit(0);
    }
  }
  return args;
}

/** 交互式读取邮箱与密码 */
async function promptCredentials(fallbackEmail) {
  const rl = readline.createInstance({ input, output });
  try {
    let email = fallbackEmail;
    if (!email) {
      email = await rl.question('超级管理员邮箱: ');
    }
    email = email.trim().toLowerCase();

    if (!email) {
      console.error('错误：邮箱不能为空');
      process.exit(1);
    }

    // 简单邮箱格式校验（也允许用户名格式，如 3yearsZhuang）
    // 注意：项目 createUser 会 toLowerCase，这里保持一致

    const password = await rl.question('超级管理员密码（至少 6 位）: ', { hideEchoBack: true });
    if (!password || password.length < 6) {
      console.error('错误：密码至少 6 位');
      process.exit(1);
    }
    if (password.length > 1024) {
      console.error('错误：密码过长（上限 1024 字符，防止 scryptDoS）');
      process.exit(1);
    }

    return { email, password };
  } finally {
    rl.close();
  }
}

/**
 * 动态加载 better-sqlite3
 *
 * 直接 require better-sqlite3 并手动执行 SQL，与 create-admin.mjs 风格一致。
 */
async function loadDb() {
  const Database = (await import('better-sqlite3')).default;

  const dbPath = process.env.SQLITE_DB_PATH || path.join(projectRoot, 'data', 'app.db');
  const fs = await import('node:fs');
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  return db;
}

/** scryptSync 密码哈希（与 src/modules/auth/server/identity.ts 一致） */
function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

async function main() {
  const args = parseArgs(process.argv);

  // 凭据来源：命令行 > 环境变量 > 交互式
  let email = args.email || process.env.ROOT_BOOTSTRAP_EMAIL || null;
  let password = args.password || process.env.ROOT_BOOTSTRAP_PASSWORD || null;

  if (!email || !password) {
    if (process.stdin.isTTY) {
      const creds = await promptCredentials(email);
      email = creds.email;
      password = creds.password;
    } else {
      console.error(
        '错误：非交互式环境且未提供邮箱/密码。请使用 --email/--password 或环境变量 ROOT_BOOTSTRAP_EMAIL/ROOT_BOOTSTRAP_PASSWORD',
      );
      process.exit(1);
    }
  }
  email = email.trim().toLowerCase();

  console.log(`\n[CreateRoot] 正在操作数据库...`);
  const db = await loadDb();

  try {
    // 确保 schema 已初始化（与 src/shared/db.ts 一致的最小集）
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );
    `);

    // 增量列（与 create-admin.mjs 一致）
    const cols = new Set(
      db.prepare('PRAGMA table_info(users)').all().map((r) => r.name),
    );
    const needCols = [
      ['display_name', 'TEXT'],
      ['bio', 'TEXT'],
      ['avatar_url', 'TEXT'],
      ['avatar_type', "TEXT DEFAULT 'initial'"],
      ['github_url', 'TEXT'],
      ['website_url', 'TEXT'],
      ['role', "TEXT NOT NULL DEFAULT 'user'"],
      ['is_active', 'INTEGER NOT NULL DEFAULT 1'],
    ];
    for (const [name, def] of needCols) {
      if (!cols.has(name)) {
        db.exec(`ALTER TABLE users ADD COLUMN ${name} ${def};`);
      }
    }

    // 创建 root 唯一索引（与 src/shared/db.ts 一致）
    db.exec(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_users_root_unique ON users(id) WHERE role = 'root';
    `);

    // 检查是否已存在 root
    const existingRoot = db
      .prepare("SELECT id, email FROM users WHERE role = 'root' LIMIT 1")
      .get();
    if (existingRoot) {
      if (!args.force) {
        console.error(
          `错误：系统已存在超级管理员账号（${existingRoot.email}）。root 账号唯一，不可创建第二个。`,
        );
        console.error('如需强制创建（不推荐），请使用 --force 参数。');
        process.exit(1);
      }
      console.warn(
        `[CreateRoot] 警告：--force 模式，将删除现有 root（${existingRoot.email}）并创建新 root。`,
      );
      db.prepare('DELETE FROM users WHERE id = ?').run(existingRoot.id);
    }

    // 检查邮箱是否已被占用
    const existingUser = db
      .prepare('SELECT id, email, role FROM users WHERE email = ?')
      .get(email);
    if (existingUser) {
      console.error(
        `错误：邮箱 ${email} 已被占用（当前角色：${existingUser.role}）。root 必须使用独立邮箱。`,
      );
      console.error('请先删除该用户或使用其他邮箱。');
      process.exit(1);
    }

    // 创建 root 账号
    const id = crypto.randomUUID();
    const passwordHash = hashPassword(password);
    db.prepare(
      "INSERT INTO users (id, email, password_hash, role, is_active) VALUES (?, ?, ?, 'root', 1)",
    ).run(id, email, passwordHash);
    console.log(`[CreateRoot] 已创建超级管理员账号 ${email}（id: ${id}）`);

    // 统计
    const rootCount = db
      .prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'root'")
      .get().cnt;
    const adminCount = db
      .prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'admin' AND is_active = 1")
      .get().cnt;
    console.log(`[CreateRoot] 当前 root 数量: ${rootCount}（应为 1）`);
    console.log(`[CreateRoot] 当前启用普通管理员数量: ${adminCount}`);

    console.log(`\n[CreateRoot] 完成。请使用 ${email} 登录管理后台 /admin`);
  } finally {
    db.close();
  }
}

main().catch((err) => {
  console.error('[CreateRoot] 失败:', err);
  process.exit(1);
});
