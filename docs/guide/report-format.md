# 报告格式

在 CaseRelay 插件中[执行用例](../plugin/run.md)后，可以从「报告 → 验收报告」查看结果。Hub 读取项目中的 Markdown 报告和截图，在用例详情、[报告目录](../reports/index.md)和[批次汇总](../reports/batches/index.md)中展示同一份记录。

## 报告生成

插件按环境归档。以 `development` 环境为例，一次整单执行会留下每条已处理用例的明细、对应截图和批次汇总。

```text
docs/reports/env/development/
├── jira/JJSTD-12345/
│   ├── CASE-0001_2026-12-22_064220_123abcde.md
│   ├── CASE-0002_2026-12-22_064220_123abcde.md
│   └── assets/
│       ├── CASE-0001_2026-12-22_064220_123abcde/
│       └── CASE-0002_2026-12-22_064220_123abcde/
└── batches/
    └── 2026-12-22_064220_123abcde.md
```

明细路径为 `docs/reports/env/<环境>/<caseKey>_<batchId>.md`。`caseKey` 是相对于 `docs/cases/` 的用例路径，去掉 `.md`。插件用 UTC 时间和八位十六进制后缀生成 `batchId`，同一批次的明细共用这个编号。

Hub 只展示[当前环境](site-config.md)的报告和附件。同一用例可以保留多次执行记录，数量由[报告保留策略](site-config.md#报告保留)控制。

## 字段说明

报告使用扁平的 YAML Frontmatter。插件和脚本共用结果字段，按 `source` 追加各自的信息。三个分组只用于说明，所有字段仍写在顶层。Markdown 正文可补充复现条件、日志摘录或恢复建议。

### 公共字段

每份新明细填写以下八项。

| 字段 | 约定 |
| --- | --- |
| `source` | 报告来源。`plugin` 表示 CaseRelay 插件，`script` 表示独立脚本 |
| `title` | 本次执行的用例标题 |
| `caseKey` | 相对于 `docs/cases/` 的完整路径，去掉 `.md`。须与报告路径中的用例一致 |
| `site` | 测试站点标识 |
| `environment` | 测试环境，与归档目录名一致 |
| `executedAt` | 带时区的 ISO 8601 执行时间，Hub 转为北京时间展示 |
| `tool` | 实际执行工具名，例如 `Ego Lite` 或 `Web Runner` |
| `status` | 本次执行的结果，取值见[执行状态](#执行状态) |

以下公共字段按需填写。

| 字段 | 约定 |
| --- | --- |
| `platform` | 目标平台 `pc` 或 `mb`。插件按任务平台写入 |
| `duration` | 非负毫秒数。含重试时记录最后一次耗时 |
| `actualResult`、`failureReason`、`evidence` | 实际结果摘要、异常原因、取证说明 |
| `steps` | 已记录的步骤，按执行顺序排列。没有步骤时省略。结构见[验收明细](#验收明细) |
| `reportUrl` | [原始报告链接](#原始报告链接)，支持完整 HTTP(S) 地址或站内绝对路径 |

### 插件扩展字段

插件在 `source: plugin` 的明细中按执行情况写入以下字段。

| 字段 | 约定 |
| --- | --- |
| `batchId`、`reportId` | 本轮批次编号和本条报告的 UUID。单条执行也有独立批次编号 |
| `singleCase` | 单条执行写 `true`，无需另建批次汇总 |
| `originalBatchId` | 复测时指向首次执行的批次，详见[复测关联](#复测关联) |
| `caseRevision` | 运行时用例文件的内容摘要，用于识别后续修改 |
| `plannedSteps` | 执行不完整时保存全部计划，每项包含 `action` 和 `expected` |
| `preconditionBlocked` | 前置条件阻塞的原因。此时 `steps` 只记录一次阻塞检查，计划步骤均未执行 |
| `cleanupIssue` | 数据清理未完成的原因和残留，结果为 `BLOCKED` 或已有断言失败时的 `FAIL` |
| `ruleSnapshots` | 执行时的业务规则快照，每项含相对路径 `key`、标题 `title` 和正文 `body` |

### 脚本扩展字段

独立脚本写 `source: script`，按需补充以下字段。示例见[独立脚本报告](#独立脚本报告)。

| 字段 | 约定 |
| --- | --- |
| `testLocation` | 脚本路径和行号，例如 `tests/tasks.spec.ts:42` |
| `attempts` | 执行总次数，正整数，包含首次执行。首次失败、重试一次通过时填 `2` |

声明 `source` 后，混用两类扩展字段会导致校验失败。旧报告可以保留原样。缺少 `source` 时，批次汇总、含 `batchId` 或 `reportId` 的记录以及工具为 `Ego Lite` 的记录按插件报告读取，其他明细按脚本报告读取。旧版 `replayUrl` 仅用于已有回放，新报告使用 `reportUrl`。

### 执行状态

| 状态 | 含义 |
| --- | --- |
| `PASS` | 本次测试通过。插件还要求完成取证和数据清理 |
| `FAIL` | 至少一项业务断言与实际结果不符 |
| `BLOCKED` | 前置条件不满足、执行受阻或清理未完成 |
| `ERROR` | 执行异常，例如模型通信失败且没有有效回执 |
| `UNKNOWN` | 待核实，例如会话正常结束但缺少可信回执 |
| `CANCELLED` | 执行已中断 |
| `FLAKY` | 外部测试重试后通过 |

## 验收明细

下面节选一份单条用例报告。前两步通过，最后一步保存后仍显示原标题，因此本次结果为 `FAIL`。

```yaml
---
source: plugin
title: 修改待办标题
caseKey: regression/tasks/edit/CASE-0017
batchId: '2026-12-22_064220_123abcde'
reportId: '88e59cdb-74db-4536-bf34-10a015d2a154'
singleCase: true
site: todomvc
environment: development
platform: pc
executedAt: '2026-12-22T06:42:20Z'
tool: Ego Lite
status: FAIL
failureReason: 保存后列表仍显示原标题。
actualResult: 编辑框已关闭，标题仍为「写邮件」。
evidence: 已保存 3 张截图。
steps:
  - action: 新增「写邮件」
    expected: 列表中有一条「写邮件」
    actual: 显示一条「写邮件」，未勾选
    status: PASS
    screenshot: ./assets/CASE-0017_2026-12-22_064220_123abcde/01.png
  - action: 双击「写邮件」
    expected: 编辑框内显示原标题
    actual: 编辑框内显示「写邮件」
    status: PASS
    screenshot: ./assets/CASE-0017_2026-12-22_064220_123abcde/02.png
  - action: 改为「发送周报」并按 Enter
    expected: 列表中仅显示「发送周报」
    actual: 列表中仅显示「写邮件」
    status: FAIL
    screenshot: ./assets/CASE-0017_2026-12-22_064220_123abcde/03.png
---
```

每步填写 `action`、`expected`、`actual` 和 `status`。步骤状态使用 `PASS`、`FAIL` 或 `BLOCKED`，缺少可信结果时可记 `UNKNOWN`。脚本重试通过时，明细状态为 `FLAKY`，步骤记录最后一次执行。

可选的 `screenshot` 相对于明细文件，指向 `./assets/<报告文件名去掉扩展名>/<图片名>`，支持 PNG 和 JPEG。展开「执行规则」可以核对当时的规则快照，后续编辑规则不影响历史记录。

## 批量汇总

插件在 `docs/reports/env/<环境>/batches/<batchId>.md` 中记录多条任务的进度。汇总使用 `source: plugin`，填写 `title`、`site`、`environment`、`executedAt`、`batchId`，按需保留 `platform` 和 `originalBatchId`。汇总按状态计数，省略单条明细的 `caseKey`、`tool`、`status` 和 `singleCase`。

| 字段 | 统计口径 |
| --- | --- |
| `caseKeys`、`total` | 按计划顺序列出的可执行用例完整路径及总数 |
| `skipped` | 计划中跳过的数量，独立于 `total` |
| `completed`、`remaining` | `completed` 等于各状态数量之和，`remaining` 等于 `total - completed` |
| `PASS`、`FAIL`、`ERROR` 等 | 本轮各状态的数量。执行异常计入已处理，与业务失败分开统计 |

## 复测关联

从插件发起复测时，新明细用 `originalBatchId` 指向首次执行。Hub 在同一环境、平台下按完整 `caseKey` 查找原报告，按 `executedAt` 排列复测记录。中断的复测保留在历史中，沿用上一次有效结果。独立执行同一用例不会改变旧批次结论。

例如，首次整单执行有两条用例，一条通过、一条阻塞。只复测阻塞项并通过后，首次报告仍显示阻塞，整单结论更新为两条通过。

## 独立脚本报告

[独立脚本测试](test-plan.md#独立脚本测试)可使用任意语言或框架。由脚本项目把每条用例的结果导出到 `docs/reports/env/<环境>/<caseKey>_<运行标识>.md`。Hub 按完整 `caseKey` 关联用例，在对应环境展示运行结果。

例如，下面的文件保存在 `docs/reports/env/development/regression/tasks/remove/CASE-0031_2026-12-30_064220_123.md`。打开[对应的回归用例](../cases/regression/tasks/remove/CASE-0031.md)，从关联报告进入详情，点击「查看原始报告」可在新标签页打开测试平台上的记录。

```yaml
---
source: script
title: 在已完成视图清除待办后刷新并返回全部
caseKey: regression/tasks/remove/CASE-0031
site: todomvc
environment: development
platform: pc
executedAt: '2026-12-30T06:42:20.123Z'
tool: Web Runner
status: PASS
duration: 2199
testLocation: tests/tasks.spec.ts:42
attempts: 1
reportUrl: 'https://reports.example.com/qa/runs/8421/index.html#case-31'
---
```

### 原始报告链接

- 独立报告站使用完整的 HTTP(S) 地址。查询参数和片段会保留，可直接定位到一条测试。请使用稳定地址，避免在链接中携带凭据或临时令牌。
- 同站点的静态文件可以写成 `/archives/8421/index.html`。Hub 自动补上站点的部署路径。例如站点部署在 `/hub/` 时，链接指向 `/hub/archives/8421/index.html`。插件无法确定 Hub 部署地址时只显示站内路径。
- 省略 `reportUrl` 时隐藏按钮，结果、步骤和截图仍可查看。仅有本机文件时可省略该字段。带账号密码的地址、协议相对地址和 `file:` 等非 HTTP(S) 地址无法通过校验。

脚本项目负责发布原始报告和附件，并管理访问权限与保留期限。Hub 读取链接，不下载外部报告，也不会在清理 Markdown 时删除远端文件。

## 团队共享

在团队私有数据仓库中共享用例、业务规则及对应环境的报告目录，保留原批次、复测明细、汇总和 `assets/` 的相对路径。Hub 直接读取 Markdown，无需插件本机的 `.caserelay/`。旧版插件 JSON 不会自动发布。提交前请检查原始截图和规则快照，确认适合站点的访问范围。

插件可以直接读取共享归档并发起复测，无需部署站点。团队 CI 的[报告与附件校验计划](../design/index.md)会在发布前检查批次关系、引用路径和环境范围。
