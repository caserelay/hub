<script setup lang="ts">
import { data as rules } from '#@/theme/data/rules.data.ts'
defineProps<{ paths: string[]; compact?: boolean }>()
</script>
<template>
  <div class="rule-links" :class="{ compact }">
    <span v-if="compact">业务规则</span>
    <template v-for="path in paths" :key="path">
      <a v-if="rules[path]" :href="withBase(rules[path].url)" :title="path">{{
        rules[path].title
      }}</a>
      <span v-else>未找到 {{ path }}</span>
    </template>
  </div>
</template>
<style scoped lang="scss">
.rule-links {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 14px;
  overflow-wrap: anywhere;
  a {
    color: var(--vp-c-brand-1);
  }
  &.compact {
    margin-top: 6px;
    font-size: 13px;
    color: var(--vp-c-text-2);
  }
}
</style>
