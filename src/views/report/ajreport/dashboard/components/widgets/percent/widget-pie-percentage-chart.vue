<script lang="ts" setup>
import { Echart } from '@/components/Echart'
import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetPiePercentageChart' }) //百分比圖參考：https://www.makeapie.com/editor.html?c=xFkzKG-bpl

const props = defineProps(widgetProps)
const {
  optionsSetup,
  styleObj,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })

let per = 60

const options = ref<any>({
  title: {
    text: '{nums|' + per + '}{percent|%}',
    x: 'center',
    y: 'center',
    textStyle: {
      rich: {
        nums: {
          fontSize: 60,
          color: '#29EEF3'
        },
        percent: {
          fontSize: 30,
          color: '#29EEF3'
        }
      }
    }
  },
  legend: {
    type: 'plain',
    orient: 'vertical',
    right: 0,
    top: '10%',
    align: 'auto',
    data: [
      {
        name: '1',
        icon: 'circle'
      },
      {
        name: '2',
        icon: 'circle'
      },
      {
        name: '3',
        icon: 'circle'
      },
      {
        name: '4',
        icon: 'circle'
      }
    ],
    textStyle: {
      color: 'white',
      fontSize: 16,
      padding: [10, 1, 10, 0]
    },
    selectedMode: false
  },
  series: [
    {
      type: 'pie',
      radius: ['80%', '65%'],
      silent: true,
      clockwise: true,
      startAngle: 90,
      z: 0,
      label: {
        normal: {
          position: 'center'
        }
      },
      data: [
        {
          value: per,
          name: '',
          itemStyle: {
            normal: {
              color: {
                // 完成的圓環的顏色
                colorStops: [
                  {
                    offset: 0,
                    color: '#4FADFD' // 0% 處的顏色
                  },
                  {
                    offset: 1,
                    color: '#28E8FA' // 100% 處的顏色
                  }
                ]
              }
            }
          }
        },
        {
          value: 100 - per,
          name: '',
          label: {
            normal: {
              show: false
            }
          },
          //剩餘圓環顏色
          itemStyle: {
            normal: {
              color: '#173164'
            }
          }
        }
      ]
    },
    {
      name: 'percent',
      type: 'gauge',
      radius: '80%',
      center: ['50%', '50%'],
      startAngle: 0,
      endAngle: 360,
      hoverAnimation: true,
      splitNumber: 12,
      axisTick: {
        show: false
      },
      splitLine: {
        length: 15,
        distance: -10,
        lineStyle: {
          width: 2,
          color: '#061740'
        }
      },
      axisLabel: {
        show: false
      },
      pointer: {
        show: false
      },
      axisLine: {
        lineStyle: {
          opacity: 0
        }
      },
      detail: {
        show: false
      },
      data: [
        {
          value: 0,
          name: ''
        }
      ]
    }
  ]
})

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  setOptionsTitle()
  setOptionsColor()
  setOptionsData()
  setOptionLine()
  setOptionRadius()
  setOptionSurplusColor()
}

/** 設定標題 */
function setOptionsTitle() {
  const optionsSetup = props.value!.setup
  const title = options.value.title
  title.x = 'center'
  title.y = 'center'
  const rich = {
    nums: {
      color: optionsSetup.textNumColor,
      fontSize: optionsSetup.textNumFontSize,
      fontWeight: optionsSetup.textNumFontWeight,
      fontStyle: optionsSetup.textNumFontStyle,
      fontFamily: optionsSetup.textNumFontFamily
    },
    percent: {
      color: optionsSetup.textPerColor,
      fontSize: optionsSetup.textPerFontSize,
      fontWeight: optionsSetup.textPerFontWeight,
      fontStyle: optionsSetup.textPerFontStyle,
      fontFamily: optionsSetup.textPerFontFamily
    }
  }
  title.textStyle['rich'] = rich
  options.value.title = title
}

/** 圓環0-100%顏色 */
function setOptionsColor() {
  const optionsSetup = props.value!.setup
  const itemStyle = options.value.series[0]['data'][0]['itemStyle']
  const normal = {
    color: {
      // 完成的圓環的顏色
      colorStops: [
        {
          offset: 0,
          color: optionsSetup.color0Start // 0% 處的顏色
        },
        {
          offset: 1,
          color: optionsSetup.color100End // 100% 處的顏色
        }
      ]
    }
  }
  itemStyle['normal'] = normal
}

/** 設定剩餘部分的顏色 */
function setOptionSurplusColor() {
  const itemStyle = options.value.series[0]['data'][1]['itemStyle']
  const normal = {
    color: optionsSetup.value.colorsurplus
  }
  itemStyle['normal'] = normal
}

/** 設定刻度線 */
function setOptionLine() {
  const optionsSetup = props.value!.setup
  const series = options.value.series[1]
  const splitLine = {
    length: optionsSetup.lineLength,
    distance: optionsSetup.lineDistance,
    lineStyle: {
      width: optionsSetup.lineWidth,
      color: optionsSetup.lineColor
    }
  }
  series.splitNumber = optionsSetup.lineNumber
  series.splitLine = splitLine
}

/** 設定內外半徑 */
function setOptionRadius() {
  const optionsSetup = props.value!.setup
  options.value.series[0].radius = [optionsSetup.innerNumber + '%', optionsSetup.outerNumber + '%']
  options.value.series[1].radius = optionsSetup.outerNumber + '%'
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
  const title = options.value.title
  const num = val[0]['num']
  title.text = '{nums|' + num + '}{percent|%}'
  options.value.series[0]['data'][0]['value'] = num
  options.value.series[0]['data'][1]['value'] = 100 - num
}

/** 動態資料返回後的渲染回撥 */
function renderingFn(res) {
  // 資料集無行（或欄位對映尚未完成）時不處理，避免 res[0] 為 undefined 拋 TypeError
  if (!res || res.length === 0) {
    return
  }
  options.value.title.text = '{nums|' + res[0].value + '}{percent|%}'
  options.value.series[0]['data'][0]['value'] = res[0].value
  options.value.series[0]['data'][1]['value'] = 100 - res[0].value
}

watch(
  () => props.value,
  () => editorOptions(),
  { deep: true }
)

editorOptions()

/** 初始化 */
onMounted(() => {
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
