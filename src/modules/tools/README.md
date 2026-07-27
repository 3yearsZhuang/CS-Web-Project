# 工具集模块

## 职责
考试系统、学习资源站、协会任务管理、Auxilio Agent、积分系统

## 数据表
- exams, exam_questions, exam_question_options, exam_attempts
- tasks, task_claims
- resources
- points_transactions

## 公开 API
- 考试系统：createExam, updateExam, publishExam, endExam, deleteExam, getExamById, listExams, listQuestionsByExam, createQuestion, updateQuestion, deleteQuestion, submitAnswer, getUserAttempts, getExamRanking
- 资源站：createResource, updateResource, deleteResource, listResources, getResourceById, getUserResources, reviewResource, incrementResourceView, listPendingResources, saveResourceFile, readResourceFile, RESOURCE_TYPE_LABELS
- 任务管理：createTask, updateTask, publishTask, closeTask, deleteTask, getTaskById, listTasks, claimTask, cancelClaim, reviewClaim, getUserClaims, getTaskClaims, listPendingClaims
- Agent：analyzeLearningProfile
- 积分系统：getUserPointsBalance, addPoints, deductPoints, getUserPointsProfile, getLeaderboard, calculateLevel, LEVEL_THRESHOLDS
- ExamStatus, Exam, ExamQuestion, Task, TaskClaim, Resource, ResourceWithAuthor, AuxilioAnalysis, PointsTransaction 等类型

## 事件
- emit: 无
- subscribe: 无

## 依赖
- @/shared/db — 数据库
- @/modules/admin/server/audit — 审计日志
- @/lib/shared/pagination — 分页工具
- @/lib/shared/tech-tags — 技术标签