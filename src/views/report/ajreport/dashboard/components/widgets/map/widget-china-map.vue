<script lang="ts" setup>
import { GraphicComponent } from 'echarts/components'

import { Echart } from '@/components/Echart'
import echarts from '@/plugins/echarts'
import {
  boundaryRegion,
  loadChinaSouthSeaMaps,
  loadMap,
  mapName,
  SOUTH_SEA_BOUNDING_COORDS
} from '@/views/report/ajreport/dashboard/components/core/maps/map-loader'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

// 宿主的 ECharts 按需註冊裡沒有 graphic 元件（南海諸島小圖的邊框用到），在本元件註冊（同一個 echarts/core，重複註冊無副作用）
echarts.use([GraphicComponent])

defineOptions({ name: 'WidgetChinaMap' })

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
  visualMap: {
    seriesIndex: 0, // 只對映資料所在的 map 系列；立體樣式的側面是 geo 元件，不參與
    min: 0,
    max: 1000000,
    text: ['高', '低'],
    color: ['#073684', '#061E3D']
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
  geo: [
    {
      map: mapName('china'),
      regions: [boundaryRegion()],
      show: true,
      roam: false,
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
          borderWidth: 3,
          shadowColor: 'rgba(10,76,139,1)',
          shadowOffsetY: 0,
          shadowBlur: 60
        }
      }
    }
  ],
  series: [
    {
      aspectScale: 0.75,
      type: 'map',
      map: mapName('china'),
      effect: {
        show: false,
        period: 6,
        trailLength: 0.7,
        color: '#fff',
        symbolSize: 3
      },
      label: {
        normal: {
          //調整數值
          position: 'right',
          // 地圖省市區顯隱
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
  const inset = !!props.value!.setup.southSeaInset
  try {
    // 開啟南海諸島小圖時用拆分後的主圖和小圖（見 mapLoader 的 loadChinaSouthSeaMaps），否則同原來用全國圖
    currentMap = inset ? (await loadChinaSouthSeaMaps()).main : await loadMap('china')
    southSeaMap = inset ? mapName('china#south-sea') : ''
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
  const styleChanged = setOptionsStyle()
  const insetChanged = setOptionsSouthSea()
  setOptionsData()
  if (styleChanged || insetChanged) {
    // 換了物件，Echart 按 not-merge="auto" 整體替換：合併模式刪不掉多出的側面圖層和佈局項
    options.value = { ...options.value }
  }
  mapReady.value = true
}

// 當前主圖的註冊名：全國圖，或開啟南海諸島小圖時去掉南海部分的主圖
let currentMap = mapName('china')
// 南海諸島小圖的註冊名；未開啟時為空
let southSeaMap = ''

// 南海諸島小圖的位置與大小：右下角，框寬為容器短邊的 18%，高寬比按小圖範圍（經緯度 17° × 22.5°）
const SOUTH_SEA_BOX_WIDTH = 0.18
const SOUTH_SEA_BOX_RATIO = 1.35
const SOUTH_SEA_MARGIN = 12 // 距右邊、下邊的畫素
const SOUTH_SEA_GEO_ID = 'ajSouthSeaInset'
// 小圖的線條、島礁顏色：同全國圖外輪廓的發光邊（見 geo 的 borderColor 漸變），島礁很小，用亮色才看得見
const SOUTH_SEA_COLOR = '#53D9FF'
let appliedSouthSea = false // 當前 options 是否帶南海諸島小圖

/**
 * 南海諸島小圖：主圖（map 系列、各層 geo）換成當前主圖；開啟時在右下角追加一個靜默的 geo 畫小圖，外加一個邊框。
 * 小圖不承載資料、不響應滑鼠，線條、島礁、邊框用亮色（SOUTH_SEA_COLOR）。返回小圖的有無是否與當前 options 不同
 */
function setOptionsSouthSea(): boolean {
  options.value.series[0].map = currentMap
  const geos = options.value.geo.filter((geo) => geo.id !== SOUTH_SEA_GEO_ID)
  geos.forEach((geo) => (geo.map = currentMap))
  if (southSeaMap) {
    const width = Number(props.value!.position.width)
    const height = Number(props.value!.position.height)
    const boxWidth = Math.min(width, height) * SOUTH_SEA_BOX_WIDTH
    const boxHeight = boxWidth * SOUTH_SEA_BOX_RATIO
    geos.push({
      id: SOUTH_SEA_GEO_ID,
      map: southSeaMap,
      show: true,
      roam: false,
      silent: true,
      aspectScale: 0.75,
      boundingCoords: SOUTH_SEA_BOUNDING_COORDS,
      layoutCenter: [
        width - SOUTH_SEA_MARGIN - boxWidth / 2,
        height - SOUTH_SEA_MARGIN - boxHeight / 2
      ],
      layoutSize: boxHeight * 0.92,
      regions: [
        { ...boundaryRegion(), itemStyle: { borderColor: SOUTH_SEA_COLOR, borderWidth: 1.5 } }
      ],
      label: { show: false },
      tooltip: { show: false },
      itemStyle: { areaColor: SOUTH_SEA_COLOR, borderColor: SOUTH_SEA_COLOR, borderWidth: 0.5 },
      z: 3
    })
    options.value.graphic = [
      {
        type: 'rect',
        right: SOUTH_SEA_MARGIN,
        bottom: SOUTH_SEA_MARGIN,
        silent: true,
        shape: { width: boxWidth, height: boxHeight },
        style: { fill: 'rgba(0, 0, 0, 0.15)', stroke: SOUTH_SEA_COLOR, lineWidth: 1, opacity: 0.8 },
        z: 3
      }
    ]
  } else {
    delete options.value.graphic
  }
  options.value.geo = geos
  const changed = !!southSeaMap !== appliedSouthSea
  appliedSouthSea = !!southSeaMap
  return changed
}

// 地圖樣式：flat 平面（預設，舊配置沒有該項也按平面）、stereo 立體
const MAP_STYLE_STEREO = 'stereo'
const DEFAULT_STEREO_SIDE_COLOR = '#1E5A8E'
// 立體樣式的尺寸都按容器短邊的比例（ECharts 的 layoutSize 也相對短邊），窄高、寬矮的元件裡側面厚度與地圖大小一致：
// 頂面（地圖）高度佔短邊的 88%（全國圖寬高比含 aspectScale 約 0.92，寬也不超出）；兩層側面逐層下移短邊的 2%、4%
const STEREO_SIZE = 0.88
const STEREO_DEPTHS = [0.04, 0.02] // 先畫最底層
let appliedStereo = false // 當前 options 是否為立體樣式

/**
 * 立體樣式的一層側面：與頂面同形狀的 geo，靜默，不承載資料、不響應滑鼠、不顯示標籤和 tooltip；
 * 境界線只由頂面繪製，側面不畫（否則斷續線錯位重影）
 */
function stereoSideGeo(layoutCenter: (string | number)[], color: string, opacity: number) {
  return {
    map: mapName('china'),
    regions: [{ ...boundaryRegion(), itemStyle: { opacity: 0 } }],
    show: true,
    roam: false,
    silent: true,
    aspectScale: 0.75,
    layoutCenter,
    layoutSize: STEREO_SIZE * 100 + '%',
    label: { show: false },
    tooltip: { show: false },
    itemStyle: { areaColor: color, borderColor: color, borderWidth: 1, opacity },
    z: 0
  }
}

/**
 * 平面/立體樣式：立體時在頂面（資料 map 系列 + 發光邊界 geo）下疊兩層側面 geo，按元件的寬高（position）定位，
 * 改尺寸時隨配置重算；平面時恢復原有預設佈局。返回本次樣式是否與當前 options 不同
 */
function setOptionsStyle(): boolean {
  const optionsSetup = props.value!.setup
  const stereo = optionsSetup.mapStyle === MAP_STYLE_STEREO
  // 頂面 geo：最後一個不是南海諸島小圖的 geo（小圖由 setOptionsSouthSea 追加在最後）
  const baseGeo = options.value.geo.filter((geo) => geo.id !== SOUTH_SEA_GEO_ID).pop()
  const series = options.value.series[0]
  if (stereo) {
    const sideColor = optionsSetup.stereoSideColor || DEFAULT_STEREO_SIDE_COLOR
    const height = Number(props.value!.position.height)
    const shortSide = Math.min(Number(props.value!.position.width), height)
    // 頂面中心上移最大厚度的一半：頂面連同側面整體在容器裡垂直居中
    const topY = (height - shortSide * STEREO_DEPTHS[0]) / 2
    const centerAt = (depth: number) => ['50%', topY + shortSide * depth]
    const topLayout = { layoutCenter: centerAt(0), layoutSize: STEREO_SIZE * 100 + '%' }
    Object.assign(series, topLayout)
    Object.assign(baseGeo, topLayout, { z: 1 })
    options.value.geo = [
      stereoSideGeo(centerAt(STEREO_DEPTHS[0]), sideColor, 0.6),
      stereoSideGeo(centerAt(STEREO_DEPTHS[1]), sideColor, 1),
      baseGeo
    ]
  } else {
    delete series.layoutCenter
    delete series.layoutSize
    // 恢復初始配置：geo 只有 layoutSize、沒有 layoutCenter 時 ECharts 按預設佈局，與 map 系列重合
    delete baseGeo.layoutCenter
    baseGeo.layoutSize = '80%'
    delete baseGeo.z
    options.value.geo = [baseGeo]
  }
  const changed = stereo !== appliedStereo
  appliedStereo = stereo
  return changed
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
  setSeriesData(val)
}

/** 渲染動態資料 */
function renderingFn(val) {
  setSeriesData(val)
}

/** 寫入地圖資料：區域名直接用全國圖 china.json 的名稱；末尾追加境界線配置（不參與 visualMap 最大值） */
function setSeriesData(val) {
  options.value.series[0].data = [...val, boundaryRegion()]
  options.value.visualMap.max = Math.max(...val.map(({ value }) => value))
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
