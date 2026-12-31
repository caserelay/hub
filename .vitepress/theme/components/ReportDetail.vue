<script setup lang="ts">
import { readReport, reportLabel } from '#@/shared/report-detail.ts'
import { formatTime } from '#@/shared/report-execution-time.ts'

import { data as catalog } from '#@/theme/data/cases.data.ts'
import { data as reports } from '#@/theme/data/case-reports.data.ts'
import { reportHistory } from '#@/shared/report-history.ts'

const { frontmatter, page } = useData()
const report = computed(() =>
  readReport(
    frontmatter.value,
    page.value.relativePath.split('/').slice(3).join('/'),
    reports,
  ),
)
const relatedCase = computed(() =>
  catalog.cases.find((item) => item.caseKey === report.value.caseKey),
)
const linked = computed(() => reportHistory(report.value, reports))
const snapshots = computed(() => report.value.ruleSnapshots)
const remainingSteps = computed(() => {
  const { plannedSteps, steps, preconditionBlocked } = report.value
  return plannedSteps?.slice(preconditionBlocked ? 0 : steps.length) ?? []
})
const preview = ref('')
function showImage(event: MouseEvent) {
  const img = event.target
  if (
    img instanceof HTMLImageElement &&
    img.closest('.VPDoc main .vp-doc') &&
    !img.closest('a,button')
  )
    preview.value = img.src
}
const section = computed(() =>
  report.value.stage === 'jira'
    ? '需求验收'
    : report.value.stage === 'regression'
      ? '稳定回归'
      : '批量验收汇总',
)
function tone(status?: string) {
  return status === 'CANCELLED'
    ? 'info'
    : status === 'PASS'
      ? 'success'
      : status === 'FAIL'
        ? 'danger'
        : 'warning'
}
const alerts: Record<string, string> = {
  FAIL: '执行失败',
  ERROR: '执行异常',
  BLOCKED: '执行受阻',
  UNKNOWN: '待核实',
  CANCELLED: '已中断',
}
const images = computed(() => {
  const dir = page.value.relativePath.slice(
    0,
    page.value.relativePath.lastIndexOf('/') + 1,
  )
  return report.value.steps.flatMap((step, index) =>
    step.screenshot
      ? [
          {
            index,
            action: step.action,
            url: withBase('/' + dir + step.screenshot.slice(2)),
          },
        ]
      : [],
  )
})
const compact = ref(false)
let media: MediaQueryList
function resize() {
  compact.value = media.matches
}
onMounted(() => {
  media = window.matchMedia('(max-width: 640px)')
  document.addEventListener('click', showImage)
  resize()
  media.addEventListener('change', resize)
})
onUnmounted(() => {
  document.removeEventListener('click', showImage)
  media?.removeEventListener('change', resize)
})
</script>

