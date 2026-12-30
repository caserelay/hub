import { casePattern, isPlatform } from '#@/shared/case-frontmatter.ts'

export const reportStatuses = new Set([
  'PASS',
  'FAIL',
  'ERROR',
  'BLOCKED',
  'FLAKY',
  'UNKNOWN',
  'CANCELLED',
])

export function reportLabel(status?: string) {
  return status === 'ERROR' ? '执行异常' : status
}

export interface ReportStep {
  action: string
  expected: string
  actual: string
  status: 'PASS' | 'FAIL' | 'BLOCKED' | 'UNKNOWN'
  screenshot?: string
}

function readSteps(
  value: unknown,
  path: string,
  result: unknown,
  cleanupIssue: unknown,
): ReportStep[] {
  if (value === undefined) return []
  if (!Array.isArray(value) || !value.length)
    throw new Error('steps 必须是非空数组：' + path)
  const prefix = './assets/' + path.split('/').at(-1)!.slice(0, -3) + '/'
  const steps = value.map((step, i): ReportStep => {
    const { action, expected, actual, status, screenshot } = step ?? {}
    if (
      [action, expected, actual].some(
        (v) => typeof v !== 'string' || !v.trim(),
      ) ||
      (!['PASS', 'FAIL', 'BLOCKED'].includes(status) &&
        !(
          status === 'UNKNOWN' &&
          ['UNKNOWN', 'CANCELLED', 'FAIL', 'ERROR'].includes(String(result))
        ))
    )
      throw new Error(
        path + ' 第 ' + (i + 1) + ' 步缺少操作、预期、实际结果或有效状态',
      )
    if (
      screenshot !== undefined &&
      (typeof screenshot !== 'string' ||
        !screenshot.startsWith(prefix) ||
        !/^[-\w.\u4e00-\u9fff]+\.(png|jpe?g)$/i.test(
          screenshot.slice(prefix.length),
        ))
    )
      throw new Error('截图应位于 ' + prefix + ' 且使用 PNG 或 JPEG：' + path)
    return { action, expected, actual, status, screenshot }
  })
  const outcome = steps.some(
    (s) => s.status === 'FAIL' || (result === 'FAIL' && s.status === 'UNKNOWN'),
  )
    ? 'FAIL'
    : cleanupIssue || steps.some((s) => s.status === 'BLOCKED')
      ? 'BLOCKED'
      : 'PASS'
  if (
    result === 'ERROR'
      ? steps.some((s) => s.status !== 'UNKNOWN')
      : result !== 'CANCELLED' && result !== 'UNKNOWN' && result !== outcome
  )
    throw new Error('报告状态与步骤结果不一致：' + path)
  return steps
}

