<script lang="ts" setup>
import { cloneDeep } from '@/utils'
import { Echart } from '@/components/Echart'
import {
  applyAxisLimit,
  axisLimit,
  axisLabelInterval
} from '@/views/report/ajreport/dashboard/components/core/charts/axis'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetBarlinechart' })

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

const SERIES_TEMPLATES: Record<string, any> = {
  bar: { name: '', type: 'bar', yAxisIndex: 0, data: [], itemStyle: { barBorderRadius: null } },
  line: { name: '', type: 'line', yAxisIndex: 1, data: [], itemStyle: {} }
} // 動態資料按型別生成系列時的模板，同 options 裡兩個初始系列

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
    },
    {
      type: 'value',
      name: '',
      min: 0,
      max: 25,
      interval: 5,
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
      yAxisIndex: 0,
      data: [],
      itemStyle: {
        barBorderRadius: null
      }
    },
    {
      name: '',
      type: 'line',
      yAxisIndex: 1,
      data: [],
      itemStyle: {}
    }
  ]
})

const VERTICAL_POSITION = { bottom: 'left', top: 'right', left: 'bottom', right: 'top' } // 豎展示時座標軸的位置對映

/**
 * 豎展示（setup.verticalShow，同柱狀圖）的配置：類目軸放到左側，柱、線的兩個數值軸分別放到下方、上方，系列按 xAxisIndex 對應；
 * 「X軸設定」仍作用於類目軸，「左Y軸設定」「右Y軸設定」仍分別作用於柱、線的數值軸
 */
function toVerticalOptions(value) {
  const categoryAxis = value.xAxis
  return {
    ...value,
    xAxis: value.yAxis.map((axis, index) => ({
      ...axis,
      position: VERTICAL_POSITION[axis.position] || (index === 0 ? 'bottom' : 'top')
    })),
    yAxis: { ...categoryAxis, position: VERTICAL_POSITION[categoryAxis.position] || 'left' },
    series: value.series.map(({ yAxisIndex, ...item }) => ({ ...item, xAxisIndex: yAxisIndex }))
  }
}

/**
 * 豎展示時傳給圖表的配置，引用與橫向時的 options 同步：宿主 Echart（not-merge=auto）換了物件才整體替換。
 * options 換成新物件（改配置、橫豎切換）時新建，橫豎切換後不殘留另一方向的座標軸；
 * 同一個 options 內部修改（如動態資料定時重新整理只換 series）時原地更新，圖表合併配置，保留使用者切換的圖例選中狀態
 */
const verticalOptions = shallowRef<Record<string, any>>()
let verticalSource: unknown
watch(
  () => (props.value!.setup.verticalShow ? toVerticalOptions(options.value) : undefined),
  (next) => {
    const source = toRaw(options.value)
    if (!next) {
      verticalOptions.value = undefined
      verticalSource = undefined
      return
    }
    if (!verticalOptions.value || source !== verticalSource) {
      verticalSource = source
      verticalOptions.value = reactive(next)
      return
    }
    const target = verticalOptions.value
    Object.keys(toRaw(target)).forEach((key) => {
      if (!(key in next)) {
        delete target[key]
      }
    })
    Object.assign(target, next)
  },
  { immediate: true }
)
/** 傳給圖表的配置：沒開啟豎展示時（含舊大屏）原樣傳 options */
const chartOptions = computed(() => verticalOptions.value || options.value)

