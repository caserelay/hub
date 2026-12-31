# 站点和环境

测试人员在 CaseRelay 插件的「环境 → 测试环境」中维护测试入口。Hub 通过同一个项目的 `config/env/` 选择要展示的报告。**插件选的是本次执行的目标，Hub 选的是读者看到的结果。** 在插件里切换环境不会改变已发布的站点。

## 配置文件

| 文件 | 用途 |
| --- | --- |
| `default.json` | 公共站点名 `site`、文档站配置 `docs` 和报告保留策略 `reports` |
| `development.json` | 本地开发和流程演练 |
| `ft.json` | 提测验收和缺陷复测 |
| `pre.json` | 上线前复核发布候选版本 |
| `production.json` | 经授权的正式环境验证 |

Hub 仓库的四个示例环境均指向 [TodoMVC](https://demo.playwright.dev/todomvc/#/)。插件「一键体验」自带 `development`、`ft` 和 `pre`。业务项目按实际需要添加环境。

## 站点接入

在插件中创建项目后，打开「环境 → 测试环境」，维护目标地址。也可以在项目中直接编辑对应 JSON 文件，再在插件中选择「项目 → 重新读取」。

例如，要接入商城测试环境，在 `config/env/ft.json` 中填写入口。

```json
{
  "baseURL": "https://test.example.com/"
}
```

将 `config/env/default.json` 中的 `site` 设为项目名称。下例只列出部分字段，已有的文档站和报告配置应保留。

```json
{
  "site": "商城"
}
```

- `baseURL` 需要完整的 HTTP(S) 地址，可带子路径和哈希路由。不要在地址中写入密码或令牌。
- 自定义环境名使用小写字母开头，可包含数字、连字符和下划线，例如 `qa-blue`。`default`、`local`、`local-*` 和 `custom-environment-variables` 是保留名称。
- 插件从所选环境的同名 JSON 文件读取测试入口。Hub 自己的配置加载顺序依次为 `default.json`、环境文件、`local.json` 和 `local-<环境名>.json`。本地覆盖文件不参与插件的环境选择。

## 核对目标

在插件的「执行验收」或批量执行页选择环境和平台，核对页面展示的站点、计划范围和跳过原因。只有一个可用环境时自动选中，多个环境时优先选择 `development`。没有默认环境时需手动选择。

例如，某条用例设置了 `environments: [ft, pre]`，插件仅在这两个环境安排执行。需要调整适用范围时，参见[用例执行环境](test-case-format.md#执行环境)。

## 切换环境

在 Hub 仓库根目录执行下列命令。以 FT 为例，在插件里执行完成后，用 `pnpm docs:dev:ft` 查阅本地结果。需要验收静态产物时，先构建同一环境，再启动预览。

| 环境 | 启动文档站 | 构建文档 | 预览构建结果 |
| --- | --- | --- | --- |
| 开发 | `pnpm docs:dev` | `pnpm docs:build:dev` | `pnpm docs:preview:dev` |
| 测试 | `pnpm docs:dev:ft` | `pnpm docs:build:ft` | `pnpm docs:preview:ft` |
| 预发布 | `pnpm docs:dev:pre` | `pnpm docs:build:pre` | `pnpm docs:preview:pre` |
| 正式 | `pnpm docs:dev:prod` | `pnpm docs:build:prod` | `pnpm docs:preview:prod` |

自定义环境可使用 `pnpm docs:dev --env qa-blue`。文档命令优先读取 `--env`，其次读取 `NODE_ENV`，默认使用 `development`。构建文档不会触发测试。

## 文档配置

在 `config/env/default.json` 的 `docs` 中设置公共标题、描述、部署路径和编辑链接。环境文件只需覆盖有差异的字段。`docs.base` 为部署路径，`docs.editPattern` 为编辑地址模板，保留 `:path` 占位符，留空可隐藏「编辑此页」。

Hub 公开示例站仅在推送到 `gh-pages` 分支时部署文档站。该分支存放源码，GitHub Actions 构建后将 `.vitepress/dist/` 发布到 GitHub Pages。工作流通过 `NODE_CONFIG` 设置 Pages 路径，并将「编辑此页」指向 `gh-pages` 分支。本地开发仍使用 `/`。

示例站默认展示 `development`。自行部署 GitHub Pages 时，可将仓库的 Actions 变量 `CASERELAY_DOCS_ENV` 设为 `production`，再将包含正式环境报告的源码推送到 `gh-pages`。

团队内部站点采用独立的私有数据仓库。规划中的团队 CI 会在数据仓库的 `main` 分支更新后，使用固定版本的 Hub 在临时目录构建。构建时的报告清理只作用于副本。详见[团队站点开发计划](../design/index.md)。

## 报告保留

在 `config/env/default.json` 中设置 `reports.maxReports`，值为正整数。`ft`、`pre` 和 `production` 继承默认值 10，`development.json` 单独设为 5。

```json
{
  "reports": {
    "maxReports": 10
  }
}
```

保留策略只管理项目中的报告和关联附件。通过 [`reportUrl`](report-format.md#原始报告链接) 引用的外部报告由原始平台管理。

每个环境按完整用例路径独立统计。FT 中同一条用例一天执行 12 次，清理后保留最新 10 份。只有 3 份时，无论多久都保留。已完成批次按明细清理，汇总保留原始统计，移除的链接标为「已清理」。未完成批次、格式异常的记录和其他文档直接引用的报告受保护，实际份数可能超过上限。

运行 `pnpm reports:clean:ft --dry-run` 预览 FT 清理清单，或用 `pnpm reports:clean:all --dry-run` 预览所有已配置环境。确认后去掉 `--dry-run` 执行删除。清理工作流每周一北京时间 03:00 在 `main` 分支执行全环境清理，不会触发部署。

::: warning 构建会清理工作区
`pnpm docs:build:ft` 在校验用例后、生成静态站点前，会直接删除 FT 环境中超出数量限制的报告和不再引用的关联附件。其他构建命令只清理各自的目标环境。开发服务与静态预览不执行清理。
:::

## 目录结构

各环境共用 `docs/cases/` 和 `docs/rules/`。插件按环境将明细、归档截图及批次汇总保存到 `docs/reports/env/<环境>/`。文档站只发布所选环境的报告及附件。详见[报告格式](report-format.md)。
