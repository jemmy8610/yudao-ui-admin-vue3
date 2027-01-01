<script lang="ts" setup>
import { Echart } from '@/components/Echart'
import { axisLabelInterval } from '@/views/report/ajreport/dashboard/components/core/charts/axis'
import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetScatter' })

const props = defineProps(widgetProps)
const {
  optionsStyle,
  styleObj,
  registerChartLinkage,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })
const myVChart = ref<InstanceType<typeof Echart>>() // 宿主 Echart；聯動源經它的 chart 繫結點選

const show = ref(true)
const options = ref<any>({
  grid: {},
  legend: {
    textStyle: {
      color: '#fff'
    }
  },
  xAxis: {
    type: 'category',
    data: [],
    axisLabel: {
      show: true,
      textStyle: {
        color: '#fff'
      }
    }
  },
  yAxis: {
    type: 'value',
    data: [],
    axisLabel: {
      show: true,
      textStyle: {
        color: '#fff'
      }
    }
  },
  series: [
    {
      data: [],
      symbolSize: 10,
      type: 'scatter'
    }
  ]
})

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  setOptionsTitle()
  setOptionsX()
  setOptionsY()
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

/** X軸設定 */
function setOptionsX() {
  const optionsSetup = props.value!.setup
  const xAxis = {
    type: 'category',
    // 座標軸是否顯示
    show: optionsSetup.hideX,
    // 座標軸名稱
    name: optionsSetup.nameX,
    nameTextStyle: {
      color: optionsSetup.nameColorX,
      fontSize: optionsSetup.nameFontSizeX
    },
    // 軸反轉
    inverse: optionsSetup.reversalX,
    axisLabel: {
      show: true,
      interval: axisLabelInterval(optionsSetup.textInterval),
      // 文字角度
      rotate: optionsSetup.textAngleX,
      textStyle: {
        // 座標文字顏色
        color: optionsSetup.colorX,
        fontSize: optionsSetup.fontSizeX
      }
    },
    axisLine: {
      show: true,
      lineStyle: {
        color: optionsSetup.lineColorX,
        width: optionsSetup.lineWidthX
      }
    },
    splitLine: {
      show: optionsSetup.isShowSplitLineX,
      lineStyle: {
        color: optionsSetup.splitLineColorX,
        width: optionsSetup.splitLineWidthX
      }
    }
  }
  options.value.xAxis = xAxis
}

/** Y軸設定 */
function setOptionsY() {
  const optionsSetup = props.value!.setup
  const yAxis = {
    max: optionsSetup.maxY !== '' ? optionsSetup.maxY : null,
    min: optionsSetup.minY !== '' ? optionsSetup.minY : null,
    type: 'value',
    scale: optionsSetup.scale,
    // 均分
    splitNumber: optionsSetup.splitNumberY,
    // 座標軸是否顯示
    show: optionsSetup.isShowY,
    // 座標軸名稱
    name: optionsSetup.textNameY,
    nameTextStyle: {
      color: optionsSetup.nameColorY,
      fontSize: optionsSetup.nameFontSizeY
    },
    // 軸反轉
    inverse: optionsSetup.reversalY,
    axisLabel: {
      show: true,
      // 文字角度
      rotate: optionsSetup.textAngleY,
      textStyle: {
        // 座標文字顏色
        color: optionsSetup.colorY,
        fontSize: optionsSetup.fontSizeY
      }
    },
    axisLine: {
      show: true,
      lineStyle: {
        color: optionsSetup.lineColorY,
        width: optionsSetup.lineWidthY
      }
    },
    splitLine: {
      show: optionsSetup.isShowSplitLineY,
      lineStyle: {
        color: optionsSetup.splitLineColorY,
        width: optionsSetup.splitLineWidthY
      }
    }
  }
  options.value.yAxis = yAxis
}

