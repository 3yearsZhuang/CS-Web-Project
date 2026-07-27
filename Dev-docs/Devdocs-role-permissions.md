# 角色权限设计

> 本文档描述系统中超级管理员（root）、普通管理员（admin）、细粒度角色与普通用户（user）的权限划分、数据库约束、API 行为变更、审计日志管理与安全约束。
>
> 状态：已实施
>
> 最后更新：2026-07-27

---

## 1. 角色层级

| 角色 | DB 字段值 | 数量限制 | 创建方式 | 用途 |
|------|----------|---------|---------|------|
| 超级管理员 | `role = 'root'` | 唯一（最多 1 个） | CLI `pnpm create-user --role root` | 系统级管控、审计日志、自定义重置密码 |
| 普通管理员 | `role = 'admin'` | 任意 | CLI `pnpm create-user --role admin` | 用户管理（受限）、活动管理、通知群发、论坛管理 |
| 内容管理员 | `role = 'content_moderator'` | 任意 | root 提权 | 论坛审核（主题/回复隐藏、恢复、置顶、加精） |
| 考试管理员 | `role = 'exam_admin'` | 任意 | root 提权 | 考试系统管理（组卷、发布、结束、排名） |
| 任务发布者 | `role = 'task_publisher'` | 任意 | root 提权 | 任务系统管理（发布、关闭、认领审核） |
| 普通用户 | `role = 'user'` | 任意 | 注册 | 站点功能使用 |

优先级：`root > admin > 细粒度角色 > user`

> **细粒度角色说明**：`content_moderator`/`exam_admin`/`task_publisher` 是第二期引入的专项管理角色，仅拥有对应模块的管理权限，不具备用户管理、活动管理、通知群发等通用管理员权限。`admin` 和 `root` 自动拥有细粒度角色的全部权限。

---

## 2. 数据库约束

### 2.1 users 表

复用现有 `role` 列（`TEXT NOT NULL DEFAULT 'user'`），取值扩展为 `{ 'user', 'admin', 'root' }`。

### 2.2 root 唯一性

通过 partial unique index 保证：

```sql
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_root_unique
  ON users(id) WHERE role = 'root';
```

### 2.3 当前 root 账号

`3yearszhuang@root.233`（仅 CLI 创建，不通过 HTTP 接口暴露）

---

## 3. 权限矩阵

### 3.1 用户管理

| 操作 | admin | root |
|------|-------|------|
| 查看用户列表/详情 | ✅ | ✅ |
| 编辑用户资料 | ❌ | ✅ |
| 删除用户（硬删除） | ❌ | ✅ |
| 禁用/启用用户 | ✅（仅普通用户） | ✅ |
| 重置为默认密码 | ✅（仅普通用户） | ✅ |
| 自定义重置密码 | ❌ | ✅ |
| 操作其他管理员 | ❌（跨级保护） | ✅ |

### 3.2 活动管理

| 操作 | admin | root |
|------|-------|------|
| 查看/创建/编辑/删除活动 | ✅ | ✅ |

### 3.3 通知管理

| 操作 | admin | root |
|------|-------|------|
| 群发通知 | ✅ | ✅ |
| 查看群发历史 | ✅ | ✅ |

### 3.4 论坛管理

| 操作 | admin | root |
|------|-------|------|
| 版块管理 | ✅ | ✅ |
| 主题审核（隐藏/恢复/置顶/加精/删除） | ✅ | ✅ |
| 回复审核（隐藏/恢复/删除） | ✅ | ✅ |

### 3.5 审计日志（root 专属）

| 操作 | admin | root |
|------|-------|------|
| 查看审计日志 | ❌ | ✅ |
| 删除审计日志 | ❌ | ✅ |

### 3.6 密码重置审批

| 操作 | admin | root |
|------|-------|------|
| 查看密码重置申请列表 | ✅ | ✅ |
| 批准/拒绝密码重置申请 | ✅（不能审批自己） | ✅ |

### 3.7 细粒度角色权限

> 细粒度角色仅拥有对应模块的管理权限，不具备通用管理员权限（用户管理、活动管理、通知群发等）。`admin` 和 `root` 自动拥有以下全部权限。

