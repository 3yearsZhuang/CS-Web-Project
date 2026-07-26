/**
 * @file GitHub OAuth 登录服务
 *
 * 基于 Node.js 内置 crypto 与 https 模块实现 GitHub OAuth 2.0 登录流程，
 * 不依赖任何第三方 OAuth 库。
 *
 * 流程概览：
 *   1. 生成防 CSRF 的 state 参数，存入内存 Map，10 分钟有效
 *   2. 构造 GitHub 授权 URL，引导用户跳转授权
 *   3. GitHub 回调后校验 state，用 code 换取 access_token
 *   4. 用 access_token 获取用户信息与邮箱
 *   5. 根据 github_id 或邮箱查找/创建本地用户，完成绑定
 *
 * 环境变量：
 *   - GITHUB_CLIENT_ID：GitHub OAuth App 的 Client ID
 *   - GITHUB_CLIENT_SECRET：GitHub OAuth App 的 Client Secret
 *   - GITHUB_CALLBACK_URL：回调地址，默认 http://localhost:5100/api/auth/oauth/github/callback
 *
 * 安全要点：
 *   - state 参数防 CSRF，一次性使用，10 分钟过期
 *   - 所有 HTTP 请求使用 Node.js 内置 https 模块
 *   - 新用户随机生成 16 字节 hex 密码，用户可后续自行修改
 */

import crypto from 'node:crypto';
import https from 'node:https';
import { getDb } from '../db';
import { hashPassword, toSafeUser, type UserRow } from './identity';

/** state 有效期（毫秒）— 10 分钟 */
const STATE_TTL_MS = 10 * 60 * 1000;

/** 默认回调地址 */
const DEFAULT_CALLBACK_URL = 'http://localhost:5100/api/auth/oauth/github/callback';

/** 内存存储 state — Map<state, expiresAt> */
const stateStore = new Map<string, number>();

/**
 * 定期清理过期的 state，防止内存泄漏。
 *
 * 每 5 分钟扫描一次，删除所有已过期的 state。
 */
setInterval(() => {
  const now = Date.now();
  for (const [state, expiresAt] of stateStore) {
    if (expiresAt < now) {
      stateStore.delete(state);
    }
  }
}, 5 * 60 * 1000).unref();

/**
 * 生成 OAuth state 参数，用于防止 CSRF 攻击。
 *
 * 使用 32 字节随机 hex 字符串，确保足够熵值。
 * state 存入内存 Map，10 分钟后自动过期。
 *
 * @returns 包含 state 字符串和过期时间戳的对象
 */
export function generateOAuthState(): { state: string; expiresAt: number } {
  const state = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + STATE_TTL_MS;
  stateStore.set(state, expiresAt);
  return { state, expiresAt };
}

/**
 * 构造 GitHub 授权 URL。
 *
 * 包含 client_id、redirect_uri、scope（user:email）和 state 参数。
 * 若 GITHUB_CLIENT_ID 环境变量未配置，则返回 null。
 *
 * @returns GitHub 授权 URL，或 null（环境变量未配置时）
 */
export function getGitHubAuthUrl(): string | null {
  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId) return null;

  const callbackUrl = process.env.GITHUB_CALLBACK_URL || DEFAULT_CALLBACK_URL;
  const { state } = generateOAuthState();

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl,
    scope: 'user:email',
    state,
  });

  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

/**
 * 发送 HTTPS POST 请求，返回 JSON 响应。
 *
 * 使用 Node.js 内置 https 模块，不依赖第三方 HTTP 库。
 *
 * @param hostname 请求主机名
 * @param path 请求路径
 * @param data 请求体数据（对象）
 * @param headers 请求头
 * @returns 解析后的 JSON 对象
 */
function httpsPost<T = unknown>(
  hostname: string,
  path: string,
  data: Record<string, string>,
  headers: Record<string, string> = {},
): Promise<T> {
  return new Promise((resolve, reject) => {
    const postData = new URLSearchParams(data).toString();

    const options: https.RequestOptions = {
      hostname,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData),
        Accept: 'application/json',
        ...headers,
      },
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          resolve(JSON.parse(body) as T);
        } catch (err) {
          reject(err);
        }
      });
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

