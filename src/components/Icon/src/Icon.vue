<script lang="ts" setup>
import { Icon as IconifyIcon } from '@iconify/vue'
import { useDesign } from '@/hooks/web/useDesign'
import { isIconAvailable, isOfflineIcon, warnUnavailableIcon } from '@/plugins/svgIcon'
import { isNumber, isString } from '@/utils/is'

defineOptions({ name: 'Icon' })

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('icon')

// 原生執行時 props 宣告；執行時與原 vue-types 宣告一致：
// icon、color、hoverColor 無預設值（未傳為 undefined），size 預設 16，svgClass 預設 ''
const props = defineProps({
  // icon name
  icon: { type: String },
  // icon color
  color: { type: String },
  // icon size：數字按 px，也可傳 '1.5em'、'2rem'、'var(--x)' 等 CSS 尺寸
  size: { type: [Number, String], default: 16 },
  // icon svg class
  svgClass: { type: String, default: '' },
  // icon hover color：僅傳值時生效，不影響未傳值的圖示
  hoverColor: { type: String }
})

// 上游圖示名字首（如 vi-ep:close），解析時去掉一次，等同 ep:close
const ICON_PREFIX = 'vi-'

const isLocal = computed(() => props.icon?.startsWith('svg-icon:'))

// 僅 vi- 開頭且去掉後仍為 集合:圖示 格式時才去字首，其它名稱原樣使用
const iconName = computed(() => {
  const { icon } = props
  if (typeof icon !== 'string' || !icon.startsWith(ICON_PREFIX)) return icon
  const name = icon.slice(ICON_PREFIX.length)
  return name.includes(':') ? name : icon
})

const symbolId = computed(() => {
  // isLocal 為 true 時 icon 必為字串，可選鏈只用於型別收窄，不改變結果
  return unref(isLocal) ? `#icon-${props.icon?.split('svg-icon:')[1]}` : unref(iconName)
})

// 離線圖示模式下未註冊的圖示：渲染同尺寸佔位，不請求 Iconify API
// 未傳或空 icon 不渲染（見範本），也不視為未註冊圖示告警
const isUnavailable = computed(
  () => !!props.icon && isOfflineIcon && !unref(isLocal) && !isIconAvailable(unref(symbolId))
)

watchEffect(() => {
  if (unref(isUnavailable)) warnUnavailableIcon(unref(symbolId))
})

// 子圖示字號：數字（含數字字串）沿用 px；其它單位已由外層 ElIcon 設定，子圖示用 1em 繼承，避免 em 疊乘
const getInnerSize = computed(() => {
  const { size } = props
  const numeric = isNumber(size) || (isString(size) && size.trim() !== '' && !isNaN(Number(size)))
  return numeric ? `${size}px` : '1em'
})

const getSvgClass = computed(() => {
  const { svgClass } = props
  return `iconify ${svgClass}`
})

const getHoverClass = computed(() => {
  return props.hoverColor ? `${prefixCls}--hover` : ''
})

const getHoverStyle = computed(() => {
  return props.hoverColor ? { '--icon-hover-color': props.hoverColor } : undefined
})
</script>

<template>
  <!-- 未傳或空 icon 時不渲染，不再留下同尺寸空白 -->
  <ElIcon
    v-if="icon"
    :class="[prefixCls, getHoverClass]"
    :color="color"
    :size="size"
    :style="getHoverStyle"
  >
    <svg v-if="isLocal" :class="getSvgClass">
      <use :xlink:href="symbolId" />
    </svg>

    <span
      v-else-if="isUnavailable"
      :class="getSvgClass"
      :style="{ display: 'inline-block', width: '1em', height: '1em', fontSize: getInnerSize }"
      aria-hidden="true"
    ></span>

    <!-- 未傳 icon 時與原先一樣原樣傳入 undefined；型別斷言只為滿足 IconifyIcon 的必填宣告，不改變執行時值 -->
    <IconifyIcon
      v-else
      :icon="symbolId as string"
      :class="getSvgClass"
      :style="{ fontSize: getInnerSize, color }"
    />
  </ElIcon>
</template>

<style lang="scss">
$prefix-cls: #{$namespace}-icon;

// IconifyIcon 的 color 為內聯樣式，需要 !important 覆蓋
.#{$prefix-cls}--hover:hover {
  color: var(--icon-hover-color) !important;

  svg {
    color: var(--icon-hover-color) !important;
  }
}
</style>
