<script lang="ts" setup>
import echarts from '@/plugins/echarts'
import { Echart } from '@/components/Echart'
import { axisLabelInterval } from '@/views/report/ajreport/dashboard/components/core/charts/axis'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetHeatmap' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, stopRefresh, mapLinkageParams, loadDynamicData } =
  useWidget(props, { setOptionsData })

const options = ref<any>({
  title: {
    text: '',
    left: 'center',
    textStyle: {
      color: '#fff'
    }
  },
  tooltip: {
    position: 'top',
    show: true,
    textStyle: {}
  },
  grid: {
    height: '90%',
    width: '90%',
    top: 10,
    left: 20
  },
  xAxis: {
    name: '',
    type: 'category',
    axisLabel: {
      show: true,
      color: '#0f0'
    },
    data: [],
    splitArea: {
      show: false
    },
    nameTextStyle: {
      color: '',
      fontSize: 14
    }
  },
  yAxis: {
    name: '',
    type: 'category',
    axisLabel: {
      show: true,
      color: '#0f0'
    },
    data: [],
    splitArea: {
      show: false
    },
    nameTextStyle: {
      color: '',
      fontSize: 14
    }
  },
  visualMap: {
    show: true,
    min: 0,
    max: 5000,
    calculable: true,
    orient: 'horizontal',
    left: 'center',
    bottom: 0,
    inRange: {
      color: []
    },
    textStyle: {
      fontSize: 14,
      color: '#fff'
    }
  },
  series: [
    {
      name: '',
      type: 'heatmap',
      data: [],
      label: {
        show: false,
        fontSize: 16
      },
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }
  ]
})

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  setOptionsTitle()
  setOptionsX()
  setOptionsY()
  setOptionsSeries()
  setOptionsMargin()
  setOptionsVisualMap()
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

/** X軸設定 */
function setOptionsX() {
  const optionsSetup = props.value!.setup
  const xAxis = {
    type: 'category',
    // 座標軸是否顯示
    show: optionsSetup.isShowX,
    max: optionsSetup.maxX !== '' ? optionsSetup.maxX : null,
    min: optionsSetup.minX !== '' ? optionsSetup.minX : null,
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
    max: optionsSetup.maxY !== '' ? optionsSetup.maxY : null,
    min: optionsSetup.minY !== '' ? optionsSetup.minY : null,
    type: 'category',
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

/** 數值設定 */
function setOptionsSeries() {
  const optionsSetup = props.value!.setup
  const label = {
    show: optionsSetup.isShow,
    position: optionsSetup.fontPosition,
    distance: optionsSetup.fontDistance,
    fontSize: optionsSetup.fontSize,
    color: optionsSetup.fontColor,
    fontWeight: optionsSetup.fontWeight,
    fontStyle: optionsSetup.fontStyle,
    fontFamily: optionsSetup.fontFamily
  }
  options.value.series[0].label = label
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

/** tooltip 設定 */
function setOptionsTooltip() {
  const optionsSetup = props.value!.setup
  const tooltip = {
    trigger: 'item',
    position: 'top',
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
    },
    // 格子的 x、y 是類目序號（見 toHeatmapCell），提示按序號取回類目名。
    // ECharts 把返回的字串當 HTML 顯示，類目名、數值來自資料，按文字編碼後再拼接，只有換行是標籤
    formatter: function (params) {
      if (params.value.length > 1) {
        const text = (value) => echarts.format.encodeHTML(String(value))
        const xName = options.value.xAxis.data[params.data[0]]
        const yName = options.value.yAxis.data[params.data[1]]
        return (
          '座標：' + text(xName) + ',' + text(yName) + '<br/>' + '數值：' + text(params.data[2])
        )
      }
    }
  }
  options.value.tooltip = tooltip
}

/** 圖設定 */
function setOptionsVisualMap() {
  const optionsSetup = props.value!.setup
  const visualMap = {
    show: optionsSetup.isShowLegend,
    type: optionsSetup.visualMapType,
    min: optionsSetup.dataMin,
    max: optionsSetup.dataMax,
    calculable: true,
    inRange: {
      color: optionsSetup.legendColorList.map((x) => x.color)
    },
    left: optionsSetup.lateralPosition,
    top: optionsSetup.longitudinalPosition,
    bottom: optionsSetup.longitudinalPosition,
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
  options.value.visualMap = visualMap
}

/** 資料解析 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先幹掉上一次的定時任務，避免多跑
  mapLinkageParams(e, paramsConfig) // 聯動接收者：按引數對映改寫取數引數（相容 dynamicData undefined）
  const optionsData = props.value!.data // 資料型別 靜態 or 動態
  optionsData.dataType === 'staticData'
    ? staticDataFn(optionsData.staticData)
    : loadDynamicData(optionsData.dynamicData, optionsData.refreshTime, renderingFn)
}

/** 去重 */
function setUnique(arr) {
  let newArr: any[] = []
  arr.forEach((item) => (newArr.includes(item) ? '' : newArr.push(item)))
  return newArr
}

/**
 * 熱力圖的一格：x、y 換成在各自類目列表裡的序號。
 * 類目軸上 ECharts 把字串按類目名查詢，數字卻直接當序號：數值型座標（如小時 9、星期 2）會畫到別的格子或越界不畫。
 * 按傳給軸的同一份去重類目定位，字串、數字座標都落在自己的類目上
 */
function toHeatmapCell(xAxisList: any[], yAxisList: any[], x, y, value) {
  return [xAxisList.indexOf(x), yAxisList.indexOf(y), value]
}

/** 靜態資料的行：陣列，或編輯框裡的 JSON 陣列字串；空串、無法解析、不是陣列時沒有行，不是物件的項跳過 */
function toStaticRows(val): Record<string, any>[] {
  let rows = val
  if (typeof val === 'string') {
    try {
      rows = JSON.parse(val)
    } catch {
      rows = []
    }
  }
  return Array.isArray(rows) ? rows.filter((item) => item && typeof item === 'object') : []
}

/** 渲染靜態資料 */
function staticDataFn(val) {
  const rows = toStaticRows(val)
  const xAxisList = setUnique(rows.map((item) => item.axis))
  const yAxisList = setUnique(rows.map((item) => item.yaxis))
  options.value.xAxis.data = xAxisList
  options.value.yAxis.data = yAxisList
  options.value.series[0].data = rows.map((item) =>
    toHeatmapCell(xAxisList, yAxisList, item.axis, item.yaxis, item.num)
  )
}

/** 動態資料：座標軸、格子不是陣列（如欄位用途不是熱力圖的座標格式）時按沒有資料，不是陣列的格子跳過 */
function renderingFn(val) {
  const xAxis = Array.isArray(val?.xAxis) ? val.xAxis : []
  const yAxis = Array.isArray(val?.yAxis) ? val.yAxis : []
  const series = Array.isArray(val?.series) ? val.series.filter(Array.isArray) : []
  options.value.xAxis.data = xAxis
  options.value.yAxis.data = yAxis
  options.value.series[0].data = series.map((item) =>
    toHeatmapCell(xAxis, yAxis, item[0], item[1], item[2])
  )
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