| 模块 | 操作 | content_moderator | exam_admin | task_publisher |
|------|------|:-:|:-:|:-:|
| 论坛 | 主题审核（隐藏/恢复/置顶/加精） | ✅ | ❌ | ❌ |
| 论坛 | 回复审核（隐藏/恢复/删除） | ✅ | ❌ | ❌ |
| 论坛 | 版块管理（创建/编辑/删除） | ❌ | ❌ | ❌ |
| 考试 | 创建/编辑/删除考试 | ❌ | ✅ | ❌ |
| 考试 | 发布/结束考试 | ❌ | ✅ | ❌ |
| 考试 | 题目管理 | ❌ | ✅ | ❌ |
| 考试 | 查看排名 | ❌ | ✅ | ❌ |
| 任务 | 创建/发布/关闭任务 | ❌ | ❌ | ✅ |
| 任务 | 认领审核（通过/拒绝） | ❌ | ❌ | ✅ |
| 博客 | 发文/编辑（所有登录用户） | ✅ | ✅ | ✅ |
| 资源 | 上传/审核 | ❌ | ❌ | ❌ |

---

## 4. 安全约束（6 种保护机制）

| 保护 | 说明 |
|------|------|
| SELF_DEMOTE | 管理员不能降级自己 |
| SELF_DISABLE | 管理员不能禁用自己 |
| SELF_DELETE | 管理员不能删除自己 |
| SELF_APPROVE | 管理员不能批准自己的密码重置申请 |
| LAST_ADMIN | 禁止降级/禁用/删除最后一个活跃管理员 |
| ADMIN_CROSS_PROTECT | 管理员不能禁用/重置其他管理员的密码 |

### root 额外保护

- root 不可降级、不可禁用、不可删除
- root 不可被任何角色重置密码
- root 账号唯一，重复创建被拒绝

---

## 5. 审计日志

所有管理员（含 root）的写操作均记录审计日志到 `admin_actions` 表。

| action | 说明 |
|--------|------|
| `update_user` | 编辑用户资料（root） |
| `delete_user` | 硬删除用户（root） |
| `disable_user` | 禁用用户 |
| `enable_user` | 启用用户 |
| `reset_password_default` | 重置为默认密码 |
| `reset_password_custom` | 自定义重置密码（root） |
| `broadcast_notification` | 群发通知 |
| `create_event` / `update_event` / `delete_event` | 活动管理 |
| `approve_password_reset` / `reject_password_reset` | 密码重置审批 |
| `delete_log` | 删除审计日志（root，自我审计） |
| `create_announcement` / `update_announcement` / `delete_announcement` | 公告管理 |
| `create_category` / `update_category` / `delete_category` | 论坛版块管理 |
| `forum_topic_hide` / `forum_topic_restore` / `forum_topic_pin` / `forum_topic_feature` | 论坛主题审核 |
| `forum_reply_hide` / `forum_reply_restore` | 论坛回复审核 |
| `review_join_application` | 入社申请审批 |
| `create_exam` / `update_exam` / `delete_exam` / `publish_exam` / `end_exam` | 考试管理 |
| `create_question` / `update_question` / `delete_question` | 题目管理 |
| `review_resource` | 资源审核 |
| `create_task` / `update_task` / `publish_task` / `close_task` | 任务管理 |
| `review_task_claim` | 任务认领审核 |
| `event_checkin` | 活动签到核销 |

---

## 6. API 端点权限

| 端点 | 鉴权 |
|------|------|
| `GET /api/admin/users` | admin / root |
| `GET /api/admin/users/[id]` | admin / root |
| `PUT /api/admin/users/[id]` | root only |
| `DELETE /api/admin/users/[id]` | root only |
| `POST /api/admin/users/[id]/disable` | admin / root |
| `POST /api/admin/users/[id]/enable` | admin / root |
| `POST /api/admin/users/[id]/reset-password` | root only |
| `POST /api/admin/users/[id]/reset-password-default` | admin / root |
| `GET /api/admin/actions` | root only |
| `DELETE /api/admin/actions` | root only |
| `DELETE /api/admin/actions/[id]` | root only |

---

## 7. 管理后台 Tab 结构

```
[ 01 ] Users         — 用户列表（按钮按角色显示）
[ 02 ] Activities    — 活动管理
[ 03 ] Notifications — 通知管理
[ 04 ] Forum         — 论坛管理
[ 05 ] Logs          — 审计日志（仅 root 可见）
```

---

## 8. 迁移影响

- 现有 `role = 'admin'` 账号自动成为普通管理员，权限收敛
- 旧审计日志记录保留兼容
- 数据库无破坏性变更（仅新增 partial index），可安全回滚