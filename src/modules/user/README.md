# 用户模块

## 职责
用户资料读取/更新、头像管理（预设/上传）、活动记录查询

## 数据表
- users
- activity_participations

## 公开 API
- getProfile()
- updateProfile()
- setPresetAvatar()
- saveUploadedAvatar()
- readUploadedAvatar()

## 类型
- User, UserRole, ActivityParticipation, ProfileFields, ProfileUpdate
- USER_LIMITS, AVATAR_LIMITS
- isValidHttpUrl(), validateProfileFields()

## 事件
- emit: 无
- subscribe: 无

## 依赖
- @/shared/db — 数据库
- @/modules/auth/server/identity — toSafeUser, SafeUser, UserRow
- @/shared/config/avatar-presets — 预设头像
- @/shared/tech-tags — validateTechTags
- @/shared/image-utils — validateImageMagicBytes