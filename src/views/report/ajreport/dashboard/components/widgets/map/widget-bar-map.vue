<script lang="ts" setup>
import { Echart } from '@/components/Echart'
import echarts from '@/plugins/echarts'
import {
  boundaryRegion,
  loadMap,
  mapName
} from '@/views/report/ajreport/dashboard/components/core/maps/map-loader'

import { conversionProvince } from '@/views/report/ajreport/dashboard/components/core/maps/geo-coord'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

// 座標表：staticDataFn、renderingFn 會把資料裡的經緯度寫進去；直接改 geoCoord 匯出的 conversionProvince
// 這一個物件（同頁的氣泡圖也讀它），不做複製
let geoCoordMap = conversionProvince

defineOptions({ name: 'WidgetBarMap' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const {
  optionsSetup,
  styleObj,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })
const mapReady = ref(false) // 地圖註冊完成後才建立圖表
let mapLoadSeq = 0 // 丟棄過期的地圖載入

const options = ref<any>({
  title: {
    show: true
  },
  //backgroundColor: '#131C38',
  tooltip: {
    trigger: 'item',
    show: true,
    enterable: true,
    textStyle: {
      fontSize: 20,
      color: '#fff'
    },
    backgroundColor: 'rgba(0,2,89,0.8)',
    formatter: function (params, _ticket, _callback) {
      if (params.seriesType == 'scatter') {
        return params.data.name + '' + params.data.value[2]
      } else {
        return params.name
      }
    }
  },
  geo: {
    map: mapName('china'),
    regions: [boundaryRegion()],
    show: true,
    roam: true,
    layoutSize: '80%',
    label: {
      emphasis: {
        show: false,
        color: 'white'
      }
    },
    itemStyle: {
      normal: {
        borderColor: new echarts.graphic.LinearGradient(
          0,
          0,
          0,
          1,
          [
            {
              offset: 0,
              color: '#00F6FF'
            },
            {
              offset: 1,
              color: '#53D9FF'
            }
          ],
          false
        ),
        borderWidth: 1,
        shadowColor: 'rgba(10,76,139,1)',
        shadowOffsetY: 0,
        shadowBlur: 60
      }
    }
  },
  series: [
    // 柱狀體的主幹
    {
      type: 'lines',
      zlevel: 1,
      effect: {
        show: false,
        symbolSize: 5 // 圖示大小
      },
      lineStyle: {
        width: 20, // 尾跡線條寬度
        color: 'rgb(22,255,255, .6)',
        opacity: 1, // 尾跡線條透明度
        curveness: 0 // 尾跡線條曲直度
      },
      silent: true,
      data: []
    },
    // 柱狀體的頂部
    {
      type: 'scatter',
      coordinateSystem: 'geo',
      //geoIndex: 0,
      zlevel: 1,
      rippleEffect: {
        brushType: 'stroke'
      },
      label: {
        show: true,
        formatter: function (params) {
          return '{cnNum|' + params.data[2] + '}'
        },
        rich: {
          cnNum: {
            // 數值字號
            fontSize: 13,
            color: '#D4EEFF'
          }
        },
        position: 'top'
      },
      symbol: 'circle',
      symbolSize: [20, 10],
      itemStyle: {
        color: 'rgb(22,255,255, 1)',
        opacity: 1
      },
      silent: true,
      data: []
    },
    // 柱狀體的底部
    {
      type: 'scatter',
      coordinateSystem: 'geo',
      rippleEffect: {
        brushType: 'stroke'
      },
      //geoIndex: 0,
      zlevel: 1,
      label: {
        // 這兒是處理的
        formatter: '{b}',
        position: 'bottom',
        color: '#fff',
        fontSize: 12,
        distance: 10,
        show: true
      },
      symbol: 'circle',
      symbolSize: [20, 10],
      itemStyle: {
        // color: '#F7AF21',
        color: 'rgb(22,255,255, 1)',
        opacity: 1
      },
      silent: true,
      data: []
    },
    // 底部外框
    {
      type: 'scatter',
      coordinateSystem: 'geo',
      //geoIndex: 0,
      rippleEffect: {
        brushType: 'stroke'
      },
      zlevel: 1,
      label: {
        show: false
      },
      symbol: 'circle',
      symbolSize: [40, 20],
      itemStyle: {
        color: {
          type: 'radial',
          x: 0.5,
          y: 0.5,
          r: 0.5,
          colorStops: [
            {
              offset: 0,
              color: 'rgb(22,255,255, 0)' // 0% 處的顏色
            },
            {
              offset: 0.75,
              color: 'rgb(22,255,255, 0)' // 100% 處的顏色
            },
            {
              offset: 0.751,
              color: 'rgb(22,255,255, 1)' // 100% 處的顏色
            },
            {
              offset: 1,
              color: 'rgb(22,255,255, 1)' // 100% 處的顏色
            }
          ],
          global: false // 預設為 false
        },
        opacity: 1
      },
      silent: true,
      data: []
    }
  ]
})

/** 重新整理圖表配置 */
async function editorOptions() {
  // 先確保地圖已註冊；快速切換地圖時用序號丟棄過期的呼叫
  const seq = ++mapLoadSeq
  try {
    await loadMap(optionsSetup.value.mapName || 'china')
  } catch (e) {
    console.error(e)
    return
  }
  if (seq !== mapLoadSeq) {
    return
  }
  setOptionsTitle()
  setOptionsGeo()
  setOptionsData()
  mapReady.value = true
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

/** 設定地圖 */
function setOptionsGeo() {
  const optionsSetup = props.value!.setup
  const geo = {
    map: mapName(optionsSetup.mapName || 'china'),
    regions: [boundaryRegion()],
    show: true,
    roam: true,
    layoutSize: '80%',
    label: {
      //調整數值
      // 地圖省市區顯隱
      show: optionsSetup.isShowMap,
      color: optionsSetup.fontColor,
      fontSize: optionsSetup.fontSize,
      fontWeight: optionsSetup.fontWeight,
      fontStyle: optionsSetup.fontStyle,
      fontFamily: optionsSetup.fontFamily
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
              color: optionsSetup.fontColor0 // 0% 處的顏色
            },
            {
              offset: 1,
              color: optionsSetup.fontColor100 // 100% 處的顏色
            }
          ]
        },
        borderType: optionsSetup.borderType,
        borderColor: optionsSetup.borderColor,
        borderWidth: optionsSetup.borderWidth,
        shadowColor: optionsSetup.shadowColor,
        shadowBlur: optionsSetup.shadowBlur,
        opacity: optionsSetup.opacity / 100
      }
    },
    //滑鼠放置顏色加深
    emphasis: {
      label: {
        show: optionsSetup.isShowEmphasisLabel,
        color: optionsSetup.emphasisLabelFontColor,
        fontSize: optionsSetup.emphasisLabelFontSize,
        fontWeight: optionsSetup.emphasisLabelFontWeight,
        fontStyle: optionsSetup.emphasisLabelFontStyle,
        fontFamily: optionsSetup.emphasisLabelFontFamily
      },
      itemStyle: {
        areaColor: {
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            {
              offset: 0,
              color: optionsSetup.emphasisLabelFontColor0 // 0% 處的顏色
            },
            {
              offset: 1,
              color: optionsSetup.emphasisLabelFontColor100 // 100% 處的顏色
            }
          ]
        }
      }
    }
  }
  options.value.geo = geo
}

