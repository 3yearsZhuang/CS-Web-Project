# 文档健康报告（2026-12）

> 生成时间：2026-12-26 ｜ 生成命令：`make docs-health-report` ｜ 门禁脚本：`scripts/check/*`

## 总览

| 指标 | 数值 |
| --- | --- |
| 活跃文档（含根 README / plan） | 25 篇（living 24 / generated 1 / frozen 0） |
| 归档文档 | 6 篇 |
| 活跃文档总行数 | 8208 行 |
| >500 行文档 | 5 篇 |
| CHANGELOG 条目 | 127 条（>500 字 48 条） |

## 门禁结果

| 门禁 | 结果 | 说明 |
| --- | --- | --- |
| 文档死链 / `file://` 检查 | ✅ PASS | 见下方原始输出 |
| 元数据 / 归档 / 孤儿 / 硬编码事实 | ✅ PASS | 状态行、ARCHIVED、索引登记、版本/契约计数 |
| 派生事实漂移（doc-facts） | ✅ PASS | Alembic head / 版本 / 契约规模 |

### 死链门禁输出

```text
[info] 扫描文档：<repo>/docs + 根级 *.md + 子仓活跃文档（Back/Front tools/docs）
[info] 完成：0 个错误，0 个警告
[ok] 未发现断文件链接。
```

### 元数据门禁输出

```text
[check-docs-metadata] OK：活跃 25 篇 / 归档 6 篇，状态行与索引登记一致
```

### 派生事实门禁输出

```text
=== DOC-FACTS（head=a5b6c7d8e9f0，dry-run=True）===
[alembic head] 当前 = a5b6c7d8e9f0
[version] OK（四处一致）
[modules]
  OK（三端模块 ⊆ 契约资源）
[契约规模] 当前 = 202 路由 / 23 资源
[tests]
  [frontend] *.test.* 计数: 55（模块级缺失见待办 W-6~W-8）

(--dry-run 未改写文档)
```

## 体量 Top 10

| 文档 | 行数 | 备注 |
| --- | --- | --- |
| `CS-Web-Frontend/tools/docs/FrontDoc-UID.md` | 807 | >500 行需 TOC |
| `CS-Web-Backend/tools/docs/BackDoc-03-Conv.md` | 572 | >500 行需 TOC |
| `CS-Web-Frontend/tools/docs/FrontDoc-03-Conv.md` | 568 | >500 行需 TOC |
| `docs/RootDoc-Deploy.md` | 555 | >500 行需 TOC |
| `CS-Web-Backend/tools/docs/BackDoc-ModuleContracts.md` | 533 | >500 行需 TOC |
| `docs/Onboarding.md` | 468 |  |
| `CS-Web-Frontend/tools/docs/FrontDoc-Ops.md` | 457 |  |
| `docs/RootDoc-EngConv.md` | 419 |  |
| `docs/RootDoc-WritingGuide.md` | 390 |  |
| `CS-Web-Backend/tools/docs/BackDoc-01-Arch.md` | 373 |  |

## 待治理提示

- `CS-Web-Frontend/tools/docs/FrontDoc-UID.md`：807 行（建议保持目录/TOC 同步）
- `CS-Web-Backend/tools/docs/BackDoc-03-Conv.md`：572 行（建议保持目录/TOC 同步）
- `CS-Web-Frontend/tools/docs/FrontDoc-03-Conv.md`：568 行（建议保持目录/TOC 同步）
- `docs/RootDoc-Deploy.md`：555 行（建议保持目录/TOC 同步）
- `CS-Web-Backend/tools/docs/BackDoc-ModuleContracts.md`：533 行（建议保持目录/TOC 同步）
- 全部门禁通过，无需处理
