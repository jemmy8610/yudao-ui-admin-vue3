<script lang="ts" setup>
import { Echart } from '@/components/Echart'
import {
  applyAxisLimit,
  axisLimit,
  axisLabelInterval
} from '@/views/report/ajreport/dashboard/components/core/charts/axis'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetBarLineSingleChart' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const {
  optionsStyle,
  styleObj,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })

const options = ref<any>({
  color: [],
  grid: {},
  title: {
    text: '',
    textStyle: {
      color: '#fff'
    }
  },
  tooltip: {
    trigger: 'item',
    formatter: '{a} <br/>{b} : {c}%'
  },
  legend: {
    textStyle: {
      color: '#fff'
    }
  },
  xAxis: [
    {
      type: 'category',
      data: [],
      axisLabel: {
        show: false,
        textStyle: {
          color: '#fff'
        }
      }
    }
  ],
  yAxis: [
    {
      type: 'value',
      name: '',
      min: 0,
      max: 250,
      interval: 50,
      axisLabel: {
        show: true,
        textStyle: {
          color: '#fff'
        }
      }
    }
  ],
  series: [
    {
      name: '',
      type: 'bar',
      data: [],
      itemStyle: {
        barBorderRadius: null
      }
    },
    {
      name: '',
      type: 'line',
      data: [],
      itemStyle: {}
    }
  ]
})

/** 修改圖表 options 屬性 */
function editorOptions() {
  setOptionsTitle()
  setOptionsX()
  setOptionsY()
  setOptionsTooltip()
  setOptionsData()
  setOptionsMargin()
  setOptionsLegend()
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
    show: optionsSetup.isShowX,
    position: optionsSetup.positionX,
    offset: optionsSetup.offsetX,
    // 座標軸名稱
    name: optionsSetup.nameX,
    nameLocation: optionsSetup.nameLocationX,
    nameTextStyle: {
      color: optionsSetup.nameColorX,
      fontSize: optionsSetup.nameFontSizeX,
      fontWeight: optionsSetup.nameFontWeightX,
      fontStyle: optionsSetup.nameFontStyleX,
      fontFamily: optionsSetup.nameFontFamilyX
    },
    // 軸反轉
    inverse: optionsSetup.reversalX,
    axisLabel: {
      show: optionsSetup.isShowAxisLabelX,
      interval: axisLabelInterval(optionsSetup.textIntervalX),
      // 文字角度
      rotate: optionsSetup.textAngleX,
      textStyle: {
        // 座標文字顏色
        color: optionsSetup.textColorX,
        fontSize: optionsSetup.textFontSizeX,
        fontWeight: optionsSetup.textFontWeightX,
        fontStyle: optionsSetup.textFontStyleX,
        fontFamily: optionsSetup.textFontFamilyX
      }
    },
    // X軸線
    axisLine: {
      show: optionsSetup.isShowAxisLineX,
      lineStyle: {
        color: optionsSetup.lineColorX,
        width: optionsSetup.lineWidthX
      }
    },
    // X軸刻度線
    axisTick: {
      show: optionsSetup.isShowAxisLineX,
      lineStyle: {
        color: optionsSetup.lineColorX,
        width: optionsSetup.lineWidthX
      }
    },
    // X軸分割線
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
  const yAxis = [
    {
      max: axisLimit(optionsSetup.maxY, 'max'),
      min: axisLimit(optionsSetup.minY, 'min'),
      type: 'value',
      scale: optionsSetup.scaleY,
      // 均分
      splitNumber: optionsSetup.splitNumberY,
      // 座標軸是否顯示
      show: optionsSetup.isShowY,
      position: optionsSetup.positionY,
      offset: optionsSetup.offsetY,
      // 座標軸名稱
      name: optionsSetup.textNameY,
      nameLocation: optionsSetup.nameLocationY,
      // 別名
      nameTextStyle: {
        color: optionsSetup.nameColorY,
        fontSize: optionsSetup.nameFontSizeY,
        fontWeight: optionsSetup.nameFontWeightY,
        fontStyle: optionsSetup.nameFontStyleY,
        fontFamily: optionsSetup.nameFontFamilyY
      },
      axisLabel: {
        show: optionsSetup.isShowAxisLabelY,
        // 文字角度
        rotate: optionsSetup.textAngleY,
        textStyle: {
          // 座標文字顏色
          color: optionsSetup.textColorY,
          fontSize: optionsSetup.textFontSizeY,
          fontWeight: optionsSetup.textFontWeightY,
          fontStyle: optionsSetup.textFontStyleY,
          fontFamily: optionsSetup.textFontFamilyY
        }
      },
      axisLine: {
        show: optionsSetup.isShowAxisLineY,
        lineStyle: {
          width: optionsSetup.lineWidthY,
          color: optionsSetup.lineColorY
        }
      },
      axisTick: {
        // 刻度
        show: optionsSetup.isShowAxisLineY,
        lineStyle: {
          width: optionsSetup.lineWidthY,
          color: optionsSetup.lineColorY
        }
      },
      splitLine: {
        show: optionsSetup.isShowSplitLineY,
        lineStyle: {
          color: optionsSetup.splitLineColorY,
          width: optionsSetup.splitLineFontWidthY
        }
      }
    }
  ]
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

/** 設定圖例 */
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
    // 名稱個數多於系列數時多出的名稱忽略
    const arr = legendName.split('|').slice(0, series.length)
    for (let i = 0; i < arr.length; i++) {
      series[i].name = arr[i]
    }
    options.value.legend['data'] = arr
  }
}

