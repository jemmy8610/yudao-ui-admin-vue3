<!--
 * @Author: Devli
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   qianlishi
 * @Last Modified time: 2022-3-14 14:04:24
 !-->
<script lang="ts" setup>
import { objToOne } from '@/views/report/ajreport/dashboard/components/core/data/widget-data'

import { toTrustedImageUrl } from './image-url'

defineOptions({ name: 'WidgetHref' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()

const FLEX_ALIGN = {
  left: 'flex-start',
  top: 'flex-start',
  center: 'center',
  right: 'flex-end',
  bottom: 'flex-end'
} // 水平、垂直對齊對應的 flex 取值

const transStyle = computed(() => objToOne(props.value))
/** 圖示地址：只用 http、https 或本站路徑（見 imageUrl.ts），沒配置或不可信時不顯示圖示 */
const iconUrl = computed(() => toTrustedImageUrl(transStyle.value.iconUrl))
/** 圖示在文字後面（setup.iconPosition 為右、下），即原帖的右左、下上：用 order 排到文字後面 */
const iconAfterText = computed(() => ['right', 'bottom'].includes(transStyle.value.iconPosition))
/**
 * 按 flex 排列圖示和文字：有圖示，或垂直對齊不是頂部（setup.verticalAlign）時。
 * 圖示在左右時橫排、在上下時豎排；不用 row-reverse、column-reverse，否則 flex-start、flex-end 會反過來，
 * 對齊方式不再是實際的左、右、上、下。沒有圖示、垂直對齊為頂部（含舊大屏）時同原來按塊顯示、文字在頂部
 */
const layout = computed(() => {
  const verticalAlign = transStyle.value.verticalAlign || 'top'
  if (!iconUrl.value && verticalAlign === 'top') {
    return undefined
  }
  const isRow = !['top', 'bottom'].includes(transStyle.value.iconPosition)
  const horizontal = FLEX_ALIGN[transStyle.value.textAlign] || 'flex-start'
  const vertical = FLEX_ALIGN[verticalAlign] || 'flex-start'
  return {
    'flex-direction': (isRow ? 'row' : 'column') as 'row' | 'column',
    'justify-content': isRow ? horizontal : vertical,
    'align-items': isRow ? vertical : horizontal,
    gap: iconUrl.value ? '6px' : undefined
  }
})
const iconStyle = computed(() => {
  const size = Number(transStyle.value.iconSize) > 0 ? Number(transStyle.value.iconSize) : 24
  return { width: size + 'px', height: size + 'px', order: iconAfterText.value ? 1 : 0 }
})
const styleColor = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  color: transStyle.value.color || '#fff',
  'font-weight': transStyle.value.fontWeight || '600',
  text: transStyle.value.text || '超連結',
  'font-size': transStyle.value.fontSize + 'px' || '12px',
  'letter-spacing': transStyle.value.letterSpacing + 'em',
  background: transStyle.value.background,
  'text-align': transStyle.value.textAlign,
  display: transStyle.value.hideLayer ? 'none' : layout.value ? 'flex' : 'block',
  ...layout.value,
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px',
  linkAdress: transStyle.value.linkAdress,
  jumpMode: transStyle.value.jumpMode == 'other' ? '_blank' : '_self'
}))
</script>

<template>
  <!-- 圖示和文字都在連結內，點哪個都跳轉 -->
  <a
    class="wh-full overflow-hidden no-underline"
    :href="styleColor.linkAdress"
    :style="styleColor"
    :target="styleColor.jumpMode"
  >
    <img v-if="iconUrl" class="shrink-0 object-contain" :src="iconUrl" :style="iconStyle" alt="" />
    <span>{{ styleColor.text }}</span>
  </a>
</template>
