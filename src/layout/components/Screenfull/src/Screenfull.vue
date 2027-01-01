<script lang="ts" setup>
import { Icon } from '@/components/Icon'
import { useFullscreen } from '@vueuse/core'
import { useDesign } from '@/hooks/web/useDesign'

defineOptions({ name: 'ScreenFull' })

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('screenfull')

withDefaults(defineProps<{ color?: string }>(), { color: '' })

const { t } = useI18n()

const { toggle, isFullscreen } = useFullscreen()

const toggleFullscreen = () => {
  toggle()
}
</script>

<template>
  <!-- 原生 button，可鍵盤聚焦並帶可存取名稱及全屏狀態；外部 class（如 header-action）仍落在根元素上 -->
  <button
    :aria-label="t(isFullscreen ? 'layout.exitFullscreen' : 'layout.enterFullscreen')"
    :aria-pressed="isFullscreen"
    :class="prefixCls"
    type="button"
    @click="toggleFullscreen"
  >
    <Icon
      :color="color"
      :icon="isFullscreen ? 'zmdi:fullscreen-exit' : 'zmdi:fullscreen'"
      :size="18"
    />
  </button>
</template>

<style lang="scss" scoped>
// :where 不增加優先順序，只重設原生 button 預設樣式；高度、內邊距、hover 仍由外部 header-action 決定，保留 focus outline
:where(.v-screenfull) {
  padding: 0;
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0;
}
</style>