/** 資料處理 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先幹掉上一次的定時任務，避免多跑
  mapLinkageParams(e, paramsConfig) // 聯動接收者：按引數對映改寫取數引數（相容 dynamicData undefined）
  const optionsData = props.value!.data // 資料型別 靜態 or 動態
  optionsData.dataType === 'staticData'
    ? staticDataFn(optionsData.staticData)
    : loadDynamicData(optionsData.dynamicData, optionsData.refreshTime, renderingFn)
}

/** 渲染靜態資料 */
function staticDataFn(val) {
  const series = options.value.series
  const optionsSetup = props.value!.setup
  //顏色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  let axis: any[] = []
  let bar: any[] = []
  let line: any[] = []
  for (const i in val) {
    axis[i] = val[i].axis
    bar[i] = val[i].bar
    line[i] = val[i].line
  }
  const legendName: any[] = []
  legendName.push('bar')
  legendName.push('line')
  // x軸
  options.value.xAxis.data = axis
  applyAxisLimit(options.value.xAxis, optionsSetup.minX, optionsSetup.maxX)
  // series
  for (const i in series) {
    if (series[i].type === 'bar') {
      series[i].name = legendName[i]
      series[i].type = 'bar'
      series[i].barGap = optionsSetup.barGap + '%'
      series[i].data = bar
      series[i].barWidth = optionsSetup.maxWidth
      series[i].barMinHeight = optionsSetup.minHeight
      series[i].label = {
        show: optionsSetup.isShowBar,
        position: optionsSetup.fontPositionBar,
        distance: optionsSetup.fontDistanceBar,
        fontSize: optionsSetup.fontSizeBar,
        color: optionsSetup.fontColorBar,
        fontWeight: optionsSetup.fontWeightBar,
        formatter: !!optionsSetup.percentSignBar ? '{c}%' : '{c}',
        fontStyle: optionsSetup.fontStyleBar,
        fontFamily: optionsSetup.fontFamilyBar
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
      series[i].itemStyle = {
        normal: {
          color: arrColor[i],
          barBorderRadius: optionsSetup.radius
        }
      }
    } else if (series[i].type === 'line') {
      series[i].name = legendName[i]
      series[i].type = 'line'
      series[i].data = line
      series[i].showSymbol = optionsSetup.markPoint
      series[i].symbolSize = optionsSetup.pointSize
      series[i].smooth = optionsSetup.smoothCurve
      if (optionsSetup.area) {
        series[i].areaStyle = {
          opacity: optionsSetup.areaThickness / 100
        }
      } else {
        series[i].areaStyle = {
          opacity: 0
        }
      }
      series[i].lineStyle = {
        color: arrColor[i],
        width: optionsSetup.lineWidth
      }
      series[i].label = {
        show: optionsSetup.isShowLine,
        position: optionsSetup.fontPositionLine,
        distance: optionsSetup.fontDistanceLine,
        fontSize: optionsSetup.fontSizeLine,
        color: optionsSetup.fontColorLine,
        fontWeight: optionsSetup.fontWeightLine,
        formatter: !!optionsSetup.percentSignLine ? '{c}%' : '{c}',
        fontStyle: optionsSetup.fontStyleLine,
        fontFamily: optionsSetup.fontFamilyLine
      }
    }
  }
  // 根據圖表的寬度 x軸的字型大小、長度來估算X軸的label能展示多少個字
  const rowsNum =
    optionsSetup.textRowsNum !== ''
      ? optionsSetup.textRowsNum
      : parseInt((optionsStyle.value.width / axis.length / optionsSetup.textFontSizeX) as any)
  const axisLabel = {
    show: optionsSetup.isShowAxisLabelX,
    interval: axisLabelInterval(optionsSetup.textIntervalX),
    // 文字角度
    rotate: optionsSetup.textAngleX,
    textStyle: {
      // 座標文字顏色
      color: optionsSetup.textColorX,
      fontSize: optionsSetup.textFontSizeX,
      fontWeight: optionsSetup.textFontWeightX,
      fontStyle: optionsSetup.textFontStyleX,
      fontFamily: optionsSetup.textFontFamilyX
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
  if (optionsSetup.textRowsBreakAuto) {
    options.value.xAxis.axisLabel = axisLabel
  }
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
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
  options.value.xAxis.data = val.xAxis
  applyAxisLimit(options.value.xAxis, optionsSetup.minX, optionsSetup.maxX)
  const series: any[] = []
  const legendName: any[] = []
  for (const i in val.series) {
    legendName.push(val.series[i].name)
    const obj: any = {}
    if (val.series[i].type === 'bar') {
      obj.name = val.series[i].name
      obj.type = 'bar'
      obj.barGap = optionsSetup.barGap + '%'
      obj.barWidth = optionsSetup.maxWidth
      obj.barMinHeight = optionsSetup.minHeight
      obj.label = {
        show: optionsSetup.isShowBar,
        position: optionsSetup.fontPositionBar,
        distance: optionsSetup.fontDistanceBar,
        fontSize: optionsSetup.fontSizeBar,
        color: optionsSetup.fontColorBar,
        fontWeight: optionsSetup.fontWeightBar,
        formatter: !!optionsSetup.percentSignBar ? '{c}%' : '{c}',
        fontStyle: optionsSetup.fontStyleBar,
        fontFamily: optionsSetup.fontFamilyBar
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
      obj.itemStyle = {
        normal: {
          color: arrColor[i],
          barBorderRadius: optionsSetup.radius
        }
      }
      obj.data = val.series[i].data
      series.push(obj)
    } else if (val.series[i].type === 'line') {
      obj.name = val.series[i].name
      obj.type = 'line'
      obj.symbol = optionsSetup.symbol
      obj.showSymbol = optionsSetup.markPoint
      obj.symbolSize = optionsSetup.pointSize
      obj.smooth = optionsSetup.smoothCurve
      if (optionsSetup.area) {
        obj.areaStyle = {
          opacity: optionsSetup.areaThickness / 100
        }
      } else {
        obj.areaStyle = {
          opacity: 0
        }
      }
      obj.lineStyle = {
        color: arrColor[i],
        width: optionsSetup.lineWidth
      }
      obj.label = {
        show: optionsSetup.isShowLine,
        position: optionsSetup.fontPositionLine,
        distance: optionsSetup.fontDistanceLine,
        fontSize: optionsSetup.fontSizeLine,
        color: optionsSetup.fontColorLine,
        fontWeight: optionsSetup.fontWeightLine,
        formatter: !!optionsSetup.percentSignLine ? '{c}%' : '{c}',
        fontStyle: optionsSetup.fontStyleLine,
        fontFamily: optionsSetup.fontFamilyLine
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
      : parseInt((optionsStyle.value.width / xAxisDataLength / optionsSetup.textFontSizeX) as any)
  const axisLabel = {
    show: optionsSetup.isShowAxisLabelX,
    interval: axisLabelInterval(optionsSetup.textIntervalX),
    // 文字角度
    rotate: optionsSetup.textAngleX,
    textStyle: {
      // 座標文字顏色
      color: optionsSetup.textColorX,
      fontSize: optionsSetup.textFontSizeX,
      fontWeight: optionsSetup.textFontWeightX,
      fontStyle: optionsSetup.textFontStyleX,
      fontFamily: optionsSetup.textFontFamilyX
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
