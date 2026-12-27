## 变更说明

<!-- 这个 PR 做了什么、为什么 -->

## 文档影响（MUST 勾选）

- [ ] 路由 / 组件 / 状态 / 约定变更已同步 `tools/docs/` 对应文档（架构 → `FrontDoc-01-Arch.md`，约定 → `FrontDoc-03-Conv.md`，UI → `FrontDoc-UID.md`）
- [ ] 新增 / 重命名 / 归档文档已登记 `tools/docs/README.md` 索引
- [ ] 未手改生成物（`openapi.baseline.json` 快照由根仓基线复制，`backend-api.d.ts` 由 `pnpm gen:api-types` 生成）
- [ ] 计划项变化已同步到根仓 `plan.md`；已完成项已记入根仓 `CHANGELOG.md`
- [ ] 本 PR 不涉及文档变更

## 验证

- [ ] `pnpm validate`（ts-check + lint:build + check:design）通过
- [ ] `pnpm test` 通过（涉及 E2E 时 `pnpm test:e2e`）
- [ ] 文档变更已过根仓 `make check`（死链 / 元数据 / doc-facts / BFF 门禁）
