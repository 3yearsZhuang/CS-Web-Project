# 认证模块

## 职责
用户注册/登录、密码哈希、Session 管理、验证码、OAuth、密码重置

## 数据表
- users
- sessions
- login_history
- verification_codes
- password_reset_requests

## 公开 API
- identity.ts — hashPassword, verifyPassword, toSafeUser, createUser, authenticateUser, createSession, getSession, deleteSession, deleteSessionById, listUserSessions, getLoginHistory, create2FAToken, verify2FAToken, isAdminRole
- password-reset.ts — createResetRequest, listResetRequests, approveResetRequest, rejectResetRequest
- verification-code.ts — generateCode, verifyCode
- oauth.ts — generateOAuthState, getGitHubAuthUrl, verifyGitHubCallback, unlinkGitHub

## 类型
- UserRole, SafeUser, SessionData, UserRow, LoginHistoryEntry
- ResetRequestStatus, PasswordResetRequest

## 常量
- AUTH_COOKIE_NAME, AUTH_COOKIE_MAX_AGE, COOKIE_SECURE, ALLOWED_ORIGINS, PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH, EMAIL_REGEX

## 事件
- emit: 无
- subscribe: 无

## 依赖
- @/shared/db — 数据库
- @/shared/mail — 邮件发送
- @/modules/admin/server/audit — 审计日志（logAdminAction）