/**
 * 发送 HTTPS GET 请求，返回 JSON 响应。
 *
 * 使用 Node.js 内置 https 模块，不依赖第三方 HTTP 库。
 *
 * @param hostname 请求主机名
 * @param path 请求路径
 * @param headers 请求头
 * @returns 解析后的 JSON 对象
 */
function httpsGet<T = unknown>(
  hostname: string,
  path: string,
  headers: Record<string, string> = {},
): Promise<T> {
  return new Promise((resolve, reject) => {
    const options: https.RequestOptions = {
      hostname,
      path,
      method: 'GET',
      headers: {
        Accept: 'application/json',
        ...headers,
      },
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          resolve(JSON.parse(body) as T);
        } catch (err) {
          reject(err);
        }
      });
    });

    req.on('error', reject);
    req.end();
  });
}

/** GitHub 用户信息响应 */
interface GitHubUser {
  id: number;
  login: string;
  email: string | null;
  name: string | null;
  avatar_url: string;
  html_url: string;
}

/** GitHub 邮箱信息响应 */
interface GitHubEmail {
  email: string;
  primary: boolean;
  verified: boolean;
  visibility: string | null;
}

/**
 * 校验 state 参数是否有效。
 *
 * 校验规则：
 *   1. state 必须存在于内存存储中
 *   2. state 未过期
 *
 * 校验通过后，state 会被立即删除（一次性使用）。
 *
 * @param state 待校验的 state 参数
 * @throws STATE_INVALID state 不存在或已被使用
 * @throws STATE_EXPIRED state 已过期
 */
function verifyState(state: string): void {
  const expiresAt = stateStore.get(state);
  if (!expiresAt) {
    const err = new Error('STATE_INVALID');
    err.name = 'STATE_INVALID';
    throw err;
  }

  stateStore.delete(state);

  if (expiresAt < Date.now()) {
    const err = new Error('STATE_EXPIRED');
    err.name = 'STATE_EXPIRED';
    throw err;
  }
}

/**
 * 用 code 向 GitHub 换取 access_token。
 *
 * @param code GitHub 回调返回的授权码
 * @returns access_token 字符串
 * @throws OAUTH_ERROR 换取失败或响应中无 access_token
 */
async function exchangeCodeForToken(code: string): Promise<string> {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const callbackUrl = process.env.GITHUB_CALLBACK_URL || DEFAULT_CALLBACK_URL;

  if (!clientId || !clientSecret) {
    const err = new Error('OAUTH_ERROR');
    err.name = 'OAUTH_ERROR';
    throw err;
  }

  const response = await httpsPost<{ access_token?: string; error?: string }>(
    'github.com',
    '/login/oauth/access_token',
    {
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: callbackUrl,
    },
  );

  if (!response.access_token || response.error) {
    const err = new Error('OAUTH_ERROR');
    err.name = 'OAUTH_ERROR';
    throw err;
  }

  return response.access_token;
}

/**
 * 用 access_token 获取 GitHub 用户信息。
 *
 * 调用 GitHub API 的 /user 端点，获取用户基本资料。
 *
 * @param accessToken GitHub 访问令牌
 * @returns GitHub 用户信息对象
 * @throws OAUTH_ERROR 获取失败
 */
async function fetchGitHubUser(accessToken: string): Promise<GitHubUser> {
  try {
    const user = await httpsGet<GitHubUser>(
      'api.github.com',
      '/user',
      {
        Authorization: `token ${accessToken}`,
        'User-Agent': 'fztbucs-oauth',
      },
    );
    return user;
  } catch {
    const err = new Error('OAUTH_ERROR');
    err.name = 'OAUTH_ERROR';
    throw err;
  }
}

/**
 * 用 access_token 获取用户邮箱列表，找到主邮箱且已验证的邮箱。
 *
 * 调用 GitHub API 的 /user/emails 端点。
 * 优先选择 primary 且 verified 的邮箱。
 *
 * @param accessToken GitHub 访问令牌
 * @returns 邮箱地址字符串
 * @throws OAUTH_ERROR 获取失败或无有效邮箱
 */
async function fetchPrimaryEmail(accessToken: string): Promise<string> {
  try {
    const emails = await httpsGet<GitHubEmail[]>(
      'api.github.com',
      '/user/emails',
      {
        Authorization: `token ${accessToken}`,
        'User-Agent': 'fztbucs-oauth',
      },
    );

    const primaryVerified = emails.find((e) => e.primary && e.verified);
    if (primaryVerified) return primaryVerified.email;

    const anyVerified = emails.find((e) => e.verified);
    if (anyVerified) return anyVerified.email;

    const err = new Error('OAUTH_ERROR');
    err.name = 'OAUTH_ERROR';
    throw err;
  } catch {
    const err = new Error('OAUTH_ERROR');
    err.name = 'OAUTH_ERROR';
    throw err;
  }
}

