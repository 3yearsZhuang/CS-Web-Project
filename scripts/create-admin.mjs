#!/usr/bin/env node
/**
 * @file scripts/create-admin.mjs — 创建或升级管理员账号
 *
 * 用途：
 *   引导首位管理员账号（bootstrapping），或将现有用户升级为管理员。
 *
 * 安全设计（identity-and-secrets specialist）：
 *   - 永远不通过 HTTP 创建管理员，仅通过此 CLI 脚本
 *   - 凭据来源优先级：
 *       1. 命令行参数 --email / --password
 *       2. 环境变量 ADMIN_BOOTSTRAP_EMAIL / ADMIN_BOOTSTRAP_PASSWORD
 *       3. 交互式提示（readline）
 *   - 密码不在命令行回显，不写入日志
 *   - 邮箱归一化为小写
 *   - 已存在的用户：升级 role='admin'，可选重置密码
 *   - 不存在的用户：创建新用户并设置 role='admin'
 *   - 完成后立即退出，不持有任何长期凭证
 *
 * 用法：
 *   pnpm tsx scripts/create-admin.mjs                                # 交互式
 *   pnpm tsx scripts/create-admin.mjs --email a@b.com --password xxx # 参数式
 *   ADMIN_BOOTSTRAP_EMAIL=a@b.com ADMIN_BOOTSTRAP_PASSWORD=xxx pnpm tsx scripts/create-admin.mjs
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
  const args = { email: null, password: null, resetPassword: false };
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--email' || arg === '-e') {
      args.email = argv[++i];
    } else if (arg === '--password' || arg === '-p') {
      args.password = argv[++i];
    } else if (arg === '--reset-password') {
      args.resetPassword = true;
    } else if (arg === '--help' || arg === '-h') {
      console.log(`用法: pnpm tsx scripts/create-admin.mjs [选项]

选项:
  --email, -e <email>        管理员邮箱
  --password, -p <password>  管理员密码（不建议在命令行明文传入）
  --reset-password           对已存在的用户强制重置密码
  --help, -h                 显示帮助

环境变量:
  ADMIN_BOOTSTRAP_EMAIL      管理员邮箱
  ADMIN_BOOTSTRAP_PASSWORD   管理员密码

安全提示:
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
      email = await rl.question('管理员邮箱: ');
    }
    email = email.trim().toLowerCase();

    if (!email) {
      console.error('错误：邮箱不能为空');
      process.exit(1);
    }

    // 简单邮箱格式校验
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      console.error('错误：邮箱格式不正确');
      process.exit(1);
    }

    const password = await rl.question('管理员密码（至少 6 位）: ', { hideEchoBack: true });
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
 * 动态加载 better-sqlite3 与项目模块
 *
 * 使用动态 import 加载编译后的 dist 或 tsx 运行时的 src。
 * 为简化脚本，我们直接 require better-sqlite3 并手动执行 SQL。
 */
async function loadDb() {
  // 优先尝试 dist 构建产物，其次 src 源码（tsx 运行时）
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
  let email = args.email || process.env.ADMIN_BOOTSTRAP_EMAIL || null;
  let password = args.password || process.env.ADMIN_BOOTSTRAP_PASSWORD || null;

  // 先确保 email 可用：命令行 > 环境变量 > 交互式
  // password 仅在需要时（新建用户 / --reset-password）才必需
  if (!email) {
    if (process.stdin.isTTY) {
      const creds = await promptCredentials(null);
      email = creds.email;
      // 交互式会同时拿到 password，留作后续判断
      if (!password) password = creds.password;
    } else {
      console.error(
        '错误：非交互式环境且未提供邮箱。请使用 --email 或环境变量 ADMIN_BOOTSTRAP_EMAIL',
      );
      process.exit(1);
    }
  }
  email = email.trim().toLowerCase();

  console.log(`\n[CreateAdmin] 正在操作数据库...`);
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

    // 增量列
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

    // 查询是否已存在
    const existing = db.prepare('SELECT id, email, role FROM users WHERE email = ?').get(email);

    // 判断是否需要密码：新建用户必须；已存在用户仅在 --reset-password 或显式提供密码时重置
    const needPassword = !existing || args.resetPassword || !!password;

    if (needPassword && !password) {
      // 需要密码但未提供 — 交互式询问（仅密码）
      if (process.stdin.isTTY) {
        const rl = readline.createInstance({ input, output });
        try {
          const prompted = await rl.question('管理员密码（至少 6 位）: ', { hideEchoBack: true });
          if (!prompted || prompted.length < 6) {
            console.error('错误：密码至少 6 位');
            process.exit(1);
          }
          if (prompted.length > 1024) {
            console.error('错误：密码过长（上限 1024 字符，防止 scryptDoS）');
            process.exit(1);
          }
          password = prompted;
        } finally {
          rl.close();
        }
      } else if (!existing) {
        console.error(
          '错误：新建用户必须提供密码。请使用 --password 或环境变量 ADMIN_BOOTSTRAP_PASSWORD',
        );
        process.exit(1);
      } else {
        // 非交互式 + 已存在用户 + 无密码 + 未指定 --reset-password：仅升级 role
        // 此路径不重置密码
      }
    }

    if (existing) {
      // 已存在用户
      if (existing.role === 'admin') {
        console.log(`[CreateAdmin] 用户 ${email} 已经是管理员`);
        if (args.resetPassword && password) {
          const passwordHash = hashPassword(password);
          db.prepare(
            "UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?",
          ).run(passwordHash, existing.id);
          console.log(`[CreateAdmin] 已重置密码`);
        }
      } else {
        // 非 admin — 升级 role
        if (password && (args.resetPassword || !!args.password || !!process.env.ADMIN_BOOTSTRAP_PASSWORD)) {
          // 显式提供了密码或 --reset-password：升级 + 重置密码
          const passwordHash = hashPassword(password);
          db.prepare(
            "UPDATE users SET role = 'admin', is_active = 1, password_hash = ?, updated_at = datetime('now') WHERE id = ?",
          ).run(passwordHash, existing.id);
          console.log(`[CreateAdmin] 已将用户 ${email} 升级为管理员并重置密码`);
        } else {
          // 未提供密码：仅升级 role，保留原密码
          db.prepare(
            "UPDATE users SET role = 'admin', is_active = 1, updated_at = datetime('now') WHERE id = ?",
          ).run(existing.id);
          console.log(`[CreateAdmin] 已将用户 ${email} 升级为管理员（保留原密码）`);
        }
      }
    } else {
      // 不存在 — 创建新管理员（必须密码）
      if (!password) {
        console.error('错误：新建用户必须提供密码');
        process.exit(1);
      }
      const id = crypto.randomUUID();
      const passwordHash = hashPassword(password);
      db.prepare(
        'INSERT INTO users (id, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, 1)',
      ).run(id, email, passwordHash, 'admin');
      console.log(`[CreateAdmin] 已创建新管理员账号 ${email}（id: ${id}）`);
    }

    // 统计当前管理员数量
    const adminCount = db
      .prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'admin' AND is_active = 1")
      .get().cnt;
    console.log(`[CreateAdmin] 当前启用管理员数量: ${adminCount}`);

    console.log(`\n[CreateAdmin] 完成。请使用 ${email} 登录管理后台 /admin`);
  } finally {
    db.close();
  }
}

main().catch((err) => {
  console.error('[CreateAdmin] 失败:', err);
  process.exit(1);
});