<template>
  <div class="report-detail vp-raw">
    <ElBreadcrumb separator="/" aria-label="报告导航">
      <ElBreadcrumbItem
        ><a :href="withBase('/reports/')">报告目录</a></ElBreadcrumbItem
      >
      <ElBreadcrumbItem
        ><a :href="withBase('/reports/' + report.stage + '/')">{{
          section
        }}</a></ElBreadcrumbItem
      >
      <ElBreadcrumbItem>{{ report.id ?? '批次详情' }}</ElBreadcrumbItem>
    </ElBreadcrumb>
    <div class="title-line">
      <h1 id="overview">{{ report.title }}</h1>
      <ElTag v-if="report.status" size="large" :type="tone(report.status)">{{
        reportLabel(report.status)
      }}</ElTag>
    </div>
    <ElAlert
      v-if="report.status && alerts[report.status]"
      :title="alerts[report.status]"
      :type="report.status === 'FAIL' ? 'error' : 'warning'"
      :description="
        report.preconditionBlocked
          ? '前置条件未满足 · ' + report.preconditionBlocked
          : report.failure
      "
      show-icon
      :closable="false"
    />
    <ElDescriptions :column="compact ? 1 : 2" border>
      <ElDescriptionsItem v-if="linked?.plan" label="整单结论" :span="2">
        <div class="run-links">
          <ElTag
            :type="
              linked.label === '通过'
                ? 'success'
                : linked.label === '未通过'
                  ? 'danger'
                  : 'warning'
            "
            >{{ linked.label }}</ElTag
          >
          <span>{{ linked.summary }}</span>
          <a
            v-if="report.caseKey || report.originalBatchId"
            :href="withBase(linked.plan.url)"
            >查看原批次</a
          >
        </div>
      </ElDescriptionsItem>
      <ElDescriptionsItem v-if="report.id" label="测试阶段">{{
        section
      }}</ElDescriptionsItem>
      <ElDescriptionsItem v-if="report.platform" label="执行平台"
        ><CasePlatforms :platforms="[report.platform]"
      /></ElDescriptionsItem>
      <ElDescriptionsItem label="测试环境">{{
        report.environment ?? '—'
      }}</ElDescriptionsItem>
      <ElDescriptionsItem v-if="report.site" label="测试站点">{{
        report.site
      }}</ElDescriptionsItem>
      <ElDescriptionsItem v-if="report.tool" label="执行工具">{{
        report.tool
      }}</ElDescriptionsItem>
      <ElDescriptionsItem
        v-if="report.testLocation"
        label="脚本位置"
        :span="2"
        >{{ report.testLocation }}</ElDescriptionsItem
      >
      <ElDescriptionsItem v-if="report.attempts" label="执行次数">{{
        report.attempts
      }}</ElDescriptionsItem>
      <ElDescriptionsItem
        v-if="report.duration"
        :label="(report.attempts ?? 1) > 1 ? '最后一次耗时' : '执行耗时'"
        >{{ report.duration }}</ElDescriptionsItem
      >
      <ElDescriptionsItem v-if="report.executedAt" label="执行时间" :span="2"
        >{{ formatTime(report.executedAt)
        }}<span
          v-if="formatTime(report.executedAt) !== report.executedAt"
          class="timezone"
          >北京时间</span
        ></ElDescriptionsItem
      >
      <ElDescriptionsItem
        v-if="report.progress"
        :label="linked?.plan ? '本轮进度' : '执行进度'"
        :span="2"
        >{{ report.progress }}</ElDescriptionsItem
      >
      <ElDescriptionsItem
        v-if="report.summary"
        :label="linked?.plan ? '本轮结果' : '结果汇总'"
        :span="2"
        >{{ report.summary }}</ElDescriptionsItem
      >
      <ElDescriptionsItem
        v-if="
          report.actualResult &&
          report.actualResult !== report.preconditionBlocked
        "
        label="实际结果"
        :span="2"
        >{{ report.actualResult }}</ElDescriptionsItem
      >
      <ElDescriptionsItem v-if="report.evidence" label="证据" :span="2">{{
        report.evidence
      }}</ElDescriptionsItem>
      <ElDescriptionsItem
        v-if="report.cleanupIssue"
        label="清理异常"
        :span="2"
        >{{ report.cleanupIssue }}</ElDescriptionsItem
      >
      <ElDescriptionsItem v-if="snapshots.length" label="执行规则" :span="2">
        <details
          v-for="rule in snapshots"
          :key="rule.key"
          class="rule-snapshot"
        >
          <summary>{{ rule.title }} · {{ rule.key }}</summary>
          <div>{{ rule.body }}</div>
        </details>
      </ElDescriptionsItem>
    </ElDescriptions>
    <section v-if="linked && linked.history.length > 1" class="run-list">
      <h2>复测历史</h2>
      <a
        v-for="(attempt, i) in linked.history"
        :key="attempt.url"
        :href="withBase(attempt.url)"
        :aria-current="attempt.batchId === report.batchId ? 'page' : undefined"
      >
        <span>{{ i ? '第 ' + i + ' 次复测' : '首次执行' }}</span>
        <ElTag :type="tone(attempt.status)" size="small">{{
          reportLabel(attempt.status)
        }}</ElTag>
        <small v-if="attempt.batchId === report.batchId">当前报告</small>
        <time>{{ formatTime(attempt.executedAt) }}</time>
      </a>
    </section>
    <section v-if="!report.caseKey && linked?.cases.length" class="run-list">
      <h2>用例结果</h2>
      <div v-for="row in linked.cases" :key="row.key">
        <span>{{ row.first?.title ?? row.key }}</span>
        <a v-if="row.first" :href="withBase(row.first.url)"
          >首次执行
          <ElTag :type="tone(row.first.status)" size="small">{{
            reportLabel(row.first.status)
          }}</ElTag></a
        >
        <span v-else>未执行</span>
        <a
          v-if="row.latest && row.latest !== row.first"
          :href="withBase(row.latest.url)"
          >最新复测
          <ElTag :type="tone(row.latest.status)" size="small">{{
            reportLabel(row.latest.status)
          }}</ElTag></a
        >
      </div>
    </section>
    <ElImageViewer
      v-if="preview"
      :url-list="[preview]"
      teleported
      @close="preview = ''"
    />
    <section v-if="report.steps.length" class="steps">
      <h2>执行明细</h2>
      <template v-if="compact">
        <ElDescriptions
          v-for="(step, index) in report.steps"
          :key="index"
          :column="1"
          border
        >
          <ElDescriptionsItem :label="'步骤 ' + (index + 1)"
            ><ElTag :type="tone(step.status)" size="small">{{
              step.status
            }}</ElTag></ElDescriptionsItem
          >
          <ElDescriptionsItem label="操作">{{
            step.action
          }}</ElDescriptionsItem>
          <ElDescriptionsItem label="预期结果">{{
            step.expected
          }}</ElDescriptionsItem>
          <ElDescriptionsItem label="实际结果">{{
            step.actual
          }}</ElDescriptionsItem>
        </ElDescriptions>
      </template>
      <ElTable v-else :data="report.steps" border>
        <ElTableColumn type="index" label="#" width="44" />
        <ElTableColumn prop="action" label="操作步骤" />
        <ElTableColumn prop="expected" label="预期结果" />
        <ElTableColumn prop="actual" label="实际结果" />
        <ElTableColumn label="状态" width="110" align="center">
          <template #default="{ row }"
            ><ElTag :type="tone(row.status)" size="small">{{
              row.status
            }}</ElTag></template
          >
        </ElTableColumn>
      </ElTable>
    </section>
    <section v-if="remainingSteps.length">
      <h2>
        {{
          report.preconditionBlocked ||
          ['FAIL', 'BLOCKED'].includes(report.steps.at(-1)?.status ?? '')
            ? '未执行的计划步骤'
            : '缺少结果的计划步骤'
        }}
      </h2>
      <ol :start="report.preconditionBlocked ? 1 : report.steps.length + 1">
        <li v-for="(step, i) in remainingSteps" :key="i">
          {{ step.action }}
          <div>预期结果 · {{ step.expected }}</div>
        </li>
      </ol>
    </section>
    <section v-if="images.length">
      <h2>执行证据</h2>
      <div class="screenshots">
        <figure v-for="(image, i) in images" :key="image.index">
          <ElImage
            :src="image.url"
            :alt="image.action"
            :preview-src-list="images.map((img) => img.url)"
            :initial-index="i"
            fit="contain"
            preview-teleported
          />
          <figcaption>
            第 {{ image.index + 1 }} 步 · {{ image.action }}
          </figcaption>
        </figure>
      </div>
    </section>
    <div
      v-if="relatedCase || report.reportUrl || report.replayUrl"
      class="actions"
    >
      <ElButton v-if="relatedCase" tag="a" :href="withBase(relatedCase.url)"
        >查看关联用例</ElButton
      >
      <ElButton
        v-if="report.reportUrl"
        type="primary"
        tag="a"
        :href="withBase(report.reportUrl)"
        target="_blank"
        rel="noopener noreferrer"
        >查看原始报告</ElButton
      >
      <ElButton
        v-if="report.replayUrl"
        type="primary"
        tag="a"
        :href="withBase(report.replayUrl)"
        target="_blank"
        rel="noopener"
        >查看 Midscene 回放</ElButton
      >
    </div>
  </div>
