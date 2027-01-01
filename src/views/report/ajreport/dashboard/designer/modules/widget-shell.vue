<script lang="ts" setup>
import type {
  DraggablePayload,
  DraggableSnap
} from '@/views/report/ajreport/dashboard/designer/modules/draggable-resizable.vue'

import DraggableResizable from '@/views/report/ajreport/dashboard/designer/modules/draggable-resizable.vue'
import {
  getEntranceBinding,
  getEntranceConfig
} from '@/views/report/ajreport/dashboard/components/core/widgets/entrance'

import widgetComponents from '../../components/widgets/registry'

// 渲染元件按登錄檔本地註冊：<component :is="type"> 用儲存的 type 按原樣、轉駝峰、首字母大寫匹配
defineOptions({ name: 'Widget', components: widgetComponents })

const props = defineProps<{
  /*
  widget-text widget-marquee widget-href widget-time widget-image widget-slider widget-video widget-table widget-iframe
  widget-linechart widget-barlinechart widget-piechart widget-hollow-piechart widget-funnel widget-gauge widget-china-map
  */
  index?: number // 當前元件，在工作區變數widgetInWorkbench中的索引
  type?: string
  bigscreen?: Record<string, any> // 設計器會傳入；宣告後不會落到根元素上成為 DOM 屬性
  value?: Record<string, any>
  step?: number
  snap?: DraggableSnap // 設計器開啟吸附對齊時傳入
  externalMove?: boolean // 由設計器整組拖動（編組成員、含編組的選中），自己不隨滑鼠移動
}>()
// 設計器以 v-model:value 繫結，update:value、input 宣告保留（本元件不發出）
const emit = defineEmits<{
  'update:value': [value: Record<string, any>]
  input: [value: Record<string, any>]
  onActivated: [payload: DraggablePayload]
}>()

const draggable = ref<InstanceType<typeof DraggableResizable>>()

const widgetsWidth = computed(() => props.value!.position.width)
const widgetsHeight = computed(() => props.value!.position.height)
const widgetsLeft = computed(() => props.value!.position.left)
const widgetsTop = computed(() => props.value!.position.top)
const widgetDisabled = computed(() => props.value!.position.disabled || false)

// ========== 入場動畫預覽 ==========

// 設計器不在開啟、拖動、縮放時播放；入場配置（型別、時長、延遲、迴圈）變化時播放一遍，迴圈也只播一遍
const entranceConfig = computed(() => getEntranceConfig(props.value?.setup))
const entrancePlaying = ref(false)
const entranceBinding = computed(() =>
  getEntranceBinding(entranceConfig.value, entrancePlaying.value, true)
)
let entranceTimer: ReturnType<typeof setTimeout> | null = null
watch(
  () => JSON.stringify(entranceConfig.value),
  async (next, prev) => {
    if (next === prev) {
      return
    }
    if (entranceTimer) {
      clearTimeout(entranceTimer)
    }
    entranceTimer = null
    entrancePlaying.value = false
    const config = entranceConfig.value
    if (!config) {
      return
    }
    await nextTick()
    // 先去掉 class 並讀一次佈局，再加回：同型別改時長等也能重新播放
    void draggable.value?.$el?.offsetWidth
    entrancePlaying.value = true
    entranceTimer = setTimeout(
      () => {
        entranceTimer = null
        entrancePlaying.value = false
      },
      config.delay + config.duration + 50
    )
  }
)

/** 啟用 / 取消啟用選中框（設計器點選、框選、對齊、複製時呼叫） */
function setActive(val: boolean) {
  draggable.value!.setActive(val)
}

/** 拖動、縮放、方向鍵微調結束：把新位置交給設計器，並保持啟用 */
function handleBlur({ index, left, top, width, height }: DraggablePayload) {
  emit('onActivated', { index, left, top, width, height })
  setActive(true)
}

/** 選中後可直接用方向鍵微調（複製後定位到新元件時呼叫） */
function focusKeyboard() {
  draggable.value!.focusKeyboard()
}

/** 解除安裝 */
onBeforeUnmount(() => {
  if (entranceTimer) {
    clearTimeout(entranceTimer)
  }
})

/** 設計器經模板引用讀取：value（位置、widgetId）、setActive、focusKeyboard；$el 仍是根節點（DraggableResizable 的根 div） */
defineExpose({ value: toRef(props, 'value'), setActive, focusKeyboard })
</script>

<template>
  <draggable-resizable
    :step="step"
    :width="widgetsWidth"
    :height="widgetsHeight"
    :disabled="widgetDisabled"
    :left="widgetsLeft"
    :top="widgetsTop"
    ref="draggable"
    :index="index"
    :snap="snap"
    :external-move="externalMove"
    @blur="handleBlur"
  >
    <!-- 入場動畫預覽：改入場配置時在元件根元素上播放一遍（見 entranceBinding） -->
    <component :is="type" :widget-index="index" :value="value" v-bind="entranceBinding" />
  </draggable-resizable>
</template>
