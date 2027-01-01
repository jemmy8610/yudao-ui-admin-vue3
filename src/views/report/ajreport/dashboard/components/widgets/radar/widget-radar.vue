<script lang="ts" setup>
import { Echart } from '@/components/Echart'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'
import { looseEqual } from '@/views/report/ajreport/utils'

defineOptions({ name: 'WidgetRadar' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, stopRefresh, mapLinkageParams, loadDynamicData } =
  useWidget(props, { setOptionsData })

const options = ref<any>({
  title: {},
  legend: {},
  radar: {
    indicator: []
  },
  series: []
})

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  setOptionsTitle()
  setOptionsRadar()
  setOptionsLegend()
  setOptionsTooltip()
  setOptionsMargin()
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

/** 雷達設定 */
function setOptionsRadar() {
  const optionsSetup = props.value!.setup
  const axisLine = {
    show: optionsSetup.axisLineShow,
    lineStyle: {
      color: optionsSetup.axisLineColor,
      opacity: optionsSetup.axisLineOpacity / 100
    }
  }
  const axisName = {
    show: optionsSetup.axisNameShow,
    color: optionsSetup.axisNameColor,
    fontSize: optionsSetup.axisNameFontSize,
    fontStyle: optionsSetup.axisNamFontStyle,
    fontWeight: optionsSetup.axisNamFontWeight
  }
  const splitLine = {
    show: optionsSetup.splitLineShow,
    lineStyle: {
      color: optionsSetup.splitLineColor,
      opacity: optionsSetup.splitLineOpacity / 100
    }
  }
  options.value.radar.axisLine = axisLine
  // echarts5.X以上，name屬性被替換為axisName
  options.value.radar.name = axisName
  options.value.radar.splitLine = splitLine
  options.value.radar.shape = optionsSetup.radarShape
  options.value.radar.splitNumber = optionsSetup.splitNumber
}

/** 圖例配置 */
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

/** 圖例名稱設定 */
function setOptionsLegendName(name) {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  const legendName = optionsSetup.legendName
  // 圖例沒有手動寫則顯示原值，寫了則顯示新值
  if (null == legendName || legendName == '') {
    for (let i = 0; i < name.length; i++) {
      series[0].data[i].name = name[i]
    }
    options.value.legend['data'] = name
  } else {
    // 名稱個數多於資料項時多出的名稱忽略（同其他圖表）：否則給不存在的資料項改名報錯，圖例也停在舊名稱、與資料項對不上
    const arr = legendName.split('|').slice(0, series[0].data.length)
    for (let i = 0; i < arr.length; i++) {
      series[0].data[i].name = arr[i]
    }
    options.value.legend['data'] = arr
  }
}

/** tooltip 提示語設定，滑鼠放置顯示 */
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

/** 雷達大小設定 */
function setOptionsMargin() {
  options.value.radar.radius = '70%'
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
  const optionsSetup = props.value!.setup
  //顏色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  options.value.color = arrColor
  // 雷達設定相關
  const indicator = optionsSetup.dynamicAddRadar
  options.value.radar.indicator = indicator
  // 雷達圖key值
  const radarKeys: any[] = []
  for (const i in indicator) {
    radarKeys[i] = indicator[i].key
  }
  const name: any[] = []
  const data: any[] = []
  const legendName: any[] = []
  for (const i in val) {
    name[i] = val[i].name
  }
  for (const i in name) {
    const values = new Array(radarKeys.length).fill(0)
    for (const j in radarKeys) {
      for (const k in val) {
        if (looseEqual(val[k].name, name[i])) {
          values[j] = val[k][radarKeys[j]]
        }
      }
    }
    data.push({
      name: name[i],
      value: values,
      label: {
        show: optionsSetup.isShow,
        position: optionsSetup.fontPosition,
        distance: optionsSetup.fontDistance,
        fontSize: optionsSetup.fontSize,
        color: optionsSetup.fontColor == '' ? null : optionsSetup.fontColor,
        fontWeight: optionsSetup.fontWeight,
        fontStyle: optionsSetup.fontStyle,
        fontFamily: optionsSetup.fontFamily
      },
      lineStyle: {
        normal: {
          width: optionsSetup.lineWidth,
          type: optionsSetup.lineType,
          color: arrColor[i]
        }
      }
    })
    legendName.push(name[i])
  }
  options.value.series[0] = {
    type: 'radar',
    data: data,
    symbolSize: optionsSetup.symbolSize,
    areaStyle: {
      normal: {
        opacity: optionsSetup.opacity / 100
      }
    }
  }
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
}

/**
 * 動態資料的頂點名：fieldNames（原欄位名 → 顯示名，見 fieldMapping.ts 的 renameChartData）裡有該頂點 key 的，
 * 頂點名換成顯示名，其餘頂點與配置相同；沒有欄位對映時原樣返回配置。返回新的陣列，不改配置
 */
function withFieldNames(indicator, fieldNames?: Record<string, string>) {
  if (!fieldNames || !Array.isArray(indicator)) {
    return indicator
  }
  return indicator.map((item) =>
    item && Object.prototype.hasOwnProperty.call(fieldNames, item.key)
      ? { ...item, name: fieldNames[item.key] }
      : item
  )
}

/** 渲染動態資料 */
function renderingFn(val) {
  const optionsSetup = props.value!.setup
  //顏色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  options.value.color = arrColor
  // 雷達設定相關：取數仍按配置的頂點 key（原欄位名），有欄位對映時只把頂點名換成顯示名
  const indicator = optionsSetup.dynamicAddRadar
  options.value.radar.indicator = withFieldNames(indicator, val.fieldNames)
  // 雷達圖key值
  const radarKeys: any[] = []
  for (const i in indicator) {
    radarKeys[i] = indicator[i].key
  }
  const name: any[] = []
  const data: any[] = []
  const legendName: any[] = []
  for (const i in val.value) {
    name.push(val.value[i][val.name])
  }
  for (const i in name) {
    const values = new Array(radarKeys.length).fill(0)
    for (const j in radarKeys) {
      for (const k in val.value) {
        if (looseEqual(val.value[k][val.name], name[i])) {
          values[j] = val.value[k][radarKeys[j]]
        }
      }
    }
    data.push({
      name: name[i],
      value: values,
      label: {
        show: optionsSetup.isShow,
        position: optionsSetup.fontPosition,
        distance: optionsSetup.fontDistance,
        fontSize: optionsSetup.fontSize,
        color: optionsSetup.fontColor == '' ? null : optionsSetup.fontColor,
        fontWeight: optionsSetup.fontWeight,
        fontStyle: optionsSetup.fontStyle,
        fontFamily: optionsSetup.fontFamily
      },
      lineStyle: {
        normal: {
          type: optionsSetup.lineType,
          color: arrColor[i]
        }
      }
    })
    legendName.push(name[i])
  }
  const series0 = {
    type: 'radar',
    data: data,
    symbolSize: optionsSetup.symbolSize,
    areaStyle: {
      normal: {
        opacity: optionsSetup.opacity / 100
      }
    }
  }
  options.value.series[0] = series0
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
}

watch(
  () => props.value,
  () => editorOptions(),
  { deep: true }
)

/** 初始化 */
onMounted(() => {
  editorOptions()
  registerLinkageTarget() // 聯動-目標元件邏輯
})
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