/** 修改圖表 options 屬性 */
function editorOptions() {
  setOptionsTitle()
  setOptionsX()
  setOptionsY()
  setOptionsLine()
  setOptionsBar()
  setOptionsTooltip()
  setOptionsData()
  setOptionsMargin()
  setOptionsLegend()
  setOptionsColor()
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
      max: axisLimit(optionsSetup.maxYLeft, 'max'),
      min: axisLimit(optionsSetup.minYLeft, 'min'),
      type: 'value',
      scale: optionsSetup.scaleYLeft,
      // 均分
      splitNumber: optionsSetup.splitNumberYLeft,
      // 座標軸是否顯示
      show: optionsSetup.isShowYLeft,
      position: optionsSetup.positionYLeft,
      offset: optionsSetup.offsetYLeft,
      // 座標軸名稱
      name: optionsSetup.textNameYLeft,
      nameLocation: optionsSetup.nameLocationYLeft,
      // 別名
      nameTextStyle: {
        color: optionsSetup.nameColorYLeft,
        fontSize: optionsSetup.nameFontSizeYLeft,
        fontWeight: optionsSetup.nameFontWeightYLeft,
        fontStyle: optionsSetup.nameFontStyleYLeft,
        fontFamily: optionsSetup.nameFontFamilyYLeft
      },
      axisLabel: {
        show: optionsSetup.isShowAxisLabelYLeft,
        // 文字角度
        rotate: optionsSetup.textAngleYLeft,
        textStyle: {
          // 座標文字顏色
          color: optionsSetup.textColorYLeft,
          fontSize: optionsSetup.textFontSizeYLeft,
          fontWeight: optionsSetup.textFontWeightYLeft,
          fontStyle: optionsSetup.textFontStyleYLeft,
          fontFamily: optionsSetup.textFontFamilyYLeft
        }
      },
      axisLine: {
        show: optionsSetup.isShowAxisLineYLeft,
        lineStyle: {
          width: optionsSetup.lineWidthYLeft,
          color: optionsSetup.lineColorYLeft
        }
      },
      axisTick: {
        // 刻度
        show: optionsSetup.isShowAxisLineYLeft,
        lineStyle: {
          width: optionsSetup.lineWidthYLeft,
          color: optionsSetup.lineColorYLeft
        }
      },
      splitLine: {
        show: optionsSetup.isShowSplitLineYLeft,
        lineStyle: {
          color: optionsSetup.splitLineColorYLeft,
          width: optionsSetup.splitLineFontWidthYLeft
        }
      }
    },
    {
      max: axisLimit(optionsSetup.maxYRight, 'max'),
      type: 'value',
      scale: optionsSetup.scaleYRight,
      // 均分
      splitNumber: optionsSetup.splitNumberYRight,
      // 座標軸是否顯示
      show: optionsSetup.isShowYRight,
      position: optionsSetup.positionYRight,
      offset: optionsSetup.offsetYRight,
      // 座標軸名稱
      name: optionsSetup.textNameYRight,
      nameLocation: optionsSetup.nameLocationYRight,
      // 別名
      nameTextStyle: {
        color: optionsSetup.nameColorYRight,
        fontSize: optionsSetup.nameFontSizeYRight,
        fontWeight: optionsSetup.nameFontWeightYRight,
        fontStyle: optionsSetup.nameFontStyleYRight,
        fontFamily: optionsSetup.nameFontFamilyYRight
      },
      axisLabel: {
        show: optionsSetup.isShowAxisLabelYRight,
        // 文字角度
        rotate: optionsSetup.textAngleYRight,
        textStyle: {
          // 座標文字顏色
          color: optionsSetup.textColorYRight,
          fontSize: optionsSetup.textFontSizeYRight,
          fontWeight: optionsSetup.textFontWeightYRight,
          fontStyle: optionsSetup.textFontStyleYRight,
          fontFamily: optionsSetup.textFontFamilyYRight
        }
      },
      axisLine: {
        show: optionsSetup.isShowAxisLineYRight,
        lineStyle: {
          width: optionsSetup.lineWidthYRight,
          color: optionsSetup.lineColorYRight
        }
      },
      axisTick: {
        // 刻度
        show: optionsSetup.isShowAxisLineYRight,
        lineStyle: {
          width: optionsSetup.lineWidthYRight,
          color: optionsSetup.lineColorYRight
        }
      },
      splitLine: {
        show: optionsSetup.isShowSplitLineYRight,
        lineStyle: {
          color: optionsSetup.splitLineColorYRight,
          width: optionsSetup.splitLineFontWidthYRight
        }
      }
    }
  ]
  options.value.yAxis = yAxis
}

