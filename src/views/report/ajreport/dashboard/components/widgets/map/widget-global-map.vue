<script lang="ts" setup>
import { Echart } from '@/components/Echart'
import { loadMap, mapName } from '@/views/report/ajreport/dashboard/components/core/maps/map-loader'
import { nameMap } from '@/views/report/ajreport/dashboard/components/core/maps/world-name-map'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetGlobalMap' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, stopRefresh, mapLinkageParams, loadDynamicData } =
  useWidget(props, { setOptionsData })
const mapReady = ref(false) // 地圖註冊完成後才建立圖表
let mapLoadSeq = 0 // 丟棄過期的地圖載入

const options = ref<any>({
  xAxis: {
    axisLine: false
  },
  yAxis: {
    axisLine: false
  },
  title: {
    show: true
  },
  tooltip: {
    trigger: 'item',
    formatter: function (params) {
      console.log(params)
      let value = params.value
      if (isNaN(value)) {
        value = 0
      }
      return params.name + ' : ' + value
    }
  },
  visualMap: {
    min: 0,
    max: 99999,
    text: ['高', '低'],
    color: ['#073684', '#061E3D']
  },
  series: [
    {
      type: 'map',
      map: mapName('world'),
      nameMap: nameMap,
      effect: {
        show: false,
        period: 6,
        trailLength: 0.7,
        color: '#fff',
        symbolSize: 3
      },
      label: {
        normal: {
          position: 'right',
          show: false,
          color: '#53D9FF',
          fontSize: 20
        },
        emphasis: {
          show: true
        }
      },
      itemStyle: {
        normal: {
          //地圖塊顏色
          areaColor: {
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              {
                offset: 0,
                color: '#073684' // 0% 處的顏色
              },
              {
                offset: 1,
                color: '#061E3D' // 100% 處的顏色
              }
            ]
          },
          borderColor: '#215495',
          borderWidth: 1
        },
        // 滑鼠放置顏色加深
        emphasis: {
          areaColor: {
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              {
                offset: 0,
                color: '#073684' // 0% 處的顏色
              },
              {
                offset: 1,
                color: '#2B91B7' // 100% 處的顏色
              }
            ]
          }
        }
      },
      data: []
    }
  ]
})

/** 重新整理圖表配置 */
async function editorOptions() {
  // 先確保地圖已註冊；快速切換地圖時用序號丟棄過期的呼叫
  const seq = ++mapLoadSeq
  try {
    await loadMap('world')
  } catch (e) {
    console.error(e)
    return
  }
  if (seq !== mapLoadSeq) {
    return
  }
  setOptionsTitle()
  setOptionsTooltip()
  setOptionsMap()
  setOptionsData()
  mapReady.value = true
}

/** 標題設定 */
function setOptionsTitle() {
  const optionsSetup = props.value!.setup
  const title: any = {}
  title.text = optionsSetup.titleText
  title.show = optionsSetup.isNoTitle
  title.left = optionsSetup.textAlign
  title.textStyle = {
    color: optionsSetup.textColor,
    fontSize: optionsSetup.textFontSize,
    fontWeight: optionsSetup.textFontWeight,
    fontStyle: optionsSetup.textFontStyle
  }
  title.subtext = optionsSetup.subText
  title.subtextStyle = {
    color: optionsSetup.subTextColor,
    fontWeight: optionsSetup.subTextFontWeight,
    fontSize: optionsSetup.subTextFontSize,
    fontStyle: optionsSetup.subTextFontStyle
  }
  options.value.title = title
}

/** tooltip 設定 */
function setOptionsTooltip() {
  const optionsSetup = props.value!.setup
  const tooltip = {
    trigger: 'item',
    show: optionsSetup.isShowTooltip,
    backgroundColor: optionsSetup.tooltipBackgroundColor,
    borderColor: optionsSetup.tooltipBorderColor,
    borderWidth: optionsSetup.tooltipBorderWidth,
    enterable: true,
    textStyle: {
      color: optionsSetup.tooltipColor,
      fontSize: optionsSetup.tooltipFontSize,
      fontWeight: optionsSetup.tooltipFontWeight,
      fontStyle: optionsSetup.tooltipFontStyle,
      fontFamily: optionsSetup.tooltipFontFamily
    }
  }
  options.value.tooltip = { ...options.value.tooltip, ...tooltip }
}

/** 地圖設定 */
function setOptionsMap() {
  const optionsSetup = props.value!.setup
  const label = {
    normal: {
      //調整數值
      position: 'right',
      // 地圖省市區顯隱
      show: optionsSetup.isShowMap,
      color: optionsSetup.colorMap,
      fontSize: optionsSetup.fontSizeMap
    },
    emphasis: {
      show: false
    }
  }
  const itemStyle = {
    normal: {
      //地圖塊顏色
      areaColor: {
        x: 0,
        y: 0,
        x2: 0,
        y2: 1,
        colorStops: [
          {
            offset: 0,
            color: optionsSetup.font0PreColor // 0% 處的顏色
          },
          {
            offset: 1,
            color: optionsSetup.font100PreColor // 100% 處的顏色
          }
        ]
      },
      borderColor: optionsSetup.borderColor,
      borderWidth: 1
    },
    //滑鼠放置顏色加深
    emphasis: {
      areaColor: {
        x: 0,
        y: 0,
        x2: 0,
        y2: 1,
        colorStops: [
          {
            offset: 0,
            color: '#073684' // 0% 處的顏色
          },
          {
            offset: 1,
            color: optionsSetup.fontHighlightColor // 100% 處的顏色
          }
        ]
      }
    }
  }
  let _nameMap = JSON.parse(JSON.stringify(nameMap))
  if (optionsSetup.customName && optionsSetup.customName.length > 0) {
    for (var key in nameMap) {
      for (let val of optionsSetup.customName) {
        if (val['country'] == nameMap[key]) {
          _nameMap[key] = val.name
        }
      }
    }
    options.value.series[0].nameMap = _nameMap
  } else {
    options.value.series[0].nameMap = nameMap
  }
  options.value.visualMap.color = [optionsSetup.num100PreColor, optionsSetup.num0PreColor]
  options.value.series[0]['label'] = label
  options.value.series[0]['itemStyle'] = itemStyle
}

/** 資料解析；也是聯動目標收到訊息時的處理 */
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
  options.value.series[0].data = val
  const seriesData = options.value.series[0].data.map(({ value }) => value)
  options.value.visualMap.max = Math.max(...seriesData)
}

/** 渲染動態資料 */
function renderingFn(val) {
  options.value.series[0].data = val
  const seriesData = options.value.series[0].data.map(({ value }) => value)
  options.value.visualMap.max = Math.max(...seriesData)
}

watch(
  () => props.value,
  () => editorOptions(),
  { deep: true }
)

/** 初始化 */
onMounted(() => {
  console.log(props.value!.setup)
  editorOptions()
  registerLinkageTarget() // 聯動-目標元件邏輯
})

/** 解除安裝 */
onBeforeUnmount(() => {
  mapLoadSeq++ // 作廢還在進行的地圖載入；定時重新整理由 useWidget 在解除安裝時清理
})
</script>

<template>
  <div :style="styleObj">
    <Echart
      v-if="mapReady"
      ref="myVChart"
      class="overflow-hidden"
      :options="options"
      height="100%"
      theme="default"
      not-merge="auto"
    />
  </div>
</template>
