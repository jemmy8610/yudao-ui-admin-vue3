<script lang="ts" setup>
import type { PropType } from 'vue'

import {
  getEntranceBinding,
  getEntranceConfig
} from '@/views/report/ajreport/dashboard/components/core/widgets/entrance'

import widgetComponents from '../../components/widgets/registry'

// 渲染元件按登錄檔本地註冊：<component :is="type"> 用儲存的 type 按原樣、轉駝峰、首字母大寫匹配，匹配不到當未知元素渲染
defineOptions({ name: 'WidgetTemp', components: widgetComponents })

const props = defineProps({
  type: String,
  value: {
    type: Object as PropType<Record<string, any>>,
    default: () => {} // 箭頭函式體返回 undefined，即無預設值
  },
  // 當前元件，在工作區變數widgetInWorkbench中的索引
  index: {
    type: Number,
    default: 0
  },
  // 是否播放一次性的入場動畫：檢視器只在開啟大屏後的第一次渲染傳 true，定時重新整理重建時傳 false（迴圈動畫不受影響）
  entrance: {
    type: Boolean,
    default: false
  },
  // 寬度自適應時視窗寬度又變化的伸縮比（見檢視器 layoutRatio）：按它用樣式伸縮元件的左邊距、寬度，不改元件資料；為 1 時不處理
  fluidScale: {
    type: Number,
    default: 1
  }
})

// 元件建立時定下是否播放：之後 entrance 變化（下一次重新整理）不影響已渲染的元件
const playOnce = props.entrance
const entranceBinding = computed(() => {
  const config = getEntranceConfig(props.value?.setup)
  return getEntranceBinding(config, !!config && (config.loop || playOnce))
})
const fluidStyle = computed(() => {
  const position = props.value?.position
  if (props.fluidScale === 1 || !position) {
    return undefined
  }
  return {
    '--aj-fluid-left': (Number(position.left) || 0) * props.fluidScale + 'px',
    '--aj-fluid-width': (Number(position.width) || 0) * props.fluidScale + 'px'
  }
})
// 檢視器以 v-model:value 繫結，宣告保留（本元件不發出）
defineEmits(['update:value', 'input'])
</script>

<template>
  <div :class="fluidStyle ? 'aj-dashboard-fluid-widget' : ''" :style="fluidStyle">
    <!-- 入場動畫的 class、style 透傳到元件根元素（元件自己按 left、top 絕對定位，動畫以元件為中心）；不播放時不加任何屬性 -->
    <component
      :is="type"
      :value="value"
      :ispreview="true"
      :widget-index="index"
      v-bind="entranceBinding"
    />
  </div>
</template>

<!-- 元件根元素的 left、width 是行內樣式，要用 !important 覆蓋；不 scoped，限定在本元件專屬類的直接子元素。
     作為大屏背景的圖片（data-background）本來就鋪滿畫布，不伸縮 -->
<style lang="scss">
.aj-dashboard-fluid-widget > :not([data-background]) {
  left: var(--aj-fluid-left) !important;
  width: var(--aj-fluid-width) !important;
}
</style>
