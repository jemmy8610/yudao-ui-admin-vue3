<script lang="ts" setup>
import { Echart } from '@/components/Echart'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetWordCloud' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, stopRefresh, mapLinkageParams, loadDynamicData } =
  useWidget(props, { setOptionsData })

const wordCloudReady = ref(false) // echarts-wordcloud 動態載入（註冊 wordCloud 系列）完成後才建立圖表
const options = ref<any>({
  tooltip: {
    show: true
  },
  series: [
    {
      type: 'wordCloud',
      size: ['9%', '99%'],
      sizeRange: [6, 30],
      textRotation: [0, 45, 90, -45],
      rotationRange: [-45, 90],
      shape: 'circle',
      textPadding: 0,
      autoSize: {
        enable: true,
        minSize: 6
      },
      textStyle: {
        fontFamily: 'sans-serif',
        color: function () {
          return (
            'rgb(' +
            [
              Math.round(Math.random() * 160),
              Math.round(Math.random() * 160),
              Math.round(Math.random() * 160)
            ].join(',') +
            ')'
          )
        }
      },
      data: []
    }
  ]
})

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  setOptionsTitle()
  setOptionsWordCloud()
  setOptionsTooltip()
  setOptionsData()
}

/** 標題修改 */
function setOptionsTitle() {
  const optionsSetup = props.value!.setup
  const title = {
    text: optionsSetup.text,
    show: optionsSetup.isShowTitle,
    left: optionsSetup.titleLeft,
    top: optionsSetup.titleTop + '%',
    itemGap: optionsSetup.titleItemGap,
    textStyle: {
      color: optionsSetup.textColor,
      fontSize: optionsSetup.textFontSize,
      fontWeight: optionsSetup.textFontWeight,
      fontStyle: optionsSetup.textFontStyle,
      fontFamily: optionsSetup.textFontFamily
    },
    subtext: optionsSetup.subtext,
    subtextStyle: {
      color: optionsSetup.subtextColor,
      fontWeight: optionsSetup.subtextFontWeight,
      fontSize: optionsSetup.subtextFontSize,
      fontStyle: optionsSetup.subtextFontStyle,
      fontFamily: optionsSetup.subtextFontFamily
    }
  }
  options.value.title = title
}

/** 詞雲設定 */
function setOptionsWordCloud() {
  const optionsSetup = props.value!.setup
  const series = {
    type: 'wordCloud',
    size: ['9%', '99%'],
    sizeRange: [optionsSetup.minRangeSize, optionsSetup.maxRangeSize],
    textRotation: [0, 45, 90, -45],
    rotationRange: [optionsSetup.minRotationRange, optionsSetup.maxRotationRange],
    shape: 'circle',
    textPadding: 0,
    autoSize: {
      enable: true,
      minSize: 6
    },
    textStyle: {
      fontWeight: optionsSetup.textFontWeight,
      color: function () {
        return (
          'rgb(' +
          [
            Math.round(Math.random() * 160),
            Math.round(Math.random() * 160),
            Math.round(Math.random() * 160)
          ].join(',') +
          ')'
        )
      }
    }
  }
  // 拼好的詞雲系列不賦給 options，字號範圍、旋轉範圍、字重配置因此不生效
  return series
}

/** tooltip 設定 */
function setOptionsTooltip() {
  const optionsSetup = props.value!.setup
  const tooltip = {
    trigger: 'item',
    show: optionsSetup.isShowTooltip,
    textStyle: {
      color: optionsSetup.tooltipColor,
      fontSize: optionsSetup.tooltipFontSize,
      fontWeight: optionsSetup.tooltipFontWeight,
      fontStyle: optionsSetup.tooltipFontStyle,
      fontFamily: optionsSetup.tooltipFontFamily
    }
  }
  options.value.tooltip = tooltip
}

/** 資料解析 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先幹掉上一次的定時任務，避免多跑
  mapLinkageParams(e, paramsConfig) // 聯動接收者：按引數對映改寫取數引數（相容 dynamicData undefined）
  const optionsData = props.value!.data // 資料型別 靜態 or 動態
  optionsData.dataType == 'staticData'
    ? staticDataFn(optionsData.staticData)
    : loadDynamicData(optionsData.dynamicData, optionsData.refreshTime, renderingFn)
}

/** 渲染靜態資料 */
function staticDataFn(val) {
  const staticData = typeof val == 'string' ? JSON.parse(val) : val
  for (const key in options.value.series) {
    options.value.series[key].data = staticData
  }
}

/** 渲染動態資料 */
function renderingFn(val) {
  for (const key in options.value.series) {
    options.value.series[key].data = val
  }
}

watch(
  () => props.value,
  () => editorOptions(),
  { deep: true }
)

import('echarts-wordcloud').then(() => {
  wordCloudReady.value = true
})

/** 初始化 */
onMounted(() => {
  editorOptions()
  registerLinkageTarget() // 聯動-目標元件邏輯
})
</script>

<template>
  <div :style="styleObj" ref="word-cloud" class="flex can-class">
    <Echart
      v-if="wordCloudReady"
      ref="myVChart"
      class="overflow-hidden"
      :options="options"
      height="100%"
      theme="default"
      not-merge="auto"
    />
  </div>
</template>