/** 折線設定 數值設定 */
function setOptionsLine() {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  for (const key in series) {
    if (series[key].type === 'line') {
      series[key].symbol = optionsSetup.symbol
      series[key].showSymbol = optionsSetup.markPoint
      series[key].symbolSize = optionsSetup.pointSize
      series[key].smooth = optionsSetup.smoothCurve
      if (optionsSetup.area) {
        series[key].areaStyle = {
          opacity: optionsSetup.areaThickness / 100
        }
      } else {
        series[key].areaStyle = {
          opacity: 0
        }
      }
      series[key].lineStyle = {
        width: optionsSetup.lineWidth
      }
      series[key].itemStyle.borderRadius = optionsSetup.radius
      series[key].label = {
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
  options.value.series = series
}

/** 柱體設定 數值設定 */
function setOptionsBar() {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  for (const key in series) {
    if (series[key].type === 'bar') {
      series[key].label = {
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
      series[key].showBackground = optionsSetup.isShowBackground
      series[key].backgroundStyle = {
        color: optionsSetup.backgroundStyleColor,
        borderColor: optionsSetup.backgroundStyleBorderColor,
        borderWidth: optionsSetup.backgroundStyleBorderWidth,
        borderType: optionsSetup.backgroundStyleBorderType,
        shadowBlur: optionsSetup.backgroundStyleShadowBlur,
        shadowColor: optionsSetup.backgroundStyleShadowColor,
        opacity: optionsSetup.backgroundStyleOpacity / 100
      }
      series[key].barWidth = optionsSetup.maxWidth
      series[key].barMinHeight = optionsSetup.minHeight
      series[key].itemStyle.barBorderRadius = optionsSetup.radius
    }
  }
  options.value.series = series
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
  // 靜態資料固定一柱一線：先恢復成兩個模板系列，切換前動態資料生成的多個系列不殘留
  options.value.series = [cloneDeep(SERIES_TEMPLATES.bar), cloneDeep(SERIES_TEMPLATES.line)]
  setOptionsLine()
  setOptionsBar()
  const series = options.value.series
  let axis: any[] = []
  let bar: any[] = []
  let line: any[] = []
  for (const i in val) {
    axis[i] = val[i].axis
    bar[i] = val[i].bar
    line[i] = val[i].line
  }
  // x軸
  options.value.xAxis.data = axis
  applyAxisLimit(options.value.xAxis, props.value!.setup.minX, props.value!.setup.maxX)
  // series
  for (const i in series) {
    if (series[i].type === 'bar') {
      series[i].data = bar
    } else {
      series[i].data = line
    }
  }
  const legendName: any[] = []
  legendName.push('bar')
  legendName.push('line')
  const optionsSetup = props.value!.setup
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
  options.value.xAxis.data = val.xAxis
  applyAxisLimit(options.value.xAxis, props.value!.setup.minX, props.value!.setup.maxX)
  // series：按取數結果逐個系列生成，同型別有多個欄位（如兩柱一線）時各成一個系列，順序、名稱與圖例一致；
  // 樣式取同型別的模板（柱在左軸、線在右軸），再按配置設定柱體、折線樣式。不是柱、線的系列忽略
  const series: any[] = []
  const legendName: any[] = []
  for (const j in val.series) {
    const template = SERIES_TEMPLATES[val.series[j].type]
    if (template) {
      series.push({ ...cloneDeep(template), name: val.series[j].name, data: val.series[j].data })
      legendName.push(val.series[j].name)
    }
  }
  options.value.series = series
  setOptionsLine()
  setOptionsBar()
  const optionsSetup = props.value!.setup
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
      :options="chartOptions"
      height="100%"
      theme="default"
      not-merge="auto"
    />
  </div>
</template>
