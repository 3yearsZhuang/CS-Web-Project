# CS-Web-Frontend PR 归档 · 分卷 1（#1–#25）

> 状态：ARCHIVED（历史归档 · 2026-12-30）｜ 类型：History ｜ Owner：3yearsZ ｜ 校验日期：2026-12-30
> 已删除独立仓库 `3yearsZhuang/CS-Web-Frontend` 的 PR 记录（#1–#25）；分卷 1/4。总索引与统计见 [CS-Web-Frontend-PR-Archive.md](./CS-Web-Frontend-PR-Archive.md)。

---

## PR #1

**refactor: migrate frontend API routes to FastAPI BFF**

- 作者：`KashiwagiEri233` ｜ 状态：已合并（2026-08-05） ｜ 创建：2026-08-04 ｜ 关闭：2026-08-05
- 分支：`main` → `main`
- 合并提交：`10e0f671130b2e8c5cc347daa150ba1b8df33ae5`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/1`

**正文**

> ## Summary
>
> 将前端后端能力统一迁移为 FastAPI BFF 薄转发模式，前端 API Route Handler 不再直接访问本地数据库或业务 Service。
>
> Backend repository:
> https://github.com/KashiwagiEri233/CS-Web-Backend
>
> ## Changes
>
> - 新增 `src/shared/backend-client.ts`
>   - 注入 JWT Authorization
>   - HttpOnly access/refresh Cookie 管理
>   - 401 静默刷新并自动重试
>   - 后端 snake_case 响应转换为前端 camelCase 契约
>   - 统一错误处理与权限 key 映射
>
> - 将认证、用户、会话、公告、通知、入社申请、管理员、活动、社区和工具集 API 改为 BFF 转发
> - 适配社区 v2 API
>   - 统一 `/community/posts`
>   - 支持 topic/post 两种内容类型
>   - 支持关注、举报、草稿、评论、点赞、收藏和 Feed
> - 新增工具集 BFF 路由
>   - 考试
>   - 资源
>   - 任务
>   - 积分
>   - Auxilio
>   - 组件注册表
> - 新增 `backend-client` 单元测试
> - 更新 Docker 部署配置
>   - 增加后端和 PostgreSQL 服务
>   - 配置 `BACKEND_URL`
>   - 修正 Next.js `distDir: .build` 的镜像复制路径
>   - 增加根目录 `.dockerignore`
>
> ## Architecture
>
> ```text
> Browser
>   -> Next.js UI + BFF
>   -> FastAPI Backend
>   -> PostgreSQL

---

## PR #2

**chore(deps-dev): bump @playwright/test from 1.62.0 to 1.62.1**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-08-06 ｜ 关闭：2026-08-07
- 分支：`dependabot/npm_and_yarn/playwright/test-1.62.1` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/2`

**正文**

> Bumps [@playwright/test](https://github.com/microsoft/playwright) from 1.62.0 to 1.62.1.
> <details>
> <summary>Release notes</summary>
> <p><em>Sourced from <a href="https://github.com/microsoft/playwright/releases">@​playwright/test's releases</a>.</em></p>
> <blockquote>
> <h2>v1.62.1</h2>
> <h3>Bug Fixes</h3>
> <ul>
> <li><a href="https://redirect.github.com/microsoft/playwright/issues/41989">#41989</a> [Regression]: tsconfig &quot;extends&quot; bare specifier isn't resolved via node_modules walk-up like tsc (fatal since 1.62)</li>
> <li><a href="https://redirect.github.com/microsoft/playwright/issues/41998">#41998</a> [Regression]: directory-form tsconfig project references (&quot;path&quot;: &quot;../pkg&quot;) fail to resolve (fatal since 1.62)</li>
> <li><a href="https://redirect.github.com/microsoft/playwright/issues/41985">#41985</a> Accessibility snapshot drops button name when text is nested inside spans with aria-hidden SVG</li>
> <li><a href="https://redirect.github.com/microsoft/playwright/issues/42000">#42000</a> [Regression]: page.evaluate() arg of a branded primitive type (string &amp; { brand }) no longer type-checks since 1.62</li>
> <li><a href="https://redirect.github.com/microsoft/playwright/issues/42013">#42013</a> [BUG]Image-type actionable elements are not presented in the snapshot.</li>
> </ul>
> </blockquote>
> </details>
> <details>
> <summary>Commits</summary>
> <ul>
> <li><a href="https://github.com/microsoft/playwright/commit/26a9e470a7b3c7822084b09fb7f13902c5f37b51"><code>26a9e47</code></a> cherry-pick(<a href="https://redirect.github.com/microsoft/playwright/issues/42043">#42043</a>): docs: release notes for v1.62 Python, Java, and .NET (<a href="https://redirect.github.com/microsoft/playwright/issues/4">#4</a>...</li>
> <li><a href="https://github.com/microsoft/playwright/commit/0a81d5d09b10eeefe228fe745c3f80c7368a239b"><code>0a81d5d</code></a> cherry-pick(<a href="https://redirect.github.com/microsoft/playwright/issues/42040">#42040</a>): docs(release-notes): mention the isolated headless clipb...</li>
> <li><a href="https://github.com/microsoft/playwright/commit/83768264e64a821bcef9e634b8e5c33897f2b032"><code>8376826</code></a> cherry-pick(<a href="https://redirect.github.com/microsoft/playwright/issues/42034">#42034</a>): fix(aria): keep icon-only clickable elements in ai snaps...</li>
> <li><a href="https://github.com/microsoft/playwright/commit/66c5cc92a60ce20ab3abe779339e1f90d2e2e888"><code>66c5cc9</code></a> chore: mark v1.62.1 (<a href="https://redirect.github.com/microsoft/playwright/issues/42020">#42020</a>)</li>
> <li><a href="https://github.com/microsoft/playwright/commit/9672bc3f2a7098cb6a9791ca97222187363a3037"><code>9672bc3</code></a> cherry-pick(<a href="https://redirect.github.com/microsoft/playwright/issues/42009">#42009</a>): fix(types): support branded primitives in evaluate argum...</li>
> <li><a href="https://github.com/microsoft/playwright/commit/4325804427a214aa0c8c39bb1352f4ac4f712fd1"><code>4325804</code></a> cherry-pick(<a href="https://redirect.github.com/microsoft/playwright/issues/41988">#41988</a>): fix(aria): preserve names from collapsed text contributors</li>
> <li><a href="https://github.com/microsoft/playwright/commit/9632f8ecbc2accba140ea342f1070ccfdd5f5d41"><code>9632f8e</code></a> cherry-pick(<a href="https://redirect.github.com/microsoft/playwright/issues/42005">#42005</a>): fix(tsconfig): do not throw when &quot;extends&quot;/&quot;references&quot; ...</li>
> <li>See full diff in <a href="https://github.com/microsoft/playwright/compare/v1.62.0...v1.62.1">compare view</a></li>
> </ul>
> </details>
> <br />
>
>
> [![Dependabot compatibility score](https://dependabot-badges.githubapp.com/badges/compatibility_score?dependency-name=@playwright/test&package-manager=npm_and_yarn&previous-version=1.62.0&new-version=1.62.1)](https://docs.github.com/en/github/managing-security-vulnerabilities/about-dependabot-security-updates#about-compatibility-scores)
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
>
>
> </details>

**讨论（3 条评论）**

- **dependabot[bot]** · 2026-08-06

> ### Labels
>
> The following labels could not be found: `dependencies`, `security`. Please create them before Dependabot can add them to a pull request.
>
>
> Please fix the above issues or remove invalid values from `dependabot.yml`.

- **dependabot[bot]** · 2026-08-06

> Dependabot tried to update this pull request, but something went wrong. We're looking into it, but in the meantime you can retry the update by commenting `@dependabot recreate`.

- **dependabot[bot]** · 2026-08-07

> OK, I won't notify you again about this release, but will get in touch when a new version is available. If you'd rather skip all updates until the next major or minor version, let me know by commenting `@dependabot ignore this major version` or `@dependabot ignore this minor version`. You can also ignore all major, minor, or patch releases for a dependency by adding an [`ignore` condition](https://docs.github.com/en/code-security/supply-chain-security/configuration-options-for-dependency-updates#ignore) with the desired `update_types` to your config file.
>
> If you change your mind, just re-open this PR and I'll resolve any conflicts on it.

---

## PR #3

**chore(deps-dev): bump typescript from 5.9.3 to 7.0.2**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-08-06 ｜ 关闭：2026-08-07
- 分支：`dependabot/npm_and_yarn/typescript-7.0.2` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/3`

**正文**

