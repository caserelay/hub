<script setup lang="ts">
import { data as rules } from '#@/theme/data/rules.data.ts'
import { data } from '#@/theme/data/cases.data.ts'
const group = ref('')
const query = ref('')
const entries = Object.entries(rules).sort(([a], [b]) =>
  a.localeCompare(b, 'zh-CN', { numeric: true }),
)
const groups = [...new Set(entries.map(([key]) => key.split('/')[0]))]
const counts = new Map<string, number>()
for (const item of data.cases)
  for (const key of item.rules) counts.set(key, (counts.get(key) ?? 0) + 1)
const matches = computed(() =>
  entries.filter(
    ([key, rule]) =>
      (!group.value || key.startsWith(group.value + '/')) &&
      (key + ' ' + rule.title)
        .toLowerCase()
        .includes(query.value.trim().toLowerCase()),
  ),
)
</script>

<template>
  <section class="rule-catalog">
    <div class="filters">
      <ElSelect
        v-model="group"
        clearable
        placeholder="全部分组"
        aria-label="规则分组"
      >
        <ElOption
          v-for="name in groups"
          :key="name"
          :label="name"
          :value="name"
        />
      </ElSelect>
      <ElInput
        v-model="query"
        clearable
        placeholder="搜索规则标题或路径"
        aria-label="搜索业务规则"
      />
    </div>
    <ElCard
      v-if="matches.length"
      shadow="never"
      :body-style="{ padding: '0 18px' }"
    >
      <a v-for="[key, rule] in matches" :key="key" :href="withBase(rule.url)">
        <span
          ><strong>{{ rule.title }}</strong
          ><small>{{ key }}</small></span
        >
        <ElTag type="info" effect="plain"
          >{{ counts.get(key) ?? 0 }} 条用例</ElTag
        >
      </a>
    </ElCard>
    <ElEmpty
      v-else
      :description="entries.length ? '没有匹配的规则' : '暂无业务规则'"
    />
  </section>
</template>

<style scoped lang="scss">
.rule-catalog {
  margin-top: 24px;
  .filters {
    display: grid;
    grid-template-columns: minmax(120px, 1fr) minmax(0, 3fr);
    gap: 12px;
    margin-bottom: 16px;
  }
  a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 0;
    gap: 12px;
    overflow-wrap: anywhere;
    color: var(--vp-c-text-1);
    text-decoration: none;
    + a {
      border-top: 1px solid var(--vp-c-divider);
    }
    &:hover {
      color: var(--vp-c-brand-1);
    }
  }
  small {
    display: block;
    color: var(--vp-c-text-2);
    font: 13px/1.6 var(--vp-font-family-mono);
  }
}
</style>
