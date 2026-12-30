<script setup lang="ts">
import { data } from '#@/theme/data/cases.data.ts'

defineProps<{ footer?: boolean }>()
const { page, frontmatter } = useData()
const folder = computed(() =>
  page.value.relativePath.slice('rules/'.length, -3),
)
const cases = computed(() =>
  data.cases.filter((item) => item.rules.includes(folder.value)),
)
</script>

<template>
  <header v-if="!footer" class="rule-header vp-doc">
    <ElBreadcrumb separator="/" aria-label="业务规则导航">
      <ElBreadcrumbItem
        ><a :href="withBase('/rules/')">业务规则</a></ElBreadcrumbItem
      >
      <ElBreadcrumbItem v-for="part in folder.split('/')" :key="part">{{
        part
      }}</ElBreadcrumbItem>
    </ElBreadcrumb>
    <h1 id="overview">{{ frontmatter.title }}</h1>
  </header>
  <section v-else-if="cases.length" class="vp-doc">
    <h2>引用用例</h2>
    <ul>
      <li v-for="item in cases" :key="item.caseKey">
        <a :href="withBase(item.url)">{{ item.title }} · {{ item.caseKey }}</a>
      </li>
    </ul>
  </section>
</template>

<style scoped lang="scss">
.rule-header {
  overflow-wrap: anywhere;
  :deep(.el-breadcrumb) {
    display: flex;
    flex-wrap: wrap;
    line-height: 1.6;
    margin-bottom: 16px;
  }
}
</style>