export function readReport(
  fields: Record<string, unknown>,
  path: string,
  reports: readonly {
    environment: string
    batchId?: string
    caseKey?: string
    status?: string
  }[] = [],
) {
  const {
    title,
    caseKey,
    environment,
    executedAt,
    site,
    status,
    tool,
    batchId,
    originalBatchId,
    caseKeys,
    skipped,
    cleanupIssue,
    duration,
    attempts,
    actualResult,
    evidence,
    failureReason,
    reportUrl,
    replayUrl,
  } = fields
  const batch = path.startsWith('batches/')
  const time =
    executedAt instanceof Date ? executedAt.toISOString() : executedAt
  if (
    typeof title !== 'string' ||
    !title.trim() ||
    typeof environment !== 'string' ||
    typeof site !== 'string' ||
    typeof time !== 'string' ||
    !Number.isFinite(Date.parse(time))
  )
    throw new Error('无效的报告 Frontmatter：' + path)
  const key = typeof caseKey === 'string' ? caseKey : undefined
  if (
    originalBatchId !== undefined &&
    (typeof originalBatchId !== 'string' ||
      !originalBatchId ||
      typeof batchId !== 'string' ||
      !batchId ||
      originalBatchId === batchId)
  )
    throw new Error('复测缺少有效的原批次编号：' + path)
  if (batch) {
    if (
      !batchId ||
      key ||
      path !== 'batches/' + batchId + '.md' ||
      typeof fields.total !== 'number' ||
      typeof fields.completed !== 'number' ||
      (caseKeys !== undefined &&
        (!Array.isArray(caseKeys) ||
          caseKeys.length !== fields.total ||
          new Set(caseKeys).size !== caseKeys.length ||
          caseKeys.some((k) => typeof k !== 'string' || !casePattern.test(k))))
    )
      throw new Error('无效的批次：' + path)
  } else if (
    !key ||
    !path.startsWith(key + '_') ||
    !/^(jira|regression)\/[\w/-]+\/CASE-\d+$/.test(key) ||
    typeof status !== 'string' ||
    !reportStatuses.has(status) ||
    typeof tool !== 'string' ||
    !tool.trim()
  )
    throw new Error('无效的用例报告：' + path)
  if (
    cleanupIssue !== undefined &&
    (typeof cleanupIssue !== 'string' ||
      !cleanupIssue.trim() ||
      !['FAIL', 'BLOCKED'].includes(String(status)))
  )
    throw new Error('清理异常与报告状态不一致：' + path)
  const steps = readSteps(fields.steps, path, status, cleanupIssue)
  // 旧插件的传输错误没有步骤回执。真实断言优先，历史文件保持原样。
  const transportError =
    status === 'FAIL' &&
    typeof fields.reportId === 'string' &&
    tool === 'Ego Lite' &&
    !cleanupIssue &&
    failureReason === 'DeepSeek Messages transport failed' &&
    steps.every((step) => step.status === 'UNKNOWN')
  let errors = fields.ERROR
  let failures = fields.FAIL
  if (
    batch &&
    errors === undefined &&
    typeof failures === 'number' &&
    Array.isArray(caseKeys)
  ) {
    // 仅从旧汇总的失败数中移出同一轮的传输异常，复测结果另计。
    const interrupted = reports.filter(
      (r) =>
        r.environment === environment &&
        r.batchId === batchId &&
        r.status === 'ERROR' &&
        caseKeys.includes(r.caseKey),
    )
    const count = Math.min(failures, interrupted.length)
    errors = count
    failures -= count
  }
  const actions: { url: string; label: string }[] = []
  for (const [url, prefix, label] of [
    [reportUrl, 'playwright-reports', '查看 Playwright 报告'],
    [replayUrl, 'midscene-reports', '查看 Midscene 回放'],
  ] as const) {
    if (url == null) continue
    if (
      typeof url !== 'string' ||
      !url.startsWith('/' + prefix + '/' + environment + '/') ||
      url.includes('..') ||
      url.includes('\\')
    )
      throw new Error('无效的附件路径：' + path)
    actions.push({ url, label })
  }
  return {
    title,
    caseKey: key,
    batchId: typeof batchId === 'string' ? batchId : undefined,
    originalBatchId:
      typeof originalBatchId === 'string' ? originalBatchId : undefined,
    caseKeys: Array.isArray(caseKeys) ? (caseKeys as string[]) : undefined,
    skipped: typeof skipped === 'number' ? skipped : 0,
    cleanupIssue: typeof cleanupIssue === 'string' ? cleanupIssue : undefined,
    environment,
    executedAt: time,
    site,
    status: transportError
      ? 'ERROR'
      : typeof status === 'string'
        ? status
        : undefined,
    tool: typeof tool === 'string' ? tool : undefined,
    attempts,
    actualResult,
    evidence,
    failure: typeof failureReason === 'string' ? failureReason : undefined,
    actions,
    steps,
    platform: isPlatform(fields.platform) ? fields.platform : undefined,
    testLocation:
      typeof fields.testLocation === 'string' ? fields.testLocation : undefined,
    stage: key?.split('/')[0] ?? 'batches',
    id: key?.split('/').at(-1),
    duration:
      typeof duration === 'number'
        ? duration >= 1000
          ? (duration / 1000).toFixed(2) + ' s'
          : duration + ' ms'
        : undefined,
    progress: batch
      ? fields.completed +
        ' / ' +
        fields.total +
        (fields.batch ? '，当前第 ' + fields.batch + ' 批' : '')
      : undefined,
    summary: batch
      ? 'PASS ' +
        fields.PASS +
        ' · FAIL ' +
        failures +
        (errors ? ' · 执行异常 ' + errors : '') +
        ' · BLOCKED ' +
        fields.BLOCKED +
        (fields.FLAKY ? ' · 重试通过 ' + fields.FLAKY : '') +
        (fields.UNKNOWN ? ' · 待核实 ' + fields.UNKNOWN : '') +
        (fields.CANCELLED ? ' · 已中断 ' + fields.CANCELLED : '') +
        ' · 待执行 ' +
        fields.remaining
      : undefined,
  }
}