</template>

<style scoped lang="scss">
.report-detail {
  margin: 0 0 28px;
  h2 {
    margin: 28px 0 14px;
    font-size: 20px;
    font-weight: 600;
    line-height: 1.5;
    border: 0;
    padding: 0;
  }
  .steps :deep(.cell) {
    word-break: normal;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }
  .steps .el-descriptions + .el-descriptions {
    margin-top: 14px;
  }
  .screenshots {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 16px;
    figure {
      margin: 0;
    }
    .el-image {
      display: block;
      width: 100%;
      height: 160px;
      background: var(--vp-c-bg-soft);
      border: 1px solid var(--vp-c-divider);
      border-radius: 8px;
    }
    figcaption {
      margin-top: 6px;
      font-size: 13px;
      color: var(--vp-c-text-2);
      overflow-wrap: anywhere;
    }
  }
  .el-breadcrumb {
    display: flex;
    flex-wrap: wrap;
    row-gap: 8px;
    line-height: 1.5;
  }
  .el-breadcrumb a {
    color: var(--vp-c-text-2);
    font-weight: 400;
    text-decoration: none;
  }
  .el-breadcrumb a:hover {
    color: var(--vp-c-brand-1);
  }
  .el-alert {
    margin-bottom: 20px;
  }
  :deep(.el-descriptions__table) {
    display: table;
    width: 100%;
    margin: 0;
  }
  :deep(.el-descriptions__label) {
    width: 120px;
    white-space: nowrap;
  }
  :deep(.el-descriptions__content) {
    overflow-wrap: anywhere;
  }
  :deep(.el-descriptions__cell) {
    padding: 12px 16px;
  }
}
.title-line,
.actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.title-line {
  justify-content: space-between;
  margin: 22px 0;
  h1 {
    font-size: 32px;
    line-height: 1.25;
    letter-spacing: -0.02em;
    font-weight: 600;
    margin: 0;
    overflow-wrap: anywhere;
  }
  .el-tag {
    font: 600 14px var(--vp-font-family-mono);
  }
}
.timezone {
  margin-left: 8px;
  color: var(--vp-c-text-2);
  font-size: 12px;
}
.actions {
  margin-top: 24px;
  a.el-button {
    margin: 0;
    text-decoration: none;
    color: var(--el-button-text-color);
  }
  a.el-button--primary {
    background: var(--vp-button-brand-bg);
    border-color: transparent;
    color: var(--vp-button-brand-text);
    &:hover {
      background: var(--vp-button-brand-hover-bg);
    }
  }
}
@media (max-width: 640px) {
  .report-detail :deep(.el-descriptions__cell) {
    padding: 10px;
  }
  .report-detail :deep(.el-descriptions__label) {
    width: 100px;
  }
  .title-line h1 {
    font-size: 24px;
    line-height: 1.4;
  }
  .actions .el-button {
    flex: 1 1 auto;
  }
}
.run-links,
.run-list > :is(a, div) {
  display: flex;
  align-items: center;
  gap: 8px 12px;
  flex-wrap: wrap;
}
.run-list {
  margin-top: 24px;
  > :is(a, div) {
    padding: 12px 0;
    border-bottom: 1px solid var(--vp-c-divider);
    font-size: 14px;
  }
  > div > span:first-child,
  time {
    margin-right: auto;
  }
  time {
    margin-left: auto;
    margin-right: 0;
  }
  time,
  small {
    color: var(--vp-c-text-2);
  }
  a[aria-current] {
    font-weight: 600;
    color: var(--vp-c-text-1);
  }
}
.rule-snapshot {
  overflow-wrap: anywhere;
  summary {
    cursor: pointer;
    color: var(--vp-c-brand-1);
  }
  > div {
    white-space: pre-wrap;
    padding: 8px 0;
    line-height: 1.7;
  }
}
</style>

<style lang="scss">
.report-detail + main .vp-doc img:not(a img) {
  cursor: zoom-in;
  border-radius: 8px;
}
</style>