/** tooltip 設定 */
function setOptionsTooltip() {
  const optionsSetup = props.value!.setup
  const tooltip = {
    show: optionsSetup.isShowTooltip,
    trigger: optionsSetup.tooltipTrigger,
    axisPointer: {
      type: optionsSetup.tooltipAxisPointerType
    },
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

/** 邊距設定 */
function setOptionsMargin() {
  const optionsSetup = props.value!.setup
  const grid = {
    left: optionsSetup.marginLeft,
    right: optionsSetup.marginRight,
    bottom: optionsSetup.marginBottom,
    top: optionsSetup.marginTop,
    containLabel: true
  }
  options.value.grid = grid
}

/** 圖例 */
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
  if (null == legendName || legendName === '') {
    for (let i = 0; i < name.length; i++) {
      series[i].name = name[i]
    }
    options.value.legend['data'] = name
  } else {
    const arr = legendName.split('|')
    for (let i = 0; i < arr.length; i++) {
      series[i].name = arr[i]
    }
    options.value.legend['data'] = arr
  }
}

/** 資料解析 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先幹掉上一次的定時任務，避免多跑
  mapLinkageParams(e, paramsConfig) // 聯動接收者：按引數對映改寫取數引數（相容 dynamicData undefined）
  const optionsData = props.value!.data // 資料型別 靜態 or 動態
  // 聯動接收者邏輯結束
  optionsData.dataType === 'staticData'
    ? staticDataFn(optionsData.staticData)
    : dynamicDataFn(optionsData.refreshTime)
}

/** 靜態資料 */
function staticDataFn(val) {
  const optionsSetup = props.value!.setup
  //顏色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  const series = options.value.series
  let axis: any[] = []
  let data: any[] = []
  for (const i in val) {
    axis[i] = val[i].axis
    data[i] = val[i].data
  }
  const legendName: any[] = []
  legendName.push('scatter')
  for (const i in series) {
    if (series[i].type === 'scatter') {
      series[i].type = 'scatter'
      series[i].symbol = optionsSetup.symbol
      series[i].symbolSize = optionsSetup.pointSize
      series[i].label = {
        show: optionsSetup.isShow,
        position: optionsSetup.fontPosition,
        distance: optionsSetup.fontDistance,
        fontSize: optionsSetup.fontSize,
        color: optionsSetup.dataColor === '' ? 'inherit' : optionsSetup.dataColor,
        fontWeight: optionsSetup.fontWeight,
        formatter: !!optionsSetup.percentSign ? '{c}%' : '{c}',
        fontStyle: optionsSetup.fontStyle,
        fontFamily: optionsSetup.fontFamily
      }
      // 獲取顏色樣式
      if (optionsSetup.colorStyle === 'same') {
        series[i].itemStyle = {
          normal: {
            color: arrColor[i]
          }
        }
      } else {
        series[i].itemStyle = {
          normal: {
            color: (params) => arrColor[params.dataIndex]
          }
        }
      }
      //柱體背景屬性
      series[i].showBackground = optionsSetup.isShowBackground
      series[i].backgroundStyle = {
        color: optionsSetup.backgroundStyleColor,
        borderColor: optionsSetup.backgroundStyleBorderColor,
        borderWidth: optionsSetup.backgroundStyleBorderWidth,
        borderType: optionsSetup.backgroundStyleBorderType,
        shadowBlur: optionsSetup.backgroundStyleShadowBlur,
        shadowColor: optionsSetup.backgroundStyleShadowColor,
        opacity: optionsSetup.backgroundStyleOpacity / 100
      }
      series[i].data = data
    }
  }
  // 根據圖表的寬度 x軸的字型大小、長度來估算X軸的label能展示多少個字
  const rowsNum =
    optionsSetup.textRowsNum !== ''
      ? optionsSetup.textRowsNum
      : parseInt((optionsStyle.value.width / axis.length / optionsSetup.fontSizeX) as any)
  const axisLabel = {
    show: true,
    interval: axisLabelInterval(optionsSetup.textInterval),
    // 文字角度
    rotate: optionsSetup.textAngleX,
    textStyle: {
      // 座標文字顏色
      color: optionsSetup.colorX,
      fontSize: optionsSetup.fontSizeX
    },
    // 自動換行
    formatter: function (value, _index) {
      const strs = value.split('')
      let str = ''
      for (let i = 0, s; (s = strs[i++]);) {
        str += s
        if (!(i % rowsNum)) {
          str += '\n'
        }
      }
      return str
    }
  }
  // x軸
  options.value.xAxis.data = axis
  if (optionsSetup.textRowsBreakAuto) {
    options.value.xAxis.axisLabel = axisLabel
  }
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
}

/** 動態資料 */
function dynamicDataFn(refreshTime) {
  const optionsSetup = props.value!.setup
  const optionsData = props.value!.data
  const val = optionsData.dynamicData
  loadDynamicData(val, refreshTime, (res) => renderingFn(optionsSetup, res))
}

/** 渲染動態資料 */
function renderingFn(optionsSetup, val) {
  //顏色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  const series: any[] = []
  const legendName: any[] = []
  for (const i in val.series) {
    legendName.push(val.series[i].name)
    const obj: any = {}
    if (val.series[i].type === 'scatter') {
      obj.type = 'scatter'
      obj.symbol = optionsSetup.symbol
      obj.symbolSize = optionsSetup.pointSize
      obj.label = {
        show: optionsSetup.isShow,
        position: optionsSetup.fontPosition,
        distance: optionsSetup.fontDistance,
        fontSize: optionsSetup.fontSize,
        color: optionsSetup.dataColor === '' ? 'inherit' : optionsSetup.dataColor,
        fontWeight: optionsSetup.fontWeight,
        formatter: !!optionsSetup.percentSign ? '{c}%' : '{c}',
        fontStyle: optionsSetup.fontStyle,
        fontFamily: optionsSetup.fontFamily
      }
      // 獲取顏色樣式
      if (optionsSetup.colorStyle === 'same') {
        obj.itemStyle = {
          normal: {
            color: arrColor[i]
          }
        }
      } else {
        obj.itemStyle = {
          normal: {
            color: (params) => arrColor[params.dataIndex]
          }
        }
      }
      //柱體背景屬性
      obj.showBackground = optionsSetup.isShowBackground
      obj.backgroundStyle = {
        color: optionsSetup.backgroundStyleColor,
        borderColor: optionsSetup.backgroundStyleBorderColor,
        borderWidth: optionsSetup.backgroundStyleBorderWidth,
        borderType: optionsSetup.backgroundStyleBorderType,
        shadowBlur: optionsSetup.backgroundStyleShadowBlur,
        shadowColor: optionsSetup.backgroundStyleShadowColor,
        opacity: optionsSetup.backgroundStyleOpacity / 100
      }
      obj.data = val.series[i].data
      series.push(obj)
    }
  }
  // 根據圖表的寬度 x軸的字型大小、長度來估算X軸的label能展示多少個字
  const xAxisDataLength = val.length !== 0 ? val.xAxis.length : 1
  const rowsNum =
    optionsSetup.textRowsNum !== ''
      ? optionsSetup.textRowsNum
      : parseInt((optionsStyle.value.width / xAxisDataLength / optionsSetup.fontSizeX) as any)
  const axisLabel = {
    show: true,
    interval: axisLabelInterval(optionsSetup.textInterval),
    // 文字角度
    rotate: optionsSetup.textAngleX,
    textStyle: {
      // 座標文字顏色
      color: optionsSetup.colorX,
      fontSize: optionsSetup.fontSizeX
    },
    // 自動換行
    formatter: function (value, _index) {
      const strs = value.split('')
      let str = ''
      for (let i = 0, s; (s = strs[i++]);) {
        str += s
        if (!(i % rowsNum)) {
          str += '\n'
        }
      }
      return str
    }
  }
  // x軸
  options.value.xAxis.data = val.xAxis
  if (optionsSetup.textRowsBreakAuto) {
    options.value.xAxis.axisLabel = axisLabel
  }
  options.value.series = series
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
  registerChartLinkage(myVChart) // 聯動-源元件邏輯（需要 myVChart 的 chart，所以放在 mounted）
})
</script>

<template>
  <div :style="styleObj">
    <Echart
      v-if="show"
      ref="myVChart"
      class="overflow-hidden"
      :options="options"
      height="100%"
      theme="default"
      not-merge="auto"
    />
  </div>
</template>
