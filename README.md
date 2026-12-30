# CaseRelay Hub

基于 VitePress 的测试文档站。集中查阅用例、业务规则和各环境的执行报告，内置 [TodoMVC](https://demo.playwright.dev/todomvc/#/) 示例。

## 特性

- **查找用例**　按 Jira 需求或业务功能浏览，支持平台、分类、标签和关键词筛选。
- **核对规则**　从用例查看引用的业务规则，追溯关联的验收和回归场景。
- **查看报告**　按环境展示历史结果、验收截图、批次进度和 Playwright 原生报告。

## 快速开始

需要 Node.js ≥ 24.24.0 和 pnpm ≥ 12。启动文档站无需安装浏览器或 Agent。

```bash
pnpm install
pnpm docs:dev
```

默认展示 `development`。用 `pnpm docs:dev:ft`、`pnpm docs:dev:pre` 或 `pnpm docs:dev:prod` 切换环境。详见[快速上手](docs/guide/quick-start.md)。

## 接入测试

| 任务 | 工具 | 入口 |
| --- | --- | --- |
| 可视化编写、验收与复测 | [CaseRelay 插件](https://github.com/caserelay/dsh-plugin-caserelay) | 在 DeepSeek Harness 中打开 Hub 根目录，执行后直接查看[报告](docs/guide/report-format.md) |
| 编写用例、执行验收 | [CaseRelay Skills](https://github.com/caserelay/skills) | 在 Hub 中运行 `npx skills add caserelay/skills`，然后在 Agent 中调用 [编写用例](docs/skills/write.md)或[执行用例](docs/skills/run.md) |
| 稳定回归 | [CaseRelay Regression](https://github.com/caserelay/regression) | 在相邻的 `regression/` 仓库安装依赖和 Chromium，运行 `pnpm test:regression:dev` |

三种工具共用 Hub 项目数据。Regression 默认使用 `../hub`，可通过 `CASERELAY_PROJECT` 指定其他项目。报告通过完整的 `caseKey` 关联用例，例如 `regression/tasks/remove/CASE-0031`。

团队共享 `docs/cases/`、`docs/rules/` 和 `docs/reports/env/`。保留原批次、复测和原始截图的相对路径，发布前检查内容。插件的 `.caserelay/` 仅供本机恢复任务，Hub 不读取该目录。

## 项目结构

| 路径 | 内容 |
| --- | --- |
| [config/env/](config/env/) | [环境配置](docs/guide/site-config.md)、文档站设置与报告保留数量 |
| [docs/cases/](docs/cases/) | [Markdown 用例](docs/guide/test-case-format.md) |
| [docs/rules/](docs/rules/) | 分组编号的规则库，用例通过 `rules: [tasks/RULE-0001]` 引用 |
| [docs/reports/env/](docs/reports/env/) | 分环境存放的[报告与批次汇总](docs/guide/report-format.md) |
| [docs/public/](docs/public/) | Playwright 原生报告和可选的 Midscene 回放 |
| [.vitepress/](.vitepress/) | 站点配置、数据加载和 Vue 组件 |

[package.json](package.json) 的 `imports` 将 `#@/` 映射到 `.vitepress/`，`#@@/` 映射到根目录。导入时保留文件扩展名。

## 开发部署

```bash
pnpm check                       # 代码规范、类型、用例和单测
pnpm reports:clean:dev --dry-run # 预览开发环境的清理范围
pnpm docs:build:dev              # 校验用例、清理超限报告并构建
pnpm docs:preview:dev            # 预览 .vitepress/dist/
```

`gh-pages` 分支保留完整源码。只有推送到该分支时，[部署工作流](.github/workflows/docs.yml) 才会构建文档并将 `.vitepress/dist/` 发布到 GitHub Pages。要发布 `main` 上的更新，将变更合并到 `gh-pages` 并推送。

在仓库 **Settings → Pages** 中选择 **GitHub Actions** 作为发布来源。默认展示 `development`，可通过 Actions 变量 `CASERELAY_DOCS_ENV` 切换环境。每次构建只包含所选环境的报告和附件。

## 版本发布

将变更提交到 `main`，确认工作区干净后，在仓库根目录执行以下命令。

```bash
pnpm release
```

`changelogen` 更新 `package.json` 中的版本号和 `CHANGELOG.md`，创建发布提交和带注释的 Git 标签，再将两者推送到远程仓库。该命令不会发布到 npm，也不会创建 GitHub Release。发布版本到 `main` 不会触发文档部署。

## 许可

[MIT](LICENSE)
