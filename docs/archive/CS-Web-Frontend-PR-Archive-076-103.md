# CS-Web-Frontend PR 归档 · 分卷 4（#76–#103）

> 状态：ARCHIVED（历史归档 · 2026-12-30）｜ 类型：History ｜ Owner：3yearsZ ｜ 校验日期：2026-12-30
> 已删除独立仓库 `3yearsZhuang/CS-Web-Frontend` 的 PR 记录（#76–#103）；分卷 4/4。总索引与统计见 [CS-Web-Frontend-PR-Archive.md](./CS-Web-Frontend-PR-Archive.md)。

---

## PR #76

**release: v1.0.2（版本同步）**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-10-05） ｜ 创建：2026-10-05 ｜ 关闭：2026-10-05
- 分支：`release/v1.0.2` → `main`
- 合并提交：`a66024646b6af1f4fbdbb1fb25c8a60fff507b6b`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/76`

**正文**

> scripts/tag_and_release.sh 产出的四源版本同步（package.json version 1.0.1→1.0.2、codename 清空）。根仓 CHANGELOG [Unreleased] 已重命名为 [1.0.2] - 2026-10-05。

---

## PR #77

**feat(agent): 工作台 Agent 收件箱 widget（AG-P3-01 前端切片）**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-10-05） ｜ 创建：2026-10-05 ｜ 关闭：2026-10-05
- 分支：`feat/agent-inbox-widget` → `main`
- 合并提交：`071e145bcf286c244eefb7b9d2742d19321a8c71`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/77`

**正文**

> ## 概要
>
> 接续后端切片（KashiwagiEri233#34 已合并）——建议收件箱进入工作台：
>
> - **BFF 薄转发**：GET /api/agent-inbox + PATCH /api/agent-inbox/[id]/status（契约测试锁定裸数组解包与 camel→snake body 映射）
> - **useAgentInbox hook**：pending 列表 + accept/dismiss/snooze（snooze 30 分钟，到期由后端惰性回收回 pending）
> - **工作台 widget**：类型徽标、标题、理由、预计耗时、三动作；空态/错误重试；已登记 widget-registry
> - **i18n**：zh/en/类型三处同步（agentInbox* 11 键 + inboxType* 5 键）
> - **附带修复**：workbench-card 的 DnaCard 改深路径导入（barrel 拖 server-only monitoring 链致 jsdom 测试不可解析）
>
> ## 验证
> ts-check 零错误 / eslint 全绿 / vitest 53 文件 358 passed（新增 9 用例）

---

## PR #78

**feat(agent): 自动化规则管理页（AG-P3-02 前端切片）**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-10-05） ｜ 创建：2026-10-05 ｜ 关闭：2026-10-05
- 分支：`feat/agent-rules-page` → `main`
- 合并提交：`a2d087a649d0f80a855403820d06f4f9f0d94f9a`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/78`

**正文**

> ## 概要
>
> 接续后端切片（KashiwagiEri233#37 已合并）——自动化规则管理 UI：
>
> - **BFF 薄转发**：/api/agent-rules 三文件（契约测试锁定 camel→snake 白名单映射，后端 extra=forbid）
> - **规则管理面板**：列表 / 逐条启停 / 新建编辑（触发类型下拉、静音时段、冷却分钟、每小时水位）/ 删除
> - **页面** /tools/agent-rules（工具区标准布局），收件箱 widget footer 增管理入口
> - **i18n** zh/en/类型三处同步 22 键
>
> ## 验证
> ts-check 零错误 / eslint 全绿 / vitest 55 文件 369 passed（新增 11 用例）

---

## PR #79

**feat(agent): 每日学习简报 widget（AG-P3-03 前端切片）**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-10-05） ｜ 创建：2026-10-05 ｜ 关闭：2026-10-05
- 分支：`feat/agent-briefing-widget` → `main`
- 合并提交：`05147f084a1307c48480cd020a3e8fa83e188a04`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/79`

**正文**

> ## 概要
>
> 接续后端切片（KashiwagiEri233#38 已合并）——每日简报进入工作台：
>
> - **BFF**：GET /api/agent-briefing（date 透传）
> - **widget**：五节计数卡；failed 静默降级提示（验收标准）；错误重试
> - **i18n** zh/en/类型三处同步 10 键
>
> ## 验证
> ts-check 零错误 / eslint 全绿 / vitest 57 文件 375 passed（新增 5 用例）

---

## PR #80

**feat(agent): 每周复盘 widget（AG-P3-04 前端切片）**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-10-05） ｜ 创建：2026-10-05 ｜ 关闭：2026-10-05
- 分支：`feat/agent-weekly-widget` → `main`
- 合并提交：`86ab144b2f739bb3ed2b0f74a4eaa87164f17a59`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/80`

**正文**

> ## 概要
>
> 接续后端切片（KashiwagiEri233#40 已合并）——每周复盘进入工作台：
>
> - **BFF**：GET /api/agent-weekly-review（weekStart 透传）
> - **widget**：五节计数卡 + 计划达成（completed/total）+ 下周建议列表；failed 静默降级；错误重试
> - **i18n** zh/en/类型三处同步 10 键
>
> ## 验证
> ts-check 零错误 / eslint 全绿 / vitest 59 文件 380 passed（新增 5 用例）

---

## PR #81

**chore(deps): bump next from 16.3.7 to 16.3.8**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-10-16 ｜ 关闭：2026-10-31
- 分支：`dependabot/npm_and_yarn/next-16.3.8` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/81`

**正文**

