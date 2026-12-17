#!/usr/bin/env python3
"""文档元数据与索引一致性门禁（文档治理 P1/P4）。

检查三类问题，任一失败即返回非零：
1. 活跃文档页眉必须包含标准状态行（位于前 15 行内）：
   ``> 状态：<living|generated|frozen> ｜ 类型：<...> ｜ Owner：<...> ｜ 校验日期：YYYY-MM-DD``
2. 归档文档（各 ``archive/`` 目录）必须含 ``ARCHIVED`` 页眉标记；活跃文档不得含归档标记。
3. 孤儿文档：``docs/README.md`` / 各子仓 ``tools/docs/README.md`` 必须登记本目录下
   所有活跃 ``.md``（README 自身除外）。

扫描范围：根 ``docs/*.md``、根 ``README.md`` / ``plan.md``、
``CS-Web-Frontend/tools/docs/*.md``、``CS-Web-Backend/tools/docs/*.md``；
历史 ``CHANGELOG.md``、冻结的 ``CS-Mobile`` 不纳入元数据强制。
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

STATUS_RE = re.compile(
    r"^> 状态：(living|generated|frozen)(?:（[^）]*）)? ｜ "
    r"类型：([^｜\n]+?) ｜ Owner：([^｜\n]+?) ｜ 校验日期：(\d{4}-\d{2}-\d{2})\s*$",
    re.M,
)

ACTIVE_GROUPS = [
    (ROOT / "docs", ROOT / "docs/README.md"),
    (ROOT / "CS-Web-Frontend/tools/docs", ROOT / "CS-Web-Frontend/tools/docs/README.md"),
    (ROOT / "CS-Web-Backend/tools/docs", ROOT / "CS-Web-Backend/tools/docs/README.md"),
]
ROOT_ACTIVE_FILES = [ROOT / "README.md", ROOT / "plan.md"]


def active_docs() -> list[Path]:
    files: list[Path] = []
    for d, _ in ACTIVE_GROUPS:
        if d.is_dir():
            files.extend(sorted(p for p in d.glob("*.md") if p.is_file()))
    files.extend(p for p in ROOT_ACTIVE_FILES if p.is_file())
    return files


def archive_docs() -> list[Path]:
    files: list[Path] = []
    for d in (
        ROOT / "docs/archive",
        ROOT / "CS-Web-Frontend/tools/docs/archive",
        ROOT / "CS-Web-Backend/tools/docs/archive",
    ):
        if d.is_dir():
            files.extend(sorted(d.glob("*.md")))
    return files


def main() -> int:
    errors: list[str] = []

    # 1) 活跃文档状态行 + 归档标记不得混入
    for f in active_docs():
        text = f.read_text(encoding="utf-8")
        head = "\n".join(text.splitlines()[:15])
        if not STATUS_RE.search(head):
            errors.append(f"{f.relative_to(ROOT)}: 缺少或格式错误的标准状态行")
        if "状态：ARCHIVED" in head:
            errors.append(f"{f.relative_to(ROOT)}: 活跃文档含 ARCHIVED 标记（应移至 archive/）")

    # 2) 归档文档必须有 ARCHIVED 页眉
    for f in archive_docs():
        head = "\n".join(f.read_text(encoding="utf-8").splitlines()[:15])
        if "ARCHIVED" not in head:
            errors.append(f"{f.relative_to(ROOT)}: 归档文档缺少 ARCHIVED 页眉")

    # 3) 孤儿文档检查（活跃文档须在所属目录 README 登记）
    for d, readme in ACTIVE_GROUPS:
        if not readme.is_file():
            continue
        index_text = readme.read_text(encoding="utf-8")
        for p in sorted(d.glob("*.md")):
            if p.name == "README.md":
                continue
            if p.name not in index_text:
                errors.append(f"{p.relative_to(ROOT)}: 未登记到 {readme.relative_to(ROOT)}")

    if errors:
        print(f"[check-docs-metadata] FAIL（{len(errors)} 项）")
        for e in errors:
            print("  -", e)
        return 1
    print(
        f"[check-docs-metadata] OK：活跃 {len(active_docs())} 篇 / 归档 "
        f"{len(archive_docs())} 篇，状态行与索引登记一致"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
