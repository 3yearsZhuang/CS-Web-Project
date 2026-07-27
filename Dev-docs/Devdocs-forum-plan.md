# 论坛功能规划与实现

> 本文档描述论坛模块的架构设计、数据模型、API 契约与实现状态。
>
> 状态：已实现（全部 67 个源码文件）
>
> 最后更新：2026-07-26

---

## 一、决策摘要

| 决策项 | 选择 |
|--------|------|
| 内容形态 | 多版块论坛（版块 → 主题 → 回复） |
| 访问权限 | 公开浏览 + 登录发帖 |
| 内容审核 | 事后审核（发帖即发布，管理员可隐藏/删除） |
| 回复层级 | 两层（主回复 + 楼中楼） |
| 内容格式 | Markdown |
| 互动能力 | 点赞 + 收藏 + 浏览数 + @提及 |
| 首期范围 | 完整功能，一次到位 |

---

## 二、页面与路由

| 路由 | 说明 |
|------|------|
| `/forum` | 论坛首页 — 搜索 + 版块导航 + 最近主题流 |
| `/forum/[category]` | 版块详情 — 主题列表 + 排序筛选 + 版规 |
| `/forum/[category]/[topicId]` | 主题详情 — 正文 + 回复列表 + 回复编辑器 |
| `/forum/new` | 发新帖 — 版块选择 + 标题 + Markdown 编辑器 |

论坛首页集成了搜索功能（原 `/forum/search` 已移除，功能合并到 `[ 01 ]` Latest 区域），版块导航使用紧凑行内列表。

---

## 三、数据模型

### 3.1 表结构

新增 8 张表，位于 `src/shared/db.ts` 的 `initSchema()` 中，使用 `CREATE TABLE IF NOT EXISTS` 幂等初始化。

| 表名 | 说明 | 关键特性 |
|------|------|---------|
| `forum_categories` | 版块 | slug 唯一，sort_order 排序，topic_count/post_count 反范式计数 |
| `forum_topics` | 主题 | status 状态机，is_pinned/is_featured，反范式计数，last_reply_at 排序 |
| `forum_replies` | 回复 | parent_reply_id 自引用实现两层结构，反范式计数 |
| `forum_likes` | 点赞 | target_type + target_id 通用设计，UNIQUE(user_id, target_type, target_id) |
| `forum_favorites` | 收藏 | UNIQUE(user_id, topic_id) |
| `forum_topic_views` | 浏览记录 | 登录用户按 user_id 去重，匿名按 IP HMAC 去重，24h 窗口 |
| `forum_mentions` | @提及 | source_type + source_id 通用设计，is_notified 标记 |
| `forum_images` | 图片文件 | 上传文件名 + MIME 类型 + 大小记录 |

### 3.2 种子数据

4 个默认版块在首次启动时自动创建：通用讨论、技术分享、开源项目、学习笔记。

### 3.3 状态机

```
[published] --admin_hide--> [hidden] --admin_restore--> [published]
[published] --author_delete--> [deleted] (终态)
[published] --admin_delete--> [deleted] (终态)
[hidden]    --admin_delete--> [deleted]
```

---

## 四、API 契约概要

### 4.1 公开 API（`/api/forum/`）

| 方法 | 路径 | 鉴权 | 说明 |
|------|------|------|------|
| GET | `/api/forum/categories` | 公开 | 版块列表 |
| GET | `/api/forum/topics` | 公开 | 主题列表（支持 category/search/page/sort） |
| GET | `/api/forum/topics/[id]` | 公开 | 主题详情（含点赞/收藏状态） |
| POST | `/api/forum/topics` | 登录 | 创建主题，速率限制 5/min/IP |
| PUT | `/api/forum/topics/[id]` | 作者/管理员 | 编辑主题 |
| DELETE | `/api/forum/topics/[id]` | 作者/管理员 | 软删除 |
| GET | `/api/forum/topics/[id]/replies` | 公开 | 回复列表（主回复分页） |
| POST | `/api/forum/topics/[id]/replies` | 登录 | 创建回复（含楼中楼） |
| GET | `/api/forum/replies/[id]/nested` | 公开 | 楼中楼列表 |
| PUT | `/api/forum/replies/[id]` | 作者/管理员 | 编辑回复 |
| DELETE | `/api/forum/replies/[id]` | 作者/管理员 | 软删除 |
| POST | `/api/forum/like` | 登录 | 切换点赞 |
| POST | `/api/forum/favorite` | 登录 | 切换收藏 |
| GET | `/api/forum/favorites` | 登录 | 收藏列表 |
| POST | `/api/forum/upload` | 登录 | 图片上传（5MB/JPEG/PNG/WebP/GIF） |
| GET | `/api/forum/images/[filename]` | 公开 | 图片静态服务 |
| GET | `/api/forum/users/[id]/topics` | 公开 | 用户发布的主题 |
| GET | `/api/forum/users/[id]/replies` | 公开 | 用户发布的回复 |

