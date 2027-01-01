<script lang="ts" setup>
import { useId } from 'vue'
import { isNumber } from '@/utils/is'
import { useDesign } from '@/hooks/web/useDesign'
import Dialog from './Dialog.vue'
import { useResize } from './useResize'

/**
 * 可拖拽邊緣調整寬高的對話方塊
 *
 * 基於本地 Dialog，標題、全屏、底部按鈕、loading 等屬性與插槽原樣透傳；內容區固定開啟滾動，
 * 拖拽調整的是 Dialog 的 width 與 maxHeight。不替換、不修改原 Dialog
 */
defineOptions({ name: 'ResizeDialog', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  // 初始寬度 40%、內容區初始高度 400px：保留本元件原有相容預設值（不隨 Dialog 回落 50%）
  width: { type: [String, Number], default: '40%' },
  maxHeight: { type: [String, Number], default: '400px' },
  // 初始寬高：設定時優先於 width / maxHeight（單位 px）
  initWidth: { type: Number },
  initHeight: { type: Number },
  // 拖拽時的最小寬度、最小內容高度（px）
  minResizeWidth: { type: Number, default: 300 },
  minResizeHeight: { type: Number, default: 100 }
})

const emit = defineEmits(['update:modelValue'])

const { getPrefixCls, variables } = useDesign()
const prefixCls = getPrefixCls('resize-dialog')

// 每個例項獨立的標記類名：Dialog 內容透過 Teleport 渲染到 body，按該類名定位自己的 .el-dialog
const ownerClass = `${prefixCls}--${useId()}`

const toSize = (value: string | number) => (isNumber(value) ? `${value}px` : value)

const currentWidth = ref<string | number>(props.initWidth ?? props.width)
const currentHeight = ref<string>(toSize(props.initHeight ?? props.maxHeight))

watch(
  () => [props.initWidth, props.width],
  () => {
    currentWidth.value = props.initWidth ?? props.width
  }
)
watch(
  () => [props.initHeight, props.maxHeight],
  () => {
    currentHeight.value = toSize(props.initHeight ?? props.maxHeight)
  }
)

const { attach, detach } = useResize({
  minWidth: () => props.minResizeWidth,
  minHeight: () => props.minResizeHeight,
  onWidthChange: (width) => {
    currentWidth.value = `${width}px`
  },
  onHeightChange: (height) => {
    currentHeight.value = `${height}px`
  }
})

// 定位本例項的 .el-dialog：標記類名通常落在 .el-dialog 上，相容落在其外層或內層的結構
const getDialogEl = () => {
  const owner = document.querySelector<HTMLElement>(`.${ownerClass}`)
  if (!owner) return null
  const dialogCls = `${variables.elNamespace}-dialog`
  if (owner.classList.contains(dialogCls)) return owner
  return (
    owner.querySelector<HTMLElement>(`.${dialogCls}`) ?? owner.closest<HTMLElement>(`.${dialogCls}`)
  )
}

let isUnmounted = false

// 繫結拖拽監聽；重複開啟時 attach 內部會先清理上一次的監聽
const handleOpened = () => {
  if (isUnmounted || !props.modelValue) return
  const dialogEl = getDialogEl()
  if (dialogEl) attach(dialogEl)
}

const handleUpdate = (value: boolean) => {
  emit('update:modelValue', value)
}

// 開啟時儘早繫結（開啟動畫結束的 opened 事件會再次確認）；關閉、解除安裝時立即清理監聽
watch(
  () => props.modelValue,
  async (visible) => {
    if (!visible) {
      detach()
      return
    }
    await nextTick()
    handleOpened()
  },
  { immediate: true }
)
onBeforeUnmount(() => {
  isUnmounted = true
  detach()
})
</script>

<template>
  <Dialog
    v-bind="$attrs"
    :class="ownerClass"
    :model-value="modelValue"
    :width="currentWidth"
    :max-height="currentHeight"
    scroll
    @update:model-value="handleUpdate"
    @opened="handleOpened"
    @closed="detach"
  >
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps || {}"></slot>
    </template>
  </Dialog>
</template>
