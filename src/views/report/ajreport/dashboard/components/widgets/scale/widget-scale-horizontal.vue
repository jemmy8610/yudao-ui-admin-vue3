<script lang="ts" setup>
// 橫刻度尺
import { Echart } from '@/components/Echart'
import echarts from '@/plugins/echarts'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetScaleHorizontal' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, stopRefresh, mapLinkageParams, loadDynamicData } =
  useWidget(props, { setOptionsData })

// 刻度陣列和最大刻度：每個例項各自持有，同頁多個刻度尺不能共用（否則後渲染的會改掉先渲染的格式化函式讀到的 max）；
// options 初始化就要讀，所以放在它前面
let scale: any[] = []
let max
const options = ref<any>({
  yAxis: [
    {
      show: false,
      min: -10,
      max: 10,
      data: []
    },
    {
      show: false,
      min: -10,
      max: 10,
      data: []
    },
    {
      show: false,
      min: -10,
      max: 10,
      data: []
    },
    {
      // 刻度位置
      show: false,
      min: -3,
      max: 10,
      splitLine: {
        lineStyle: {
          color: 'rgba(56, 128, 138,1)'
        }
      }
    }
  ],
  xAxis: [
    {
      type: 'value',
      show: false,
      min: 0,
      max: max,
      data: []
    },
    {
      type: 'value',
      show: false,
      min: 0,
      max: max,
      data: []
    },
    {
      type: 'value',
      show: false,
      min: 0,
      max: max,
      data: []
    },
    {
      show: false,
      data: [],
      min: 0,
      max: max,
      axisLine: {
        show: false
      }
    },
    {
      show: false,
      min: 0,
      max: max
    }
  ],
  series: [
    {
      name: '值',
      type: 'bar',
      yAxisIndex: 0,
      barWidth: 35,
      itemStyle: {
        normal: {
          color: '#0C2F6F',
          barBorderRadius: 50
        }
      },
      z: 2,
      data: [
        {
          label: {
            normal: {
              show: true,
              position: 'bottom',
              backgroundColor: {},
              width: 10,
              height: 50,
              rich: {
                back: {
                  align: 'center',
                  lineHeight: 50,
                  fontSize: 16,
                  fontFamily: 'digifacewide'
                }
              }
            }
          }
        }
      ]
    },
    {
      name: '白框',
      type: 'bar',
      yAxisIndex: 1,
      barGap: '-100%',
      data: [max - 1],
      barWidth: 35,
      itemStyle: {
        normal: {
          color: '#0C2F6F',
          barBorderRadius: 50
        }
      },
      z: 1
    },
    {
      name: '外框',
      type: 'bar',
      yAxisIndex: 2,
      barGap: '-100%',
      data: [max],
      barWidth: 45,
      itemStyle: {
        normal: {
          color: 'rgba(56, 128, 138,1)',
          barBorderRadius: 50
        }
      },
      z: 0
    },
    {
      name: '刻度',
      type: 'bar',
      yAxisIndex: 3,
      xAxisIndex: 3,
      label: {
        normal: {
          show: true,
          position: 'top',
          distance: 10,
          color: 'rgba(56, 128, 138,1)',
          fontSize: 16,
          fontWeight: 'normal',
          formatter: function (params) {
            if (params.dataIndex % 10 === 0) {
              return params.dataIndex
            } else if (params.dataIndex == max) {
              return params.dataIndex
            } else {
              return ''
            }
          }
        }
      },
      barGap: '-40%',
      data: scale,
      barWidth: 2,
      itemStyle: {
        normal: {
          color: 'rgba(56, 128, 138,1)'
        }
      },
      z: 0
    }
  ]
})

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  setOptionsTitle()
  setOptionsMaxScale()
  setOptionsXAxis()
  setOptionsScale()
  setOptionsOutBar()
  setOptionsMargin()
  setOptionsData()
  setOptionsInBar()
}

/** 標題設定 */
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

/** 最大刻度設定 */
function setOptionsMaxScale() {
  const optionsSetup = props.value!.setup
  max = optionsSetup.maxScale
  scale = setScale(max)
}

/** 按最大值生成刻度資料 */
function setScale(max) {
  let scale: any[] = []
  for (let i = 0; i <= max; i++) {
    if (i <= 0 || i >= max) {
      scale.push('-2')
    } else if ((i - 10) % 20 === 0) {
      scale.push('-2')
    } else if ((i - 10) % 4 === 0) {
      scale.push('-1')
    } else {
      scale.push('')
    }
  }
  return scale
}

/** 設定各 x 軸的最大值 */
function setOptionsXAxis() {
  options.value.xAxis[0].max = max
  options.value.xAxis[1].max = max
  options.value.xAxis[2].max = max
  options.value.xAxis[3].max = max
  options.value.xAxis[4].max = max
}

/** 刻度設定 */
function setOptionsScale() {
  const optionsSetup = props.value!.setup
  const series = options.value.series[3]
  // 刻度
  // 顯示
  if (optionsSetup.isShowScale) {
    series.data = scale
  } else {
    series.data = 0
  }
  series.barWidth = optionsSetup.scaleBarWidth
  series.itemStyle = {
    normal: {
      color: optionsSetup.scaleColor
    }
  }
  //刻度值
  series.label = {
    normal: {
      show: true,
      position: 'bottom',
      distance: optionsSetup.scaleDistance,
      fontSize: optionsSetup.scaleFontSize,
      color: optionsSetup.scaleFontColor,
      fontWeight: optionsSetup.scaleFontWeight,
      fontStyle: optionsSetup.scaleFontStyle,
      fontFamily: optionsSetup.scaleFontFamily,
      formatter: function (params) {
        if (params.dataIndex % 10 === 0) {
          return params.dataIndex
        } else if (params.dataIndex == max) {
          return params.dataIndex
        } else {
          return ''
        }
      }
    }
  }
}

