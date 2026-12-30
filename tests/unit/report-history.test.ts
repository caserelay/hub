import test from 'node:test'
import assert from 'node:assert/strict'
import { reportHistory } from '#@/shared/report-history.ts'
import { readReport } from '#@/shared/report-detail.ts'

const base = {
  site: 'demo',
  environment: 'ft',
  platform: 'pc',
  title: '验收',
  batchId: 'first',
  executedAt: '2026-12-01T00:00:00Z',
}
const caseKey = 'jira/T-1/CASE-0001'
const next = 'jira/T-1/CASE-0002'
const plan = { ...base, url: 'plan', caseKeys: [caseKey, next] }
const original = { ...base, url: 'a', caseKey, status: 'BLOCKED' }
const retry = {
  ...original,
  url: 'b',
  batchId: 'second',
  originalBatchId: 'first',
  status: 'PASS',
  executedAt: '2026-12-01T00:00:01Z',
}
const other = { ...original, url: 'c', caseKey: next, status: 'PASS' }

test('按原始批次还原整单，排除独立执行、其他环境、平台与被中断的复测', () => {
  const list = [
    plan,
    original,
    { ...retry, originalBatchId: undefined },
    { ...retry, environment: 'pre' },
    { ...retry, platform: 'mb' },
  ]
  assert.equal(reportHistory(plan, list)?.label, '阻塞')
  assert.equal(
    reportHistory({ ...original, platform: 'mb' }, list)?.plan,
    undefined,
  )
  assert.equal(
    reportHistory({ ...original, platform: undefined }, list)?.history.length,
    0,
  )
  const interrupted = {
    ...retry,
    batchId: 'third',
    url: 'd',
    status: 'CANCELLED',
    executedAt: '2026-12-01T00:00:02Z',
  }
  const all = [interrupted, retry, ...list]
  assert.equal(reportHistory(retry, all)?.summary, '通过 1 · 未执行 1')
  assert.equal(reportHistory(plan, all)?.label, '未完成')
  assert.deepEqual(
    reportHistory(original, all)?.history.map((r) => r.url),
    ['a', 'b', 'd'],
  )
  assert.equal(reportHistory(plan, [other, ...all])?.label, '通过')
  assert.equal(
    reportHistory(plan, [{ ...other, status: 'UNKNOWN' }, ...all])?.label,
    '待核实',
  )
})

test('执行异常单独统计，原始报告保留，复测更新整单结论', () => {
  const path = caseKey + '_first.md'
  const error = {
    ...original,
    status: 'ERROR',
    tool: 'Ego Lite',
    failureReason: 'DeepSeek Messages transport failed',
  }
  const steps = [
    {
      action: '打开',
      expected: '显示',
      actual: '未收到有效回执',
      status: 'UNKNOWN',
    },
  ]
  assert.equal(readReport({ ...error, steps }, path).status, 'ERROR')
  const legacy = { ...error, status: 'FAIL', reportId: 'old' }
  assert.equal(readReport(legacy, path).status, 'ERROR')
  const failed = [{ ...steps[0], status: 'FAIL' }]
  assert.equal(readReport({ ...legacy, steps: failed }, path).status, 'FAIL')
  assert.throws(() => readReport({ ...error, steps: failed }, path))
  const batch = {
    ...plan,
    total: 2,
    completed: 2,
    PASS: 1,
    FAIL: 0,
    ERROR: 1,
    BLOCKED: 0,
    remaining: 0,
  }
  const batchPath = 'batches/first.md'
  const list = [plan, error, other]
  const summary = readReport(batch, batchPath).summary
  assert.match(summary!, /FAIL 0 · 执行异常 1/)
  assert.equal(
    readReport({ ...batch, FAIL: 1, ERROR: undefined }, batchPath, list)
      .summary,
    summary,
  )
  assert.equal(reportHistory(plan, list)?.label, '执行异常')
  assert.equal(reportHistory(plan, list)?.summary, '通过 1 · 执行异常 1')
  assert.equal(reportHistory(plan, [...list, retry])?.label, '通过')
  assert.equal(
    reportHistory(plan, [plan, error, { ...other, status: 'FAIL' }])?.label,
    '未通过',
  )
})

test('保留待核实、中断和清理异常，拒绝错误批次清单和虚假通过', () => {
  const fields = { ...base, caseKey, tool: 'Ego Lite' }
  const path = caseKey + '_first.md'
  const steps = [
    { action: '打开', expected: '显示', actual: '已显示', status: 'PASS' },
  ]
  for (const status of ['UNKNOWN', 'CANCELLED']) {
    assert.equal(readReport({ ...fields, status }, path).status, status)
    assert.equal(readReport({ ...fields, status, steps }, path).status, status)
  }
  assert.equal(
    readReport(
      { ...fields, status: 'BLOCKED', steps, cleanupIssue: '待清理' },
      path,
    ).status,
    'BLOCKED',
  )
  assert.throws(() =>
    readReport(
      { ...fields, status: 'PASS', steps, cleanupIssue: '待清理' },
      path,
    ),
  )
  assert.throws(() =>
    readReport({ ...fields, status: 'PASS', originalBatchId: 'first' }, path),
  )
  assert.throws(() =>
    readReport(
      { ...plan, total: 2, completed: 0, caseKeys: [next, next] },
      'batches/first.md',
    ),
  )
})
