<script lang="ts" setup>
import { useAppStore } from '@/store/modules/app'
import { useDesign } from '@/hooks/web/useDesign'

defineOptions({ name: 'Collapse' })

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('collapse')

withDefaults(defineProps<{ color?: string }>(), { color: '' })

const appStore = useAppStore()

const { t } = useI18n()

const collapse = computed(() => appStore.getCollapse)

const toggleCollapse = () => {
  const collapsed = unref(collapse)
  appStore.setCollapse(!collapsed)
}
</script>

<template>
  <!-- 原生 button，可鍵盤聚焦並帶可存取名稱及展開狀態 -->
  <button
    :aria-expanded="!collapse"
    :aria-label="t(collapse ? 'layout.expandNavigation' : 'layout.collapseNavigation')"
    :class="prefixCls"
    type="button"
    @click="toggleCollapse"
  >
    <Icon
      :color="color"
      :icon="collapse ? 'ep:expand' : 'ep:fold'"
      :size="18"
      class="cursor-pointer"
    />
  </button>
</template>
<style lang="scss" scoped>
// :where 不增加優先順序，只重設原生 button 預設樣式；高度、內邊距、hover 仍由外部 header-action 決定，保留 focus outline
:where(.v-collapse) {
  padding: 0;
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0;
}
</style>
