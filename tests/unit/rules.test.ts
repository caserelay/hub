import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkLibrary } from '#@@/scripts/cases/rules.ts'
import { readRuleKeys } from '#@/shared/business-rules.ts'

test('分组独立，同号规则通过相对路径区分', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'hub-rules-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const dir = join(root, 'docs/rules')
  for (const group of ['订单', 'cart']) {
    mkdirSync(join(dir, group), { recursive: true })
    writeFileSync(
      join(dir, group, 'RULE-0001.md'),
      '---\ntitle: 金额\n---\n按下单汇率换算。',
    )
  }
  writeFileSync(join(dir, 'index.md'), '# 业务规则')
  const errors: string[] = []
  const keys = checkLibrary(root, errors)
  assert.deepEqual(errors, [])
  const refs = ['订单/RULE-0001', 'cart/RULE-0001']
  assert.deepEqual(new Set(readRuleKeys(refs)), keys)
  assert.deepEqual(readRuleKeys(undefined), [])
  for (const invalid of [
    null,
    refs[0],
    [refs[0], refs[0]],
    ['../RULE-0001'],
    ['cart/RULE-0001.md'],
    ['cart/RULE-0000'],
  ])
    assert.throws(() => readRuleKeys(invalid))
  writeFileSync(
    join(dir, 'cart', 'RULE-0002.md'),
    '---\ntitle: 缺少正文\n---\n',
  )
  assert.equal(checkLibrary(root, errors).size, 2)
  assert.match(errors[0], /RULE-0002/)
})