/** 計算柱圖的高度比例 */
function calMaxHeight(val, heightRate) {
  const maxValue = Math.max.apply(
    null,
    val.map((item) => item.value)
  )
  return heightRate / maxValue
}

/** 計算柱體的主幹 */
function calScatterTrunk(val, heightRate) {
  return val.map((item) => ({
    coords: [
      geoCoordMap[item.name],
      [
        geoCoordMap[item.name][0],
        geoCoordMap[item.name][1] + item.value * calMaxHeight(val, heightRate)
      ]
    ]
  }))
}

/** 計算柱體頂部 */
function calScatterTop(val, heightRate) {
  return val.map((item) => [
    geoCoordMap[item.name][0],
    geoCoordMap[item.name][1] + item.value * calMaxHeight(val, heightRate),
    item.value
  ])
}

/** 計算柱體的底部 */
function calScatterBottom(val) {
  return val.map((item) => ({ name: item.name, value: geoCoordMap[item.name] }))
}

/** 柱體主幹 */
function getOptionsBarTrunk(optionsSetup, arrColor, allData, heightRate) {
  const barTrunk = {
    type: 'lines',
    zlevel: 1,
    effect: {
      show: false,
      symbolSize: 5 // 圖示大小
    },
    lineStyle: {
      width: optionsSetup.barWidth, // 尾跡線條寬度
      color: (params) => arrColor[params.dataIndex],
      opacity: 1, // 尾跡線條透明度
      curveness: 0 // 尾跡線條曲直度
    },
    silent: true,
    data: calScatterTrunk(allData, heightRate)
  }
  return barTrunk
}

/** 柱體頂 */
function getOptionsBarTop(optionsSetup, arrColor, allData, heightRate) {
  const barTop = {
    type: 'scatter',
    coordinateSystem: 'geo',
    //geoIndex: 0,
    zlevel: 1,
    rippleEffect: {
      brushType: 'stroke'
    },
    label: {
      show: optionsSetup.isShowFontData,
      formatter: function (params) {
        return '{cnNum|' + params.data[2] + '}'
      },
      rich: {
        cnNum: {
          // 數值字號
          fontSize: optionsSetup.fontDataSize,
          color: (params) => arrColor[params.dataIndex],
          fontWeight: optionsSetup.fontDataWeight,
          fontStyle: optionsSetup.fontDataStyle,
          fontFamily: optionsSetup.fontDataFamily
        }
      },
      position: 'top'
    },
    symbol: 'circle',
    symbolSize: [optionsSetup.barWidth, 10],
    itemStyle: {
      color: (params) => arrColor[params.dataIndex],
      opacity: 1
    },
    silent: true,
    data: calScatterTop(allData, heightRate)
  }
  return barTop
}

