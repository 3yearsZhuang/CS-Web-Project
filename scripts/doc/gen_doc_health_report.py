#!/usr/bin/env python3
"""生成月度文档健康报告（文档治理 P4）。

采集当前仓库的文档度量并写入 ``artifacts/reports/docs-health-<YYYY-MM>.md``：
- 活跃 / 归档文档数量与体量（>500 行清单）；
- 死链门禁（错误 / 警告）；
- 元数据 / 孤儿 / 硬编码事实门禁结果；
- 派生事实漂移检查结果；
- CHANGELOG 条目规模与超长条目数量。

用法::

    python3 scripts/doc/gen_doc_health_report.py            # 生成本月报告
    python3 scripts/doc/gen_doc_health_report.py --month 2026-12
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
from datetime import date, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts" / "check"))

from check_docs_metadata import active_docs, archive_docs  # noqa: E402


def _run(cmd: list[str]) -> tuple[int, str]:
    proc = subprocess.run(
        cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8"
    )
    return proc.returncode, (proc.stdout + proc.stderr).strip()


def _sanitize(text: str) -> str:
    """脱敏门禁输出中的本机绝对路径（报告入库，禁止出现作者机器路径）。"""
    return text.replace(str(ROOT), "<repo>").replace(str(Path.home()), "~")


def _doc_sizes(files: list[Path]) -> list[tuple[str, int]]:
    rows = []
    for f in files:
        try:
            n = len(f.read_text(encoding="utf-8").splitlines())
        except OSError:
            n = 0
        rows.append((str(f.relative_to(ROOT)), n))
    return sorted(rows, key=lambda x: x[1], reverse=True)


def main() -> int:
    parser = argparse.ArgumentParser(description="生成月度文档健康报告")
    parser.add_argument(
        "--month",
        default=datetime.now().strftime("%Y-%m"),
        help="报告月份 YYYY-MM（默认当前月）",
    )
    parser.add_argument(
        "--out", default=None, help="输出路径（默认 artifacts/reports/docs-health-<month>.md）"
    )
    args = parser.parse_args()

    active = active_docs()
    archived = archive_docs()
    sizes = _doc_sizes(active)
    total_lines = sum(n for _, n in sizes)
    oversized = [(p, n) for p, n in sizes if n > 500]

    py = sys.executable
    rc_links, out_links = _run(
        [py, "scripts/check/check_dead_links.py", "--base", ".", "--docs", "docs"]
    )
    rc_meta, out_meta = _run([py, "scripts/check/check_docs_metadata.py"])
    rc_facts, out_facts = _run([py, "scripts/doc/gen_doc_facts.py", "--dry-run"])

    # CHANGELOG 规模统计
    changelog = ROOT / "CHANGELOG.md"
    cl_bullets = 0
    cl_long = 0
    if changelog.is_file():
        for line in changelog.read_text(encoding="utf-8").splitlines():
            if line.startswith("- **"):
                cl_bullets += 1
                if len(line) > 500:
                    cl_long += 1

    # 状态行统计
    status_counts = {"living": 0, "generated": 0, "frozen": 0}
    for f in active:
        m = re.search(
            r"^> 状态：(living|generated|frozen)", f.read_text(encoding="utf-8"), re.M
        )
        if m:
            status_counts[m.group(1)] += 1

    def verdict(rc: int) -> str:
        return "✅ PASS" if rc == 0 else "❌ FAIL"

    lines = [
        f"# 文档健康报告（{args.month}）",
        "",
        f"> 生成时间：{date.today().isoformat()} ｜ 生成命令：`make docs-health-report` ｜ 门禁脚本：`scripts/check/*`",
        "",
        "## 总览",
        "",
        "| 指标 | 数值 |",
        "| --- | --- |",
        f"| 活跃文档（含根 README / plan） | {len(active)} 篇（living {status_counts['living']} / generated {status_counts['generated']} / frozen {status_counts['frozen']}） |",
        f"| 归档文档 | {len(archived)} 篇 |",
        f"| 活跃文档总行数 | {total_lines} 行 |",
        f"| >500 行文档 | {len(oversized)} 篇 |",
        f"| CHANGELOG 条目 | {cl_bullets} 条（>500 字 {cl_long} 条） |",
        "",
        "## 门禁结果",
        "",
        "| 门禁 | 结果 | 说明 |",
        "| --- | --- | --- |",
        f"| 文档死链 / `file://` 检查 | {verdict(rc_links)} | 见下方原始输出 |",
        f"| 元数据 / 归档 / 孤儿 / 硬编码事实 | {verdict(rc_meta)} | 状态行、ARCHIVED、索引登记、版本/契约计数 |",
        f"| 派生事实漂移（doc-facts） | {verdict(rc_facts)} | Alembic head / 版本 / 契约规模 |",
        "",
        "### 死链门禁输出",
        "",
        "```text",
        out_links or "(empty)",
        "```",
        "",
        "### 元数据门禁输出",
        "",
        "```text",
        out_meta or "(empty)",
        "```",
        "",
        "### 派生事实门禁输出",
        "",
        "```text",
        out_facts or "(empty)",
        "```",
        "",
        "## 体量 Top 10",
        "",
        "| 文档 | 行数 | 备注 |",
        "| --- | --- | --- |",
    ]
    for rel, n in sizes[:10]:
        lines.append(f"| `{rel}` | {n} | {'>500 行需 TOC' if n > 500 else ''} |")
    lines += [
        "",
        "## 待治理提示",
        "",
    ]
    if oversized:
        for rel, n in oversized:
            lines.append(f"- `{rel}`：{n} 行（建议保持目录/TOC 同步）")
    else:
        lines.append("- 无 >500 行文档")
    if rc_links or rc_meta or rc_facts:
        lines.append("- 存在失败门禁，请按上方原始输出修复后重跑 `make check`")
    else:
        lines.append("- 全部门禁通过，无需处理")
    lines.append("")
    content = _sanitize("\n".join(lines))

    out_path = (
        Path(args.out)
        if args.out
        else ROOT / "artifacts" / "reports" / f"docs-health-{args.month}.md"
    )
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(content, encoding="utf-8")
    print(f"[docs-health] 已生成 {out_path}")
    print(
        f"[docs-health] 活跃 {len(active)} 篇 / 归档 {len(archived)} 篇；"
        f"dead-links={'PASS' if rc_links == 0 else 'FAIL'} "
        f"metadata={'PASS' if rc_meta == 0 else 'FAIL'} "
        f"doc-facts={'PASS' if rc_facts == 0 else 'FAIL'}"
    )
    return 1 if (rc_links or rc_meta or rc_facts) else 0


if __name__ == "__main__":
    raise SystemExit(main())
