#!/usr/bin/env python3
"""文档元数据与索引一致性门禁（文档治理 P1/P4）。

检查三类问题，任一失败即返回非零：
1. 活跃文档页眉必须包含标准状态行（位于前 15 行内）：
   ``> 状态：<living|generated|frozen> ｜ 类型：<...> ｜ Owner：<...> ｜ 校验日期：YYYY-MM-DD``
2. 归档文档（各 ``archive/`` 目录）必须含 ``ARCHIVED`` 页眉标记；活跃文档不得含归档标记。
3. 孤儿文档：``docs/README.md`` / 各子仓 ``tools/docs/README.md`` 必须登记本目录下
   所有活跃 ``.md``（README 自身除外）。
4. 硬编码事实：活跃文档不得出现「七夕」旧发布代号或与当前版本不符的
   ``版本：1.0.x`` 页眉；``N 路由`` / ``N 个契约资源`` 必须与 ``openapi.baseline.json``
   实际规模一致（范围写法如 ``1~2 条路由`` 豁免）。

扫描范围：根 ``docs/*.md``、根 ``README.md`` / ``plan.md``、
``CS-Web-Frontend/tools/docs/*.md``、``CS-Web-Backend/tools/docs/*.md``；
历史 ``CHANGELOG.md``、冻结的 ``CS-Mobile`` 不纳入元数据强制。
"""

from __future__ import annotations

import json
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


def contract_counts() -> tuple[int, int]:
    baseline = ROOT / "openapi.baseline.json"
    data = json.loads(baseline.read_text(encoding="utf-8"))
    paths = [p for p in data.get("paths", {}) if p.startswith("/api/v1")]
    resources = {p.split("/")[3] for p in paths if len(p.split("/")) > 3}
    return len(paths), len(resources)


def project_version() -> str:
    py = (ROOT / "CS-Web-Backend/pyproject.toml").read_text(encoding="utf-8")
    m = re.search(r'^version\s*=\s*"([^"]+)"', py, re.M)
    return m.group(1) if m else ""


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

    # 4) 硬编码事实扫描（旧版本代号 / 版本页眉 / 契约计数）
    routes, resources = contract_counts()
    current_version = project_version()
    route_re = re.compile(
        r"(?<![~\d-])(\d{2,4})\s*(?:个\s*)?(?:/api/v1\s*)?条?路由(?!文件)"
    )
    res_re = re.compile(r"(\d{1,3})\s*个?契约资源")
    for f in active_docs():
        text = f.read_text(encoding="utf-8")
        rel = f.relative_to(ROOT)
        if "七夕" in text:
            errors.append(f"{rel}: 含旧发布代号「七夕」")
        for m in re.finditer(r"^> 版本：\s*(\d+\.\d+\.\d+)", text, re.M):
            ver = m.group(1)
            # 仅约束与项目 1.0.x 同轨的页眉版本；文档自身版本（如 1.1.0）允许
            if ver.startswith("1.0.") and ver != current_version:
                errors.append(f"{rel}: 页眉版本 {ver} 与项目版本 {current_version} 不一致")
        # 跳过已归档/生成产物说明所在行（只扫正文行，不扫代码块内示例数字）
        in_code = False
        for lineno, line in enumerate(text.splitlines(), 1):
            if line.strip().startswith("```"):
                in_code = not in_code
                continue
            if in_code:
                continue
            for m in route_re.finditer(line):
                n = int(m.group(1))
                if n != routes:
                    errors.append(f"{rel}:{lineno}: 硬编码路由数 {n}（基线 {routes}）")
            for m in res_re.finditer(line):
                n = int(m.group(1))
                if n != resources:
                    errors.append(f"{rel}:{lineno}: 硬编码契约资源数 {n}（基线 {resources}）")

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
