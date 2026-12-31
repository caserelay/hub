# CaseRelay Hub

CaseRelay Hub 是基于 VitePress 的测试文档站。测试人员在 [CaseRelay 插件](https://github.com/caserelay/dsh-plugin-caserelay)中编写用例、执行验收和复测。Hub 读取同一份 Markdown 用例、业务规则和报告，方便团队查阅结果。

## 从哪里开始

| 目标 | 入口 |
| --- | --- |
| 第一次执行验收 | 按[快速上手](docs/guide/quick-start.md)在 DeepSeek Harness 中打开插件，用 [TodoMVC](https://demo.playwright.dev/todomvc/#/) 演练整单验收 |
| 维护用例和规则 | 在插件中[手动新建或用 AI 生成草稿](docs/plugin/write.md)，审核后保存，按场景关联业务规则 |
| 验收与复测 | 在插件中[执行单条、整单或整组用例](docs/plugin/run.md)，核对截图、异常及复测结论 |
| 评审测试结果 | 通过 Hub 的用例详情和批次汇总查阅[报告与证据](docs/guide/report-format.md) |

稳定回归用例按业务模块和子功能组织，可直接在插件中执行。团队也可以独立维护脚本测试，自选语言、框架、代码仓库和 CI。两种来源遵循同一份[报告格式](docs/guide/report-format.md#字段说明)。插件写 `source: plugin`，脚本写 `source: script`，均可通过 `reportUrl` 关联原始报告。构建站点不会运行测试脚本。

## 本地启动

只浏览已发布的文档站，用浏览器打开即可。本地开发 Hub 需要 Node.js ≥ 24.24.0 和 pnpm ≥ 12。

```bash
pnpm install
pnpm docs:dev
```

默认展示 `development`。用 `pnpm docs:dev:ft`、`pnpm docs:dev:pre` 或 `pnpm docs:dev:prod` 切换报告环境。详见[站点和环境](docs/guide/site-config.md)。

## 接入项目数据

在插件中打开 Hub 根目录，可直接读写本地站点数据。使用独立项目时，按原路径同步 `docs/cases/`、`docs/rules/`、`docs/reports/env/` 和可共享的环境配置。保留原批次、复测和原始截图的相对路径。插件的 `.caserelay/` 仅供本机恢复任务，Hub 不读取该目录。

团队项目采用独立的私有数据仓库。Hub 计划提供仓库模板和 CI 脚本，让团队按固定的 Hub 版本构建内部站点。数据同步可独立使用，详见[团队站点开发计划](docs/design/index.md)。

## 项目结构

| 路径 | 内容 |
| --- | --- |
| [config/env/](config/env/) | [环境配置](docs/guide/site-config.md)、站点设置与报告保留数量 |
| [docs/plugin/](docs/plugin/) | CaseRelay 插件安装、编写用例和执行验收指南 |
| [docs/cases/](docs/cases/) | 按需求或业务功能归档的 [Markdown 用例](docs/guide/test-case-format.md) |
| [docs/rules/](docs/rules/) | 分组编号的业务规则，用例通过相对路径引用 |
| [docs/reports/env/](docs/reports/env/) | 各环境的用例明细、批次汇总与截图 |
| [.vitepress/](.vitepress/) | 站点配置、数据加载和 Vue 组件 |

[package.json](package.json) 的 `imports` 将 `#@/` 映射到 `.vitepress/`，`#@@/` 映射到根目录。导入时保留文件扩展名。

## 开发部署

```bash
pnpm check                       # 代码规范、类型、用例和单测
pnpm reports:clean:dev --dry-run # 预览开发环境的清理范围
pnpm docs:build:dev              # 校验用例、清理超限报告并构建
pnpm docs:preview:dev            # 预览 .vitepress/dist/
```

公开示例站的 `gh-pages` 分支保留完整源码。只有推送到该分支时，[部署工作流](.github/workflows/docs.yml) 才会构建文档并将 `.vitepress/dist/` 发布到 GitHub Pages。要发布 `main` 上的更新，将变更合并到 `gh-pages` 并推送。

在仓库 **Settings → Pages** 中选择 **GitHub Actions** 作为发布来源。默认展示 `development`，可通过 Actions 变量 `CASERELAY_DOCS_ENV` 切换环境。每次构建只包含所选环境的报告和附件。

[报告字段校验](.vitepress/shared/report-fields.ts)由 Hub 维护，不依赖站点运行时。修改格式时，同步更新插件的 `src/shared/report-fields.ts` 和 Regression 的 `scripts/reports/report-fields.ts`，并在三个仓库分别运行 `pnpm check`。三个仓库并列检出时，在 Hub 根目录执行以下命令即可核对副本。两条命令均无输出表示内容一致。

```sh
git diff --no-index -- .vitepress/shared/report-fields.ts ../dsh-plugin-caserelay/src/shared/report-fields.ts
git diff --no-index -- .vitepress/shared/report-fields.ts ../regression/scripts/reports/report-fields.ts
```

## 版本发布

将变更提交到 `main`，确认工作区干净后，在仓库根目录执行以下命令。

```bash
pnpm release
```

`changelogen` 更新 `package.json` 中的版本号和 `CHANGELOG.md`，创建发布提交和带注释的 Git 标签，再将两者推送到远程仓库。该命令不会发布到 npm，也不会创建 GitHub Release。发布版本到 `main` 不会触发文档部署。

## 许可

[MIT](LICENSE)
