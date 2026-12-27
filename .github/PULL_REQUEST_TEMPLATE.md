## 变更说明

<!-- 这个 PR 做了什么、为什么 -->

## 变更类型

- [ ] feat 功能
- [ ] fix 修复
- [ ] docs 文档
- [ ] refactor / perf / test / chore / ci / build

## 文档影响（MUST 勾选）

- [ ] 行为 / 接口 / 配置变更已同步更新对应文档（L0 根 `docs/` 或各端 `tools/docs/`）
- [ ] 新增 / 重命名 / 归档文档已登记到所属目录 `README.md` 索引，并符合 `WritingGuide` §1.3 元数据格式
- [ ] 未手改生成物（`docs/api-reference.*`、`openapi.baseline.json`、派生事实块）
- [ ] 计划项变化已同步到根 `plan.md`；已完成项已记入 `CHANGELOG.md` 一行摘要
- [ ] 本 PR 不涉及文档变更

- [ ] 涉及前端时核对 `CS-Web-Frontend/.github/PULL_REQUEST_TEMPLATE.md`。变更后端指针时附上游验收记录

## 验证

- [ ] 根仓 `make check` 全绿（契约 / 文档死链 / 派生事实 / 元数据 / 版本 / 命名）
- [ ] 受影响端检查通过（前端 `pnpm validate` + `pnpm test`；后端 pytest / mypy / black / flake8）
- [ ] 涉及文档变更时已执行 `python3 scripts/check/check_docs_metadata.py` 与 `check_dead_links.py`
