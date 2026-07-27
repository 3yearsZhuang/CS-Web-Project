# 论坛模块

## 职责
版块管理、主题 CRUD、回复与楼中楼、点赞与收藏、@ 提及通知、管理员审核、用户主页论坛数据、图片上传

## 数据表
- forum_categories
- forum_topics
- forum_topics_fts
- forum_replies
- forum_likes
- forum_favorites
- forum_mentions
- forum_topic_views

## 公开 API
- listCategories() / getCategoryBySlug() / getCategoryById() / createCategory() / updateCategory() / deleteCategory()
- listTopics() / getTopicById() / createTopic() / updateTopic() / deleteTopic() / recordTopicView()
- listReplies() / listNestedReplies() / createReply() / updateReply() / deleteReply()
- toggleLike() / toggleFavorite() / listUserFavorites()
- hideTopic() / restoreTopic() / setTopicPinned() / setTopicFeatured() / hardDeleteTopic()
- hideReply() / restoreReply() / hardDeleteReply()
- scanMentions()
- listUserTopics() / listUserReplies()
- saveForumImage() / readForumImage()
- ForumStatus、LikeTargetType、MentionSourceType、ForumCategory、ForumAuthorSummary、ForumTopic、ForumTopicDetail、ForumReply、ForumReplyDetail 类型
- FORUM_LIMITS、FORUM_IMAGE_LIMITS 常量

## 事件
- emit: createNotification()（站内通知，通过 mentions.ts @ 提及时触发）
- subscribe: 无

## 依赖
- @/shared/db — 数据库（better-sqlite3）
- @/modules/admin/server/audit — 管理员审计日志
- @/modules/notification/server — 站内通知
- @/lib/shared/pagination — 分页计算
- @/lib/image-utils — 图片魔数校验