/** 柱底 */
function getOptionsBarBottom(optionsSetup, arrColor, allData) {
  const batBottom = {
    type: 'scatter',
    coordinateSystem: 'geo',
    rippleEffect: {
      brushType: 'stroke'
    },
    //geoIndex: 0,
    zlevel: 1,
    label: {
      // 這兒是處理的
      show: optionsSetup.isShowFontText,
      formatter: '{b}',
      position: 'bottom',
      fontSize: optionsSetup.fontTextSize,
      color: (params) => arrColor[params.dataIndex],
      fontWeight: optionsSetup.fontTextWeight,
      fontStyle: optionsSetup.fontTextStyle,
      fontFamily: optionsSetup.fontTextFamily,
      distance: 10
    },
    symbol: 'circle',
    symbolSize: [optionsSetup.barWidth, 10],
    itemStyle: {
      color: (params) => arrColor[params.dataIndex],
      opacity: 1
    },
    silent: true,
    data: calScatterBottom(allData)
  }
  return batBottom
}

/** 柱底外圓 */
function getOptionsBarBottomOut(optionsSetup, arrColor, allData) {
  const barBottomOut = {
    type: 'scatter',
    coordinateSystem: 'geo',
    //geoIndex: 0,
    rippleEffect: {
      brushType: 'stroke'
    },
    zlevel: 1,
    label: {
      show: false
    },
    symbol: 'circle',
    symbolSize: [optionsSetup.barBottomOutSymbolSize, 10],
    // 漸變色
    itemStyle: {
      color: (params) => {
        return {
          type: 'radial',
          x: 0.5,
          y: 0.5,
          r: 0.5,
          colorStops: [
            {
              offset: 0,
              color: 'rgba(22,255,255, 0)' // 0% 處的顏色
            },
            {
              offset: 0.75,
              color: 'rgba(22,255,255, 0)' // 100% 處的顏色
            },
            {
              offset: 0.751,
              color: arrColor[params.dataIndex] // 100% 處的顏色
            },
            {
              offset: 1,
              color: arrColor[params.dataIndex] // 100% 處的顏色
            }
          ],
          global: false // 預設為 false
        }
      },
      opacity: 1
    },
    silent: true,
    data: calScatterBottom(allData)
  }
  return barBottomOut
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
  let name: any[] = []
  let latitude: any[] = []
  let longitude: any[] = []
  let value: any[] = []
  for (const i in val) {
    name[i] = val[i].name
    latitude[i] = val[i].latitude
    longitude[i] = val[i].longitude
    value[i] = val[i].value
  }
  let allData: any[] = []
  for (const i in name) {
    geoCoordMap[name[i]] = [latitude[i], longitude[i]]
    const obj = {
      name: name[i],
      value: value[i]
    }
    allData.push(obj)
  }
  const optionsSetup = props.value!.setup
  const heightRate = optionsSetup.heightRate
  // 顏色設定
  const customColor = optionsSetup.customColor
  if (!customColor) {
    return
  }
  const arrColor: any[] = []
  for (const i in val) {
    arrColor.push(customColor[(i as any) % customColor.length].color)
  }
  options.value.series[1] = getOptionsBarTrunk(optionsSetup, arrColor, allData, heightRate)
  options.value.series[2] = getOptionsBarTop(optionsSetup, arrColor, allData, heightRate)
  options.value.series[3] = getOptionsBarBottom(optionsSetup, arrColor, allData)
  options.value.series[4] = getOptionsBarBottomOut(optionsSetup, arrColor, allData)
}

/** 渲染動態資料 */
function renderingFn(val) {
  let name: any[] = []
  let latitude: any[] = []
  let longitude: any[] = []
  let value: any[] = []
  for (const i in val) {
    name[i] = val[i].name
    latitude[i] = val[i].latitude
    longitude[i] = val[i].longitude
    value[i] = val[i].value
  }
  for (const i in val) {
    name[i] = val[i].name
    latitude[i] = val[i].latitude
    longitude[i] = val[i].longitude
    value[i] = val[i].value
  }
  let allData: any[] = []
  for (const i in name) {
    geoCoordMap[name[i]] = [latitude[i], longitude[i]]
    const obj = {
      name: name[i],
      value: value[i]
    }
    allData.push(obj)
  }
  const optionsSetup = props.value!.setup
  const heightRate = optionsSetup.heightRate
  // 顏色設定
  const customColor = optionsSetup.customColor
  if (!customColor) {
    return
  }
  const arrColor: any[] = []
  for (const i in val) {
    arrColor.push(customColor[(i as any) % customColor.length].color)
  }
  options.value.series[1] = getOptionsBarTrunk(optionsSetup, arrColor, allData, heightRate)
  options.value.series[2] = getOptionsBarTop(optionsSetup, arrColor, allData, heightRate)
  options.value.series[3] = getOptionsBarBottom(optionsSetup, arrColor, allData)
  options.value.series[4] = getOptionsBarBottomOut(optionsSetup, arrColor, allData)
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