### 4.2 管理员 API（`/api/admin/forum/`）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET/POST | `/api/admin/forum/categories` | 版块列表 / 创建版块 |
| PUT/DELETE | `/api/admin/forum/categories/[id]` | 编辑 / 删除版块 |
| GET | `/api/admin/forum/topics` | 主题列表（含 hidden） |
| DELETE | `/api/admin/forum/topics/[id]` | 硬删除主题 |
| POST | `/api/admin/forum/topics/[id]/hide` | 隐藏主题 |
| POST | `/api/admin/forum/topics/[id]/restore` | 恢复主题 |
| POST | `/api/admin/forum/topics/[id]/pin` | 置顶/取消置顶 |
| POST | `/api/admin/forum/topics/[id]/feature` | 加精/取消加精 |
| DELETE | `/api/admin/forum/replies/[id]` | 硬删除回复 |
| POST | `/api/admin/forum/replies/[id]/hide` | 隐藏回复 |
| POST | `/api/admin/forum/replies/[id]/restore` | 恢复回复 |

所有管理员操作记录审计日志到 `admin_actions` 表。

---

## 五、实现文件清单

### 前端页面（4 个）

| 文件 | 说明 |
|------|------|
| `src/app/forum/page.tsx` | 论坛首页 |
| `src/app/forum/[category]/page.tsx` | 版块详情页 |
| `src/app/forum/[category]/[topicId]/page.tsx` | 主题详情页 |
| `src/app/forum/new/page.tsx` | 发新帖页 |

### 前端组件（9 个）

| 文件 | 说明 |
|------|------|
| `src/components/forum/category-card.tsx` | 版块卡片 |
| `src/components/forum/topic-item.tsx` | 主题列表项 |
| `src/components/forum/reply-item.tsx` | 回复项（含楼中楼折叠） |
| `src/components/forum/markdown-editor-base.tsx` | Markdown 编辑器基础版 |
| `src/components/forum/markdown-editor.tsx` | Markdown 编辑器完整版（工具栏 + 图片上传） |
| `src/components/forum/markdown-renderer.tsx` | Markdown 渲染器（react-markdown + sanitize + 代码高亮） |
| `src/components/forum/forum-actions.tsx` | 操作栏（点赞/收藏/编辑/删除） |
| `src/components/forum/profile-forum-tab.tsx` | 个人主页论坛 Tab |
| `src/components/forum/admin-forum-panel.tsx` | 管理员论坛面板 |

### 服务端模块（10 个）

| 文件 | 职责 |
|------|------|
| `src/modules/forum/server/shared.ts` | 类型定义 · 常量 · IP HMAC · 批量加载 |
| `src/modules/forum/server/categories.ts` | 版块 CRUD |
| `src/modules/forum/server/topics.ts` | 主题 CRUD · 浏览计数去重 |
| `src/modules/forum/server/replies.ts` | 回复 CRUD · 楼中楼 |
| `src/modules/forum/server/reactions.ts` | 点赞 · 收藏 |
| `src/modules/forum/server/moderation.ts` | 管理员审核 |
| `src/modules/forum/server/mentions.ts` | @ 提及扫描与通知 |
| `src/modules/forum/server/user-data.ts` | 用户主页论坛数据 |
| `src/modules/forum/server/uploads.ts` | 论坛图片上传/读取 |
| `src/modules/forum/server/index.ts` | Barrel re-export |

### 安全控制

| 控制项 | 实现 |
|--------|------|
| Origin 白名单 | `assertAllowedOrigin`（所有 POST/PUT/DELETE） |
| Content-Type 校验 | `parseJsonBody`（JSON 端点）/ 手动校验（multipart） |
| 速率限制 | 发帖 5/min/IP · 回复 10/min/IP · 点赞 30/min/IP · 上传 10/min/IP |
| 登录校验 | `getSession` + `requireAdmin`（管理员操作） |
| 审计日志 | 管理员操作写 `admin_actions` 表 |
| XSS 防护 | `rehype-sanitize` 白名单标签 |
| 文件上传安全 | MIME 白名单 + 魔数校验 + 5MB 限制 |

---

## 六、未尽事项

以下为规划书中提及但尚未实现或可增强的功能：

- 搜索高亮与排序权重优化
- 孤儿图片定期清理脚本
- 版块图标上传（当前仅支持预设图标）
- 移动端编辑器体验优化

> 本规划书 v2.0，基于 2026-07-24 的 v1.0 设计文档更新，反映实际实现状态。