> Bumps [typescript](https://github.com/microsoft/TypeScript) from 5.9.3 to 7.0.2.
> <details>
> <summary>Release notes</summary>
> <p><em>Sourced from <a href="https://github.com/microsoft/TypeScript/releases">typescript's releases</a>.</em></p>
> <blockquote>
> <h2>TypeScript 6.0.3</h2>
> <p>For release notes, check out the <a href="https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/">release announcement blog post</a>.</p>
> <ul>
> <li><a href="https://github.com/Microsoft/TypeScript/issues?utf8=%E2%9C%93&amp;q=milestone%3A%22TypeScript+6.0.0%22">fixed issues query for TypeScript 6.0.0 (Beta)</a>.</li>
> <li><a href="https://github.com/Microsoft/TypeScript/issues?utf8=%E2%9C%93&amp;q=milestone%3A%22TypeScript+6.0.1%22">fixed issues query for TypeScript 6.0.1 (RC)</a>.</li>
> <li><a href="https://github.com/Microsoft/TypeScript/issues?utf8=%E2%9C%93&amp;q=milestone%3A%22TypeScript+6.0.2%22">fixed issues query for TypeScript 6.0.2 (Stable)</a>.</li>
> <li><a href="https://github.com/Microsoft/TypeScript/issues?utf8=%E2%9C%93&amp;q=milestone%3A%22TypeScript+6.0.3%22">fixed issues query for TypeScript 6.0.3 (Stable)</a>.</li>
> </ul>
> <p>Downloads are available on:</p>
> <ul>
> <li><a href="https://www.npmjs.com/package/typescript">npm</a></li>
> </ul>
> <h2>TypeScript 6.0</h2>
> <p>For release notes, check out the <a href="https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/">release announcement blog post</a>.</p>
> <ul>
> <li><a href="https://github.com/Microsoft/TypeScript/issues?utf8=%E2%9C%93&amp;q=milestone%3A%22TypeScript+6.0.0%22">fixed issues query for TypeScript 6.0.0 (Beta)</a>.</li>
> <li><a href="https://github.com/Microsoft/TypeScript/issues?utf8=%E2%9C%93&amp;q=milestone%3A%22TypeScript+6.0.1%22">fixed issues query for TypeScript 6.0.1 (RC)</a>.</li>
> <li><a href="https://github.com/Microsoft/TypeScript/issues?utf8=%E2%9C%93&amp;q=milestone%3A%22TypeScript+6.0.2%22">fixed issues query for TypeScript 6.0.2 (Stable)</a>.</li>
> </ul>
> <p>Downloads are available on:</p>
> <ul>
> <li><a href="https://www.npmjs.com/package/typescript">npm</a></li>
> </ul>
> <h2>TypeScript 6.0 Beta</h2>
> <p>For release notes, check out the <a href="https://devblogs.microsoft.com/typescript/announcing-typescript-6-0-beta/">release announcement</a>.</p>
> <ul>
> <li><a href="https://github.com/Microsoft/TypeScript/issues?utf8=%E2%9C%93&amp;q=milestone%3A%22TypeScript+6.0.0%22+is%3Aclosed+">fixed issues query for Typescript 6.0.0 (Beta)</a>.</li>
> </ul>
> <p>Downloads are available on:</p>
> <ul>
> <li><a href="https://www.npmjs.com/package/typescript">npm</a></li>
> </ul>
> </blockquote>
> </details>
> <details>
> <summary>Commits</summary>
> <ul>
> <li>See full diff in <a href="https://github.com/microsoft/TypeScript/commits">compare view</a></li>
> </ul>
> </details>
> <details>
> <summary>Maintainer changes</summary>
> <p>This version was pushed to npm by <a href="https://www.npmjs.com/~microsoft1es">microsoft1es</a>, a new releaser for typescript since your current version.</p>
> </details>
> <br />

**讨论（2 条评论）**

- **dependabot[bot]** · 2026-08-06

> ### Labels
>
> The following labels could not be found: `dependencies`, `security`. Please create them before Dependabot can add them to a pull request.
>
>
> Please fix the above issues or remove invalid values from `dependabot.yml`.

- **dependabot[bot]** · 2026-08-07

> OK, I won't notify you again about this release, but will get in touch when a new version is available. If you'd rather skip all updates until the next major or minor version, let me know by commenting `@dependabot ignore this major version` or `@dependabot ignore this minor version`. You can also ignore all major, minor, or patch releases for a dependency by adding an [`ignore` condition](https://docs.github.com/en/code-security/supply-chain-security/configuration-options-for-dependency-updates#ignore) with the desired `update_types` to your config file.
>
> If you change your mind, just re-open this PR and I'll resolve any conflicts on it.

---

## PR #4

**chore(deps-dev): bump tailwindcss from 4.1.18 to 4.3.3**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-08-06 ｜ 关闭：2026-08-07
- 分支：`dependabot/npm_and_yarn/tailwindcss-4.3.3` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/4`

**正文**

> [//]: # (dependabot-start)
> ⚠️  **Dependabot is rebasing this PR** ⚠️ 
>
> Rebasing might not happen immediately, so don't worry if this takes some time.
>
> Note: if you make any changes to this PR yourself, they will take precedence over the rebase.
>
> ---
>
> [//]: # (dependabot-end)
>
> Bumps [tailwindcss](https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/tailwindcss) from 4.1.18 to 4.3.3.
> <details>
> <summary>Release notes</summary>
> <p><em>Sourced from <a href="https://github.com/tailwindlabs/tailwindcss/releases">tailwindcss's releases</a>.</em></p>
> <blockquote>
> <h2>v4.3.3</h2>
> <h3>Fixed</h3>
> <ul>
> <li>Support <code>--watch --poll[=ms]</code> in <code>@tailwindcss/cli</code> when filesystem events are unreliable or unavailable (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20297">#20297</a>)</li>
> <li>Canonicalization: match arbitrary hex colors against theme colors case-insensitively (e.g. <code>bg-[#fff]</code> and <code>bg-[#FFF]</code> → <code>bg-white</code>) (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20298">#20298</a>)</li>
> <li>Prevent Preflight from overriding Firefox's native <code>iframe:focus-visible</code> outline styles (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20292">#20292</a>)</li>
> <li>Ensure <code>theme('colors.foo')</code> in JS plugins resolves correctly when both <code>--color-foo</code> and <code>--color-foo-bar</code> exist (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20299">#20299</a>)</li>
> <li>Ensure fractional opacity modifiers work with named shadow sizes like <code>shadow-sm/12.5</code>, <code>text-shadow-sm/12.5</code>, <code>drop-shadow-sm/12.5</code>, and <code>inset-shadow-sm/12.5</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20302">#20302</a>)</li>
> <li>Parse selectors like <code>[data-foo]div</code> as two selectors instead of one (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20303">#20303</a>)</li>
> <li>Ensure <code>@tailwindcss/postcss</code> rebuilds when a preprocessor like Sass changes the input CSS without changing the input file on disk (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20310">#20310</a>)</li>
> <li>Ensure CSS nesting is handled even when Lightning CSS isn't run, such as in <code>@tailwindcss/browser</code> and Tailwind Play (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20124">#20124</a>)</li>
> <li>Prevent achromatic theme colors from shifting hue when mixed in polar color spaces like <code>oklch</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20314">#20314</a>)</li>
> <li>Ensure <code>--spacing(0)</code> is optimized to <code>0px</code> instead of <code>0</code> so it remains a <code>&lt;length&gt;</code> when used in <code>calc(…)</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20319">#20319</a>)</li>
> <li>Load <code>@parcel/watcher</code> only when needed in <code>@tailwindcss/cli --watch</code> mode, so one-off builds and <code>--watch --poll</code> work when <code>@parcel/watcher</code> can't be loaded (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20325">#20325</a>)</li>
> <li>Use explicit platform fonts instead of <code>system-ui</code> and <code>ui-sans-serif</code> so CJK text respects the page's <code>lang</code> attribute on Windows (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20318">#20318</a>)</li>
> <li>Prevent <code>@tailwindcss/upgrade</code> from rewriting ignored files when run from a subdirectory (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20329">#20329</a>)</li>
> <li>Ensure earlier <code>@source</code> rules pointing to nested files are scanned when later <code>@source</code> rules point to files in parent folders (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20335">#20335</a>)</li>
> <li>Prevent <code>@tailwindcss/vite</code> from triggering full page reloads when scanned files are processed by Vite but haven't been loaded as modules yet (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20336">#20336</a>)</li>
> </ul>
> <h2>v4.3.2</h2>
> <h3>Fixed</h3>
> <ul>
> <li>Support bare spacing values for <code>auto-rows-*</code> and <code>auto-cols-*</code> utilities (e.g. <code>auto-rows-12</code> and <code>auto-cols-16</code>) (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20229">#20229</a>)</li>
> <li>Prevent <code>@tailwindcss/cli</code> in <code>--watch</code> mode from crashing on Windows when <code>@source</code> points to a directory that doesn't exist (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20242">#20242</a>)</li>
> <li>Prevent <code>@tailwindcss/vite</code> from crashing in Deno v2.8.x when <code>context.parentURL</code> is not a valid URL (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20245">#20245</a>)</li>
> <li>Ensure <code>@tailwindcss/cli</code> in <code>--watch</code> mode rebuilds when the input CSS file changes in an ignored directory (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20246">#20246</a>)</li>
> <li>Allow <code>@variant</code> rules used in <code>addBase(…)</code> to use custom variants defined later (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20247">#20247</a>)</li>
> <li>Prevent <code>@tailwindcss/vite</code> from crashing during HMR when scanned files or directories are deleted (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20259">#20259</a>)</li>
> <li>Generate <code>font-size</code> instead of <code>color</code> declarations for <code>text-[--spacing(…)]</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20260">#20260</a>)</li>
> <li>Prevent <code>@source</code> patterns from scanning unrelated sibling files and folders (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20263">#20263</a>)</li>
> <li>Extract class candidates adjacent to Template Toolkit delimiters like <code>%]…[%</code> in <code>.tt</code>, <code>.tt2</code>, and <code>.tx</code> files (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20269">#20269</a>)</li>
> <li>Extract class candidates from conditional Maud syntax like <code>p.text-black[condition]</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20269">#20269</a>)</li>
> <li>Prevent <code>@position-try</code> rules from triggering unknown at-rule warnings when optimizing CSS (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20277">#20277</a>)</li>
> <li>Support class suggestions for named opacity modifiers from <code>--opacity</code> theme values (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20287">#20287</a>)</li>
> <li>Prevent type errors in <code>@tailwindcss/postcss</code> when used with newer PostCSS patch releases (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20289">#20289</a>)</li>
> </ul>
> <h2>v4.3.1</h2>
> <h3>Added</h3>
> <ul>
> <li>Add <code>--silent</code> option to suppress output in <code>@tailwindcss/cli</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20100">#20100</a>)</li>
> </ul>
> <h3>Fixed</h3>
> <ul>
> <li>Remove deprecation warnings by using <code>Module#registerHooks</code> instead of <code>Module#register</code> on Node 26+ (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20028">#20028</a>)</li>
> <li>Canonicalization: don't crash when plugin utilities throw for unsupported values (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20052">#20052</a>)</li>
> <li>Allow <code>@apply</code> to be used with CSS mixins (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/19427">#19427</a>)</li>
> <li>Ensure <code>not-*</code> correctly negates <code>@container</code> queries, including <code>style(…)</code> queries (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20059">#20059</a>)</li>
> <li>Ensure <code>drop-shadow-*</code> color utilities work with custom shadow values containing <code>calc(…)</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20080">#20080</a>)</li>
> <li>Fix 'Sourcemap is likely to be incorrect' warnings when using <code>@tailwindcss/vite</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20103">#20103</a>)</li>
> <li>Ensure <code>@tailwindcss/webpack</code> can be installed in Rspack projects without requiring <code>webpack</code> as a peer dependency (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20027">#20027</a>)</li>
> </ul>
> <!-- raw HTML omitted -->
> </blockquote>
> <p>... (truncated)</p>
> </details>
> <details>
> <summary>Changelog</summary>
> <p><em>Sourced from <a href="https://github.com/tailwindlabs/tailwindcss/blob/main/CHANGELOG.md">tailwindcss's changelog</a>.</em></p>
> <blockquote>
> <h2>[4.3.3] - 2026-07-16</h2>
> <h3>Fixed</h3>
> <ul>
> <li>Support <code>--watch --poll[=ms]</code> in <code>@tailwindcss/cli</code> when filesystem events are unreliable or unavailable (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20297">#20297</a>)</li>
> <li>Canonicalization: match arbitrary hex colors against theme colors case-insensitively (e.g. <code>bg-[#fff]</code> and <code>bg-[#FFF]</code> → <code>bg-white</code>) (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20298">#20298</a>)</li>
> <li>Prevent Preflight from overriding Firefox's native <code>iframe:focus-visible</code> outline styles (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20292">#20292</a>)</li>
> <li>Ensure <code>theme('colors.foo')</code> in JS plugins resolves correctly when both <code>--color-foo</code> and <code>--color-foo-bar</code> exist (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20299">#20299</a>)</li>
> <li>Ensure fractional opacity modifiers work with named shadow sizes like <code>shadow-sm/12.5</code>, <code>text-shadow-sm/12.5</code>, <code>drop-shadow-sm/12.5</code>, and <code>inset-shadow-sm/12.5</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20302">#20302</a>)</li>
> <li>Parse selectors like <code>[data-foo]div</code> as two selectors instead of one (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20303">#20303</a>)</li>
> <li>Ensure <code>@tailwindcss/postcss</code> rebuilds when a preprocessor like Sass changes the input CSS without changing the input file on disk (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20310">#20310</a>)</li>
> <li>Ensure CSS nesting is handled even when Lightning CSS isn't run, such as in <code>@tailwindcss/browser</code> and Tailwind Play (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20124">#20124</a>)</li>
> <li>Prevent achromatic theme colors from shifting hue when mixed in polar color spaces like <code>oklch</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20314">#20314</a>)</li>
> <li>Ensure <code>--spacing(0)</code> is optimized to <code>0px</code> instead of <code>0</code> so it remains a <code>&lt;length&gt;</code> when used in <code>calc(…)</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20319">#20319</a>)</li>
> <li>Load <code>@parcel/watcher</code> only when needed in <code>@tailwindcss/cli --watch</code> mode, so one-off builds and <code>--watch --poll</code> work when <code>@parcel/watcher</code> can't be loaded (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20325">#20325</a>)</li>
> <li>Use explicit platform fonts instead of <code>system-ui</code> and <code>ui-sans-serif</code> so CJK text respects the page's <code>lang</code> attribute on Windows (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20318">#20318</a>)</li>
> <li>Prevent <code>@tailwindcss/upgrade</code> from rewriting ignored files when run from a subdirectory (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20329">#20329</a>)</li>
> <li>Ensure earlier <code>@source</code> rules pointing to nested files are scanned when later <code>@source</code> rules point to files in parent folders (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20335">#20335</a>)</li>
> <li>Prevent <code>@tailwindcss/vite</code> from triggering full page reloads when scanned files are processed by Vite but haven't been loaded as modules yet (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20336">#20336</a>)</li>
> </ul>
> <h2>[4.3.2] - 2026-06-26</h2>
> <h3>Fixed</h3>
> <ul>
> <li>Support bare spacing values for <code>auto-rows-*</code> and <code>auto-cols-*</code> utilities (e.g. <code>auto-rows-12</code> and <code>auto-cols-16</code>) (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20229">#20229</a>)</li>
> <li>Prevent <code>@tailwindcss/cli</code> in <code>--watch</code> mode from crashing on Windows when <code>@source</code> points to a directory that doesn't exist (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20242">#20242</a>)</li>
> <li>Prevent <code>@tailwindcss/vite</code> from crashing in Deno v2.8.x when <code>context.parentURL</code> is not a valid URL (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20245">#20245</a>)</li>
> <li>Ensure <code>@tailwindcss/cli</code> in <code>--watch</code> mode rebuilds when the input CSS file changes in an ignored directory (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20246">#20246</a>)</li>
> <li>Allow <code>@variant</code> rules used in <code>addBase(…)</code> to use custom variants defined later (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20247">#20247</a>)</li>
> <li>Prevent <code>@tailwindcss/vite</code> from crashing during HMR when scanned files or directories are deleted (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20259">#20259</a>)</li>
> <li>Generate <code>font-size</code> instead of <code>color</code> declarations for <code>text-[--spacing(…)]</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20260">#20260</a>)</li>
> <li>Prevent <code>@source</code> patterns from scanning unrelated sibling files and folders (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20263">#20263</a>)</li>
> <li>Extract class candidates adjacent to Template Toolkit delimiters like <code>%]…[%</code> in <code>.tt</code>, <code>.tt2</code>, and <code>.tx</code> files (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20269">#20269</a>)</li>
> <li>Extract class candidates from conditional Maud syntax like <code>p.text-black[condition]</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20269">#20269</a>)</li>
> <li>Prevent <code>@position-try</code> rules from triggering unknown at-rule warnings when optimizing CSS (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20277">#20277</a>)</li>
> <li>Support class suggestions for named opacity modifiers from <code>--opacity</code> theme values (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20287">#20287</a>)</li>
> <li>Prevent type errors in <code>@tailwindcss/postcss</code> when used with newer PostCSS patch releases (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20289">#20289</a>)</li>
> </ul>
> <h2>[4.3.1] - 2026-06-12</h2>
> <h3>Added</h3>
> <ul>
> <li>Add <code>--silent</code> option to suppress output in <code>@tailwindcss/cli</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20100">#20100</a>)</li>
> </ul>
> <h3>Fixed</h3>
> <ul>
> <li>Remove deprecation warnings by using <code>Module#registerHooks</code> instead of <code>Module#register</code> on Node 26+ (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20028">#20028</a>)</li>
> <li>Canonicalization: don't crash when plugin utilities throw for unsupported values (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20052">#20052</a>)</li>
> <li>Allow <code>@apply</code> to be used with CSS mixins (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/19427">#19427</a>)</li>
> <li>Ensure <code>not-*</code> correctly negates <code>@container</code> queries, including <code>style(…)</code> queries (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20059">#20059</a>)</li>
> </ul>
> <!-- raw HTML omitted -->
> </blockquote>
> <p>... (truncated)</p>
> </details>
> <details>
> <summary>Commits</summary>
> <ul>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/c2b24dd15fed1c59dd521bd86082f520c9f5ad0d"><code>c2b24dd</code></a> 4.3.3 (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/tailwindcss/issues/20334">#20334</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/e48c5e80473c25fe5a27fe267fbaf4f6512424a3"><code>e48c5e8</code></a> Fix weird character rendering on Windows with Japanese locale (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/tailwindcss/issues/20318">#20318</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/35a3e9c5159bea77af0d48f0c8849279211cc7e9"><code>35a3e9c</code></a> Always produce <code>\&lt;length&gt;</code> value when optimizing <code>--spacing(0)</code> (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/tailwindcss/issues/20319">#20319</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/4af47fbe942245fd05ad8cd4776c2dbd27237bee"><code>4af47fb</code></a> Fix hues in achromatic theme colors to be <code>none</code> (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/tailwindcss/issues/20314">#20314</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/5835691d210b1c530160c844a562c36fa5fcbdb3"><code>5835691</code></a> Handle CSS nesting natively (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/tailwindcss/issues/20124">#20124</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/67c745efde4c6b36879e812b4c3d9250f7e0b31e"><code>67c745e</code></a> Fix bug in attribute selector parsing (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/tailwindcss/issues/20303">#20303</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/2683903b86d695f9c2647a06eb58bd96ade1eaee"><code>2683903</code></a> Support fractional opacity modifiers for named shadow sizes (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/tailwindcss/issues/20302">#20302</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/04588b1e8f3dbc856d8a3fad97c460bee689dbf3"><code>04588b1</code></a> Fix theme() in JS plugins returning unresolved object instead of DEFAULT valu...</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/b53fa096c92d830fc64b7cf69581496242583446"><code>b53fa09</code></a> fix: exclude iframes from focus-visible auto outline in Preflight (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/tailwindcss/issues/20292">#20292</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/ef79119d4e2b8b0f37710e736605bd0b3419afb7"><code>ef79119</code></a> Bump dependencies (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/tailwindcss/issues/20300">#20300</a>)</li>
> <li>Additional commits viewable in <a href="https://github.com/tailwindlabs/tailwindcss/commits/v4.3.3/packages/tailwindcss">compare view</a></li>
> </ul>
> </details>
> <details>
> <summary>Maintainer changes</summary>
> <p>This version was pushed to npm by <a href="https://www.npmjs.com/~GitHub%20Actions">GitHub Actions</a>, a new releaser for tailwindcss since your current version.</p>
> </details>
> <br />
>
>
> [![Dependabot compatibility score](https://dependabot-badges.githubapp.com/badges/compatibility_score?dependency-name=tailwindcss&package-manager=npm_and_yarn&previous-version=4.1.18&new-version=4.3.3)](https://docs.github.com/en/github/managing-security-vulnerabilities/about-dependabot-security-updates#about-compatibility-scores)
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
>
>
> </details>

**讨论（2 条评论）**

- **dependabot[bot]** · 2026-08-06

> ### Labels
>
> The following labels could not be found: `dependencies`, `security`. Please create them before Dependabot can add them to a pull request.
>
>
> Please fix the above issues or remove invalid values from `dependabot.yml`.

- **dependabot[bot]** · 2026-08-07

> OK, I won't notify you again about this release, but will get in touch when a new version is available. If you'd rather skip all updates until the next major or minor version, let me know by commenting `@dependabot ignore this major version` or `@dependabot ignore this minor version`. You can also ignore all major, minor, or patch releases for a dependency by adding an [`ignore` condition](https://docs.github.com/en/code-security/supply-chain-security/configuration-options-for-dependency-updates#ignore) with the desired `update_types` to your config file.
>
> If you change your mind, just re-open this PR and I'll resolve any conflicts on it.

---

## PR #5

**chore(deps): bump better-sqlite3 from 12.11.1 to 13.0.2**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-08-06 ｜ 关闭：2026-08-07
- 分支：`dependabot/npm_and_yarn/better-sqlite3-13.0.2` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/5`

**正文**

> Bumps [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) from 12.11.1 to 13.0.2.
> <details>
> <summary>Release notes</summary>
> <p><em>Sourced from <a href="https://github.com/WiseLibs/better-sqlite3/releases">better-sqlite3's releases</a>.</em></p>
> <blockquote>
> <h2>v13.0.2</h2>
> <h2>What's Changed</h2>
> <ul>
> <li>add gypfile option to package.json by <a href="https://github.com/neoxpert"><code>@​neoxpert</code></a> in <a href="https://redirect.github.com/WiseLibs/better-sqlite3/pull/1505">WiseLibs/better-sqlite3#1505</a></li>
> <li>Update SQLite to version 3.53.4 by <a href="https://github.com/JoshuaWise"><code>@​JoshuaWise</code></a> in <a href="https://redirect.github.com/WiseLibs/better-sqlite3/pull/1506">WiseLibs/better-sqlite3#1506</a></li>
> <li>validate the parameters of table properly by <a href="https://github.com/theosotr"><code>@​theosotr</code></a> in <a href="https://redirect.github.com/WiseLibs/better-sqlite3/pull/1504">WiseLibs/better-sqlite3#1504</a></li>
> <li>fix: this dependabot configuration does not set a co... in... by <a href="https://github.com/anupamme"><code>@​anupamme</code></a> in <a href="https://redirect.github.com/WiseLibs/better-sqlite3/pull/1508">WiseLibs/better-sqlite3#1508</a></li>
> <li>fixed process aborting from terminating worker threads (<a href="https://redirect.github.com/WiseLibs/better-sqlite3/issues/1507">WiseLibs/better-sqlite3#1507</a>)</li>
> </ul>
> <h2>New Contributors</h2>
> <ul>
> <li><a href="https://github.com/theosotr"><code>@​theosotr</code></a> made their first contribution in <a href="https://redirect.github.com/WiseLibs/better-sqlite3/pull/1504">WiseLibs/better-sqlite3#1504</a></li>
> <li><a href="https://github.com/anupamme"><code>@​anupamme</code></a> made their first contribution in <a href="https://redirect.github.com/WiseLibs/better-sqlite3/pull/1508">WiseLibs/better-sqlite3#1508</a></li>
> </ul>
> <p><strong>Full Changelog</strong>: <a href="https://github.com/WiseLibs/better-sqlite3/compare/v13.0.1...v13.0.2">https://github.com/WiseLibs/better-sqlite3/compare/v13.0.1...v13.0.2</a></p>
> <h2>v13.0.1</h2>
> <p><strong>Full Changelog</strong>: <a href="https://github.com/WiseLibs/better-sqlite3/compare/v13.0.0...v13.0.1">https://github.com/WiseLibs/better-sqlite3/compare/v13.0.0...v13.0.1</a></p>
> <p>Fixed a regression in parameter binding where it would be overly strict and reject plain objects from other realms (e.g., in jest tests).</p>
> <h2>v13.0.0</h2>
> <p>Version <code>13.0.0</code> marks a major milestone, as it's the first version of <code>better-sqlite3</code> to run on <a href="https://nodejs.org/api/n-api.html">the N-API</a>. This means prebuilt binaries should theoretically work across different versions of Node.js and Electron, and perhaps even other runtimes like Bun. As a result, we've removed the deprecated <a href="https://www.npmjs.com/package/prebuild-install"><code>prebuild-install</code></a> dependency, and now prebuilt binaries are published directly with the <code>better-sqlite3</code> code itself. If your platform/architecture doesn't have a prebuilt binary, it should compile during install as before.</p>
> <h2>What's Changed</h2>
> <ul>
> <li>Refactored codebase to use node-addon-api by <a href="https://github.com/JoshuaWise"><code>@​JoshuaWise</code></a> in <a href="https://redirect.github.com/WiseLibs/better-sqlite3/pull/1498">WiseLibs/better-sqlite3#1498</a></li>
> <li>Added a new <a href="https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md#explainstring---array-of-rows"><code>db.explain()</code></a> method, for running EXPLAIN queries without needing to supply bound parameters.</li>
> <li>Added a new <a href="https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md#tostring---string"><code>preparedStatement.toString()</code></a> method, for getting the expanded SQL of a prepared statement.</li>
> <li>Fix <code>SqliteError</code> cross-realm and <code>Error.isError</code> compatibility by <a href="https://github.com/dennismutuku2005"><code>@​dennismutuku2005</code></a> in <a href="https://redirect.github.com/WiseLibs/better-sqlite3/pull/1473">WiseLibs/better-sqlite3#1473</a></li>
> </ul>
> <h2>New Contributors</h2>
> <ul>
> <li><a href="https://github.com/dennismutuku2005"><code>@​dennismutuku2005</code></a> made their first contribution in <a href="https://redirect.github.com/WiseLibs/better-sqlite3/pull/1473">WiseLibs/better-sqlite3#1473</a></li>
> </ul>
> <p><strong>Full Changelog</strong>: <a href="https://github.com/WiseLibs/better-sqlite3/compare/v12.12.0...v13.0.0">https://github.com/WiseLibs/better-sqlite3/compare/v12.12.0...v13.0.0</a></p>
> <h2>v12.12.0</h2>
> <h2>What's Changed</h2>
> <blockquote>
> <p>[!WARNING]</p>
> <h2>BREAKING: Starting with Electron v43, binary assets will require glibc 2.41 or higher on Linux hosts.</h2>
> </blockquote>
> <ul>
> <li>Update SQLite to version 3.53.3 by <a href="https://github.com/JoshuaWise"><code>@​JoshuaWise</code></a> in <a href="https://redirect.github.com/WiseLibs/better-sqlite3/pull/1492">WiseLibs/better-sqlite3#1492</a></li>
> <li>Utilize node:20-trixie for Electron v43 and onwards by <a href="https://github.com/neoxpert"><code>@​neoxpert</code></a> in <a href="https://redirect.github.com/WiseLibs/better-sqlite3/pull/1495">WiseLibs/better-sqlite3#1495</a></li>
> </ul>
> <p><strong>Full Changelog</strong>: <a href="https://github.com/WiseLibs/better-sqlite3/compare/v12.11.2...v12.12.0">https://github.com/WiseLibs/better-sqlite3/compare/v12.11.2...v12.12.0</a></p>
> <h2>v12.11.2</h2>
> <h2>What's Changed</h2>
> <ul>
> <li>Add support for electron v43 prebuilds by <a href="https://github.com/m4heshd"><code>@​m4heshd</code></a> in <a href="https://redirect.github.com/WiseLibs/better-sqlite3/pull/1490">WiseLibs/better-sqlite3#1490</a></li>
> </ul>
> <!-- raw HTML omitted -->
> </blockquote>
> <p>... (truncated)</p>
> </details>
> <details>
> <summary>Commits</summary>
> <ul>
> <li><a href="https://github.com/WiseLibs/better-sqlite3/commit/569e85ad031515d665c18c601da20d1915675ee5"><code>569e85a</code></a> 13.0.2</li>
> <li><a href="https://github.com/WiseLibs/better-sqlite3/commit/df1324b30bc0d5bd1f18c7438d9c5c5e114b66a8"><code>df1324b</code></a> fix: this dependabot configuration does not set a co... in... (<a href="https://redirect.github.com/WiseLibs/better-sqlite3/issues/1508">#1508</a>)</li>
> <li><a href="https://github.com/WiseLibs/better-sqlite3/commit/b9fbe5fd358a52b9b044c9b1fc2b5f292ea89727"><code>b9fbe5f</code></a> fixed segfault from making calls while worker thread is terminating</li>
> <li><a href="https://github.com/WiseLibs/better-sqlite3/commit/71707c45b8442d0cac74014ef92647287e0c43e1"><code>71707c4</code></a> validate the parameters of table properly (<a href="https://redirect.github.com/WiseLibs/better-sqlite3/issues/1504">#1504</a>)</li>
> <li><a href="https://github.com/WiseLibs/better-sqlite3/commit/6478c9926f40d219d1d7d678d5df77a1a874c26c"><code>6478c99</code></a> Update SQLite to version 3.53.4 (<a href="https://redirect.github.com/WiseLibs/better-sqlite3/issues/1506">#1506</a>)</li>
> <li><a href="https://github.com/WiseLibs/better-sqlite3/commit/6d240340a7e63380e0f1d0ffdd5566ee6934528d"><code>6d24034</code></a> add gypfile option to package.json (<a href="https://redirect.github.com/WiseLibs/better-sqlite3/issues/1505">#1505</a>)</li>
> <li><a href="https://github.com/WiseLibs/better-sqlite3/commit/ab6232e7105810a865de20ce47340f78072fe0b6"><code>ab6232e</code></a> fixed typo in docs</li>
> <li><a href="https://github.com/WiseLibs/better-sqlite3/commit/57d751c81b01dc14b60e7599e367bac2c89a306f"><code>57d751c</code></a> updated readme</li>
> <li><a href="https://github.com/WiseLibs/better-sqlite3/commit/6efdbc5f28230725a97a6d0d43389cc8eaaed0d9"><code>6efdbc5</code></a> 13.0.1</li>
> <li><a href="https://github.com/WiseLibs/better-sqlite3/commit/32ee0ab513aea10e6ddcd5a9bc5b1c5c18e17624"><code>32ee0ab</code></a> Merge remote-tracking branch 'origin/master'</li>
> <li>Additional commits viewable in <a href="https://github.com/WiseLibs/better-sqlite3/compare/v12.11.1...v13.0.2">compare view</a></li>
> </ul>
> </details>
> <br />

**讨论（2 条评论）**

- **dependabot[bot]** · 2026-08-06

> ### Labels
>
> The following labels could not be found: `dependencies`, `security`. Please create them before Dependabot can add them to a pull request.
>
>
> Please fix the above issues or remove invalid values from `dependabot.yml`.

- **dependabot[bot]** · 2026-08-07

> OK, I won't notify you again about this release, but will get in touch when a new version is available. If you'd rather skip all updates until the next major or minor version, let me know by commenting `@dependabot ignore this major version` or `@dependabot ignore this minor version`. You can also ignore all major, minor, or patch releases for a dependency by adding an [`ignore` condition](https://docs.github.com/en/code-security/supply-chain-security/configuration-options-for-dependency-updates#ignore) with the desired `update_types` to your config file.
>
> If you change your mind, just re-open this PR and I'll resolve any conflicts on it.

---

## PR #6

**chore(deps): bump motion from 12.42.2 to 12.43.0**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-08-06 ｜ 关闭：2026-08-07
- 分支：`dependabot/npm_and_yarn/motion-12.43.0` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/6`

**正文**

> Bumps [motion](https://github.com/motiondivision/motion) from 12.42.2 to 12.43.0.
> <details>
> <summary>Changelog</summary>
> <p><em>Sourced from <a href="https://github.com/motiondivision/motion/blob/main/CHANGELOG.md">motion's changelog</a>.</em></p>
> <blockquote>
> <h2>[12.43.0] 2026-07-27</h2>
> <h3>Added</h3>
> <ul>
> <li>Hardware acceleration for <code>backgroundColor</code> in supported browsers.</li>
> <li>Hardware acceleration for SVG elements.</li>
> </ul>
> <h3>Fixed</h3>
> <ul>
> <li><code>AnimatePresence</code>: Exiting children no longer interleave with entering children, which could reorder and remount children present in both renders.</li>
> <li><code>motion</code>: Throw error when passing a custom <code>motion</code> component an incorrect <code>ref</code> type.</li>
> </ul>
> </blockquote>
> </details>
> <details>
> <summary>Commits</summary>
> <ul>
> <li><a href="https://github.com/motiondivision/motion/commit/a4ef40a5dd378205a41dbb19e7fad04e3280607f"><code>a4ef40a</code></a> v12.43.0</li>
> <li><a href="https://github.com/motiondivision/motion/commit/14f2d286d1b0805ca8a34b41f9c4122a36e215eb"><code>14f2d28</code></a> adding svg acceleration</li>
> <li><a href="https://github.com/motiondivision/motion/commit/1f5a27b828d42574ff3dfffa29f77da613d84eb2"><code>1f5a27b</code></a> Fixing merge</li>
> <li><a href="https://github.com/motiondivision/motion/commit/79f03532429c6abee2de5161e3ca1594aa2d61f0"><code>79f0353</code></a> Updating changelog</li>
> <li><a href="https://github.com/motiondivision/motion/commit/57f179b1beaec64da990ca914c18697f87265b4f"><code>57f179b</code></a> Updating changelog</li>
> <li><a href="https://github.com/motiondivision/motion/commit/695cb3954d4df55ca0794bc95f084b377e4f5f4f"><code>695cb39</code></a> Merge pull request <a href="https://redirect.github.com/motiondivision/motion/issues/3755">#3755</a> from motiondivision/fix-issue-2777</li>
> <li><a href="https://github.com/motiondivision/motion/commit/33a1820f6c35e9b206eca277e059415b07ddafde"><code>33a1820</code></a> Drop the production fallback for non-DOM refs</li>
> <li><a href="https://github.com/motiondivision/motion/commit/ebe35f223ddda0806af8d8335e7f053115d67d4b"><code>ebe35f2</code></a> Throw an actionable invariant for non-DOM custom component refs</li>
> <li><a href="https://github.com/motiondivision/motion/commit/a6ed0946a338256f660560500861b09c2b8a20d2"><code>a6ed094</code></a> Merge pull request <a href="https://redirect.github.com/motiondivision/motion/issues/3754">#3754</a> from motiondivision/fix-3745-popchild-ref-warning</li>
> <li><a href="https://github.com/motiondivision/motion/commit/9f251f3377766a6bf97a93c1634c4e51a7408ccf"><code>9f251f3</code></a> Merge pull request <a href="https://redirect.github.com/motiondivision/motion/issues/3763">#3763</a> from motiondivision/advisor/003-color-waapi</li>
> <li>Additional commits viewable in <a href="https://github.com/motiondivision/motion/compare/v12.42.2...v12.43.0">compare view</a></li>
> </ul>
> </details>
> <br />
>
>
> [![Dependabot compatibility score](https://dependabot-badges.githubapp.com/badges/compatibility_score?dependency-name=motion&package-manager=npm_and_yarn&previous-version=12.42.2&new-version=12.43.0)](https://docs.github.com/en/github/managing-security-vulnerabilities/about-dependabot-security-updates#about-compatibility-scores)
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
>
>
> </details>

**讨论（3 条评论）**

- **dependabot[bot]** · 2026-08-06

> ### Labels
>
> The following labels could not be found: `dependencies`, `security`. Please create them before Dependabot can add them to a pull request.
>
>
> Please fix the above issues or remove invalid values from `dependabot.yml`.

- **dependabot[bot]** · 2026-08-06

> Dependabot tried to update this pull request, but something went wrong. We're looking into it, but in the meantime you can retry the update by commenting `@dependabot recreate`.

- **dependabot[bot]** · 2026-08-07

> OK, I won't notify you again about this release, but will get in touch when a new version is available. If you'd rather skip all updates until the next major or minor version, let me know by commenting `@dependabot ignore this major version` or `@dependabot ignore this minor version`. You can also ignore all major, minor, or patch releases for a dependency by adding an [`ignore` condition](https://docs.github.com/en/code-security/supply-chain-security/configuration-options-for-dependency-updates#ignore) with the desired `update_types` to your config file.
>
> If you change your mind, just re-open this PR and I'll resolve any conflicts on it.

---

## PR #7

**chore(deps-dev): bump @types/pg from 8.20.0 to 8.20.3**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-08-06 ｜ 关闭：2026-08-07
- 分支：`dependabot/npm_and_yarn/types/pg-8.20.3` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/7`

**正文**

> Bumps [@types/pg](https://github.com/DefinitelyTyped/DefinitelyTyped/tree/HEAD/types/pg) from 8.20.0 to 8.20.3.
> <details>
> <summary>Commits</summary>
> <ul>
> <li>See full diff in <a href="https://github.com/DefinitelyTyped/DefinitelyTyped/commits/HEAD/types/pg">compare view</a></li>
> </ul>
> </details>
> <br />

**讨论（2 条评论）**

- **dependabot[bot]** · 2026-08-06

> ### Labels
>
> The following labels could not be found: `dependencies`, `security`. Please create them before Dependabot can add them to a pull request.
>
>
> Please fix the above issues or remove invalid values from `dependabot.yml`.

- **dependabot[bot]** · 2026-08-07

> OK, I won't notify you again about this release, but will get in touch when a new version is available. If you'd rather skip all updates until the next major or minor version, let me know by commenting `@dependabot ignore this major version` or `@dependabot ignore this minor version`. You can also ignore all major, minor, or patch releases for a dependency by adding an [`ignore` condition](https://docs.github.com/en/code-security/supply-chain-security/configuration-options-for-dependency-updates#ignore) with the desired `update_types` to your config file.
>
> If you change your mind, just re-open this PR and I'll resolve any conflicts on it.

---

## PR #8

**chore(deps-dev): bump @types/react-dom from 19.2.3 to 19.2.4**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-08-06 ｜ 关闭：2026-08-07
- 分支：`dependabot/npm_and_yarn/types/react-dom-19.2.4` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/8`

**正文**

> [//]: # (dependabot-start)
> ⚠️  **Dependabot is rebasing this PR** ⚠️ 
>
> Rebasing might not happen immediately, so don't worry if this takes some time.
>
> Note: if you make any changes to this PR yourself, they will take precedence over the rebase.
>
> ---
>
> [//]: # (dependabot-end)
>
> Bumps [@types/react-dom](https://github.com/DefinitelyTyped/DefinitelyTyped/tree/HEAD/types/react-dom) from 19.2.3 to 19.2.4.
> <details>
> <summary>Commits</summary>
> <ul>
> <li>See full diff in <a href="https://github.com/DefinitelyTyped/DefinitelyTyped/commits/HEAD/types/react-dom">compare view</a></li>
> </ul>
> </details>
> <br />
>
>
> [![Dependabot compatibility score](https://dependabot-badges.githubapp.com/badges/compatibility_score?dependency-name=@types/react-dom&package-manager=npm_and_yarn&previous-version=19.2.3&new-version=19.2.4)](https://docs.github.com/en/github/managing-security-vulnerabilities/about-dependabot-security-updates#about-compatibility-scores)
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
>
>
> </details>

**讨论（2 条评论）**

- **dependabot[bot]** · 2026-08-06

> ### Labels
>
> The following labels could not be found: `dependencies`, `security`. Please create them before Dependabot can add them to a pull request.
>
>
> Please fix the above issues or remove invalid values from `dependabot.yml`.

- **dependabot[bot]** · 2026-08-07

> OK, I won't notify you again about this release, but will get in touch when a new version is available. If you'd rather skip all updates until the next major or minor version, let me know by commenting `@dependabot ignore this major version` or `@dependabot ignore this minor version`. You can also ignore all major, minor, or patch releases for a dependency by adding an [`ignore` condition](https://docs.github.com/en/code-security/supply-chain-security/configuration-options-for-dependency-updates#ignore) with the desired `update_types` to your config file.
>
> If you change your mind, just re-open this PR and I'll resolve any conflicts on it.

---

## PR #9

**chore(deps-dev): bump @types/react from 19.2.10 to 19.2.18**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-08-06 ｜ 关闭：2026-08-07
- 分支：`dependabot/npm_and_yarn/types/react-19.2.18` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/9`

**正文**

> [//]: # (dependabot-start)
> ⚠️  **Dependabot is rebasing this PR** ⚠️ 
>
> Rebasing might not happen immediately, so don't worry if this takes some time.
>
> Note: if you make any changes to this PR yourself, they will take precedence over the rebase.
>
> ---
>
> [//]: # (dependabot-end)
>
> Bumps [@types/react](https://github.com/DefinitelyTyped/DefinitelyTyped/tree/HEAD/types/react) from 19.2.10 to 19.2.18.
> <details>
> <summary>Commits</summary>
> <ul>
> <li>See full diff in <a href="https://github.com/DefinitelyTyped/DefinitelyTyped/commits/HEAD/types/react">compare view</a></li>
> </ul>
> </details>
> <br />
>
>
> [![Dependabot compatibility score](https://dependabot-badges.githubapp.com/badges/compatibility_score?dependency-name=@types/react&package-manager=npm_and_yarn&previous-version=19.2.10&new-version=19.2.18)](https://docs.github.com/en/github/managing-security-vulnerabilities/about-dependabot-security-updates#about-compatibility-scores)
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
>
>
> </details>

**讨论（2 条评论）**

- **dependabot[bot]** · 2026-08-06

> ### Labels
>
> The following labels could not be found: `dependencies`, `security`. Please create them before Dependabot can add them to a pull request.
>
>
> Please fix the above issues or remove invalid values from `dependabot.yml`.

- **dependabot[bot]** · 2026-08-07

> OK, I won't notify you again about this release, but will get in touch when a new version is available. If you'd rather skip all updates until the next major or minor version, let me know by commenting `@dependabot ignore this major version` or `@dependabot ignore this minor version`. You can also ignore all major, minor, or patch releases for a dependency by adding an [`ignore` condition](https://docs.github.com/en/code-security/supply-chain-security/configuration-options-for-dependency-updates#ignore) with the desired `update_types` to your config file.
>
> If you change your mind, just re-open this PR and I'll resolve any conflicts on it.

---

## PR #10

**chore(deps-dev): bump tsx from 4.21.0 to 4.23.5**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-08-06 ｜ 关闭：2026-08-07
- 分支：`dependabot/npm_and_yarn/tsx-4.23.5` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/10`

**正文**

> [//]: # (dependabot-start)
> ⚠️  **Dependabot is rebasing this PR** ⚠️ 
>
> Rebasing might not happen immediately, so don't worry if this takes some time.
>
> Note: if you make any changes to this PR yourself, they will take precedence over the rebase.
>
> ---
>
> [//]: # (dependabot-end)
>
> Bumps [tsx](https://github.com/privatenumber/tsx) from 4.21.0 to 4.23.5.
> <details>
> <summary>Release notes</summary>
> <p><em>Sourced from <a href="https://github.com/privatenumber/tsx/releases">tsx's releases</a>.</em></p>
> <blockquote>
> <h2>v4.23.5</h2>
> <h2><a href="https://github.com/privatenumber/tsx/compare/v4.23.4...v4.23.5">4.23.5</a> (2026-08-02)</h2>
> <h3>Bug Fixes</h3>
> <ul>
> <li>detect the Node inspector enabled via NODE_OPTIONS (<a href="https://github.com/privatenumber/tsx/commit/3c1d051b9f880ec2ce25704e0c126b14fb6dcf15">3c1d051</a>)</li>
> </ul>
> <hr />
> <p>This release is also available on:</p>
> <ul>
> <li><a href="https://www.npmjs.com/package/tsx/v/4.23.5"><code>npm package (@​latest dist-tag)</code></a></li>
> </ul>
> <h2>v4.23.4</h2>
> <h2><a href="https://github.com/privatenumber/tsx/compare/v4.23.3...v4.23.4">4.23.4</a> (2026-08-02)</h2>
> <h3>Bug Fixes</h3>
> <ul>
> <li><strong>cli:</strong> allow async process.once() signal handlers to finish (<a href="https://redirect.github.com/privatenumber/tsx/issues/827">#827</a>) (<a href="https://github.com/privatenumber/tsx/commit/2afc7bbcbd0bb77623737550aefdf816e4bf0a66">2afc7bb</a>)</li>
> </ul>
> <hr />
> <p>This release is also available on:</p>
> <ul>
> <li><a href="https://www.npmjs.com/package/tsx/v/4.23.4"><code>npm package (@​latest dist-tag)</code></a></li>
> </ul>
> <h2>v4.23.3</h2>
> <h2><a href="https://github.com/privatenumber/tsx/compare/v4.23.2...v4.23.3">4.23.3</a> (2026-08-02)</h2>
> <h3>Bug Fixes</h3>
> <ul>
> <li>preserve listenerCount overload semantics (<a href="https://redirect.github.com/privatenumber/tsx/issues/823">#823</a>) (<a href="https://github.com/privatenumber/tsx/commit/b6574d4307ee3a9c4297ccbd314b6fdaf614d4e7">b6574d4</a>)</li>
> </ul>
> <hr />
> <p>This release is also available on:</p>
> <ul>
> <li><a href="https://www.npmjs.com/package/tsx/v/4.23.3"><code>npm package (@​latest dist-tag)</code></a></li>
> </ul>
> <h2>v4.23.2</h2>
> <h2><a href="https://github.com/privatenumber/tsx/compare/v4.23.1...v4.23.2">4.23.2</a> (2026-08-02)</h2>
> <h3>Bug Fixes</h3>
> <ul>
> <li><strong>watch:</strong> exit with 128 + signal number when interrupted (<a href="https://redirect.github.com/privatenumber/tsx/issues/820">#820</a>) (<a href="https://github.com/privatenumber/tsx/commit/0b00bc84d188c1d8ba56b33b5737b6df3b820911">0b00bc8</a>)</li>
> </ul>
> <hr />
> <p>This release is also available on:</p>
> <ul>
> <li><a href="https://www.npmjs.com/package/tsx/v/4.23.2"><code>npm package (@​latest dist-tag)</code></a></li>
> </ul>
> <h2>v4.23.1</h2>
> <h2><a href="https://github.com/privatenumber/tsx/compare/v4.23.0...v4.23.1">4.23.1</a> (2026-07-13)</h2>
> <!-- raw HTML omitted -->
> </blockquote>
> <p>... (truncated)</p>
> </details>
> <details>
> <summary>Commits</summary>
> <ul>
> <li><a href="https://github.com/privatenumber/tsx/commit/c55004d44127a966304c3dd87cc564c16db2b981"><code>c55004d</code></a> test: remove legacy PTY retry</li>
> <li><a href="https://github.com/privatenumber/tsx/commit/e368161bf36a4f3698fe3d4c2076e51c2ce7f302"><code>e368161</code></a> chore(deps): update pty-spawn to 1.1.1</li>
> <li><a href="https://github.com/privatenumber/tsx/commit/8d394960e92168d50ef0f6903efe3913d0729c61"><code>8d39496</code></a> ci: validate GitHub Actions workflows</li>
> <li><a href="https://github.com/privatenumber/tsx/commit/6fe724e7ac4158dc1de50075698b12c23cd9c6b3"><code>6fe724e</code></a> test: clean up timed-out PTY attempts</li>
> <li><a href="https://github.com/privatenumber/tsx/commit/e0a053684624000be99ef1bacc84f1c8508458a9"><code>e0a0536</code></a> ci: skip unused Windows Node cache</li>
> <li><a href="https://github.com/privatenumber/tsx/commit/6d6dd8427e5b4badac5f28a9bcf473b203fae357"><code>6d6dd84</code></a> ci: remove broken lock automation</li>
> <li><a href="https://github.com/privatenumber/tsx/commit/3c1d051b9f880ec2ce25704e0c126b14fb6dcf15"><code>3c1d051</code></a> fix: detect the Node inspector enabled via NODE_OPTIONS</li>
> <li><a href="https://github.com/privatenumber/tsx/commit/40380a43d646e56188d7f3e724d5b92f2e9b81ed"><code>40380a4</code></a> ci: lock down the release toolchain</li>
> <li><a href="https://github.com/privatenumber/tsx/commit/f217b6b74f60e8574e858633f3cac66b452a116f"><code>f217b6b</code></a> ci: restrict releases to public repository</li>
> <li><a href="https://github.com/privatenumber/tsx/commit/2afc7bbcbd0bb77623737550aefdf816e4bf0a66"><code>2afc7bb</code></a> fix(cli): allow async process.once() signal handlers to finish (<a href="https://redirect.github.com/privatenumber/tsx/issues/827">#827</a>)</li>
> <li>Additional commits viewable in <a href="https://github.com/privatenumber/tsx/compare/v4.21.0...v4.23.5">compare view</a></li>
> </ul>
> </details>
> <details>
> <summary>Maintainer changes</summary>
> <p>This version was pushed to npm by <a href="https://www.npmjs.com/~GitHub%20Actions">GitHub Actions</a>, a new releaser for tsx since your current version.</p>
> </details>
> <br />
>
>
> [![Dependabot compatibility score](https://dependabot-badges.githubapp.com/badges/compatibility_score?dependency-name=tsx&package-manager=npm_and_yarn&previous-version=4.21.0&new-version=4.23.5)](https://docs.github.com/en/github/managing-security-vulnerabilities/about-dependabot-security-updates#about-compatibility-scores)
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
>
>
> </details>

**讨论（2 条评论）**

- **dependabot[bot]** · 2026-08-06

> ### Labels
>
> The following labels could not be found: `dependencies`, `security`. Please create them before Dependabot can add them to a pull request.
>
>
> Please fix the above issues or remove invalid values from `dependabot.yml`.

- **dependabot[bot]** · 2026-08-07

> OK, I won't notify you again about this release, but will get in touch when a new version is available. If you'd rather skip all updates until the next major or minor version, let me know by commenting `@dependabot ignore this major version` or `@dependabot ignore this minor version`. You can also ignore all major, minor, or patch releases for a dependency by adding an [`ignore` condition](https://docs.github.com/en/code-security/supply-chain-security/configuration-options-for-dependency-updates#ignore) with the desired `update_types` to your config file.
>
> If you change your mind, just re-open this PR and I'll resolve any conflicts on it.

---

## PR #11

**chore(deps-dev): bump @types/node from 20.19.30 to 26.1.2**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-08-06 ｜ 关闭：2026-08-07
- 分支：`dependabot/npm_and_yarn/types/node-26.1.2` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/11`

**正文**

> Bumps [@types/node](https://github.com/DefinitelyTyped/DefinitelyTyped/tree/HEAD/types/node) from 20.19.30 to 26.1.2.
> <details>
> <summary>Commits</summary>
> <ul>
> <li>See full diff in <a href="https://github.com/DefinitelyTyped/DefinitelyTyped/commits/HEAD/types/node">compare view</a></li>
> </ul>
> </details>
> <br />
>
>
> [![Dependabot compatibility score](https://dependabot-badges.githubapp.com/badges/compatibility_score?dependency-name=@types/node&package-manager=npm_and_yarn&previous-version=20.19.30&new-version=26.1.2)](https://docs.github.com/en/github/managing-security-vulnerabilities/about-dependabot-security-updates#about-compatibility-scores)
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
>
>
> </details>

**讨论（3 条评论）**

- **dependabot[bot]** · 2026-08-06

> ### Labels
>
> The following labels could not be found: `dependencies`, `security`. Please create them before Dependabot can add them to a pull request.
>
>
> Please fix the above issues or remove invalid values from `dependabot.yml`.

- **dependabot[bot]** · 2026-08-06

> Dependabot tried to update this pull request, but something went wrong. We're looking into it, but in the meantime you can retry the update by commenting `@dependabot recreate`.

- **dependabot[bot]** · 2026-08-07

> OK, I won't notify you again about this release, but will get in touch when a new version is available. If you'd rather skip all updates until the next major or minor version, let me know by commenting `@dependabot ignore this major version` or `@dependabot ignore this minor version`. You can also ignore all major, minor, or patch releases for a dependency by adding an [`ignore` condition](https://docs.github.com/en/code-security/supply-chain-security/configuration-options-for-dependency-updates#ignore) with the desired `update_types` to your config file.
>
> If you change your mind, just re-open this PR and I'll resolve any conflicts on it.

---

## PR #12

**fix(ci): 修复依赖审计 + SWR 编译 + 升级 Actions 版本**

- 作者：`3yearsZhuang` ｜ 状态：未合并关闭 ｜ 创建：2026-08-06 ｜ 关闭：2026-08-07
- 分支：`ci-fix` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/12`

**正文**

> - Next.js 16.2.12 → 16.3.0，修复 sharp/postcss 传递依赖漏洞（3 high + 2 moderate → 1 low）
> - 创建 SWRProvider Client Component，解决 Server Component 传 fetcher 函数报错
> - actions/checkout@v4 → @v5, setup-node@v4 → @v5, pnpm/action-setup@v4 → @v5, upload-artifact@v4 → @v5

---

## PR #13

**UI/design iteration**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-08-06） ｜ 创建：2026-08-06 ｜ 关闭：2026-08-06
- 分支：`ui/design-iteration` → `main`
- 合并提交：`863d0779273433b256ab96a0c36cb078c397e628`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/13`

**正文**

（无正文）

**评审（1 条）**

- **KashiwagiEri233** · DISMISSED · 2026-08-06

---

## PR #14

**feat(i18n): 添加多个页面的国际化支持**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-08-07） ｜ 创建：2026-08-07 ｜ 关闭：2026-08-07
- 分支：`add-i18n` → `main`
- 合并提交：`667ada4b51cb970b31473bf9e113ee6337e78db4`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/14`

**正文**

> 为社区、活动、通知等页面添加 next-intl 翻译支持，替换硬编码的中文字符串，并更新 SEO 元数据为动态翻译生成。

---

## PR #15

**chore(i18n): 提交 add-i18n 工作区遗留改动与清理构建缓存**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-08-07） ｜ 创建：2026-08-07 ｜ 关闭：2026-08-07
- 分支：`add-i18n` → `main`
- 合并提交：`84911442c81a13c31bcde16b4a181f04c12bc5fd`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/15`

**正文**

> - 更新 i18n 消息、navbar/user-menu/notification-bell 等组件
> - 更新部署配置与文档
> - 删除误跟踪的 .next 构建缓存与废弃脚本
> - 新增 use-notifications-preview 钩子与 docs/README

---

## PR #16

**更新到 0.9.8：社区论坛 API 重组、i18n 补全、CSP 修复**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-08-07） ｜ 创建：2026-08-07 ｜ 关闭：2026-08-07
- 分支：`release/0.9.8` → `main`
- 合并提交：`7eaf56274bcafe40823c79f90661fb608eac719d`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/16`

**正文**

> 封版 0.9.8：社区论坛 API 重组、i18n 补全、CSP 修复、文档归档与版本锚点。

---

## PR #17

**feat(workbench): 新增个人工作台并收编工具入口**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-08-08） ｜ 创建：2026-08-08 ｜ 关闭：2026-08-08
- 分支：`Z.0808` → `main`
- 合并提交：`151f78aff76acd35b860ea8d2833bf67a9aa6fea`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/17`

**正文**

> - 在 /tools 页面顶部集成 Workbench 组件（问候条、今日任务、番茄钟、考试倒计时、便签等）
> - 工具入口网格移入工作台下方，移除优先级标签并新增社区入口
> - 导航栏移除社区独立链接，社区入口整合到工具页
> - BFF 新增 proxyStream 支持 SSE 流式透传，用于学习助手对话
> - package.json 新增 Node >=22 引擎要求
> - 前端文档路径统一修正为 CS-Web-Backend/tools/docs/

---

## PR #18

**Fix**

- 作者：`KashiwagiEri233` ｜ 状态：已合并（2026-08-08） ｜ 创建：2026-08-08 ｜ 关闭：2026-08-08
- 分支：`fix` → `main`
- 合并提交：`bc5255600b64cd014818bc11ad7c83dbf80d33e3`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/18`

**正文**

（无正文）

---

## PR #19

**Fix unit tests and repair role/password reset forms**

- 作者：`KashiwagiEri233` ｜ 状态：已合并（2026-08-08） ｜ 创建：2026-08-08 ｜ 关闭：2026-08-08
- 分支：`Lin_ge/fix` → `main`
- 合并提交：`57f5fccebfce4bf0dbfe61e9a6f537a291f1950a`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/19`

**正文**

（无正文）

---

## PR #20

**Z.0809**

- 作者：`3yearsZhuang` ｜ 状态：已合并（2026-08-09） ｜ 创建：2026-08-09 ｜ 关闭：2026-08-09
- 分支：`Z.0809` → `main`
- 合并提交：`403f8681873735fdd4127d8ba45d1457d884192d`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/20`

**正文**

（无正文）

---

## PR #21

**chore(deps): bump lucide-react from 0.468.0 to 1.30.0**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-08-10 ｜ 关闭：2026-08-17
- 分支：`dependabot/npm_and_yarn/lucide-react-1.29.0` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/21`

**正文**

> Bumps [lucide-react](https://github.com/lucide-icons/lucide/tree/HEAD/packages/lucide-react) from 0.468.0 to 1.30.0.
> <details>
> <summary>Release notes</summary>
> <p><em>Sourced from <a href="https://github.com/lucide-icons/lucide/releases">lucide-react's releases</a>.</em></p>
> <blockquote>
> <h2>Version 1.30.0</h2>
> <h2>What's Changed</h2>
> <ul>
> <li>chore(icons): refine &amp; rename various emoji icons by <a href="https://github.com/karsa-mistmere"><code>@​karsa-mistmere</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4606">lucide-icons/lucide#4606</a></li>
> <li>fix(scripts): removed toBeRemovedInVersion from all scripts and tools by <a href="https://github.com/karsa-mistmere"><code>@​karsa-mistmere</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4674">lucide-icons/lucide#4674</a></li>
> <li>feat(icons): added <code>audio-lines-x</code> icon by <a href="https://github.com/karsa-mistmere"><code>@​karsa-mistmere</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4590">lucide-icons/lucide#4590</a></li>
> <li>feat(lab): added <code>chinese-character</code> icon to lab by <a href="https://github.com/congemcd"><code>@​congemcd</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4212">lucide-icons/lucide#4212</a></li>
> <li>test(packages): updates unit test snapshots with face-slightly-smiling by <a href="https://github.com/karsa-mistmere"><code>@​karsa-mistmere</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4676">lucide-icons/lucide#4676</a></li>
> <li>ci(dev): fix post-release job by downloading lucide-font artifact by name by <a href="https://github.com/ericfennis"><code>@​ericfennis</code></a> with <a href="https://github.com/Copilot"><code>@​Copilot</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4675">lucide-icons/lucide#4675</a></li>
> <li>feat(icons): add shield-lock icon by <a href="https://github.com/Caisere"><code>@​Caisere</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/3508">lucide-icons/lucide#3508</a></li>
> <li>ci(security): Pin sha actions by <a href="https://github.com/jguddas"><code>@​jguddas</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4678">lucide-icons/lucide#4678</a></li>
> <li>feat(icons): added <code>broom</code> icon by <a href="https://github.com/karsa-mistmere"><code>@​karsa-mistmere</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4683">lucide-icons/lucide#4683</a></li>
> </ul>
> <h2>New Contributors</h2>
> <ul>
> <li><a href="https://github.com/congemcd"><code>@​congemcd</code></a> made their first contribution in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4212">lucide-icons/lucide#4212</a></li>
> <li><a href="https://github.com/Caisere"><code>@​Caisere</code></a> made their first contribution in <a href="https://redirect.github.com/lucide-icons/lucide/pull/3508">lucide-icons/lucide#3508</a></li>
> </ul>
> <p><strong>Full Changelog</strong>: <a href="https://github.com/lucide-icons/lucide/compare/1.29.0...1.30.0">https://github.com/lucide-icons/lucide/compare/1.29.0...1.30.0</a></p>
> <h2>Version 1.29.0</h2>
> <h2>What's Changed</h2>
> <ul>
> <li>fix(<code>@​lucide/lab</code>): Fix lab build by <a href="https://github.com/ericfennis"><code>@​ericfennis</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4618">lucide-icons/lucide#4618</a></li>
> <li>feat(copilot): remove incorrect spaces clause from copilot instructions by <a href="https://github.com/karsa-mistmere"><code>@​karsa-mistmere</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4623">lucide-icons/lucide#4623</a></li>
> <li>feat(docs): remove Super and Noodle from showcase by <a href="https://github.com/karsa-mistmere"><code>@​karsa-mistmere</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4626">lucide-icons/lucide#4626</a></li>
> <li>chore(deps-dev): bump <code>@​angular/platform-server</code> from 21.2.18 to 21.2.19 by <a href="https://github.com/dependabot"><code>@​dependabot</code></a>[bot] in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4629">lucide-icons/lucide#4629</a></li>
> <li>ci(security): improve security with adding permissions by <a href="https://github.com/ericfennis"><code>@​ericfennis</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4619">lucide-icons/lucide#4619</a></li>
> <li>feat(dependabot): added dependabot config, grouping PRs for each package by <a href="https://github.com/karsa-mistmere"><code>@​karsa-mistmere</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4633">lucide-icons/lucide#4633</a></li>
> <li>fix(ci): limit certain github workflows to main repository by <a href="https://github.com/karsa-mistmere"><code>@​karsa-mistmere</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4628">lucide-icons/lucide#4628</a></li>
> <li>fix(dependabot): Revert dependabot groups by <a href="https://github.com/ericfennis"><code>@​ericfennis</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4665">lucide-icons/lucide#4665</a></li>
> <li>chore(dependabot): Group by dependency group by <a href="https://github.com/ericfennis"><code>@​ericfennis</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4666">lucide-icons/lucide#4666</a></li>
> <li>chore(deps-dev): bump the svelte-deps group with 3 updates by <a href="https://github.com/dependabot"><code>@​dependabot</code></a>[bot] in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4671">lucide-icons/lucide#4671</a></li>
> <li>chore(deps): bump the vue-deps group with 3 updates by <a href="https://github.com/dependabot"><code>@​dependabot</code></a>[bot] in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4670">lucide-icons/lucide#4670</a></li>
> <li>chore(deps): bump the github-actions group with 13 updates by <a href="https://github.com/dependabot"><code>@​dependabot</code></a>[bot] in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4668">lucide-icons/lucide#4668</a></li>
> <li>feat(icons): added layer reordering icons by <a href="https://github.com/karsa-mistmere"><code>@​karsa-mistmere</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4617">lucide-icons/lucide#4617</a></li>
> </ul>
> <p><strong>Full Changelog</strong>: <a href="https://github.com/lucide-icons/lucide/compare/1.28.0...1.29.0">https://github.com/lucide-icons/lucide/compare/1.28.0...1.29.0</a></p>
> <h2>Version 1.28.0</h2>
> <h2>What's Changed</h2>
> <ul>
> <li>feat(icons): improve calendar icons centre of gravity by <a href="https://github.com/karsa-mistmere"><code>@​karsa-mistmere</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4614">lucide-icons/lucide#4614</a></li>
> </ul>
> <p><strong>Full Changelog</strong>: <a href="https://github.com/lucide-icons/lucide/compare/1.27.0...1.28.0">https://github.com/lucide-icons/lucide/compare/1.27.0...1.28.0</a></p>
> <h2>Version 1.27.0</h2>
> <h2>What's Changed</h2>
> <ul>
> <li>feat(icons): removed brand names from tags &amp; revised brand stopwords by <a href="https://github.com/karsa-mistmere"><code>@​karsa-mistmere</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4575">lucide-icons/lucide#4575</a></li>
> <li>fix(docs): Fix site build by <a href="https://github.com/ericfennis"><code>@​ericfennis</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4582">lucide-icons/lucide#4582</a></li>
> <li>fix(icons): optimised <code>square-scissors</code> icons by <a href="https://github.com/karsa-mistmere"><code>@​karsa-mistmere</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4581">lucide-icons/lucide#4581</a></li>
> <li>fix(packages/angular): add more supported attributes for SVG nodes by <a href="https://github.com/karsa-mistmere"><code>@​karsa-mistmere</code></a> in <a href="https://redirect.github.com/lucide-icons/lucide/pull/4570">lucide-icons/lucide#4570</a></li>
> </ul>
> <!-- raw HTML omitted -->
> </blockquote>
> <p>... (truncated)</p>
> </details>
> <details>
> <summary>Commits</summary>
> <ul>
> <li><a href="https://github.com/lucide-icons/lucide/commit/0f8d48b266e7af1e2bab49ff12ab6ec0795ed204"><code>0f8d48b</code></a> test(packages): updates unit test snapshots with face-slightly-smiling (<a href="https://github.com/lucide-icons/lucide/tree/HEAD/packages/lucide-react/issues/4676">#4676</a>)</li>
> <li><a href="https://github.com/lucide-icons/lucide/commit/f229f83f0c42f46befeac3cfd8ef7aaa82a71325"><code>f229f83</code></a> chore(depedencies): Update dependencies (<a href="https://github.com/lucide-icons/lucide/tree/HEAD/packages/lucide-react/issues/4553">#4553</a>)</li>
> <li><a href="https://github.com/lucide-icons/lucide/commit/5ff536e1391335e4f7dc38d244c1bc458b9443e2"><code>5ff536e</code></a> ci(release.yml): Fix workflow and remove <code>version</code> scripts in package scripts...</li>
> <li><a href="https://github.com/lucide-icons/lucide/commit/07c885e6c1f9952965ba388b7fd2bb7c4d416a67"><code>07c885e</code></a> fix(docs): fix zephyr-cloud URL in readmes</li>
> <li><a href="https://github.com/lucide-icons/lucide/commit/50d8af5a1012e188f3d71ac8f1fc0fba1aab5357"><code>50d8af5</code></a> docs(readme): Update readme files (<a href="https://github.com/lucide-icons/lucide/tree/HEAD/packages/lucide-react/issues/4320">#4320</a>)</li>
> <li><a href="https://github.com/lucide-icons/lucide/commit/653e44b83293567ff24dcb90ca1094a9cf0a042a"><code>653e44b</code></a> feat(packages): use .mjs for ESM bundles (<a href="https://github.com/lucide-icons/lucide/tree/HEAD/packages/lucide-react/issues/4285">#4285</a>)</li>
> <li><a href="https://github.com/lucide-icons/lucide/commit/7623e23f787fe78e5075a613fd22da2cecbb9b1b"><code>7623e23</code></a> feat(docs): add Zephyr Cloud to Hero Backers tier &amp; rework updateSponsors scr...</li>
> <li><a href="https://github.com/lucide-icons/lucide/commit/dada0a82970d3733d1d716e2089591c538272a39"><code>dada0a8</code></a> fix(lucide-react): Fix dynamic imports (<a href="https://github.com/lucide-icons/lucide/tree/HEAD/packages/lucide-react/issues/4210">#4210</a>)</li>
> <li><a href="https://github.com/lucide-icons/lucide/commit/a6e648a66ff470c2255d3666765fd73cfcc185ff"><code>a6e648a</code></a> fix(lucide-react): correct client directives in RSC files (<a href="https://github.com/lucide-icons/lucide/tree/HEAD/packages/lucide-react/issues/4189">#4189</a>)</li>
> <li><a href="https://github.com/lucide-icons/lucide/commit/1f010a357a21c7a8c5e1f92dd90f09d76a04e2dd"><code>1f010a3</code></a> fix(lucide-react): Fixes provider export and RSC render issues (<a href="https://github.com/lucide-icons/lucide/tree/HEAD/packages/lucide-react/issues/4175">#4175</a>)</li>
> <li>Additional commits viewable in <a href="https://github.com/lucide-icons/lucide/commits/1.30.0/packages/lucide-react">compare view</a></li>
> </ul>
> </details>
> <details>
> <summary>Maintainer changes</summary>
> <p>This version was pushed to npm by <a href="https://www.npmjs.com/~GitHub%20Actions">GitHub Actions</a>, a new releaser for lucide-react since your current version.</p>
> </details>
> <br />

**讨论（2 条评论）**

- **dependabot[bot]** · 2026-08-10

> ### Labels
>
> The following labels could not be found: `dependencies`, `security`. Please create them before Dependabot can add them to a pull request.
>
>
> Please fix the above issues or remove invalid values from `dependabot.yml`.

- **dependabot[bot]** · 2026-08-17

> Superseded by #39.

---

## PR #22

**chore(deps-dev): bump @tailwindcss/postcss from 4.1.18 to 4.3.3**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-08-10 ｜ 关闭：2026-08-19
- 分支：`dependabot/npm_and_yarn/tailwindcss/postcss-4.3.3` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/22`

**正文**

> Bumps [@tailwindcss/postcss](https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/@tailwindcss-postcss) from 4.1.18 to 4.3.3.
> <details>
> <summary>Release notes</summary>
> <p><em>Sourced from <a href="https://github.com/tailwindlabs/tailwindcss/releases">@​tailwindcss/postcss's releases</a>.</em></p>
> <blockquote>
> <h2>v4.3.3</h2>
> <h3>Fixed</h3>
> <ul>
> <li>Support <code>--watch --poll[=ms]</code> in <code>@tailwindcss/cli</code> when filesystem events are unreliable or unavailable (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20297">#20297</a>)</li>
> <li>Canonicalization: match arbitrary hex colors against theme colors case-insensitively (e.g. <code>bg-[#fff]</code> and <code>bg-[#FFF]</code> → <code>bg-white</code>) (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20298">#20298</a>)</li>
> <li>Prevent Preflight from overriding Firefox's native <code>iframe:focus-visible</code> outline styles (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20292">#20292</a>)</li>
> <li>Ensure <code>theme('colors.foo')</code> in JS plugins resolves correctly when both <code>--color-foo</code> and <code>--color-foo-bar</code> exist (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20299">#20299</a>)</li>
> <li>Ensure fractional opacity modifiers work with named shadow sizes like <code>shadow-sm/12.5</code>, <code>text-shadow-sm/12.5</code>, <code>drop-shadow-sm/12.5</code>, and <code>inset-shadow-sm/12.5</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20302">#20302</a>)</li>
> <li>Parse selectors like <code>[data-foo]div</code> as two selectors instead of one (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20303">#20303</a>)</li>
> <li>Ensure <code>@tailwindcss/postcss</code> rebuilds when a preprocessor like Sass changes the input CSS without changing the input file on disk (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20310">#20310</a>)</li>
> <li>Ensure CSS nesting is handled even when Lightning CSS isn't run, such as in <code>@tailwindcss/browser</code> and Tailwind Play (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20124">#20124</a>)</li>
> <li>Prevent achromatic theme colors from shifting hue when mixed in polar color spaces like <code>oklch</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20314">#20314</a>)</li>
> <li>Ensure <code>--spacing(0)</code> is optimized to <code>0px</code> instead of <code>0</code> so it remains a <code>&lt;length&gt;</code> when used in <code>calc(…)</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20319">#20319</a>)</li>
> <li>Load <code>@parcel/watcher</code> only when needed in <code>@tailwindcss/cli --watch</code> mode, so one-off builds and <code>--watch --poll</code> work when <code>@parcel/watcher</code> can't be loaded (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20325">#20325</a>)</li>
> <li>Use explicit platform fonts instead of <code>system-ui</code> and <code>ui-sans-serif</code> so CJK text respects the page's <code>lang</code> attribute on Windows (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20318">#20318</a>)</li>
> <li>Prevent <code>@tailwindcss/upgrade</code> from rewriting ignored files when run from a subdirectory (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20329">#20329</a>)</li>
> <li>Ensure earlier <code>@source</code> rules pointing to nested files are scanned when later <code>@source</code> rules point to files in parent folders (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20335">#20335</a>)</li>
> <li>Prevent <code>@tailwindcss/vite</code> from triggering full page reloads when scanned files are processed by Vite but haven't been loaded as modules yet (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20336">#20336</a>)</li>
> </ul>
> <h2>v4.3.2</h2>
> <h3>Fixed</h3>
> <ul>
> <li>Support bare spacing values for <code>auto-rows-*</code> and <code>auto-cols-*</code> utilities (e.g. <code>auto-rows-12</code> and <code>auto-cols-16</code>) (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20229">#20229</a>)</li>
> <li>Prevent <code>@tailwindcss/cli</code> in <code>--watch</code> mode from crashing on Windows when <code>@source</code> points to a directory that doesn't exist (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20242">#20242</a>)</li>
> <li>Prevent <code>@tailwindcss/vite</code> from crashing in Deno v2.8.x when <code>context.parentURL</code> is not a valid URL (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20245">#20245</a>)</li>
> <li>Ensure <code>@tailwindcss/cli</code> in <code>--watch</code> mode rebuilds when the input CSS file changes in an ignored directory (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20246">#20246</a>)</li>
> <li>Allow <code>@variant</code> rules used in <code>addBase(…)</code> to use custom variants defined later (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20247">#20247</a>)</li>
> <li>Prevent <code>@tailwindcss/vite</code> from crashing during HMR when scanned files or directories are deleted (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20259">#20259</a>)</li>
> <li>Generate <code>font-size</code> instead of <code>color</code> declarations for <code>text-[--spacing(…)]</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20260">#20260</a>)</li>
> <li>Prevent <code>@source</code> patterns from scanning unrelated sibling files and folders (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20263">#20263</a>)</li>
> <li>Extract class candidates adjacent to Template Toolkit delimiters like <code>%]…[%</code> in <code>.tt</code>, <code>.tt2</code>, and <code>.tx</code> files (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20269">#20269</a>)</li>
> <li>Extract class candidates from conditional Maud syntax like <code>p.text-black[condition]</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20269">#20269</a>)</li>
> <li>Prevent <code>@position-try</code> rules from triggering unknown at-rule warnings when optimizing CSS (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20277">#20277</a>)</li>
> <li>Support class suggestions for named opacity modifiers from <code>--opacity</code> theme values (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20287">#20287</a>)</li>
> <li>Prevent type errors in <code>@tailwindcss/postcss</code> when used with newer PostCSS patch releases (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20289">#20289</a>)</li>
> </ul>
> <h2>v4.3.1</h2>
> <h3>Added</h3>
> <ul>
> <li>Add <code>--silent</code> option to suppress output in <code>@tailwindcss/cli</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20100">#20100</a>)</li>
> </ul>
> <h3>Fixed</h3>
> <ul>
> <li>Remove deprecation warnings by using <code>Module#registerHooks</code> instead of <code>Module#register</code> on Node 26+ (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20028">#20028</a>)</li>
> <li>Canonicalization: don't crash when plugin utilities throw for unsupported values (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20052">#20052</a>)</li>
> <li>Allow <code>@apply</code> to be used with CSS mixins (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/19427">#19427</a>)</li>
> <li>Ensure <code>not-*</code> correctly negates <code>@container</code> queries, including <code>style(…)</code> queries (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20059">#20059</a>)</li>
> <li>Ensure <code>drop-shadow-*</code> color utilities work with custom shadow values containing <code>calc(…)</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20080">#20080</a>)</li>
> <li>Fix 'Sourcemap is likely to be incorrect' warnings when using <code>@tailwindcss/vite</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20103">#20103</a>)</li>
> <li>Ensure <code>@tailwindcss/webpack</code> can be installed in Rspack projects without requiring <code>webpack</code> as a peer dependency (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20027">#20027</a>)</li>
> </ul>
> <!-- raw HTML omitted -->
> </blockquote>
> <p>... (truncated)</p>
> </details>
> <details>
> <summary>Changelog</summary>
> <p><em>Sourced from <a href="https://github.com/tailwindlabs/tailwindcss/blob/main/CHANGELOG.md">@​tailwindcss/postcss's changelog</a>.</em></p>
> <blockquote>
> <h2>[4.3.3] - 2026-07-16</h2>
> <h3>Fixed</h3>
> <ul>
> <li>Support <code>--watch --poll[=ms]</code> in <code>@tailwindcss/cli</code> when filesystem events are unreliable or unavailable (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20297">#20297</a>)</li>
> <li>Canonicalization: match arbitrary hex colors against theme colors case-insensitively (e.g. <code>bg-[#fff]</code> and <code>bg-[#FFF]</code> → <code>bg-white</code>) (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20298">#20298</a>)</li>
> <li>Prevent Preflight from overriding Firefox's native <code>iframe:focus-visible</code> outline styles (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20292">#20292</a>)</li>
> <li>Ensure <code>theme('colors.foo')</code> in JS plugins resolves correctly when both <code>--color-foo</code> and <code>--color-foo-bar</code> exist (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20299">#20299</a>)</li>
> <li>Ensure fractional opacity modifiers work with named shadow sizes like <code>shadow-sm/12.5</code>, <code>text-shadow-sm/12.5</code>, <code>drop-shadow-sm/12.5</code>, and <code>inset-shadow-sm/12.5</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20302">#20302</a>)</li>
> <li>Parse selectors like <code>[data-foo]div</code> as two selectors instead of one (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20303">#20303</a>)</li>
> <li>Ensure <code>@tailwindcss/postcss</code> rebuilds when a preprocessor like Sass changes the input CSS without changing the input file on disk (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20310">#20310</a>)</li>
> <li>Ensure CSS nesting is handled even when Lightning CSS isn't run, such as in <code>@tailwindcss/browser</code> and Tailwind Play (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20124">#20124</a>)</li>
> <li>Prevent achromatic theme colors from shifting hue when mixed in polar color spaces like <code>oklch</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20314">#20314</a>)</li>
> <li>Ensure <code>--spacing(0)</code> is optimized to <code>0px</code> instead of <code>0</code> so it remains a <code>&lt;length&gt;</code> when used in <code>calc(…)</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20319">#20319</a>)</li>
> <li>Load <code>@parcel/watcher</code> only when needed in <code>@tailwindcss/cli --watch</code> mode, so one-off builds and <code>--watch --poll</code> work when <code>@parcel/watcher</code> can't be loaded (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20325">#20325</a>)</li>
> <li>Use explicit platform fonts instead of <code>system-ui</code> and <code>ui-sans-serif</code> so CJK text respects the page's <code>lang</code> attribute on Windows (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20318">#20318</a>)</li>
> <li>Prevent <code>@tailwindcss/upgrade</code> from rewriting ignored files when run from a subdirectory (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20329">#20329</a>)</li>
> <li>Ensure earlier <code>@source</code> rules pointing to nested files are scanned when later <code>@source</code> rules point to files in parent folders (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20335">#20335</a>)</li>
> <li>Prevent <code>@tailwindcss/vite</code> from triggering full page reloads when scanned files are processed by Vite but haven't been loaded as modules yet (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20336">#20336</a>)</li>
> </ul>
> <h2>[4.3.2] - 2026-06-26</h2>
> <h3>Fixed</h3>
> <ul>
> <li>Support bare spacing values for <code>auto-rows-*</code> and <code>auto-cols-*</code> utilities (e.g. <code>auto-rows-12</code> and <code>auto-cols-16</code>) (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20229">#20229</a>)</li>
> <li>Prevent <code>@tailwindcss/cli</code> in <code>--watch</code> mode from crashing on Windows when <code>@source</code> points to a directory that doesn't exist (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20242">#20242</a>)</li>
> <li>Prevent <code>@tailwindcss/vite</code> from crashing in Deno v2.8.x when <code>context.parentURL</code> is not a valid URL (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20245">#20245</a>)</li>
> <li>Ensure <code>@tailwindcss/cli</code> in <code>--watch</code> mode rebuilds when the input CSS file changes in an ignored directory (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20246">#20246</a>)</li>
> <li>Allow <code>@variant</code> rules used in <code>addBase(…)</code> to use custom variants defined later (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20247">#20247</a>)</li>
> <li>Prevent <code>@tailwindcss/vite</code> from crashing during HMR when scanned files or directories are deleted (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20259">#20259</a>)</li>
> <li>Generate <code>font-size</code> instead of <code>color</code> declarations for <code>text-[--spacing(…)]</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20260">#20260</a>)</li>
> <li>Prevent <code>@source</code> patterns from scanning unrelated sibling files and folders (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20263">#20263</a>)</li>
> <li>Extract class candidates adjacent to Template Toolkit delimiters like <code>%]…[%</code> in <code>.tt</code>, <code>.tt2</code>, and <code>.tx</code> files (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20269">#20269</a>)</li>
> <li>Extract class candidates from conditional Maud syntax like <code>p.text-black[condition]</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20269">#20269</a>)</li>
> <li>Prevent <code>@position-try</code> rules from triggering unknown at-rule warnings when optimizing CSS (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20277">#20277</a>)</li>
> <li>Support class suggestions for named opacity modifiers from <code>--opacity</code> theme values (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20287">#20287</a>)</li>
> <li>Prevent type errors in <code>@tailwindcss/postcss</code> when used with newer PostCSS patch releases (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20289">#20289</a>)</li>
> </ul>
> <h2>[4.3.1] - 2026-06-12</h2>
> <h3>Added</h3>
> <ul>
> <li>Add <code>--silent</code> option to suppress output in <code>@tailwindcss/cli</code> (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20100">#20100</a>)</li>
> </ul>
> <h3>Fixed</h3>
> <ul>
> <li>Remove deprecation warnings by using <code>Module#registerHooks</code> instead of <code>Module#register</code> on Node 26+ (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20028">#20028</a>)</li>
> <li>Canonicalization: don't crash when plugin utilities throw for unsupported values (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20052">#20052</a>)</li>
> <li>Allow <code>@apply</code> to be used with CSS mixins (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/19427">#19427</a>)</li>
> <li>Ensure <code>not-*</code> correctly negates <code>@container</code> queries, including <code>style(…)</code> queries (<a href="https://redirect.github.com/tailwindlabs/tailwindcss/pull/20059">#20059</a>)</li>
> </ul>
> <!-- raw HTML omitted -->
> </blockquote>
> <p>... (truncated)</p>
> </details>
> <details>
> <summary>Commits</summary>
> <ul>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/c2b24dd15fed1c59dd521bd86082f520c9f5ad0d"><code>c2b24dd</code></a> 4.3.3 (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/@tailwindcss-postcss/issues/20334">#20334</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/e48c5e80473c25fe5a27fe267fbaf4f6512424a3"><code>e48c5e8</code></a> Fix weird character rendering on Windows with Japanese locale (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/@tailwindcss-postcss/issues/20318">#20318</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/9b0e8af25861ad5b8f5af420ad3ee0b188665027"><code>9b0e8af</code></a> Ensure <code>@tailwindcss/postcss</code> rebuilds when the input CSS changes but its mti...</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/b53fa096c92d830fc64b7cf69581496242583446"><code>b53fa09</code></a> fix: exclude iframes from focus-visible auto outline in Preflight (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/@tailwindcss-postcss/issues/20292">#20292</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/056a1550721d4bf79ff732d5ab9414fa83f7064f"><code>056a155</code></a> 4.3.2 (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/@tailwindcss-postcss/issues/20281">#20281</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/8a14a710102cae195f6811e8578bef9477bc6be9"><code>8a14a71</code></a> 4.3.1 (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/@tailwindcss-postcss/issues/20226">#20226</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/522288ca08c7ed0e7e9d3256f40fd36981d451a3"><code>522288c</code></a> Serve ESM type declarations to ESM importers of <code>@tailwindcss/postcss</code> (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/@tailwindcss-postcss/issues/20228">#20228</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/8dcdb66e8a58b9df621ed1a9cb59396e0ddb6dd7"><code>8dcdb66</code></a> Bump dependencies (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/@tailwindcss-postcss/issues/20095">#20095</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/588bd7371f4cae96426e1387819b7fd1d99765f9"><code>588bd73</code></a> 4.3.0 (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/@tailwindcss-postcss/issues/20023">#20023</a>)</li>
> <li><a href="https://github.com/tailwindlabs/tailwindcss/commit/12eb5ae7b6026ff64c04f889b2221418d772da72"><code>12eb5ae</code></a> Cleanup noisy test output (<a href="https://github.com/tailwindlabs/tailwindcss/tree/HEAD/packages/@tailwindcss-postcss/issues/20015">#20015</a>)</li>
> <li>Additional commits viewable in <a href="https://github.com/tailwindlabs/tailwindcss/commits/v4.3.3/packages/@tailwindcss-postcss">compare view</a></li>
> </ul>
> </details>
> <details>
> <summary>Maintainer changes</summary>
> <p>This version was pushed to npm by <a href="https://www.npmjs.com/~GitHub%20Actions">GitHub Actions</a>, a new releaser for <code>@​tailwindcss/postcss</code> since your current version.</p>
> </details>
> <br />

**讨论（2 条评论）**

- **dependabot[bot]** · 2026-08-10

> ### Labels
>
> The following labels could not be found: `dependencies`, `security`. Please create them before Dependabot can add them to a pull request.
>
>
> Please fix the above issues or remove invalid values from `dependabot.yml`.

- **dependabot[bot]** · 2026-08-19

> Looks like @tailwindcss/postcss is up-to-date now, so this is no longer needed.

---

## PR #23

**chore(deps-dev): bump yaml from 1.10.3 to 2.9.0**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-08-10 ｜ 关闭：2026-08-11
- 分支：`dependabot/npm_and_yarn/yaml-2.9.0` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/23`

**正文**

> Bumps [yaml](https://github.com/eemeli/yaml) from 1.10.3 to 2.9.0.
> <details>
> <summary>Release notes</summary>
> <p><em>Sourced from <a href="https://github.com/eemeli/yaml/releases">yaml's releases</a>.</em></p>
> <blockquote>
> <h2>v2.9.0</h2>
> <p>The changes here are really only patches, but I'm releasing this as a minor version to note a small change to the documentation of <code>parseDocument()</code> and <code>parseAllDocuments()</code>: I've removed the claim that they'll &quot;never throw&quot;.</p>
> <p>It remains the case that practically all non-malicious inputs will be handled without emitting an error, but there is a decent chance that code paths remain where e.g. a RangeError due to call stack exhaustion can be triggered by malicious inputs. Up to now, I've considered these as security vulnerabilities, and in fact it's the only category of error for which <code>yaml</code> CVEs have been issued so far.</p>
> <p>Starting from this release, I'll be considering such errors as bugs, but not vulnerabilities. I do welcome people and/or LLMs looking for them, but please report them as normal issues rather than suspected security vulnerabilities. This also applies to previously undiscovered bugs in earlier releases.</p>
> <ul>
> <li>fix: Avoid calling <code>Array.prototype.push.apply()</code> with large source array</li>
> <li>fix(lexer): Avoid recursive calls that may exhaust the call stack</li>
> </ul>
> <h2>v2.8.4</h2>
> <ul>
> <li>Disable alias resolution with <code>maxAliasCount:0</code> (<a href="https://redirect.github.com/eemeli/yaml/issues/677">#677</a>)</li>
> <li>Handle invalid unicode escapes (e1a1a77)</li>
> <li>Apply <code>minFractionDigits</code> only to decimal strings (<a href="https://redirect.github.com/eemeli/yaml/issues/676">#676</a>)</li>
> </ul>
> <h2>v2.8.3</h2>
> <ul>
> <li>Add <code>trailingComma</code> ToString option for multiline flow formatting (<a href="https://redirect.github.com/eemeli/yaml/issues/670">#670</a>)</li>
> <li>Catch stack overflow during node composition (1e84ebb)</li>
> </ul>
> <h2>v2.8.2</h2>
> <ul>
> <li>Serialize -0 as -0 (<a href="https://redirect.github.com/eemeli/yaml/issues/638">#638</a>)</li>
> <li>Do not double newlines for empty map values (<a href="https://redirect.github.com/eemeli/yaml/issues/642">#642</a>)</li>
> </ul>
> <h2>v2.8.1</h2>
> <ul>
> <li>Preserve empty block literals (<a href="https://redirect.github.com/eemeli/yaml/issues/634">#634</a>)</li>
> </ul>
> <h2>v2.8.0</h2>
> <ul>
> <li>Add node cache for faster alias resolution (<a href="https://redirect.github.com/eemeli/yaml/issues/612">#612</a>)</li>
> <li>Re-introduce compatibility with Node.js 14.6 (<a href="https://redirect.github.com/eemeli/yaml/issues/614">#614</a>)</li>
> <li>Add <code>--merge</code> option to CLI tool (<a href="https://redirect.github.com/eemeli/yaml/issues/611">#611</a>)</li>
> <li>Improve error for tag resolution error on null value (<a href="https://redirect.github.com/eemeli/yaml/issues/616">#616</a>)</li>
> <li>Allow empty string as plain scalar representation, for failsafe schema (<a href="https://redirect.github.com/eemeli/yaml/issues/616">#616</a>)</li>
> <li>docs: include cli example (<a href="https://redirect.github.com/eemeli/yaml/issues/617">#617</a>)</li>
> </ul>
> <h2>v2.7.1</h2>
> <ul>
> <li>Do not allow seq with single-line collection value on same line with map key (<a href="https://redirect.github.com/eemeli/yaml/issues/603">#603</a>)</li>
> <li>Improve warning &amp; avoid TypeError on bad YAML 1.1 nodes (<a href="https://redirect.github.com/eemeli/yaml/issues/610">#610</a>)</li>
> </ul>
> <h2>v2.7.0</h2>
> <p>The library is now available on JSR as <a href="https://jsr.io/@eemeli/yaml">@​eemeli/yaml</a> and on deno.land/x as <a href="https://deno.land/x/yaml">yaml</a>. In addition to Node.js and browsers, it should work in Deno, Bun, and Cloudflare Workers.</p>
> <ul>
> <li>Use .ts extension in all relative imports (<a href="https://redirect.github.com/eemeli/yaml/issues/591">#591</a>)</li>
> <li>Ignore newline after block seq indicator as space before value (<a href="https://redirect.github.com/eemeli/yaml/issues/590">#590</a>)</li>
> <li>Require Node.js 14.18 or later (was 14.6) (<a href="https://redirect.github.com/eemeli/yaml/issues/598">#598</a>)</li>
> </ul>
> <h2>v2.6.1</h2>
> <ul>
> <li>Do not strip <code>:00</code> seconds from <code>!!timestamp</code> values (<a href="https://redirect.github.com/eemeli/yaml/issues/578">#578</a>, with thanks to <a href="https://github.com/qraynaud"><code>@​qraynaud</code></a>)</li>
> <li>Tighten regexp for JSON <code>!!bool</code> (<a href="https://redirect.github.com/eemeli/yaml/issues/587">#587</a>, with thanks to <a href="https://github.com/vra5107"><code>@​vra5107</code></a>)</li>
> <li>Default to literal block scalar if folded would overflow (<a href="https://redirect.github.com/eemeli/yaml/issues/585">#585</a>)</li>
> </ul>
> <!-- raw HTML omitted -->
> </blockquote>
> <p>... (truncated)</p>
> </details>
> <details>
> <summary>Commits</summary>
> <ul>
> <li><a href="https://github.com/eemeli/yaml/commit/ddb21b04cb889722cec8f89dc1b67f19d62d7f7d"><code>ddb21b0</code></a> 2.9.0</li>
> <li><a href="https://github.com/eemeli/yaml/commit/167365befdae1f03d53d47a8c6533140a9d48a75"><code>167365b</code></a> docs: Clarify that not all errors can be avoided</li>
> <li><a href="https://github.com/eemeli/yaml/commit/6eca2a7087548f86c4edb6a7cf2cdfe548759f06"><code>6eca2a7</code></a> fix: Avoid calling Array.prototype.push.apply() with large source array</li>
> <li><a href="https://github.com/eemeli/yaml/commit/0543cd57fd61ea15a58e9f0ec2064b8b408177d8"><code>0543cd5</code></a> fix(lexer): Avoid recursive calls that may exhaust the call stack</li>
> <li><a href="https://github.com/eemeli/yaml/commit/ccdf7439587544f64223429498a1d9ec514eaac1"><code>ccdf743</code></a> 2.8.4</li>
> <li><a href="https://github.com/eemeli/yaml/commit/f625789dbd971c936ff66fe5c49e368062ae7b41"><code>f625789</code></a> fix: Disable alias resolution with maxAliasCount:0 (<a href="https://redirect.github.com/eemeli/yaml/issues/677">#677</a>)</li>
> <li><a href="https://github.com/eemeli/yaml/commit/e1a1a7735ff2e9717b87af36795bcd280f85f55d"><code>e1a1a77</code></a> fix: Handle invalid unicode escapes</li>
> <li><a href="https://github.com/eemeli/yaml/commit/a163ea009c57ab9f1054ca39b24b6ef4c1e9fdbe"><code>a163ea0</code></a> style: Satify Prettier</li>
> <li><a href="https://github.com/eemeli/yaml/commit/b2a5a6c615673056917aaa04d657802945e81425"><code>b2a5a6c</code></a> fix: Apply minFractionDigits only to decimal strings (<a href="https://redirect.github.com/eemeli/yaml/issues/676">#676</a>)</li>
> <li><a href="https://github.com/eemeli/yaml/commit/93c951b3478b4bb061d7b5227fd64f46d3f9df7f"><code>93c951b</code></a> chore: Bump JSR version to v2.8.3 (<a href="https://redirect.github.com/eemeli/yaml/issues/673">#673</a>)</li>
> <li>Additional commits viewable in <a href="https://github.com/eemeli/yaml/compare/v1.10.3...v2.9.0">compare view</a></li>
> </ul>
> </details>
> <br />

**讨论（2 条评论）**

- **dependabot[bot]** · 2026-08-10

> ### Labels
>
> The following labels could not be found: `dependencies`, `security`. Please create them before Dependabot can add them to a pull request.
>
>
> Please fix the above issues or remove invalid values from `dependabot.yml`.

- **dependabot[bot]** · 2026-08-11

> Looks like yaml is up-to-date now, so this is no longer needed.

---

## PR #24

**chore(deps): bump nodemailer from 9.0.3 to 9.0.5**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-08-10 ｜ 关闭：2026-08-17
- 分支：`dependabot/npm_and_yarn/nodemailer-9.0.4` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/24`

**正文**

> Bumps [nodemailer](https://github.com/nodemailer/nodemailer) from 9.0.3 to 9.0.5.
> <details>
> <summary>Release notes</summary>
> <p><em>Sourced from <a href="https://github.com/nodemailer/nodemailer/releases">nodemailer's releases</a>.</em></p>
> <blockquote>
> <h2>v9.0.5</h2>
> <h2><a href="https://github.com/nodemailer/nodemailer/compare/v9.0.4...v9.0.5">9.0.5</a> (2026-08-07)</h2>
> <h3>Bug Fixes</h3>
> <ul>
> <li><strong>ci:</strong> retrigger the workflows dropped during the Actions outage (<a href="https://github.com/nodemailer/nodemailer/commit/85d16c103ec69e237c7e55c0e3103f439c135ce3">85d16c1</a>)</li>
> <li><strong>mailer:</strong> escape specials in List-* header comments (<a href="https://redirect.github.com/nodemailer/nodemailer/issues/1842">#1842</a>) (<a href="https://github.com/nodemailer/nodemailer/commit/75913bba032623046dd7fa037b8b880e388d8357">75913bb</a>)</li>
> <li><strong>mime-funcs:</strong> star the continuation key of a restarted parameter line (<a href="https://github.com/nodemailer/nodemailer/commit/36bcf1a21a92b5a283c780e35aacd3080292d98d">36bcf1a</a>)</li>
> <li><strong>mime-node:</strong> keep control chars out of header values and msg-id headers (<a href="https://github.com/nodemailer/nodemailer/commit/15cf6d1c15cdf60f551618fd54fb727ea7aac94c">15cf6d1</a>)</li>
> <li><strong>mime:</strong> encode DEL in header parameters and List-* comments (<a href="https://github.com/nodemailer/nodemailer/commit/cf69430ffac1d246bfbab564daf321f31ed9e1dd">cf69430</a>)</li>
> <li><strong>mime:</strong> keep control chars out of the remaining header positions (<a href="https://github.com/nodemailer/nodemailer/commit/5ed9d26f85eecb48f4b3ae74ad33ed2abf002040">5ed9d26</a>)</li>
> <li><strong>mime:</strong> normalize an address parsed out of a string as well (<a href="https://github.com/nodemailer/nodemailer/commit/63685f7dd4aefa75cc72a36f983f32f61cd6733e">63685f7</a>)</li>
> <li><strong>mime:</strong> normalize an address so header and envelope agree (<a href="https://github.com/nodemailer/nodemailer/commit/a9343b47e42b9ccb27911ad8e73d4119c6170c85">a9343b4</a>)</li>
> <li><strong>mime:</strong> stop a header key callback and the dkim tags from injecting (<a href="https://github.com/nodemailer/nodemailer/commit/b7d772ea4ec12ee82e65a9b919af882bf0f125d9">b7d772e</a>)</li>
> </ul>
> <h2>v9.0.4</h2>
> <h2><a href="https://github.com/nodemailer/nodemailer/compare/v9.0.3...v9.0.4">9.0.4</a> (2026-08-04)</h2>
> <h3>Bug Fixes</h3>
> <ul>
> <li><strong>mime-funcs:</strong> do not let an unpaired surrogate consume the next character (<a href="https://github.com/nodemailer/nodemailer/commit/9797f7f57d47b1e27d8ae050550ba93600dbf9f4">9797f7f</a>)</li>
> <li><strong>mime-funcs:</strong> keep any surrogate pair intact when chunking base64 mime words (<a href="https://redirect.github.com/nodemailer/nodemailer/issues/1838">#1838</a>) (<a href="https://github.com/nodemailer/nodemailer/commit/5bd3a657be2d12df1ac2838a1673cb4885e99016">5bd3a65</a>)</li>
> <li><strong>mime-funcs:</strong> percent encode unpaired surrogates in header parameter values (<a href="https://github.com/nodemailer/nodemailer/commit/78f4aa253d0ebb9c5ba91301adacef5fb6cf5493">78f4aa2</a>)</li>
> <li><strong>mime-node:</strong> escape backslash and quote in the Content-Type name parameter (<a href="https://redirect.github.com/nodemailer/nodemailer/issues/1837">#1837</a>) (<a href="https://github.com/nodemailer/nodemailer/commit/adcfc4f46445edc8a14136b2bf3f775943425c13">adcfc4f</a>)</li>
> <li><strong>mime:</strong> encode HT/CR/LF in header parameter values instead of quoting them (<a href="https://redirect.github.com/nodemailer/nodemailer/issues/1840">#1840</a>) (<a href="https://github.com/nodemailer/nodemailer/commit/5bc9cabddcb8d18d16244701ae9facc8fba942a3">5bc9cab</a>)</li>
> </ul>
> </blockquote>
> </details>
> <details>
> <summary>Changelog</summary>
> <p><em>Sourced from <a href="https://github.com/nodemailer/nodemailer/blob/master/CHANGELOG.md">nodemailer's changelog</a>.</em></p>
> <blockquote>
> <h2><a href="https://github.com/nodemailer/nodemailer/compare/v9.0.4...v9.0.5">9.0.5</a> (2026-08-07)</h2>
> <h3>Bug Fixes</h3>
> <ul>
> <li><strong>ci:</strong> retrigger the workflows dropped during the Actions outage (<a href="https://github.com/nodemailer/nodemailer/commit/85d16c103ec69e237c7e55c0e3103f439c135ce3">85d16c1</a>)</li>
> <li><strong>mailer:</strong> escape specials in List-* header comments (<a href="https://redirect.github.com/nodemailer/nodemailer/issues/1842">#1842</a>) (<a href="https://github.com/nodemailer/nodemailer/commit/75913bba032623046dd7fa037b8b880e388d8357">75913bb</a>)</li>
> <li><strong>mime-funcs:</strong> star the continuation key of a restarted parameter line (<a href="https://github.com/nodemailer/nodemailer/commit/36bcf1a21a92b5a283c780e35aacd3080292d98d">36bcf1a</a>)</li>
> <li><strong>mime-node:</strong> keep control chars out of header values and msg-id headers (<a href="https://github.com/nodemailer/nodemailer/commit/15cf6d1c15cdf60f551618fd54fb727ea7aac94c">15cf6d1</a>)</li>
> <li><strong>mime:</strong> encode DEL in header parameters and List-* comments (<a href="https://github.com/nodemailer/nodemailer/commit/cf69430ffac1d246bfbab564daf321f31ed9e1dd">cf69430</a>)</li>
> <li><strong>mime:</strong> keep control chars out of the remaining header positions (<a href="https://github.com/nodemailer/nodemailer/commit/5ed9d26f85eecb48f4b3ae74ad33ed2abf002040">5ed9d26</a>)</li>
> <li><strong>mime:</strong> normalize an address parsed out of a string as well (<a href="https://github.com/nodemailer/nodemailer/commit/63685f7dd4aefa75cc72a36f983f32f61cd6733e">63685f7</a>)</li>
> <li><strong>mime:</strong> normalize an address so header and envelope agree (<a href="https://github.com/nodemailer/nodemailer/commit/a9343b47e42b9ccb27911ad8e73d4119c6170c85">a9343b4</a>)</li>
> <li><strong>mime:</strong> stop a header key callback and the dkim tags from injecting (<a href="https://github.com/nodemailer/nodemailer/commit/b7d772ea4ec12ee82e65a9b919af882bf0f125d9">b7d772e</a>)</li>
> </ul>
> <h2><a href="https://github.com/nodemailer/nodemailer/compare/v9.0.3...v9.0.4">9.0.4</a> (2026-08-04)</h2>
> <h3>Bug Fixes</h3>
> <ul>
> <li><strong>mime-funcs:</strong> do not let an unpaired surrogate consume the next character (<a href="https://github.com/nodemailer/nodemailer/commit/9797f7f57d47b1e27d8ae050550ba93600dbf9f4">9797f7f</a>)</li>
> <li><strong>mime-funcs:</strong> keep any surrogate pair intact when chunking base64 mime words (<a href="https://redirect.github.com/nodemailer/nodemailer/issues/1838">#1838</a>) (<a href="https://github.com/nodemailer/nodemailer/commit/5bd3a657be2d12df1ac2838a1673cb4885e99016">5bd3a65</a>)</li>
> <li><strong>mime-funcs:</strong> percent encode unpaired surrogates in header parameter values (<a href="https://github.com/nodemailer/nodemailer/commit/78f4aa253d0ebb9c5ba91301adacef5fb6cf5493">78f4aa2</a>)</li>
> <li><strong>mime-node:</strong> escape backslash and quote in the Content-Type name parameter (<a href="https://redirect.github.com/nodemailer/nodemailer/issues/1837">#1837</a>) (<a href="https://github.com/nodemailer/nodemailer/commit/adcfc4f46445edc8a14136b2bf3f775943425c13">adcfc4f</a>)</li>
> <li><strong>mime:</strong> encode HT/CR/LF in header parameter values instead of quoting them (<a href="https://redirect.github.com/nodemailer/nodemailer/issues/1840">#1840</a>) (<a href="https://github.com/nodemailer/nodemailer/commit/5bc9cabddcb8d18d16244701ae9facc8fba942a3">5bc9cab</a>)</li>
> </ul>
> </blockquote>
> </details>
> <details>
> <summary>Commits</summary>
> <ul>
> <li><a href="https://github.com/nodemailer/nodemailer/commit/742cff9e2d5376962da19f8fcf2408e910ff2020"><code>742cff9</code></a> chore(master): release 9.0.5 (<a href="https://redirect.github.com/nodemailer/nodemailer/issues/1843">#1843</a>)</li>
> <li><a href="https://github.com/nodemailer/nodemailer/commit/524f0af1040074c67a8df5504d4a2aca0b525171"><code>524f0af</code></a> chore: apply prettier to the punycode decode loop</li>
> <li><a href="https://github.com/nodemailer/nodemailer/commit/63685f7dd4aefa75cc72a36f983f32f61cd6733e"><code>63685f7</code></a> fix(mime): normalize an address parsed out of a string as well</li>
> <li><a href="https://github.com/nodemailer/nodemailer/commit/d8992136ff0f20680f78e27f525f76dc97ce504b"><code>d899213</code></a> test: cover the custom envelope path of every transport</li>
> <li><a href="https://github.com/nodemailer/nodemailer/commit/c4daee0a7fc9501884ae3610a1937ac5326518e7"><code>c4daee0</code></a> chore(ci): trigger the workflows now that the Actions outage is over</li>
> <li><a href="https://github.com/nodemailer/nodemailer/commit/85d16c103ec69e237c7e55c0e3103f439c135ce3"><code>85d16c1</code></a> fix(ci): retrigger the workflows dropped during the Actions outage</li>
> <li><a href="https://github.com/nodemailer/nodemailer/commit/76d0d92704fe0d458bb1487c8c9558a6c4f94192"><code>76d0d92</code></a> chore(deps): update devDependencies</li>
> <li><a href="https://github.com/nodemailer/nodemailer/commit/a9343b47e42b9ccb27911ad8e73d4119c6170c85"><code>a9343b4</code></a> fix(mime): normalize an address so header and envelope agree</li>
> <li><a href="https://github.com/nodemailer/nodemailer/commit/b7d772ea4ec12ee82e65a9b919af882bf0f125d9"><code>b7d772e</code></a> fix(mime): stop a header key callback and the dkim tags from injecting</li>
> <li><a href="https://github.com/nodemailer/nodemailer/commit/5ed9d26f85eecb48f4b3ae74ad33ed2abf002040"><code>5ed9d26</code></a> fix(mime): keep control chars out of the remaining header positions</li>
> <li>Additional commits viewable in <a href="https://github.com/nodemailer/nodemailer/compare/v9.0.3...v9.0.5">compare view</a></li>
> </ul>
> </details>
> <br />

**讨论（2 条评论）**

- **dependabot[bot]** · 2026-08-10

> ### Labels
>
> The following labels could not be found: `dependencies`, `security`. Please create them before Dependabot can add them to a pull request.
>
>
> Please fix the above issues or remove invalid values from `dependabot.yml`.

- **dependabot[bot]** · 2026-08-17

> Superseded by #38.

---

## PR #25

**chore(deps-dev): bump @types/pg from 8.20.0 to 8.21.0**

- 作者：`dependabot[bot]` ｜ 状态：未合并关闭 ｜ 创建：2026-08-10 ｜ 关闭：2026-08-17
- 分支：`dependabot/npm_and_yarn/types/pg-8.20.4` → `main`
- 原链接（已随仓库删除失效）：`https://github.com/3yearsZhuang/CS-Web-Frontend/pull/25`

**正文**

> Bumps [@types/pg](https://github.com/DefinitelyTyped/DefinitelyTyped/tree/HEAD/types/pg) from 8.20.0 to 8.21.0.
> <details>
> <summary>Commits</summary>
> <ul>
> <li>See full diff in <a href="https://github.com/DefinitelyTyped/DefinitelyTyped/commits/HEAD/types/pg">compare view</a></li>
> </ul>
> </details>
> <br />

**讨论（2 条评论）**

- **dependabot[bot]** · 2026-08-10

> ### Labels
>
> The following labels could not be found: `dependencies`, `security`. Please create them before Dependabot can add them to a pull request.
>
>
> Please fix the above issues or remove invalid values from `dependabot.yml`.

- **dependabot[bot]** · 2026-08-17

> Superseded by #33.
