"""Exercise client paths and rebuild selection with local Git fixtures and a fake Docker CLI."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
WEB, MOBILE, API = "CS-Web-Frontend", "CS-Mobile", "CS-Web-Backend"


class ClientLayoutTest(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.tmp = Path(work.name)
        self.source = self.tmp / "source"
        self.deploy = self.tmp / "deploy"
        self.backend = self.tmp / "backend"
        self.log = self.tmp / "calls"
        self.env = dict(os.environ, PATH=f"{self.tmp}{os.pathsep}{os.environ['PATH']}",
                        GIT_ALLOW_PROTOCOL="file", GIT_CONFIG_GLOBAL=os.devnull,
                        GIT_CONFIG_NOSYSTEM="1", GIT_TERMINAL_PROMPT="0")
        fake = self.tmp / "docker"
        fake.write_text('#!/bin/sh\nshift 3\necho "$@" >> "$CALLS"\n')
        fake.chmod(0o700)
        self.env["CALLS"] = str(self.log)
        for repo in (self.source, self.backend):
            repo.mkdir()
            self.git(repo, "init", "-q", "-b", "main")
            self.git(repo, "config", "user.name", "Fixture")
            self.git(repo, "config", "user.email", "test@example.invalid")
        for client in (MOBILE, WEB):
            (self.source / client).mkdir()
            (self.source / client / "package.json").write_text("{}")
        (self.source / "docker-compose.yml").touch()
        (self.source / ".gitmodules").write_text(
            f'[submodule "{API}"]\n\tpath = {API}\n\turl = {self.backend}\n')
        shutil.copytree(ROOT / "scripts/ops", self.source / "scripts/ops")
        self.advance_backend()
        self.commit(self.source)
        self.git(self.tmp, "clone", "-q", "--recurse-submodules", self.source, self.deploy)
        (self.deploy / ".env").touch()

    def git(self, cwd, *args):
        return subprocess.check_output(["git", *args], cwd=cwd, env=self.env,
                                       stderr=subprocess.STDOUT, text=True).strip()

    def commit(self, repo):
        self.git(repo, "add", "-A", "--", ".", ":(exclude)" + API)
        self.git(repo, "commit", "-qm", "fixture")
        return self.git(repo, "rev-parse", "HEAD")

    def advance_backend(self):
        with (self.backend / "api.txt").open("a") as file:
            file.write("changed\n")
        oid = self.commit(self.backend)
        self.git(self.source, "update-index", "--add", "--cacheinfo", f"160000,{oid},{API}")

    def update(self, expected="", *args, fail=False):
        self.log.write_text("")
        result = subprocess.run(["bash", "scripts/ops/update.sh", *args], cwd=self.deploy,
                                env=self.env, capture_output=True, text=True, timeout=30)
        self.assertEqual(result.returncode != 0, fail, result.stdout + result.stderr)
        calls = self.log.read_text().splitlines()
        if expected:
            self.assertEqual(calls[:2], [f"build {expected}", f"up -d {expected}"])
        else:
            self.assertEqual(calls, [])

    def test_service_selection(self):
        self.update()
        for changed, services in [
            (["README.md", MOBILE], ""),
            ([WEB], "cs-website"),
            ([API], "backend worker migrate"),
            ([API, WEB], "backend worker migrate cs-website"),
        ]:
            for part in changed:
                if part == API:
                    self.advance_backend()
                else:
                    item = self.source / part
                    if item.is_dir():
                        item = item / "feature.txt"
                    with item.open("a") as file:
                        file.write("change\n")
            self.commit(self.source)
            self.update(services)
        self.update("backend worker migrate cs-website", "--no-pull")

    def test_old_checkout_or_failed_pull_stops_before_docker(self):
        for client in (WEB, MOBILE):
            marker = self.deploy / client / ".git"
            marker.touch()
            self.update("", "--all", fail=True)
            marker.unlink()
        self.git(self.deploy, "remote", "set-url", "origin", self.tmp / "missing")
        self.update(fail=True)

    def test_nested_coverage_sees_both_pass_and_fail(self):
        root = self.source / WEB
        (root / "src").mkdir()
        (root / "src/added.ts").write_text("export const n = 1\n")
        self.commit(self.source)
        script = ROOT / WEB / "tools/scripts/check/diff-coverage.mjs"
        report = root / "changes.lcov"
        for hit in (0, 1):
            report.write_text(f"SF:src/added.ts\nDA:1,{hit}\nend_of_record\n")
            result = subprocess.run(["node", script, "--base", "HEAD^", "--lcov", report],
                                    cwd=root, env=self.env, text=True, capture_output=True)
            self.assertIn(f"{hit}/1", result.stdout, result.stdout + result.stderr)
            self.assertEqual(result.returncode, 1 - hit)


if __name__ == "__main__":
    unittest.main()
