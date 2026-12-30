interface Entry {
  url: string
  title: string
  environment: string
  executedAt: string
  batchId?: string
  originalBatchId?: string
  platform?: string
  caseKey?: string
  caseKeys?: string[]
  status?: string
  skipped?: number
}

// 只沿显式的原批次关联。另行发起的同用例执行不改变旧结论。
export function reportHistory(current: Omit<Entry, 'url'>, entries: Entry[]) {
  const root = current.originalBatchId ?? current.batchId
  if (!root) return
  const related = entries.filter(
    (r) =>
      r.environment === current.environment &&
      (r.originalBatchId ?? r.batchId) === root &&
      (r.platform === current.platform || (!r.caseKey && !r.platform)),
  )
  const plan = related.find(
    (r) => !r.caseKey && r.batchId === root && r.caseKeys,
  )
  const groups = new Map<string, Entry[]>()
  for (const r of related) {
    if (!r.caseKey || !r.status) continue
    const key = r.caseKey
    const group = groups.get(key) ?? []
    group.push(r)
    groups.set(key, group)
  }
  function attempts(key: string) {
    const rows = groups.get(key) ?? []
    const first = rows.find((r) => r.batchId === root)
    if (!first) return []
    return [
      first,
      ...rows
        .filter(
          (r) =>
            r.originalBatchId === root &&
            r.platform === first.platform &&
            Date.parse(r.executedAt) >= Date.parse(first.executedAt),
        )
        .sort(
          (a, b) =>
            Date.parse(a.executedAt) - Date.parse(b.executedAt) ||
            (a.batchId ?? a.url).localeCompare(b.batchId ?? b.url),
        ),
    ]
  }
  const history = current.caseKey ? attempts(current.caseKey) : []
  const cases =
    plan?.caseKeys?.map((key) => {
      const list = attempts(key)
      const latest =
        [...list].reverse().find((r) => r.status !== 'CANCELLED') ?? list[0]
      return { key, first: list[0], latest }
    }) ?? []
  const statuses = cases.map((c) => c.latest?.status)
  function conclusion() {
    if (statuses.includes('FAIL')) return '未通过'
    if (statuses.includes('ERROR')) return '执行异常'
    if (statuses.includes('BLOCKED')) return '阻塞'
    if (statuses.includes('UNKNOWN')) return '待核实'
    return statuses.length &&
      statuses.every((s) => s === 'PASS' || s === 'FLAKY')
      ? '通过'
      : '未完成'
  }
  const summary = (
    [
      ['PASS', '通过'],
      ['FLAKY', '重试通过'],
      ['FAIL', '失败'],
      ['ERROR', '执行异常'],
      ['BLOCKED', '阻塞'],
      ['UNKNOWN', '待核实'],
      ['CANCELLED', '已中断'],
      [undefined, '未执行'],
    ] as const
  )
    .map(([status, name]) => ({
      name: String(name),
      count: statuses.filter((s) => s === status).length,
    }))
    .concat([{ name: '跳过', count: plan?.skipped ?? 0 }])
    .filter((row) => row.count || row.name === '通过')
    .map((row) => row.name + ' ' + row.count)
    .join(' · ')
  return { plan, cases, history, label: conclusion(), summary }
}
