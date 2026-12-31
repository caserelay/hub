import { casePattern } from '#@/shared/case-frontmatter.ts'
import { validRuleKey } from '#@/shared/business-rules.ts'
import { readReportFields } from '#@/shared/report-fields.ts'
export { reportStatuses, type ReportStep } from '#@/shared/report-fields.ts'

export function reportLabel(status?: string) {
  return status === 'ERROR' ? '执行异常' : status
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
  const data = readReportFields(fields, path)
  const { environment, caseKey: key, batchId, duration, ruleSnapshots } = data
  const { caseKeys, skipped } = fields
  const batch = path.startsWith('batches/')
  if (
    ruleSnapshots.some(
      (rule) => !validRuleKey(rule.key) || /[\r\n]/.test(rule.title),
    )
  )
    throw new Error('业务规则快照无效：' + path)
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
  }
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
  return {
    ...data,
    caseKeys: Array.isArray(caseKeys) ? (caseKeys as string[]) : undefined,
    skipped: typeof skipped === 'number' ? skipped : 0,
    failure: data.failureReason,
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
        (fields.PASS ?? 0) +
        ' · FAIL ' +
        (failures ?? 0) +
        (errors ? ' · 执行异常 ' + errors : '') +
        ' · BLOCKED ' +
        (fields.BLOCKED ?? 0) +
        (fields.FLAKY ? ' · 重试通过 ' + fields.FLAKY : '') +
        (fields.UNKNOWN ? ' · 待核实 ' + fields.UNKNOWN : '') +
        (fields.CANCELLED ? ' · 已中断 ' + fields.CANCELLED : '') +
        ' · 待执行 ' +
        fields.remaining
      : undefined,
  }
}
