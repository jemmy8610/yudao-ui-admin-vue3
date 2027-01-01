<script lang="ts" setup>
import { Echart } from '@/components/Echart'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetFunnel' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, stopRefresh, mapLinkageParams, loadDynamicData } =
  useWidget(props, { setOptionsData })

const options = ref<any>({
  color: [],
  title: {
    text: '',
    textStyle: {
      color: '#fff'
    }
  },
  tooltip: {
    trigger: 'item',
    formatter: '{a} <br/>{b} : {c}'
  },
  legend: {
    x: 'center',
    y: '92%',
    textStyle: {
      color: '#fff'
    }
  },
  series: [
    {
      name: '',
      type: 'funnel',
      left: 'center',
      width: '80%',
      sort: 'descending',
      label: {
        normal: {
          show: true,
          position: 'inside',
          formatter: '{c}',
          textStyle: {
            color: '#fff',
            fontSize: 14
          }
        },
        emphasis: {
          position: 'inside',
          formatter: '{b}: {c}'
        }
      },
      itemStyle: {
        normal: {
          opacity: 0.8,
          borderColor: 'rgba(12, 13, 43, .9)',
          borderWidth: 1,
          shadowBlur: 4,
          shadowOffsetX: 0,
          shadowOffsetY: 0,
          shadowColor: 'rgba(0, 0, 0, .6)'
        }
      },
      data: []
    }
  ]
})

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  setEnding()
  setOptionsRange()
  setOptionsText()
  setOptionsTitle()
  setOptionsTooltip()
  setOptionsLegend()
  setOptionsColor()
  setOptionsData()
}

/** 翻轉 */
function setEnding() {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  if (optionsSetup.ending) {
    series[0].sort = 'ascending'
  } else {
    series[0].sort = 'descending'
  }
}

/** 配置面板裡的量程值：數字、數字字串有效；空或非數字為 undefined，回到 ECharts 自動量程（原行為） */
function toFunnelLimit(v: unknown) {
  if (v === null || v === undefined || String(v).trim() === '') {
    return undefined
  }
  const limit = Number(v)
  return Number.isFinite(limit) ? limit : undefined
}

/** 量程：配置後各層寬度按固定的最小、最大值換算，不隨當前資料最大值變化 */
function setOptionsRange() {
  const optionsSetup = props.value!.setup
  const series = options.value.series[0]
  series.min = toFunnelLimit(optionsSetup.funnelMin)
  series.max = toFunnelLimit(optionsSetup.funnelMax)
}

/** 數值設定 */
function setOptionsText() {
  const optionsSetup = props.value!.setup
  options.value.series[0].label['normal'] = {
    show: optionsSetup.isShow,
    position: optionsSetup.fontPosition,
    distance: optionsSetup.fontDistance,
    formatter: !!optionsSetup.percentSign ? '{c}%' : '{c}',
    textStyle: {
      color: optionsSetup.fontColor,
      fontSize: optionsSetup.fontSize,
      fontWeight: optionsSetup.fontWeight,
      fontStyle: optionsSetup.fontStyle,
      fontFamily: optionsSetup.fontFamily
    }
  }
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

/** 提示語設定 tooltip */
function setOptionsTooltip() {
  const optionsSetup = props.value!.setup
  const tooltip = {
    trigger: 'item',
    show: optionsSetup.isShowTooltip,
    backgroundColor: optionsSetup.tooltipBackgroundColor,
    borderColor: optionsSetup.tooltipBorderColor,
    borderWidth: optionsSetup.tooltipBorderWidth,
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

/** 圖例操作 legend */
function setOptionsLegend() {
  const optionsSetup = props.value!.setup
  const legend = {
    show: optionsSetup.isShowLegend,
    left: optionsSetup.lateralPosition,
    // 老資料沒儲存縱向位置時按配置項預設值「頂部」：設計器面板對缺的欄位同樣顯示頂部（ECharts 6 不寫時預設放底部）
    top: optionsSetup.longitudinalPosition || 'top',
    orient: optionsSetup.layoutFront,
    textStyle: {
      color: optionsSetup.legendColor,
      fontSize: optionsSetup.legendFontSize,
      fontWeight: optionsSetup.legendFontWeight,
      fontStyle: optionsSetup.legendFontStyle,
      fontFamily: optionsSetup.legendFontFamily
    },
    itemHeight: optionsSetup.legendHeight,
    itemWidth: optionsSetup.legendWidth
  }
  options.value.legend = legend
}

/** 圖例顏色修改 */
function setOptionsColor() {
  const optionsSetup = props.value!.setup
  const customColor = optionsSetup.customColor
  if (!customColor) {
    return
  }
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  options.value.color = arrColor
  options.value = Object.assign({}, options.value)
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
    if (options.value.series[key].type == 'funnel') {
      options.value.series[key].data = staticData
    }
  }
}

/** 渲染動態資料 */
function renderingFn(val) {
  for (const key in options.value.series) {
    if (options.value.series[key].type == 'funnel') {
      options.value.series[key].data = val
    }
  }
}

watch(
  () => props.value,
  () => editorOptions(),
  { deep: true }
)

editorOptions()
registerLinkageTarget() // 聯動-目標元件邏輯
</script>

<template>
  <div :style="styleObj">
    <Echart
      ref="myVChart"
      class="overflow-hidden"
      :options="options"
      height="100%"
      theme="default"
      not-merge="auto"
    />
  </div>
</template>
