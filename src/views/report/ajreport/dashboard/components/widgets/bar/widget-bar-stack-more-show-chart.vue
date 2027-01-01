<script lang="ts" setup>
import { Echart } from '@/components/Echart'
import {
  applyAxisLimit,
  axisLimit,
  axisLabelInterval
} from '@/views/report/ajreport/dashboard/components/core/charts/axis'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetBarStackMoreShowChart' })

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
      name: '',
      type: 'bar',
      barGap: '0%',
      itemStyle: {
        barBorderRadius: null
      }
    }
  ]
})

/** 修改圖表 options 屬性 */
function editorOptions() {
  setOptionsTitle()
  setOptionsX()
  setOptionsY()
  setOptionsTooltip()
  setOptionsMargin()
  setOptionsLegend()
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
  const yAxis = {
    max: axisLimit(optionsSetup.maxY, 'max'),
    min: axisLimit(optionsSetup.minY, 'min'),
    type: 'value',
    scale: optionsSetup.scale,
    // 均分
    splitNumber: optionsSetup.splitNumberY,
    // 座標軸是否顯示
    show: optionsSetup.isShowY,
    position: optionsSetup.positionY,
    offset: optionsSetup.offsetY,
    // 座標軸名稱
    name: optionsSetup.textNameY,
    nameLocation: optionsSetup.nameLocationY,
    nameTextStyle: {
      color: optionsSetup.nameColorY,
      fontSize: optionsSetup.nameFontSizeY,
      fontWeight: optionsSetup.nameFontWeightY,
      fontStyle: optionsSetup.nameFontStyleY,
      fontFamily: optionsSetup.nameFontFamilyY
    },
    // 軸反轉
    inverse: optionsSetup.reversalY,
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
        color: optionsSetup.lineColorY,
        width: optionsSetup.lineWidthY
      }
    },
    axisTick: {
      show: optionsSetup.isShowAxisLineY,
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

/** tooltip 提示語設定，滑鼠放置顯示 */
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

/** 獲取堆疊樣式 */
function getStackStyle() {
  const optionsSetup = props.value!.setup
  let style = ''
  if (optionsSetup.stackStyle === 'upDown') {
    style = 'total'
  }
  return style
}

/** 資料解析 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先幹掉上一次的定時任務，避免多跑
  mapLinkageParams(e, paramsConfig) // 聯動接收者：按引數對映改寫取數引數（相容 dynamicData undefined）
  const optionsSetup = props.value!.setup
  const optionsData = props.value!.data // 資料型別 靜態 or 動態
  optionsData.dataType === 'staticData'
    ? staticDataFn(optionsData.staticData)
    : loadDynamicData(optionsData.dynamicData, optionsData.refreshTime, (res) =>
        renderingFn(optionsSetup, res)
      )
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
  //資料
  const legendName: any[] = []
  const axisList = Array.from(new Set(val.map((item) => item.axis)))
  const names = Array.from(new Set(val.map((item) => item.name)))
  const dataValue: any[] = []
  for (let i = 0; i < names.length; i++) {
    const list: any[] = []
    const name = names[i]
    for (let j = 0; j < axisList.length; j++) {
      const date = axisList[j]
      const find = val.find((item) => item.axis === date && item.name === name)
      if (find) {
        list.push({ data: find.data, plan: find.plan, real: find.real })
      } else {
        list.push({})
      }
    }
    legendName.push(name)
    dataValue.push({ prod: name, list: list })
  }
  let fontDataName = ['計劃', '實際', '佔比']
  if (optionsSetup.fontDataName !== '') {
    fontDataName = optionsSetup.fontDataName.split('|')
  }
  const series = dataValue.map((item, index) => {
    return {
      name: item.name,
      type: 'bar',
      stack: getStackStyle(),
      data: item.list.map((item) => item.data),
      barGap: optionsSetup.barGap + '%',
      barMinHeight: optionsSetup.minHeight,
      barWidth: optionsSetup.maxWidth,
      label: {
        show: optionsSetup.isShow,
        position: optionsSetup.fontPosition,
        distance: optionsSetup.fontDistance,
        fontSize: optionsSetup.fontSize,
        color: optionsSetup.fontColor,
        fontWeight: optionsSetup.fontWeight,
        formatter: (row) => {
          const dataIndex = row.dataIndex
          return `${fontDataName[0]}:${item.list[dataIndex].plan}\n${fontDataName[1]}:${item.list[dataIndex].real}\n${fontDataName[2]}:${item.list[dataIndex].data}%`
        },
        fontStyle: optionsSetup.fontStyle,
        fontFamily: optionsSetup.fontFamily
      },
      //顏色，圓角屬性
      itemStyle: {
        normal: {
          color: arrColor[index],
          barBorderRadius: optionsSetup.radius
        }
      },
      //柱體背景屬性
      showBackground: optionsSetup.isShowBackground,
      backgroundStyle: {
        color: optionsSetup.backgroundStyleColor,
        borderColor: optionsSetup.backgroundStyleBorderColor,
        borderWidth: optionsSetup.backgroundStyleBorderWidth,
        borderType: optionsSetup.backgroundStyleBorderType,
        shadowBlur: optionsSetup.backgroundStyleShadowBlur,
        shadowColor: optionsSetup.backgroundStyleShadowColor,
        opacity: optionsSetup.backgroundStyleOpacity / 100
      }
    }
  })
  options.value.series = series
  // 根據圖表的寬度 x軸的字型大小、長度來估算X軸的label能展示多少個字
  const rowsNum =
    optionsSetup.textRowsNum !== ''
      ? optionsSetup.textRowsNum
      : parseInt((optionsStyle.value.width / axisList.length / optionsSetup.textFontSizeX) as any)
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
  options.value.xAxis.data = axisList
  applyAxisLimit(options.value.xAxis, optionsSetup.minX, optionsSetup.maxX)
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
}

/** 動態資料 */
function renderingFn(optionsSetup, val) {
  if (val.length === 0) {
    return
  }
  //顏色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  const legendName = val.legendName
  let fontDataName = val.displayName
  if (optionsSetup.fontDataName !== '') {
    fontDataName = optionsSetup.fontDataName.split('|')
  }
  const series = val.series.map((item, index) => {
    return {
      name: item.name,
      type: 'bar',
      stack: getStackStyle(),
      data: item.list.map((item) => item.data),
      barGap: optionsSetup.barGap + '%',
      barMinHeight: optionsSetup.minHeight,
      barWidth: optionsSetup.maxWidth,
      label: {
        show: optionsSetup.isShow,
        position: optionsSetup.fontPosition,
        distance: optionsSetup.fontDistance,
        fontSize: optionsSetup.fontSize,
        color: optionsSetup.fontColor,
        fontWeight: optionsSetup.fontWeight,
        formatter: (row) => {
          const dataIndex = row.dataIndex
          return `${fontDataName[0]}:${item.list[dataIndex].display1}\n${fontDataName[1]}:${item.list[dataIndex].display2}\n${fontDataName[2]}:${item.list[dataIndex].data}%`
        },
        fontStyle: optionsSetup.fontStyle,
        fontFamily: optionsSetup.fontFamily
      },
      //顏色，圓角屬性
      itemStyle: {
        normal: {
          color: arrColor[index],
          barBorderRadius: optionsSetup.radius
        }
      },
      //柱體背景屬性
      showBackground: optionsSetup.isShowBackground,
      backgroundStyle: {
        color: optionsSetup.backgroundStyleColor,
        borderColor: optionsSetup.backgroundStyleBorderColor,
        borderWidth: optionsSetup.backgroundStyleBorderWidth,
        borderType: optionsSetup.backgroundStyleBorderType,
        shadowBlur: optionsSetup.backgroundStyleShadowBlur,
        shadowColor: optionsSetup.backgroundStyleShadowColor,
        opacity: optionsSetup.backgroundStyleOpacity / 100
      }
    }
  })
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
  // x軸
  options.value.xAxis.data = val.xAxis
  applyAxisLimit(options.value.xAxis, optionsSetup.minX, optionsSetup.maxX)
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
