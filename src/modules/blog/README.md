# 博客模块

## 职责
博客文章 CRUD，系列管理，点赞/浏览计数，Markdown 目录提取

## 数据表
- blog_posts
- blog_series
- blog_likes

## 公开 API
- createPost()
- updatePost()
- publishPost()
- archivePost()
- deletePost()
- getPostById()
- getPostBySlug()
- listPosts()
- getUserPosts()
- createSeries()
- getSeriesById()
- listSeries()
- deleteSeries()
- incrementViewCount()
- toggleLike()
- hasLiked()
- extractTableOfContents()
- BlogPost、BlogPostInput、BlogPostStatus、BlogSeries、BlogSeriesInput、BlogListOptions 类型

## 事件
- emit: 无
- subscribe: 无

## 依赖
- shared/db.ts — 数据库
