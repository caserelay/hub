# 安装使用

[CaseRelay Skills](https://github.com/caserelay/skills) 提供可独立安装的提测、用例编写与验收工具。只浏览 Hub 时无需安装。使用前准备 Node.js 24.24.0 或更高版本，以及支持本地命令的 Agent。

## 安装方式

生成提测附件时，在业务代码仓库根目录安装。编写或执行用例时，在存放用例的项目根目录（例如 `hub/`）安装。运行以下命令并按提示选择 Skill 和 Agent。

```bash
npx skills add caserelay/skills
```

按需选择下列命令。只需执行符合你使用场景的那一条。

```bash
# 查看可用的 Skill
npx skills add caserelay/skills --list

# 在业务代码仓库生成提测附件
npx skills add caserelay/skills --skill cr-code-to-checklist

# 只整理已有测试要点
npx skills add caserelay/skills --skill cr-text-to-checklist

# 只编写用例
npx skills add caserelay/skills --skill cr-prd-to-test-cases

# 只执行验收
npx skills add caserelay/skills --skill cr-run-case

# 在多个项目中使用
npx skills add caserelay/skills -g
```

安装后，在 Agent 中打开项目根目录并新建对话。无需下载 Skills 仓库或安装其开发依赖。浏览器验收还需要 [Ego Lite 和 ego-browser](../guide/quick-start.md#安装工具)。

## 验证安装

开发人员可在业务代码仓库中生成提测清单。

```text
$cr-code-to-checklist 为 DEMO-1234 整理当前分支相对 origin/main 的改动，生成测试清单。
```

已有测试要点时，可以直接整理成附件。

```text
$cr-text-to-checklist 把刚才讨论的 DEMO-1234 测试要点整理成提测附件。
```

在 [CaseRelay 插件](https://github.com/caserelay/dsh-plugin-caserelay)的「AI 生成用例 → 添加附件」选择 `DEMO-1234-test-checklist.md`，即可用清单生成草稿。

在用例项目中可分别试用以下指令编写用例和预览执行计划。

```text
cr-prd-to-test-cases DEMO-1234 按以下需求编写 PC 验收用例。编辑待办标题时按 Escape，应退出编辑并保留原标题。
```

```text
cr-run-case JJSTD-12345 --env ft 只预览计划，列出目标地址和匹配用例，不启动浏览器。
```

- [编写用例](./write.md)读取 Jira 或 PRD，将用例保存到 `docs/cases/`。
- [执行用例](./run.md)读取 `config/env/` 和用例引用或本次追加的 `docs/rules/` 业务规则，将验收结果写入 `docs/reports/env/<环境>/`。

安装目录只存放工具。即使全局安装，用例和报告也写在当前业务项目中。Hub 构建时只发布[所选环境](../guide/site-config.md)的报告。

## 可选回放

需要把步骤截图导出为 Midscene 静态回放时，可在本机单独安装回放依赖。未安装时仍可保存截图、登记结果和查看报告。

```bash
npm install --prefix "$HOME/.caserelay/midscene" @midscene/core@1.20.1
```