/**
 * 验证 GitHub OAuth 回调并完成用户登录/注册。
 *
 * 完整流程：
 *   1. 校验 state 是否有效（防 CSRF）
 *   2. 用 code 向 GitHub 换取 access_token
 *   3. 用 access_token 获取 GitHub 用户信息
 *   4. 用 access_token 获取用户邮箱列表
 *   5. 查数据库：
 *      - 若 github_id 已绑定：直接登录该用户
 *      - 若 github_id 未绑定：按邮箱查找用户
 *        - 邮箱已注册：绑定 github_id 到该用户
 *        - 邮箱未注册：创建新用户（随机 16 字符 hex 密码），设置 github_id
 *   6. 返回 userId、isNewUser、email
 *
 * @param code GitHub 回调返回的授权码
 * @param state GitHub 回调返回的 state 参数
 * @returns 包含 userId、isNewUser、email 的对象
 * @throws STATE_INVALID state 无效
 * @throws STATE_EXPIRED state 已过期
 * @throws OAUTH_ERROR OAuth 流程错误
 */
export async function verifyGitHubCallback(
  code: string,
  state: string,
): Promise<{ userId: string; isNewUser: boolean; autoBound: boolean; email: string }> {
  verifyState(state);

  const accessToken = await exchangeCodeForToken(code);
  const githubUser = await fetchGitHubUser(accessToken);
  const email = await fetchPrimaryEmail(accessToken);

  const db = getDb();
  const githubId = String(githubUser.id);

  // 1. GitHub ID 已绑定 → 直接登录
  const existingByGithubId = db
    .prepare('SELECT * FROM users WHERE github_id = ?')
    .get(githubId) as UserRow | undefined;

  if (existingByGithubId) {
    return {
      userId: existingByGithubId.id,
      isNewUser: false,
      autoBound: false,
      email: existingByGithubId.email,
    };
  }

  // 2. 邮箱匹配已有账号 → 自动绑定 GitHub ID 到该账号
  const existingByEmail = db
    .prepare('SELECT * FROM users WHERE email = ?')
    .get(email.toLowerCase()) as UserRow | undefined;

  if (existingByEmail) {
    db.prepare('UPDATE users SET github_id = ?, avatar_url = COALESCE(avatar_url, ?), github_url = ?, updated_at = datetime(\'now\') WHERE id = ?').run(
      githubId,
      githubUser.avatar_url,
      githubUser.html_url,
      existingByEmail.id,
    );
    return {
      userId: existingByEmail.id,
      isNewUser: false,
      autoBound: true,
      email: existingByEmail.email,
    };
  }

  // 3. 全新用户 → 创建账号
  const randomPassword = crypto.randomBytes(16).toString('hex');
  const id = crypto.randomUUID();
  const passwordHash = hashPassword(randomPassword);

  db.prepare(
    'INSERT INTO users (id, email, password_hash, github_id, display_name, avatar_url, github_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(
    id,
    email.toLowerCase(),
    passwordHash,
    githubId,
    githubUser.name || githubUser.login,
    githubUser.avatar_url,
    githubUser.html_url,
  );

  const newUser = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow;
  toSafeUser(newUser);

  return {
    userId: id,
    isNewUser: true,
    autoBound: false,
    email,
  };
}

/**
 * 解除用户的 GitHub 绑定。
 *
 * 将用户的 github_id 字段设置为 null。
 * 若用户不存在，则抛出 NOT_FOUND 错误。
 *
 * @param userId 用户 ID
 * @throws NOT_FOUND 用户不存在
 */
export function unlinkGitHub(userId: string): void {
  const db = getDb();

  const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(userId) as
    | { id: string }
    | undefined;

  if (!existing) {
    const err = new Error('NOT_FOUND');
    err.name = 'NOT_FOUND';
    throw err;
  }

  db.prepare('UPDATE users SET github_id = NULL, updated_at = datetime(\'now\') WHERE id = ?').run(
    userId,
  );
}
