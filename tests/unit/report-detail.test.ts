import assert from 'node:assert/strict'
import { test } from 'node:test'
import { markdown, readFrontmatter } from '#@@/scripts/frontmatter.ts'
import { readReport } from '#@/shared/report-detail.ts'
const fields = {
  caseKey: 'jira/EX-1/CASE-0001',
  title: '编辑',
  status: 'PASS',
  environment: 'ft',
  site: 'todomvc',
  executedAt: '2026-12-22T06:42:17.682Z',
  tool: 'Ego Lite',
  duration: 2674,
  replayUrl: '/midscene-reports/ft/replay.html',
}
const path = fields.caseKey + '_2026-12-22_064217_682.md'
test('报告状态、耗时和附件只取自 Frontmatter', () => {
  const report = readReport(
    readFrontmatter(markdown(fields, '## CASE-9999 错误编号\n- 状态：FAIL')),
    path,
  )
  assert.equal(report.source, 'plugin')
  assert.equal(report.id, 'CASE-0001')
  assert.equal(report.status, 'PASS')
  assert.equal(report.duration, '2.67 s')
  assert.equal(report.replayUrl, fields.replayUrl)
})

test('原始报告支持独立站点和站内路径，保留查询与定位信息', () => {
  assert.equal(readReport(fields, path).reportUrl, undefined)
  for (const reportUrl of [
    'https://reports.example.com/run/?view=errors#?testId=a%2Fb',
    'http://localhost:8080/qa/index.html#step-2',
    '/archives/ft/index.html?case=1#step-2',
  ]) {
    const report = readReport({ ...fields, tool: 'Custom', reportUrl }, path)
    assert.equal(report.reportUrl, reportUrl)
    assert.equal(report.replayUrl, fields.replayUrl)
  }
})

test('拒绝无效、含凭据或非 HTTP(S) 的原始报告地址', () => {
  for (const reportUrl of [
    false,
    '',
    'not a URL',
    '../report.html',
    '//external.example.com',
    '/\\example.com',
    'https://',
    'https://invalid host/',
    'https://user:secret@example.com/',
    'javascript:alert(1)',
    'file:///report.html',
  ]) {
    assert.throws(() => readReport({ ...fields, reportUrl }, path), /reportUrl/)
  }
})

test('报告路径和附件环境必须与元数据一致', () => {
  assert.throws(() => readReport(fields, 'jira/EX-2/CASE-0001_run.md'))
  assert.throws(() => readReport({ ...fields, environment: 'pre' }, path))
})

test('步骤保留执行顺序并校验实际结果、截图范围和最终状态', () => {
  const base = { ...fields, replayUrl: undefined }
  const first = {
    action: '打开首页',
    expected: '出现列表',
    actual: '可见',
    status: 'PASS',
    screenshot: './assets/CASE-0001_2026-12-22_064217_682/before.png',
  }
  const second = {
    action: '保存标题',
    expected: '更新',
    actual: '未更新',
    status: 'FAIL',
  }
  const report = readReport(
    { ...base, steps: [first, second], status: 'FAIL' },
    path,
  )
  assert.deepEqual(
    report.steps.map((s) => s.status),
    ['PASS', 'FAIL'],
  )
  assert.equal(report.steps[0].screenshot, first.screenshot)
  for (const steps of [
    [],
    [first, second],
    [{ ...first, actual: '' }],
    [{ ...first, status: 'other' }],
    [{ ...first, screenshot: '../other.png' }],
    [
      {
        ...first,
        screenshot: first.screenshot.replace('before.png', '../other.png'),
      },
    ],
  ])
    assert.throws(() => readReport({ ...base, steps }, path))
})

test('插件报告区分前置检查和未执行的计划，保留规则及清理异常', () => {
  const batchId = '2026-12-22_064217_123abcde'
  const file = fields.caseKey + '_' + batchId + '.md'
  const input = {
    ...fields,
    source: 'plugin',
    batchId,
    singleCase: true,
    platform: 'pc',
    reportId: 'bc4e900e-343b-4648-a240-7e582d2adc24',
    status: 'BLOCKED',
    preconditionBlocked: '列表非空',
    steps: [
      {
        action: '检查前置条件',
        expected: '空列表',
        actual: '列表非空',
        status: 'BLOCKED',
      },
    ],
    plannedSteps: [{ action: '新增', expected: '新增成功' }],
    ruleSnapshots: [
      { key: 'tasks/RULE-0001', title: '规则', body: '只允许新增一条' },
    ],
    cleanupIssue: '临时数据仍存在',
    replayUrl: undefined,
  }
  const result = readReport(readFrontmatter(markdown(input, '')), file)
  assert.equal(result.source, 'plugin')
  assert.equal(result.singleCase, true)
  assert.deepEqual(result.plannedSteps, input.plannedSteps)
  assert.equal(result.preconditionBlocked, input.preconditionBlocked)
  assert.equal(result.cleanupIssue, input.cleanupIssue)
  assert.deepEqual(result.ruleSnapshots, input.ruleSnapshots)
  for (const extra of [
    { attempts: 1 },
    { testLocation: 'tasks.ts' },
    { steps: [] },
    { batchId: 'invalid' },
    { originalBatchId: batchId },
    { caseKeys: [] },
  ])
    assert.throws(() => readReport({ ...input, ...extra }, file))
})

test('脚本重试保留最后一次通过的步骤和耗时，拒绝混用插件字段', () => {
  const input = {
    ...fields,
    source: 'script',
    tool: 'Runner',
    testLocation: 'tests/case.ts:8',
    attempts: 2,
    status: 'FLAKY',
    replayUrl: undefined,
    steps: [
      {
        action: '提交',
        expected: '保存成功',
        actual: '保存成功',
        status: 'PASS',
      },
    ],
  }
  const result = readReport(input, path)
  assert.equal(result.source, 'script')
  assert.equal(result.testLocation, input.testLocation)
  assert.equal(result.attempts, 2)
  assert.equal(result.duration, '2.67 s')
  assert.equal(result.status, 'FLAKY')
  assert.equal(
    readReport({ ...input, source: undefined }, path).source,
    'script',
  )
  for (const extra of [
    { source: 'other' },
    { attempts: 0 },
    { attempts: 1.5 },
    { duration: -1 },
    { duration: NaN },
    { platform: 'desktop' },
    { singleCase: true },
    { ruleSnapshots: [] },
    { batchId: 'x' },
    { plannedSteps: [] },
    { testLocation: 123 },
  ])
    assert.throws(() => readReport({ ...input, ...extra }, path))
})

test('插件批次汇总按计划核对数量，拒绝脚本来源或混入单条结果', () => {
  const batchId = '2026-12-22_064217_123abcde'
  const summary = {
    title: '整单',
    source: 'plugin',
    site: 'todomvc',
    environment: 'ft',
    executedAt: fields.executedAt,
    batchId,
    total: 2,
    caseKeys: [fields.caseKey, 'jira/EX-1/CASE-0002'],
    completed: 1,
    remaining: 1,
    skipped: 1,
    PASS: 1,
  }
  const file = 'batches/' + batchId + '.md'
  const result = readReport(summary, file)
  assert.equal(result.progress, '1 / 2')
  assert.doesNotMatch(result.summary!, /undefined/)
  for (const extra of [
    { source: 'script' },
    { status: 'PASS' },
    { completed: 2 },
    { remaining: -1 },
    { FAIL: 1 },
    { caseKeys: [fields.caseKey, fields.caseKey] },
  ])
    assert.throws(() => readReport({ ...summary, ...extra }, file))
})
