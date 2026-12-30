# 站点和环境

站点和环境配置统一放在 Hub 项目的 `config/env/`。Hub 按环境发布报告。`cr-run-case` 从当前项目读取测试入口，[Regression](https://github.com/caserelay/regression) 默认读取相邻的 `../hub/`，也可以通过 `CASERELAY_PROJECT` 指定项目根目录。

## 配置文件

| 文件 | 用途 |
| --- | --- |
| `default.json` | 公共站点名 `site`、文档站 `docs` |
| `development.json` | 默认开发环境，供本地调试和流程演练 |
| `ft.json` | 测试环境，供提测验收、缺陷复测和按需演练完整回归流程 |
| `pre.json` | 预发布环境，供上线前 AI 验收 |
| `production.json` | 正式环境，供 CI 每日运行 Playwright 稳定回归 |

这些用途是团队约定。测试阶段与环境独立选择，本地和 CI 均可通过 `--env` 指定目标环境。

新增环境时，在 `config/env/` 中创建同名 JSON 文件并填写 `baseURL`。例如创建 `qa-blue.json` 后，在 Regression 仓库运行 `pnpm test:e2e --env qa-blue --list`。`default.json`、`local.json`、`local-*.json` 和 `custom-environment-variables.json` 是保留配置，不能用作环境名。

### 站点接入

例如要接入商城测试环境，先填写 `config/env/ft.json`。将示例地址替换为真实入口。

```json
{
  "baseURL": "https://test.example.com/"
}
```

再修改 `config/env/default.json`。保留已有的文档站设置。

```json
{
  "site": "商城",
  "docs": {
    "base": "/",
    "editPattern": ""
  }
}
```

`baseURL` 需要完整的 HTTP(S) 地址，可带子路径和哈希路由。未使用的环境可留空，选中空地址或不存在的环境时会停止执行。正式环境须确认目标和操作授权后再执行。

### 加载顺序

- 命令优先使用 `--env`，其次读取 `NODE_ENV`，默认使用 `development`。示例的四个环境都指向 [TodoMVC](https://demo.playwright.dev/todomvc/#/)。
- 配置从低到高依次为 `default.json`、环境文件、`local.json`、`local-<环境名>.json`。本地配置已加入 Git 忽略列表。只想覆盖个人开发地址时，将 `baseURL` 写入 `local-development.json`，避免覆盖其他环境。
- 文档站配置集中在 `docs` 字段下，独立于测试入口 `baseURL`。构建文档不会执行测试。
- 请勿将密码、令牌或敏感参数写入地址。Playwright 的 HTTP Basic 认证通过 `PLAYWRIGHT_HTTP_USERNAME` 和 `PLAYWRIGHT_HTTP_PASSWORD` 环境变量配置。

## 文档配置

在 `config/env/default.json` 的 `docs` 中设置公共标题、描述、部署路径和编辑链接。环境文件只需覆盖有差异的字段。`docs.base` 为部署路径，`docs.editPattern` 为编辑地址模板，保留 `:path` 占位符，留空可隐藏「编辑此页」。

```sh
pnpm docs:dev:ft
pnpm docs:build:dev
pnpm docs:build:ft
pnpm docs:build:pre
pnpm docs:build:prod
pnpm docs:preview:prod
```

`docs:dev`、`docs:build` 和 `docs:preview` 均优先使用 `--env`，其次读取 `NODE_ENV`，两者均未设置时使用 `development`。脚本通过 `NODE_CONFIG_ENV` 选择配置，保留 VitePress 自身的运行模式。预览只提供已构建的文件，请传入与构建时相同的环境。

Hub 仅在推送到 `gh-pages` 分支时部署文档站。该分支存放源码，GitHub Actions 构建后将 `.vitepress/dist/` 发布到 GitHub Pages。工作流通过 `NODE_CONFIG` 设置 Pages 路径，并将「编辑此页」指向 `gh-pages` 分支。本地开发仍使用 `/`。

默认展示 `development`。要展示正式环境的报告，将 Hub 仓库的 Actions 变量 `CASERELAY_DOCS_ENV` 设为 `production`，再将包含正式环境报告的源码推送到 `gh-pages`。

## 报告保留

在 `config/env/default.json` 中设置 `reports.maxReports`，值为正整数。`ft`、`pre` 和 `production` 继承默认值 10，`development.json` 单独设为 5。

```json
{
  "reports": {
    "maxReports": 10
  }
}
```

每个环境按完整用例路径独立统计。FT 中同一条用例一天执行 12 次，清理后保留最新 10 份。只有 3 份时，无论多久都保留。已完成批次按明细清理，汇总保留原始统计，移除的链接标为「已清理」。未完成批次、格式异常的记录和其他文档直接引用的报告受保护，实际份数可能超过上限。

运行 `pnpm reports:clean:ft --dry-run` 预览 FT 清理清单，或用 `pnpm reports:clean:all --dry-run` 预览所有已配置环境。确认后去掉 `--dry-run` 执行删除。清理工作流每周一北京时间 03:00 在 `main` 分支执行全环境清理，不会触发部署。

::: warning 构建会清理工作区
`pnpm docs:build:ft` 在校验用例后、生成静态站点前，会直接删除 FT 环境中超出数量限制的报告和不再引用的关联附件。其他构建命令只清理各自的目标环境。开发服务与静态预览不执行清理。
:::

## 核对目标

在 Regression 中运行 `pnpm test:e2e:ft --list`，核对站点、环境和入口地址。此命令只列出测试，不启动浏览器。

使用 [cr-run-case](../skills/run.md) 时，在 Agent 对话中预览计划。

```text
cr-run-case JJSTD-12345 --env ft 只查看目标地址和用例清单，不执行。
```

## 切换环境

在 **Hub** 中执行 `docs:*` 和 `reports:clean:*`，在 **Regression** 中执行 `test:*` 和 `ci:regression:*`。后一组构建命令会调用 Hub 的文档脚本，需先在两个仓库分别安装依赖。

| 环境 | 本地启动 | 构建文档 | 本地预览 | 回归、导出与构建 |
| --- | --- | --- | --- | --- |
| 开发 | `pnpm docs:dev` | `pnpm docs:build:dev` | `pnpm docs:preview:dev` | `pnpm ci:regression:dev` |
| 测试 | `pnpm docs:dev:ft` | `pnpm docs:build:ft` | `pnpm docs:preview:ft` | `pnpm ci:regression:ft` |
| 预发布 | `pnpm docs:dev:pre` | `pnpm docs:build:pre` | `pnpm docs:preview:pre` | `pnpm ci:regression:pre` |
| 正式 | `pnpm docs:dev:prod` | `pnpm docs:build:prod` | `pnpm docs:preview:prod` | `pnpm ci:regression:prod` |

`pnpm docs:dev` 沿用 `NODE_ENV`，未设置时使用 `development`。若终端已指定其他环境，可用 `pnpm docs:dev --env development` 切回开发环境。

只需运行回归并导出报告时，在 Regression 中使用 `test:regression`。只需预览清理清单时，在 Hub 中使用 `reports:clean` 并传入 `--dry-run`。

| 环境 | 回归并导出报告（Regression） | 预览清理清单（Hub） |
| --- | --- | --- |
| 开发 | `pnpm test:regression:dev` | `pnpm reports:clean:dev --dry-run` |
| 测试 | `pnpm test:regression:ft` | `pnpm reports:clean:ft --dry-run` |
| 预发布 | `pnpm test:regression:pre` | `pnpm reports:clean:pre --dry-run` |
| 正式 | `pnpm test:regression:prod` | `pnpm reports:clean:prod --dry-run` |

可追加 Playwright 参数，例如 `pnpm test:regression:ft --grep CASE-0018` 只执行匹配的回归脚本。需求验收使用 `cr-run-case`，续跑和登记结果时自动沿用原任务环境。

## 目录结构

各环境共用 `docs/cases/`。执行时自动创建 `docs/reports/env/<环境>/`，按 `jira/`、`regression/` 和 `batches/` 保存用例报告和批量汇总。Playwright 与 Midscene 的原始附件分别存放在 `docs/public/playwright-reports/<环境>/` 和 `docs/public/midscene-reports/<环境>/`。

例如，执行 FT 回归后，使用 `pnpm docs:dev:ft` 查看报告。构建时只发布所选环境的报告和附件。预览读取最近一次构建产物，切换环境时先执行对应构建命令，例如 `pnpm docs:build:pre` 后再运行 `pnpm docs:preview:pre`。

- 新建用例默认适用于所有环境。需要限制时在 Frontmatter 填写 `environments: [ft]`，仅对 `cr-run-case` 生效。
- 使用验收 Skill 时可以显式指定环境，例如 `cr-run-case jira/JJSTD-12345/CASE-0001 pre`。执行前核对用例适用范围。
- 切换站点时，开发人员在 Regression 的 `tests/e2e/` 中调整操作、定位器和断言，并通过 `caseKey` 注解关联 Hub 的用例。Playwright 执行时独立于 Markdown 的环境限制。
- 在 Regression 中运行 `pnpm reports:playwright` 可单独导出上次的本地结果。导出使用报告记录的环境。下一轮测试会覆盖临时产物。