> Bumps [next](https://github.com/vercel/next.js) from 16.3.7 to 16.3.8.
> <details>
> <summary>Release notes</summary>
> <p><em>Sourced from <a href="https://github.com/vercel/next.js/releases">next's releases</a>.</em></p>
> <blockquote>
> <h2>v16.3.8</h2>
> <p>This release contains security fixes for the following advisories:</p>
> <p>High:</p>
> <ul>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-cjq9-62q9-8jv4">Server-Side Request Forgery in Image Optimization</a></li>
> </ul>
> <p>Medium:</p>
> <ul>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-f87g-xv8r-7p7x">Information disclosure in Next.js App Router metadata image routes via dynamicParams bypass</a></li>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-4jqv-mc3x-m676">Cache poisoning of SSG and ISR pages in self-hosted Next.js applications</a></li>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-mcj8-r9mp-w47p">Cache poisoning in Next.js SSG/ISR rendering leads to cross-user content substitution and persistent denial of service</a></li>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-3w37-wq28-93x7">Pending <code>use cache</code> fill can leak Draft Mode content into regular responses and persisted pages</a></li>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-h694-7cp9-m8p3">Cache leak across root param values in nested 'use cache' functions</a></li>
> </ul>
> <p>Low:</p>
> <ul>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-39w2-rjm5-chcv">Information disclosure in the Next.js development server's Model Context Protocol endpoint</a></li>
> </ul>
> </blockquote>
> </details>
> <details>
> <summary>Commits</summary>
> <ul>
> <li><a href="https://github.com/vercel/next.js/commit/b0fad0d45eb4c4430fda5eeeb442e8a5af08a5f6"><code>b0fad0d</code></a> v16.3.8</li>
> <li><a href="https://github.com/vercel/next.js/commit/719e4c67d6e92df60246f95e1d96e2dd60789a52"><code>719e4c6</code></a> [lts-active] Scope response cache keys to their source route (<a href="https://redirect.github.com/vercel/next.js/issues/218">#218</a>)</li>
> <li><a href="https://github.com/vercel/next.js/commit/e92db4536a7f34ae2dbda583cfa1b4e0d06d1865"><code>e92db45</code></a> [lts-active] Fix metadata propagation for deduplicated nested caches (<a href="https://redirect.github.com/vercel/next.js/issues/223">#223</a>)</li>
> <li><a href="https://github.com/vercel/next.js/commit/40c2ba904289a65ed2fd4633c5dfb1bdc29b52de"><code>40c2ba9</code></a> [lts-active] Match Next data paths case-sensitively (<a href="https://redirect.github.com/vercel/next.js/issues/196">#196</a>)</li>
> <li><a href="https://github.com/vercel/next.js/commit/2d9f50a409312696145b82b3157aadb6b1fef476"><code>2d9f50a</code></a> [lts-active] Fix MCP middleware DNS rebinding (<a href="https://redirect.github.com/vercel/next.js/issues/213">#213</a>)</li>
> <li><a href="https://github.com/vercel/next.js/commit/bd9214f9a32854a011bf5fe58e481dffe1bbf598"><code>bd9214f</code></a> [lts-active] Fix draft mode leaks through cross-request <code>'use cache'</code> dedupli...</li>
> <li><a href="https://github.com/vercel/next.js/commit/8db4a627c91e718514406ff5644ea4985dcaaae0"><code>8db4a62</code></a> [lts-active][webpack] Ensure <code>dynamicParams</code> is respected in `opengraph-image...</li>
> <li><a href="https://github.com/vercel/next.js/commit/e002ad68bd676bb0ed0c87bb22e3590304763e0b"><code>e002ad6</code></a> [lts-active] fix(next/image): Pin DNS resolution when fetching external image...</li>
> <li>See full diff in <a href="https://github.com/vercel/next.js/compare/v16.3.7...v16.3.8">compare view</a></li>
> </ul>
> </details>
> <br />
>
>
> [![Dependabot compatibility score](https://dependabot-badges.githubapp.com/badges/compatibility_score?dependency-name=next&package-manager=npm_and_yarn&previous-version=16.3.7&new-version=16.3.8)](https://docs.github.com/en/github/managing-security-vulnerabilities/about-dependabot-security-updates#about-compatibility-scores)
>
> Dependabot will resolve any conflicts with this PR as long as you don't alter it yourself. You can also trigger a rebase manually by commenting `@dependabot rebase`.
>
> [//]: # (dependabot-automerge-start)
> [//]: # (dependabot-automerge-end)
>
> ---
>
> <details>
> <summary>Dependabot commands and options</summary>
> <br />
>
> You can trigger Dependabot actions by commenting on this PR:
> - `@dependabot rebase` will rebase this PR
> - `@dependabot recreate` will recreate this PR, overwriting any edits that have been made to it
> - `@dependabot show <dependency name> ignore conditions` will show all of the ignore conditions of the specified dependency
> - `@dependabot ignore this major version` will close this PR and stop Dependabot creating any more for this major version (unless you reopen the PR or upgrade to it yourself)
> - `@dependabot ignore this minor version` will close this PR and stop Dependabot creating any more for this minor version (unless you reopen the PR or upgrade to it yourself)
> - `@dependabot ignore this dependency` will close this PR and stop Dependabot creating any more for this dependency (unless you reopen the PR or upgrade to it yourself)
> You can disable automated security fix PRs for this repo from the [Security Alerts page](https://github.com/3yearsZhuang/CS-Web-Frontend/network/alerts).
>
> </details>

**讨论（1 条评论）**

- **dependabot[bot]** · 2026-10-31

> Superseded by #82.

---

## PR #82

**chore(deps): bump next from 16.3.7 to 16.4.1**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-10-31 ｜ 关闭：2026-11-17
- 分支：`dependabot/npm_and_yarn/next-16.4.1` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/82`

**正文**

> Bumps [next](https://github.com/vercel/next.js) from 16.3.7 to 16.4.1.
> <details>
> <summary>Release notes</summary>
> <p><em>Sourced from <a href="https://github.com/vercel/next.js/releases">next's releases</a>.</em></p>
> <blockquote>
> <h2>v16.4.1</h2>
> <p>This release contains security fixes for the following advisories:</p>
> <p>Critical:</p>
> <ul>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-673q-mjm6-r5xr">Unauthenticated Remote Code Execution in <code>use cache</code> functions returning typed arrays</a></li>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-2464-fhr4-w9xw">Unauthenticated Remote Code Execution in Image Optimization API when SVG files are used</a></li>
> </ul>
> <p>High:</p>
> <ul>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-p3m5-59mp-jv5r">Denial of Service in App Router using Server Actions</a></li>
> </ul>
> <h2>v16.4.0</h2>
> <p>Check out the <a href="https://nextjs.org/blog/next-16-4">16.4 announcement post</a> to get an overview of the changes.</p>
> <h3>Core Changes</h3>
> <ul>
> <li>Show compiler plugin warning in more situations: <a href="https://redirect.github.com/vercel/next.js/issues/75682">#75682</a></li>
> <li>fix(scripts): correct typo in rm.mjs error message: <a href="https://redirect.github.com/vercel/next.js/issues/87015">#87015</a></li>
> <li>docs: improve clarity and punctuation in README: <a href="https://redirect.github.com/vercel/next.js/issues/86096">#86096</a></li>
> <li>Fix debug build paths Pages Router support entries: <a href="https://redirect.github.com/vercel/next.js/issues/93529">#93529</a></li>
> <li>bundle-analyzer: record historical snapshots on each analyze run: <a href="https://redirect.github.com/vercel/next.js/issues/93520">#93520</a></li>
> <li>fix: detect proxy.ts correctly with compound pageExtensions: <a href="https://redirect.github.com/vercel/next.js/issues/93246">#93246</a></li>
> <li>feat(turbopack): support <code>false</code> values for <code>resolveAlias</code> config: <a href="https://redirect.github.com/vercel/next.js/issues/93331">#93331</a></li>
> </ul>
> <h3>Misc Changes</h3>
> <ul>
> <li>docs: correction to dynamicParams migration: <a href="https://redirect.github.com/vercel/next.js/issues/96624">#96624</a></li>
> <li>docs: proxy event argument: <a href="https://redirect.github.com/vercel/next.js/issues/96435">#96435</a></li>
> <li>docs: remove experimental note from runtime prefetching: <a href="https://redirect.github.com/vercel/next.js/issues/96615">#96615</a></li>
> <li>Preserve per-segment prefetching after dynamic navigation: <a href="https://redirect.github.com/vercel/next.js/issues/96583">#96583</a></li>
> <li>Rename static generation stream option to waitForAllReady: <a href="https://redirect.github.com/vercel/next.js/issues/96564">#96564</a></li>
> <li>Remove obsolete static generation plumbing: <a href="https://redirect.github.com/vercel/next.js/issues/96563">#96563</a></li>
> <li>[turbopack] Drop dead writes to <code>exports</code>: <a href="https://redirect.github.com/vercel/next.js/issues/96381">#96381</a></li>
> <li>[turbopack] Ignore writes to <code>exports</code> after a <code>module.exports = {}</code> writes: <a href="https://redirect.github.com/vercel/next.js/issues/96380">#96380</a></li>
> <li>[turbopack] Add test for sideEffects with optimizePackageImports: <a href="https://redirect.github.com/vercel/next.js/issues/96549">#96549</a></li>
> <li>[turbopack] Strip leading BOM before parsing CSS: <a href="https://redirect.github.com/vercel/next.js/issues/96678">#96678</a></li>
> <li>Upgrade React from <code>cbb046ab-20260731</code> to <code>7dfc7ccd-20260803</code>: <a href="https://redirect.github.com/vercel/next.js/issues/96550">#96550</a></li>
> <li>docs: use relative doc links in instant-navigation error pages: <a href="https://redirect.github.com/vercel/next.js/issues/96672">#96672</a></li>
> <li>Turbopack: terminate failed plugin worker threads: <a href="https://redirect.github.com/vercel/next.js/issues/96592">#96592</a></li>
> <li>Fix HTML-limited bot matching in prerender bypass rules: <a href="https://redirect.github.com/vercel/next.js/issues/96584">#96584</a></li>
> <li>[ci] Fix create_release_branch for new repo permissions: <a href="https://redirect.github.com/vercel/next.js/issues/96641">#96641</a></li>
> <li>test: skip action module instance deploy test: <a href="https://redirect.github.com/vercel/next.js/issues/96629">#96629</a></li>
> <li>docs: quote the dynamicParams build error in a blockquote: <a href="https://redirect.github.com/vercel/next.js/issues/96633">#96633</a></li>
> <li>[react-sync] Open pull requests as the bot that authors the commits: <a href="https://redirect.github.com/vercel/next.js/issues/96682">#96682</a></li>
> <li>[Bench] Fixes for pure Fizz bench: <a href="https://redirect.github.com/vercel/next.js/issues/96771">#96771</a></li>
> <li>Derive foreground cache revalidation from the consumer: <a href="https://redirect.github.com/vercel/next.js/issues/96731">#96731</a></li>
> <li>Fix race when navigating Back before hydration: <a href="https://redirect.github.com/vercel/next.js/issues/96252">#96252</a></li>
> <li>docs: present each Skill as steps in the AI agents guide: <a href="https://redirect.github.com/vercel/next.js/issues/96751">#96751</a></li>
> <li>Reuse completed cache entries for the rest of a request: <a href="https://redirect.github.com/vercel/next.js/issues/96727">#96727</a></li>
> <li>Upgrade React from <code>7dfc7ccd-20260803</code> to <code>11eddecd-20260805</code>: <a href="https://redirect.github.com/vercel/next.js/issues/96735">#96735</a></li>
> <li>Remove WorkStore execution mode: <a href="https://redirect.github.com/vercel/next.js/issues/96674">#96674</a></li>
> </ul>
> <!-- raw HTML omitted -->
> </blockquote>
> <p>... (truncated)</p>
> </details>
> <details>
> <summary>Commits</summary>
> <ul>
> <li><a href="https://github.com/vercel/next.js/commit/7217011ac0d689026884dd28536a0c7f3c98ba77"><code>7217011</code></a> v16.4.1</li>
> <li><a href="https://github.com/vercel/next.js/commit/1798e42be9f39f0ccf4a1854d8633d24906d1f20"><code>1798e42</code></a> [cd] Allow branch to get published</li>
> <li><a href="https://github.com/vercel/next.js/commit/9571ec899f063df6533351bec390ccb2cc0af6a3"><code>9571ec8</code></a> [lts-active][next/image] Bump <code>sharp</code> (<a href="https://redirect.github.com/vercel/next.js/issues/234">#234</a>)</li>
> <li><a href="https://github.com/vercel/next.js/commit/a4cea6aec5da89d116b8960e113189cf51745d2f"><code>a4cea6a</code></a> [lts-active][react] Improve Server Component transport protocol (<a href="https://redirect.github.com/vercel/next.js/issues/193">#193</a>)</li>
> <li><a href="https://github.com/vercel/next.js/commit/8df0d97d3f1443c9c38e3d91cf16c56359bcef42"><code>8df0d97</code></a> [lts-active][test] Backport various deploy test fixes (<a href="https://redirect.github.com/vercel/next.js/issues/100114">#100114</a>)</li>
> <li><a href="https://github.com/vercel/next.js/commit/ac9afcc37c2c28f299e2fa6b8b40e71bb7d5113b"><code>ac9afcc</code></a> [lts-active] Fix google tag manager e2e test, assume GTM 200s instead of 404i...</li>
> <li><a href="https://github.com/vercel/next.js/commit/e273d5b2e869d0be06c0e86f788e1594f9dd40cf"><code>e273d5b</code></a> v16.4.0</li>
> <li><a href="https://github.com/vercel/next.js/commit/fdf41d6f6315ebff3a7056d7e7f002b8e78749d4"><code>fdf41d6</code></a> [ai-upgrade] discover upgrade models and reasoning efforts from agent CLIs (#...</li>
> <li><a href="https://github.com/vercel/next.js/commit/c3e76ad9e49ac21d1667e4b8b2b6b3a3348d2975"><code>c3e76ad</code></a> v16.4.0-canary.63</li>
> <li><a href="https://github.com/vercel/next.js/commit/47c6cc8da0a35432bc964548ecfb5e1ba160b69c"><code>47c6cc8</code></a> Document next analyze export in the package bundling guide (<a href="https://redirect.github.com/vercel/next.js/issues/99735">#99735</a>)</li>
> <li>Additional commits viewable in <a href="https://github.com/vercel/next.js/compare/v16.3.7...v16.4.1">compare view</a></li>
> </ul>
> </details>
> <br />
>
>
> [![Dependabot compatibility score](https://dependabot-badges.githubapp.com/badges/compatibility_score?dependency-name=next&package-manager=npm_and_yarn&previous-version=16.3.7&new-version=16.4.1)](https://docs.github.com/en/github/managing-security-vulnerabilities/about-dependabot-security-updates#about-compatibility-scores)
>
> Dependabot will resolve any conflicts with this PR as long as you don't alter it yourself. You can also trigger a rebase manually by commenting `@dependabot rebase`.
>
> [//]: # (dependabot-automerge-start)
> [//]: # (dependabot-automerge-end)
>
> ---
>
> <details>
> <summary>Dependabot commands and options</summary>
> <br />
>
> You can trigger Dependabot actions by commenting on this PR:
> - `@dependabot rebase` will rebase this PR
> - `@dependabot recreate` will recreate this PR, overwriting any edits that have been made to it
> - `@dependabot show <dependency name> ignore conditions` will show all of the ignore conditions of the specified dependency
> - `@dependabot ignore this major version` will close this PR and stop Dependabot creating any more for this major version (unless you reopen the PR or upgrade to it yourself)
> - `@dependabot ignore this minor version` will close this PR and stop Dependabot creating any more for this minor version (unless you reopen the PR or upgrade to it yourself)
> - `@dependabot ignore this dependency` will close this PR and stop Dependabot creating any more for this dependency (unless you reopen the PR or upgrade to it yourself)
> You can disable automated security fix PRs for this repo from the [Security Alerts page](https://github.com/3yearsZhuang/CS-Web-Frontend/network/alerts).
>
> </details>

**讨论（1 条评论）**

- **dependabot[bot]** · 2026-11-17

> Superseded by #85.

---

## PR #83

**chore(deps): bump zod from 4.4.3 to 4.6.6**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-11-03 ｜ 关闭：2026-12-18
- 分支：`dependabot/npm_and_yarn/zod-4.6.6` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/83`

**正文**

> Bumps [zod](https://github.com/colinhacks/zod) from 4.4.3 to 4.6.6.
> <details>
> <summary>Release notes</summary>
> <p><em>Sourced from <a href="https://github.com/colinhacks/zod/releases">zod's releases</a>.</em></p>
> <blockquote>
> <h2>v4.6.6</h2>
> <blockquote>
> <p>Six malicious commits pushed to <code>main</code> on September 21 with a compromised git credential were reverted the same day in <a href="https://redirect.github.com/colinhacks/zod/issues/6620">#6620</a> and have since been removed from the history of <code>main</code>. None were ever published to npm. The npm provenance for 4.6.6 names 284243fb, the pre-rewrite copy of 9c219833 with identical contents.</p>
> </blockquote>
> <h2>Commits:</h2>
> <ul>
> <li>0cd3af5e9f50ad11bbcd4407a46a21b8848ba574 docs: load the en locale directly in Zod Mini</li>
> <li>9d5e60f162997b764b40d45aa02481888db50dea docs: import locales from zod/locales, not z.locales</li>
> <li>34a626f307871ecbb0123947559328dc52ed5e3e docs: tighten the z.locales tree-shaking note</li>
> <li>74304ce5b5796b5edb9a88ceb8e170b6ea3e82df release: stage npm versions instead of publishing them (<a href="https://redirect.github.com/colinhacks/zod/issues/6622">#6622</a>)</li>
> <li>b2ef983e0711ff6517d6020b021071e2e5653efa docs: add Code for Japan to bronze sponsors</li>
> <li>8fb2faf0584828a6a027d8279db36f6f52784462 docs: crop the Code for Japan logo and list it first in bronze</li>
> <li>bacad518c41610d654658172d325874bf0ee6290 docs: square the Code for Japan logo to match the other bronze tiles</li>
> <li>c42596bd1c87e941d7241d10e012c5c196adcc10 release: hold the run on the release-approval environment until the staged versions are approved (<a href="https://redirect.github.com/colinhacks/zod/issues/6638">#6638</a>)</li>
> <li>a2ba4a67986a3e6b2b131be30084a2f460d9ea67 fix(types): declare record output and input as members, not base type arguments (<a href="https://redirect.github.com/colinhacks/zod/issues/6645">#6645</a>)</li>
> <li>a0ebf970f2d752e5f58527cd2942ff48be4f46bd fix(v4): check array, set and map size bounds before parsing elements (<a href="https://redirect.github.com/colinhacks/zod/issues/6652">#6652</a>)</li>
> <li>529f78dd9431b07f49647fee3aa0819b3f8b66b7 4.6.6</li>
> <li>9c219833c3a3764fa1f1ea9c5ecec8254a63c0b1 ci: stage at verbose so a failed OIDC token exchange says why</li>
> </ul>
> <h2>v4.6.5</h2>
> <h2>Commits:</h2>
> <ul>
> <li>d2b135cfb7a3582b9eb515756b9166bcb9521f4a docs: add the 4.6.x patch highlights to the 4.6 post</li>
> <li>f1448f7cee00df9fe1e9ad84a000aa1828cc8bc1 docs: fold the 4.6.x patch highlights into the 4.6 post's own sections</li>
> <li>de65a5cb39ed22a507fac935788f718fa88d104f docs: lead the properties section with the check and add a Zod Mini tab (<a href="https://redirect.github.com/colinhacks/zod/issues/6598">#6598</a>)</li>
> <li>56222cd1532c07bcb91b67df529cab4c0a215330 feat(instanceof): key the .properties() shape off the instance type (<a href="https://redirect.github.com/colinhacks/zod/issues/6600">#6600</a>)</li>
> <li>ca0229a404818290e6cdcfefcd7eb2d04bcbb543 Revert &quot;feat: add z.currencyCode() over a vendored ISO 4217 list, refreshed weekly by CI (<a href="https://redirect.github.com/colinhacks/zod/issues/6595">#6595</a>)&quot;</li>
> <li>cc4cd4ee9c52fcaa10964e48cc144541e41a5ed9 Revert &quot;Revert &quot;feat: add z.currencyCode() over a vendored ISO 4217 list, refreshed weekly by CI (<a href="https://redirect.github.com/colinhacks/zod/issues/6595">#6595</a>)&quot;&quot;</li>
> <li>0f3f5ee3ca56c7574bf849e54f79e9a6e02562ee 4.6.5</li>
> <li>59bbc03e10c636b9eb3c393dfeb552819774ec21 chore: re-pin the integration peers to the workspace zod after the 4.6.5 bump</li>
> </ul>
> <h2>v4.6.4</h2>
> <p>A patch on top of <a href="https://github.com/colinhacks/zod/releases/tag/v4.6.3">4.6.3</a>.</p>
> <ul>
> <li><a href="https://github.com/colinhacks/zod/commit/d6bc1e30"><code>d6bc1e30</code></a> feat: add <code>z.currencyCode()</code> over a vendored ISO 4217 list, refreshed weekly by CI (<a href="https://redirect.github.com/colinhacks/zod/pull/6595">#6595</a>)</li>
> <li><a href="https://github.com/colinhacks/zod/commit/ad32d751"><code>ad32d751</code></a> perf: <code>z.url()</code> rejects an invalid URL with <code>URL.canParse()</code> instead of a throwing constructor, about 50x faster; fewer allocations on the validation path (<a href="https://redirect.github.com/colinhacks/zod/pull/6588">#6588</a>)</li>
> <li><a href="https://github.com/colinhacks/zod/commit/2bb08717"><code>2bb08717</code></a> chore: re-pin the integration peers to the workspace zod after the 4.6.4 bump</li>
> <li><a href="https://github.com/colinhacks/zod/commit/f6e1701a"><code>f6e1701a</code></a> chore(deps): bump next to 15.5.25 and vite to 7.3.6 (<a href="https://redirect.github.com/colinhacks/zod/pull/6153">#6153</a>)</li>
> </ul>
> <h2>v4.6.3</h2>
> <p>A patch on top of <a href="https://github.com/colinhacks/zod/releases/tag/v4.6.2">4.6.2</a>.</p>
> <ul>
> <li><a href="https://github.com/colinhacks/zod/commit/413cce9a"><code>413cce9a</code></a> fix(v4): make z.properties() a check again (<a href="https://redirect.github.com/colinhacks/zod/pull/6594">#6594</a>) — removes the standalone <code>z.properties()</code> schema from 4.6.0; <code>z.instanceof().properties()</code> and <code>.check(...z.properties())</code> are unchanged</li>
> <li><a href="https://github.com/colinhacks/zod/commit/75d63ee1"><code>75d63ee1</code></a> docs: show only the <code>.properties()</code> method form in the 4.6 post</li>
> <li><a href="https://github.com/colinhacks/zod/commit/46da9572"><code>46da9572</code></a> docs: match the error-message examples to what the parsers emit</li>
> </ul>
> <h2>v4.6.2</h2>
> <p>A patch on top of <a href="https://github.com/colinhacks/zod/releases/tag/v4.6.1">4.6.1</a>.</p>
> <ul>
> <li><a href="https://github.com/colinhacks/zod/commit/9446b5cc"><code>9446b5cc</code></a> fix: preserve undefined prefault outputs and object keys (<a href="https://redirect.github.com/colinhacks/zod/pull/6587">#6587</a>) — closes <a href="https://redirect.github.com/colinhacks/zod/issues/6585">#6585</a></li>
> <li><a href="https://github.com/colinhacks/zod/commit/0c483c58"><code>0c483c58</code></a> docs: the <a href="https://zod.dev/blog/zod-4-6">Zod 4.6 announcement post</a> (<a href="https://redirect.github.com/colinhacks/zod/pull/6546">#6546</a>)</li>
> </ul>
> <!-- raw HTML omitted -->
> </blockquote>
> <p>... (truncated)</p>
> </details>
> <details>
> <summary>Commits</summary>
> <ul>
> <li><a href="https://github.com/colinhacks/zod/commit/9c219833c3a3764fa1f1ea9c5ecec8254a63c0b1"><code>9c21983</code></a> ci: stage at verbose so a failed OIDC token exchange says why</li>
> <li><a href="https://github.com/colinhacks/zod/commit/529f78dd9431b07f49647fee3aa0819b3f8b66b7"><code>529f78d</code></a> 4.6.6</li>
> <li><a href="https://github.com/colinhacks/zod/commit/a0ebf970f2d752e5f58527cd2942ff48be4f46bd"><code>a0ebf97</code></a> fix(v4): check array, set and map size bounds before parsing elements (<a href="https://redirect.github.com/colinhacks/zod/issues/6652">#6652</a>)</li>
> <li><a href="https://github.com/colinhacks/zod/commit/a2ba4a67986a3e6b2b131be30084a2f460d9ea67"><code>a2ba4a6</code></a> fix(types): declare record output and input as members, not base type argumen...</li>
> <li><a href="https://github.com/colinhacks/zod/commit/c42596bd1c87e941d7241d10e012c5c196adcc10"><code>c42596b</code></a> release: hold the run on the release-approval environment until the staged ve...</li>
> <li><a href="https://github.com/colinhacks/zod/commit/bacad518c41610d654658172d325874bf0ee6290"><code>bacad51</code></a> docs: square the Code for Japan logo to match the other bronze tiles</li>
> <li><a href="https://github.com/colinhacks/zod/commit/8fb2faf0584828a6a027d8279db36f6f52784462"><code>8fb2faf</code></a> docs: crop the Code for Japan logo and list it first in bronze</li>
> <li><a href="https://github.com/colinhacks/zod/commit/b2ef983e0711ff6517d6020b021071e2e5653efa"><code>b2ef983</code></a> docs: add Code for Japan to bronze sponsors</li>
> <li><a href="https://github.com/colinhacks/zod/commit/74304ce5b5796b5edb9a88ceb8e170b6ea3e82df"><code>74304ce</code></a> release: stage npm versions instead of publishing them (<a href="https://redirect.github.com/colinhacks/zod/issues/6622">#6622</a>)</li>
> <li><a href="https://github.com/colinhacks/zod/commit/34a626f307871ecbb0123947559328dc52ed5e3e"><code>34a626f</code></a> docs: tighten the z.locales tree-shaking note</li>
> <li>Additional commits viewable in <a href="https://github.com/colinhacks/zod/compare/v4.4.3...v4.6.6">compare view</a></li>
> </ul>
> </details>
> <br />
>
>
> [![Dependabot compatibility score](https://dependabot-badges.githubapp.com/badges/compatibility_score?dependency-name=zod&package-manager=npm_and_yarn&previous-version=4.4.3&new-version=4.6.6)](https://docs.github.com/en/github/managing-security-vulnerabilities/about-dependabot-security-updates#about-compatibility-scores)
>
> You can trigger a rebase of this PR by commenting `@dependabot rebase`.
>
> [//]: # (dependabot-automerge-start)
> [//]: # (dependabot-automerge-end)
>
> ---
>
> <details>
> <summary>Dependabot commands and options</summary>
> <br />
>
> You can trigger Dependabot actions by commenting on this PR:
> - `@dependabot rebase` will rebase this PR
> - `@dependabot recreate` will recreate this PR, overwriting any edits that have been made to it
> - `@dependabot show <dependency name> ignore conditions` will show all of the ignore conditions of the specified dependency
> - `@dependabot ignore this major version` will close this PR and stop Dependabot creating any more for this major version (unless you reopen the PR or upgrade to it yourself)
> - `@dependabot ignore this minor version` will close this PR and stop Dependabot creating any more for this minor version (unless you reopen the PR or upgrade to it yourself)
> - `@dependabot ignore this dependency` will close this PR and stop Dependabot creating any more for this dependency (unless you reopen the PR or upgrade to it yourself)
> You can disable automated security fix PRs for this repo from the [Security Alerts page](https://github.com/3yearsZhuang/CS-Web-Frontend/network/alerts).
>
> </details>
>
> > **Note**
> > Automatic rebases have been disabled on this pull request as it has been open for over 30 days.

**讨论（2 条评论）**

- **3yearsZhuang** · 2026-12-18

> 已被 #96 涵盖（zod 升至 4.6.7 ≥ 4.6.6）。

- **dependabot[bot]** · 2026-12-18

> OK, I won't notify you again about this release, but will get in touch when a new version is available. If you'd rather skip all updates until the next major or minor version, let me know by commenting `@dependabot ignore this major version` or `@dependabot ignore this minor version`.
>
> If you change your mind, just re-open this PR and I'll resolve any conflicts on it.

---

## PR #84

**花了一些大白饭，喂了一只大肥鱼jv to py**

- 作者：`lamumumuuu` ｜ 状态：未合并关闭 ｜ 创建：2026-11-14 ｜ 关闭：2026-12-18
- 分支：`ceshi` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/84`

**正文**

（无正文）

**讨论（1 条评论）**

- **3yearsZhuang** · 2026-12-18

> 该 PR 包含全仓文件快照（+103,308 / -50,588 行，含 .next 构建缓存），描述为玩笑内容，与代码变更无关且处于冲突状态；本仓已转为历史归档仓，关闭。

---

## PR #85

**chore(deps): bump next from 16.3.7 to 16.4.5**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-11-17 ｜ 关闭：2026-12-18
- 分支：`dependabot/npm_and_yarn/next-16.4.5` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/85`

**正文**

> Bumps [next](https://github.com/vercel/next.js) from 16.3.7 to 16.4.5.
> <details>
> <summary>Release notes</summary>
> <p><em>Sourced from <a href="https://github.com/vercel/next.js/releases">next's releases</a>.</em></p>
> <blockquote>
> <h2>v16.4.5</h2>
> <p>This release contains security fixes for the following advisories:</p>
> <h2>Moderate</h2>
> <ul>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-mfr8-8qww-v76h">Cross-tenant sensitive information disclosure in Next.js 'use cache' when called through unstable_cache</a></li>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-vc7v-qv4w-wrv8">Cache leak across root param values in nested 'use cache' functions (follow-up)</a></li>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-vvgp-ww4w-46vf">Cache poisoning of shared fallback shells in Cache Components via request-supplied placeholder route params</a></li>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-rhh4-g77r-r9qj">Cross-user cache disclosure and poisoning in Next.js use cache with binary arguments</a></li>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-pc58-hwjq-p385">Cross-client response injection and disclosure in self-hosted Next.js applications forwarding fetched responses</a></li>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-7qx7-33qx-rqx2">SVG rejection bypass in Next.js image optimization</a></li>
> <li><a href="https://github.com/vercel/next.js/security/advisories/GHSA-f3mh-rxg3-f5g2">HttpOnly cookie exposure through internal response header on Next.js Edge runtime routes</a></li>
> </ul>
> <h2>v16.4.4</h2>
> <blockquote>
> <p>[!NOTE]
> This release is backporting bug fixes. It does <strong>not</strong> include all pending features/changes on canary. The <a href="https://nextjs.org/blog/upcoming-nextjs-security-release-november-2026">announced security released for November</a> will be published tomorrow.</p>
> </blockquote>
> <h3>Core Changes</h3>
> <ul>
> <li>[lts-active] test: disable the <code>reads fallback params after a client navigation</code> deployment test (<a href="https://redirect.github.com/vercel/next.js/issues/100668">#100668</a>)</li>
> <li>[lts-active] Reload on missed Turbopack startup CSS updates (<a href="https://redirect.github.com/vercel/next.js/issues/100619">#100619</a>)</li>
> <li>[lts-active] Revert &quot;Optimize strict module factory chunks (<a href="https://redirect.github.com/vercel/next.js/issues/98421">#98421</a>)&quot; (<a href="https://redirect.github.com/vercel/next.js/issues/100866">#100866</a>)</li>
> <li>[lts-active] Emit the Turbopack shared-runtime bootstrap in the PPR resume so it gets the CSP nonce (<a href="https://redirect.github.com/vercel/next.js/issues/100907">#100907</a>)</li>
> <li>[lts-active] [ci] Pin deploy test deployments to Node.js 22.x (<a href="https://redirect.github.com/vercel/next.js/issues/100886">#100886</a>)</li>
> <li>[lts-active] fix(analyze): use route summaries as the analyzer route index (<a href="https://redirect.github.com/vercel/next.js/issues/100974">#100974</a>)</li>
> <li>[lts-active] Use fast-jwt instead of jsonwebtoken (<a href="https://redirect.github.com/vercel/next.js/issues/100885">#100885</a>)</li>
> </ul>
> <h3>Credits</h3>
> <p>Huge thanks to <a href="https://github.com/icyJoseph"><code>@​icyJoseph</code></a>, <a href="https://github.com/mischnic"><code>@​mischnic</code></a>, <a href="https://github.com/wbinnssmith"><code>@​wbinnssmith</code></a>, <a href="https://github.com/lukesandberg"><code>@​lukesandberg</code></a>, and <a href="https://github.com/eps1lon"><code>@​eps1lon</code></a> for helping!</p>
> <h2>v16.4.3</h2>
> <blockquote>
> <p>[!NOTE]
> This release is backporting bug fixes. It does <strong>not</strong> include all pending features/changes on canary.</p>
> </blockquote>
> <h3>Core Changes</h3>
> <ul>
> <li>[lts-active] Fix extensionless Google font URLs in both bundlers (<a href="https://redirect.github.com/vercel/next.js/issues/100277">#100277</a>)</li>
> <li>[lts-active] Don't load the app-page runtime in proxy.ts (<a href="https://redirect.github.com/vercel/next.js/issues/100423">#100423</a>)</li>
> <li>[lts-active] Revert &quot;Turbopack: loader change invalidation (<a href="https://redirect.github.com/vercel/next.js/issues/95732">#95732</a>)&quot; (<a href="https://redirect.github.com/vercel/next.js/issues/100438">#100438</a>)</li>
> <li>[lts-active][cd] Gate release bot credentials behind GitHub environments (<a href="https://redirect.github.com/vercel/next.js/issues/100123">#100123</a>)</li>
> <li>[lts-active] test: Pin react-virtualized (<a href="https://redirect.github.com/vercel/next.js/issues/100545">#100545</a>)</li>
> <li>[lts-active][cd] Move release un-draft to a follow-up job in bot-autonomous (<a href="https://redirect.github.com/vercel/next.js/issues/100572">#100572</a>)</li>
> <li>[lts-active] Keep OpenTelemetry request traces together (<a href="https://redirect.github.com/vercel/next.js/issues/100349">#100349</a>, <a href="https://redirect.github.com/vercel/next.js/issues/100294">#100294</a>, <a href="https://redirect.github.com/vercel/next.js/issues/100324">#100324</a>, <a href="https://redirect.github.com/vercel/next.js/issues/100350">#100350</a>, <a href="https://redirect.github.com/vercel/next.js/issues/100552">#100552</a>, <a href="https://redirect.github.com/vercel/next.js/issues/100583">#100583</a>) (<a href="https://redirect.github.com/vercel/next.js/issues/100542">#100542</a>)</li>
> <li>[lts-active] Avoid loading standalone React in server bootstrap (<a href="https://redirect.github.com/vercel/next.js/issues/100610">#100610</a>)</li>
> </ul>
> <h3>Credits</h3>
> <p>Huge thanks to <a href="https://github.com/mischnic"><code>@​mischnic</code></a>, <a href="https://github.com/lukesandberg"><code>@​lukesandberg</code></a>, <a href="https://github.com/acdlite"><code>@​acdlite</code></a>, <a href="https://github.com/eps1lon"><code>@​eps1lon</code></a>, and <a href="https://github.com/sokra"><code>@​sokra</code></a> for helping!</p>
> <!-- raw HTML omitted -->
> </blockquote>
> <p>... (truncated)</p>
> </details>
> <details>
> <summary>Commits</summary>
> <ul>
> <li><a href="https://github.com/vercel/next.js/commit/4e5335a00314be7fbb2aace5e9be56a88e64e5a8"><code>4e5335a</code></a> v16.4.5</li>
> <li><a href="https://github.com/vercel/next.js/commit/809be725f033ec7aa4c658ba2b7a084cb039d1f2"><code>809be72</code></a> [lts-active] Strip internal middleware cookie headers from edge responses (<a href="https://redirect.github.com/vercel/next.js/issues/282">#282</a>)</li>
> <li><a href="https://github.com/vercel/next.js/commit/2842833be3a5a1e5fef0c5fb8c96df74742eef2a"><code>2842833</code></a> [lts-active] Fix stale compressed framing for forwarded fetch responses (<a href="https://redirect.github.com/vercel/next.js/issues/281">#281</a>)</li>
> <li><a href="https://github.com/vercel/next.js/commit/6596840a0fa3c2633735b05e41ca3d9ab01ece41"><code>6596840</code></a> [lts-active] [use cache] Fix cache key when binary args are used (<a href="https://redirect.github.com/vercel/next.js/issues/280">#280</a>)</li>
> <li><a href="https://github.com/vercel/next.js/commit/18eeffb5fabd91911852d44cf56948b3f2cbee04"><code>18eeffb</code></a> [lts-active] Fix shared shell poisoning from request-supplied placeholder par...</li>
> <li><a href="https://github.com/vercel/next.js/commit/e66e656e7d423a828bdca5f87e82cef7038c57a6"><code>e66e656</code></a> [lts-active] [next/image] Fix false-positive AVIF/HEIC detection (<a href="https://redirect.github.com/vercel/next.js/issues/278">#278</a>)</li>
> <li><a href="https://github.com/vercel/next.js/commit/d605874e5a4b8b6b7dca1b6e07bcabb44d0e2e5b"><code>d605874</code></a> [lts-active] Fix <code>unstable_cache</code> leaking cold <code>'use cache'</code> fills across roo...</li>
> <li><a href="https://github.com/vercel/next.js/commit/80c96ede21798d4ad54da12fe50d5b00a09b06e3"><code>80c96ed</code></a> [lts-active] Fix outer <code>'use cache'</code> entries reused across root param values ...</li>
> <li><a href="https://github.com/vercel/next.js/commit/b175f52b05a5f6c6c39ca72565ea178542be323b"><code>b175f52</code></a> v16.4.4</li>
> <li><a href="https://github.com/vercel/next.js/commit/ba4a4c161b982c615f5be9d50fe60732f3951add"><code>ba4a4c1</code></a> [lts-active] Use fast-jwt instead of jsonwebtoken (<a href="https://redirect.github.com/vercel/next.js/issues/100885">#100885</a>)</li>
> <li>Additional commits viewable in <a href="https://github.com/vercel/next.js/compare/v16.3.7...v16.4.5">compare view</a></li>
> </ul>
> </details>
> <br />
>
>
> [![Dependabot compatibility score](https://dependabot-badges.githubapp.com/badges/compatibility_score?dependency-name=next&package-manager=npm_and_yarn&previous-version=16.3.7&new-version=16.4.5)](https://docs.github.com/en/github/managing-security-vulnerabilities/about-dependabot-security-updates#about-compatibility-scores)
>
> You can trigger a rebase of this PR by commenting `@dependabot rebase`.
>
> [//]: # (dependabot-automerge-start)
> [//]: # (dependabot-automerge-end)
>
> ---
>
> <details>
> <summary>Dependabot commands and options</summary>
> <br />
>
> You can trigger Dependabot actions by commenting on this PR:
> - `@dependabot rebase` will rebase this PR
> - `@dependabot recreate` will recreate this PR, overwriting any edits that have been made to it
> - `@dependabot show <dependency name> ignore conditions` will show all of the ignore conditions of the specified dependency
> - `@dependabot ignore this major version` will close this PR and stop Dependabot creating any more for this major version (unless you reopen the PR or upgrade to it yourself)
> - `@dependabot ignore this minor version` will close this PR and stop Dependabot creating any more for this minor version (unless you reopen the PR or upgrade to it yourself)
> - `@dependabot ignore this dependency` will close this PR and stop Dependabot creating any more for this dependency (unless you reopen the PR or upgrade to it yourself)
> You can disable automated security fix PRs for this repo from the [Security Alerts page](https://github.com/3yearsZhuang/CS-Web-Frontend/network/alerts).
>
> </details>
>
> > **Note**
> > Automatic rebases have been disabled on this pull request as it has been open for over 30 days.

**讨论（1 条评论）**

- **3yearsZhuang** · 2026-12-18

> 已被 #96 涵盖（next 升至 16.5.3 ≥ 16.4.5）。

---

## PR #86

**chore(release): 同步 codex/storage-maintenance 至 main（v1.0.3 + 部署基线对齐）**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-17） ｜ 创建：2026-12-17 ｜ 关闭：2026-12-17
- 分支：`codex/storage-maintenance` → `main`
- 合并提交：`3f97a9326d518a6492c6d20349ce13bcdd48c1fd`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/86`

**正文**

> ## 概要
> 将 `codex/storage-maintenance` 合入 `main`，补齐 `main` 缺失的 21 个提交（BFF 契约类型化/认证写回修复、Rhine 对齐与设计验收、PG18+zhparser 部署基线、容器名 `cs-db` 统一、v1.0.3 版本同步）。
>
> ## 说明
> - 该分支为根仓 `FztbuCS-Project` main 当前 submodule 指针所指提交（`763554c` → 本次 release 提交 `50d6424`）所在分支。
> - 纯快进（fast-forward），无冲突。
>
> ## 验证
> - 根仓 `make check` 全绿（契约 198 路由 / 22 资源、模块命名、BFF 边界与文案、i18n、版本四源一致 1.0.3）。

---

## PR #87

**test(frontend): 契约同步（AG-P5-02 201 路由）+ W-3~W-7 模块专属测试**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-17） ｜ 创建：2026-12-17 ｜ 关闭：2026-12-17
- 分支：`chore/contract-sync-w3-w8-tests` → `main`
- 合并提交：`0ceb2c947da231e5066766f21040236a24eed1b3`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/87`

**正文**

> ## 概要
> - 契约快照同步至 201 路由 / 23 资源（AG-P5-02 agent-proposals），重生成 `backend-api.d.ts`
> - 新增 5 个模块测试文件 24 用例：工作台 widget 注册表、工作台 Schema 校验器、通知中心组件、学习助手 TrajectoryPanel、ApiUsage BFF 路由
>
> ## 验证
> - vitest 全量 68 文件 428 passed
> - tsc 零错误 / eslint 干净
> - 根仓 make check 全绿

---

## PR #88

**docs(frontend): 计划性章节迁出至根 plan.md**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-17） ｜ 创建：2026-12-17 ｜ 关闭：2026-12-17
- 分支：`docs/plan-consolidation-refs` → `main`
- 合并提交：`1e2e1e8077d0ff8b3fd3b32d1679bf7f769d14fa`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/88`

**正文**

> ## 概要
> - 删除 FrontDoc-01-Arch §7.2 技术债务、FrontDoc-Design-Unification-Plan §4 实施路线 / §6 待评审决策项 / §7.2 下一步行动（保留验收标准与结论章节）
> - 计划内容统一整合至根仓 plan.md
> - 更新 check-bff-copy 脚本与 ci.yml 中的旧待办文档引用
>
> ## 验证
> - 根仓 make check 全绿

---

## PR #89

**docs(frontend): 文档整理 P1（相对链接/断链修复/索引重建）**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-17） ｜ 创建：2026-12-17 ｜ 关闭：2026-12-17
- 分支：`docs/hygiene-wave1` → `main`
- 合并提交：`f3dd33981c18082b262d2cc9a96aed8437a39eb0`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/89`

**正文**

> ## 概要
> - 活跃文档 file:// 绝对路径改为相对链接（FrontDoc-01-Arch）
> - 修复 FrontDoc-03-Conv 2 处断链（RootDoc-UIStandard → FrontDoc-UID）
> - 清理 FrontDoc-01-Arch 文档残余表格（上次章节迁出遗留）
> - 重建 tools/docs/README.md 索引（9 篇文档全量登记，修正关联与命名约束）
>
> ## 验证
> - 根仓 make check 全绿（死链门禁已覆盖前后端 tools/docs）

---

## PR #90

**docs(frontend): 清理 README 失效锚点链接**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-17） ｜ 创建：2026-12-17 ｜ 关闭：2026-12-17
- 分支：`docs/readme-anchors` → `main`
- 合并提交：`97bc457cff4b08f6cdf2c5f7f3578ccb4238c4af`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/90`

**正文**

> 修复 README 中指向已删除章节的 3 处锚点（Markdown 编辑器 / MigEval §八 / i18n §9）；根仓死链门禁锚点警告清零。

---

## PR #91

**docs(frontend): 文档整理 P2 — 设计计划并入 05、Vue 迁移提案归档、边界声明**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-17） ｜ 创建：2026-12-17 ｜ 关闭：2026-12-17
- 分支：`docs/hygiene-wave2` → `main`
- 合并提交：`2cbaeac052ecb805c05b83969a9583daea56e579`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/91`

**正文**

> - FrontDoc-Design-Unification-Plan 全文并入 FrontDoc-05-DesignUnify §8 后删除
> - FrontDoc-04-Migration-Vue 归档至 tools/docs/archive 并加 ARCHIVED 页眉
> - FrontDoc-01-Arch 补 SSOT 分工声明
> - docs 索引与 README 引用同步
>
> 验证：根仓 make check 全绿（死链 0 错误 0 警告）

---

## PR #92

**docs(frontend): 文档整理 P3 — 版本页眉/失效命令/大文档目录**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-17） ｜ 创建：2026-12-17 ｜ 关闭：2026-12-17
- 分支：`docs/hygiene-wave3` → `main`
- 合并提交：`4c414632e8685e697e8620e53fb644b480112481`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/92`

**正文**

> - 6 篇活跃文档版本页眉校准至 1.0.3（2026-12-18 校准）
> - FrontDoc-03-Conv 失效 make 命令改为真实 pnpm 脚本（validate/test/test:e2e/test:coverage）
> - FrontDoc-UID / FrontDoc-03-Conv 增加目录（TOC）
> - 验证：根仓 make check 全绿，死链 0 错误 0 警告

---

## PR #93

**docs(frontend): 文档整理 P1 收尾 — 活跃文档标准状态行**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-17） ｜ 创建：2026-12-17 ｜ 关闭：2026-12-17
- 分支：`docs/hygiene-wave4` → `main`
- 合并提交：`abe898b548c1dcc66f5e17f9964848fcf83309c0`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/93`

**正文**

> 为 8 篇前端活跃文档插入标准状态行（状态/类型/Owner/校验日期）；根仓新增 check_docs_metadata 门禁并接入 make check-docs。验证：make check 全绿，死链 0 错误 0 警告。

---

## PR #94

**chore: 新增 PR 模板（文档影响勾选 + 验证清单）**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-17） ｜ 创建：2026-12-17 ｜ 关闭：2026-12-17
- 分支：`chore/pr-template` → `main`
- 合并提交：`fbeb5627bd962d1843d60cb967808cb7c4243b50`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/94`

**正文**

> 新增 .github/PULL_REQUEST_TEMPLATE.md，含文档影响必勾项与验证清单。

---

## PR #95

**chore: 收编原仓库 CS-Web-projects-TS 完整历史**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-18） ｜ 创建：2026-12-18 ｜ 关闭：2026-12-18
- 分支：`chore/merge-ts-original` → `main`
- 合并提交：`1d15f0118969b478be894a4a808ade26a955a752`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/95`

**正文**

> ## 变更说明
>
> 将 0.9.x 时代原仓库 `CS-Web-projects-TS`（2026-07-14 初始化 / 2026-08-01 冻结于 v0.9.1，67 提交）以 unrelated-history + `ours` 策略并入本仓历史图谱。
>
> - 两仓 git 历史不相交（本仓 2026-08-01 从零 init），无法普通 merge
> - `-s ours`：合并提交的工作树与 main 完全一致（`git diff main HEAD` 为空），零冲突零内容改动
> - 原仓库全部 67 提交（f748209…e0fba27）均可 `git checkout` 追溯
> - 合并后原仓库归档处置
>
> ## 变更类型
>
> - [x] chore / ci
> - [ ] feat 功能
> - [ ] fix 修复
> - [ ] docs 文档
> - [ ] refactor / perf / test
>
> ## 文档影响（MUST 勾选）
>
> - [x] 本 PR 不涉及文档变更
>
> ## 验证
>
> - [x] `git diff main HEAD` 为空（树一致，构建产物不受影响）
> - [x] 原仓历史提交对象可追溯（f748209 / bbba434 / e0fba27 均存在）

---

## PR #96

**fix(deps): 消除 Dependabot 全部 55 项漏洞告警**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-18） ｜ 创建：2026-12-18 ｜ 关闭：2026-12-18
- 分支：`fix/dependabot-alerts-20261218` → `main`
- 合并提交：`a9942ead312e176d1e9861e3afabb47d0305a492`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/96`

**正文**

> next/vite/zod/undici/cross-spawn/semver/minimatch/source-map-js 全部升至修复线；validate + vitest 全量绿。

---

## PR #97

**docs: 精简前端文档与索引，归档设计统一方案**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-18） ｜ 创建：2026-12-18 ｜ 关闭：2026-12-18
- 分支：`docs/simplify-frontend-docs` → `main`
- 合并提交：`779e6d28d24b512119e8ed2780d5ee12810d3a14`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/97`

**正文**

> 方向 A 文档精简（前端子仓部分）：
> - 6 篇活跃文档页眉统一为 1 行标准状态行（校验日期 2026-12-19）
> - FrontDoc-05-DesignUnify 归档至 archive/ 并标 ARCHIVED
> - 工作台审查模板移出文档目录至 .github/prompts/workbench-review.md
> - FrontDoc-Ops 移除重复附录 B；修正旧模板表述

---

## PR #98

**fix(e2e): 测试账号邮箱改用 example.com**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-18） ｜ 创建：2026-12-18 ｜ 关闭：2026-12-18
- 分支：`fix/e2e-email-domain` → `main`
- 合并提交：`13379c7c2cc9853db51912342aef7a28fd8c3c07`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/98`

**正文**

> email-validator 拒绝保留域名 @test.local，E2E globalSetup 创建测试账号 422；改为 @example.com（后端验证通过）。

---

## PR #99

**test(e2e): 修正过时用例（路由 / 按钮文案 / 胶囊侧栏 / cookie 名）**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-18） ｜ 创建：2026-12-18 ｜ 关闭：2026-12-18
- 分支：`fix/e2e-stale-tests` → `main`
- 合并提交：`36b9c733f6f3aeeee5098ea776325ad9ce78993b`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/99`

**正文**

> E2E nightly 剩余 7 项失败均为用例过时：
> - 发帖路由改为 /community/new（旧 /community/community/new）
> - 提交按钮文案为「发布内容 →」而非「发布主题」
> - cookie 名 production 为 __Host-auth_session
> - /tools 需登录；/about 胶囊侧栏需滚动触发

---

## PR #100

**test(e2e): 兼容 fztbu_access cookie 与无版块种子库**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-18） ｜ 创建：2026-12-18 ｜ 关闭：2026-12-18
- 分支：`fix/e2e-cookie-and-forum` → `main`
- 合并提交：`eb16aafd78af77f91199e6c305321c5e0115d142`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/100`

**正文**

> E2E 第二次修正：
> - cookie 名为 fztbu_access（非 auth_session）
> - 未登录发帖提示中英兼容
> - 新库无社区版块时 test.skip，不因无种子数据失败

---

## PR #101

**feat(frontend): 统一助手事件流、图片预检与活动月历**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-20） ｜ 创建：2026-12-20 ｜ 关闭：2026-12-20
- 分支：`codex/stream-reader` → `main`
- 合并提交：`13782d145b98ff56ba6e6865ca5955aa22387544`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/101`

**正文**

> 轻量助手按事件处理多行回复，头像与社区图片保留各自的格式和体积上限。月历按纯日期布局，修复时区跳日造成的活动错位。镜像安装阶段复制版本化的本地归档。
>
> ## 文档影响
>
> - [x] 已在 README 记录依赖及使用方式。
> - [x] 未手改 OpenAPI 快照或生成类型。
>
> ## 验证
>
> 已完成助手多行回复、头像与社区图片边界、月历翻月和跳日场景的本地验证。另核对冻结安装及各归档与依赖锁的一致性。完整 CI 以本 PR 的检查为准。
>
> 总仓单独更新前端指针，回退可恢复到 eb16aaf。
>
> ## 后续验证
>
> 补充完整会话回读、失败工具状态、头像和社区图片拒绝路径的测试。五份相关测试文件共 16 项通过。关联[总仓 #6](https://github.com/3yearsZhuang/CS-Web-Project/pull/6)。

---

## PR #102

**feat: 资源提交复用 Media，联通审核后下载和资源卡片**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-21） ｜ 创建：2026-12-21 ｜ 关闭：2026-12-21
- 分支：`codex/resource-media` → `main`
- 合并提交：`0a7acc8e01add182c1d350377aa503cfc0ecde4f`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/102`

**正文**

> 配合后端资源接口和总仓契约更新。保留链接方式、上传 201 状态和现有列表别名。36 项测试、类型检查、BFF 三项及改动范围 ESLint 通过。隔离 Chromium 加载实际弹窗、Hook、转发路由，使用测试身份与临时 PostgreSQL 验证上传一次、审核前 403、批准后下载原文。未连接生产环境。部署应先更新后端。

---

## PR #103

**fix(search): 防止清空或关闭后旧结果回填**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-12-21） ｜ 创建：2026-12-21 ｜ 关闭：2026-12-21
- 分支：`codex/p3-search` → `main`
- 合并提交：`05f2a43269d4979992479b28bda9dd7aedafd784`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/103`

**正文**

> 全站搜索接入随仓的 @3yearsz/search 0.1.0，保留 300 毫秒防抖、两字符阈值、请求路径和分组规则。请求透传 AbortSignal，即使上游忽略取消也会丢弃旧响应。补齐搜索框的组合框语义。
>
> 已在旧代码复现清空后的结果回填。新实现通过 4 项 Hook 测试、TypeScript 检查和改动文件 ESLint 检查。回退时一并恢复 Hook、请求封装、依赖和锁文件。