/** 外框設定 */
function setOptionsOutBar() {
  const optionsSetup = props.value!.setup
  const series = options.value.series[2]
  series.barWidth = optionsSetup.outBarWidth
  series.itemStyle = {
    normal: {
      color: optionsSetup.outBarColor,
      barBorderRadius: optionsSetup.outBarRadius
    }
  }
  series.data = [max]
}

/** 內框設定 */
function setOptionsInBar() {
  const optionsSetup = props.value!.setup
  const series = options.value.series[1]
  series.barWidth = optionsSetup.inBarWidth
  series.itemStyle = {
    normal: {
      color: optionsSetup.inBarColor,
      barBorderRadius: optionsSetup.inBarRadius
    }
  }
  series.data = [max - 1]
}

/** 漸變色設定 */
function setOptionsColor(inputValue, inputMax) {
  const optionsSetup = props.value!.setup
  let gradient: any[] = []
  if (inputValue > inputMax * 0.7) {
    gradient.push(
      {
        offset: 0,
        color: optionsSetup.bar0Color
      },
      {
        offset: 0.3,
        color: optionsSetup.bar30Color
      },
      {
        offset: 0.7,
        color: optionsSetup.bar70Color
      },
      {
        offset: 1,
        color: optionsSetup.bar100Color
      }
    )
  } else if (inputValue > inputMax * 0.3) {
    gradient.push(
      {
        offset: 0,
        color: optionsSetup.bar0Color
      },
      {
        offset: 0.5,
        color: optionsSetup.bar30Color
      },
      {
        offset: 1,
        color: optionsSetup.bar70Color
      }
    )
  } else {
    gradient.push(
      {
        offset: 0,
        color: optionsSetup.bar0Color
      },
      {
        offset: 1,
        color: optionsSetup.bar30Color
      }
    )
  }
  return gradient
}

/** 顯示值限制在 0～最大值之間 */
function setShowValue(inputValue, inputMax) {
  let showValue = inputValue
  if (inputValue > inputMax) {
    showValue = inputMax
  } else if (inputValue < 0) {
    showValue = 0
  } else {
    showValue = inputValue
  }
  return showValue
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

/** 資料解析 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先幹掉上一次的定時任務，避免多跑
  mapLinkageParams(e, paramsConfig) // 聯動接收者：按引數對映改寫取數引數（相容 dynamicData undefined）
  const optionsData = props.value!.data // 資料型別 靜態 or 動態
  optionsData.dataType == 'staticData'
    ? staticDataFn(optionsData.staticData)
    : loadDynamicData(optionsData.dynamicData, optionsData.refreshTime, renderingFn)
}

/** 靜態資料 */
function staticDataFn(val) {
  const optionsSetup = props.value!.setup
  const num = val[0]['num']
  // 漸變色
  const gradient = setOptionsColor(num, optionsSetup.maxScale)
  // 數值設定
  const series = options.value.series[0]
  const data = {
    value: setShowValue(num, optionsSetup.maxScale),
    label: {
      normal: {
        show: optionsSetup.isShow,
        position: 'right',
        distance: optionsSetup.fontDistance,
        width: 10,
        height: 50,
        formatter: '{back| ' + num + ' }',
        rich: {
          back: {
            align: 'center',
            lineHeight: 50,
            fontSize: optionsSetup.fontSize,
            fontWeight: optionsSetup.fontWeight,
            color: gradient[gradient.length - 1].color
          }
        }
      }
    }
  }
  series.barWidth = optionsSetup.inBarWidth
  series.itemStyle = {
    normal: {
      color: new echarts.graphic.LinearGradient(0, 0, 1, 0, gradient),
      barBorderRadius: optionsSetup.inBarRadius
    }
  }
  series.data[0] = data
}

/** 渲染動態資料 */
function renderingFn(val) {
  const optionsSetup = props.value!.setup
  const num = val[0].value
  // 漸變色
  const gradient = setOptionsColor(num, optionsSetup.maxScale)
  // 數值設定
  const series = options.value.series[0]
  const data = {
    value: setShowValue(num, optionsSetup.maxScale),
    label: {
      normal: {
        show: optionsSetup.isShow,
        position: 'right',
        distance: optionsSetup.fontDistance,
        width: 10,
        height: 50,
        formatter: '{back| ' + num + ' }',
        rich: {
          back: {
            align: 'center',
            lineHeight: 50,
            fontSize: optionsSetup.fontSize,
            fontWeight: optionsSetup.fontWeight,
            color: gradient[gradient.length - 1].color
          }
        }
      }
    }
  }
  series.barWidth = optionsSetup.inBarWidth
  series.itemStyle = {
    normal: {
      color: new echarts.graphic.LinearGradient(0, 0, 1, 0, gradient),
      barBorderRadius: optionsSetup.inBarRadius
    }
  }
  series.data[0] = data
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
