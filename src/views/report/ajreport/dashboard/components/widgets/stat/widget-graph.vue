<!--
  關係圖：靜態資料、動態資料都是「源節點、目標節點、權重、分類」的行，整形規則見 core/charts/statChartData.ts 的 buildGraphData
  （目標為空的行是孤立節點；重複邊合併；自環只登記節點）。節點大小按連線數在最小、最大尺寸間縮放
-->
<script lang="ts" setup>
import type { GraphRow } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { GraphChart } from 'echarts/charts'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/Echart'
import { buildGraphData } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import { buildColors, buildMargin, buildTitle, buildTooltip, encodeHTML } from './stat-options'

// 宿主的 ECharts 按需註冊裡沒有關係圖，在本元件註冊；本元件非同步載入（見 registry.ts），不進首屏
echarts.use([GraphChart])

defineOptions({ name: 'WidgetGraph' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: GraphRow[] = []
const options = ref<any>({ series: [] })

/** 提示：節點顯示名稱和連線數，連線顯示「源 → 目標」和權重 */
function tooltipFormatter(params) {
  if (params.dataType === 'edge') {
    const { source, target, value } = params.data
    return (
      encodeHTML(`${source} → ${target}`) + (value !== undefined ? `：${encodeHTML(value)}` : '')
    )
  }
  return `${encodeHTML(params.name)}<br/>連線數：${params.data.degree}`
}

/**
 * 力導向的斥力、邊長按元件尺寸縮放（配置值對應預設尺寸 600×400）：力導向佈局的範圍是絕對畫素、不隨元件大小變化，
 * 不縮放時元件放大後節點團只佔畫布中間一小塊、標籤擠在一起，縮小後又會頂到標題和圖例。
 * 節點間距約與邊長、斥力的平方根成正比，所以邊長乘 k、斥力乘 k²
 */
function getForceScale() {
  const { width, height } = props.value!.position || {}
  const k = Math.min(Number(width) / 600, Number(height) / 400)
  return Number.isFinite(k) && k > 0 ? Math.min(Math.max(k, 0.5), 3) : 1
}

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  const setup = props.value!.setup
  const { nodes, links, categories } = buildGraphData(rows)
  const colors = buildColors(setup)
  const minSize = Number(setup.nodeSizeMin) || 16
  const maxSize = Math.max(Number(setup.nodeSizeMax) || 48, minSize)
  const maxDegree = Math.max(1, ...nodes.map((node) => node.degree))
  const margin = buildMargin(setup)
  const directed = setup.graphDirected !== false
  const forceScale = getForceScale()
  options.value = {
    color: colors,
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, { formatter: tooltipFormatter }),
    legend: {
      show: setup.isShowLegend !== false && categories.length > 0,
      bottom: 4,
      textStyle: { color: setup.fontColor }
    },
    series: [
      {
        type: 'graph',
        layout: setup.graphLayout === 'circular' ? 'circular' : 'force',
        roam: setup.graphRoam !== false,
        draggable: setup.graphLayout !== 'circular',
        ...margin,
        data: nodes.map((node) => ({
          name: node.name,
          degree: node.degree,
          category: node.category,
          // 沒有分類的節點用第一個顏色
          itemStyle: node.category === undefined ? { color: colors[0] } : undefined,
          symbolSize: minSize + ((maxSize - minSize) * node.degree) / maxDegree
        })),
        links,
        categories,
        force: {
          repulsion: (Number(setup.graphRepulsion) || 400) * forceScale * forceScale,
          edgeLength: (Number(setup.graphEdgeLength) || 110) * forceScale,
          layoutAnimation: true
        },
        circular: { rotateLabel: true },
        edgeSymbol: directed ? ['none', 'arrow'] : ['none', 'none'],
        edgeSymbolSize: 8,
        label: {
          show: setup.isShow !== false,
          position: 'right',
          color: setup.fontColor,
          fontSize: setup.fontSize
        },
        edgeLabel: {
          show: !!setup.isShowValue,
          color: setup.fontColor,
          fontSize: Math.max((Number(setup.fontSize) || 12) - 2, 10),
          formatter: (params) => (params.data.value === undefined ? '' : String(params.data.value))
        },
        lineStyle: {
          color: setup.graphLineColor || 'source',
          opacity: (setup.lineOpacity ?? 50) / 100,
          width: 1.5,
          curveness: (setup.lineCurveness ?? 10) / 100
        },
        emphasis: { focus: 'adjacency', lineStyle: { width: 3 } }
      }
    ]
  }
}

/** 渲染靜態或動態資料的行 */
function renderingFn(list: unknown[]) {
  rows = list as GraphRow[]
  editorOptions()
}

/** 尺寸變化時力導向引數隨之縮放 */
watch(
  () => [props.value!.setup, props.value!.position?.width, props.value!.position?.height],
  () => editorOptions(),
  { deep: true }
)

setOptionsData()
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
