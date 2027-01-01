<!--
  桑基圖：靜態資料、動態資料都是「源節點、目標節點、數值」的行，整形規則見 core/charts/flowChartData.ts
  （重複邊合併；自環、成環的邊跳過並在控制檯提示，ECharts 桑基圖要求無環）
-->
<script lang="ts" setup>
import type {
  SankeyLink,
  SankeyRow
} from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

import { SankeyChart } from 'echarts/charts'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/Echart'
import { buildSankeyData } from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

import { useFlowChartData } from './use-flow-chart-data'

// 宿主的 ECharts 按需註冊裡沒有桑基圖，在本元件註冊（同一個 echarts/core，重複註冊無副作用）
echarts.use([SankeyChart])

defineOptions({ name: 'WidgetSankey' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

const options = ref<any>({
  color: [],
  title: {},
  tooltip: { trigger: 'item' },
  series: [{ type: 'sankey', data: [], links: [] }]
})

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  const setup = props.value!.setup
  options.value.color = (setup.customColor || []).map((item) => item.color)
  options.value.title = {
    text: setup.text,
    show: setup.isShowTitle,
    left: setup.titleLeft,
    top: setup.titleTop + '%',
    textStyle: { color: setup.textColor, fontSize: setup.textFontSize }
  }
  options.value.tooltip = {
    trigger: 'item',
    show: setup.isShowTooltip,
    backgroundColor: setup.tooltipBackgroundColor,
    textStyle: { color: setup.tooltipColor, fontSize: setup.tooltipFontSize }
  }
  const series = options.value.series[0]
  series.orient = setup.sankeyOrient || 'horizontal'
  series.nodeAlign = setup.sankeyNodeAlign || 'justify'
  series.nodeWidth = setup.nodeWidth
  series.nodeGap = setup.nodeGap
  series.left = setup.marginLeft
  series.right = resolveRight()
  series.top = setup.marginTop
  series.bottom = setup.marginBottom
  series.emphasis = { focus: 'adjacency' }
  series.label = {
    show: setup.isShow,
    color: setup.fontColor,
    fontSize: setup.fontSize,
    formatter: setup.isShowValue ? '{b}: {c}' : '{b}'
  }
  series.lineStyle = {
    color: setup.sankeyLineColor || 'gradient',
    opacity: (setup.lineOpacity ?? 40) / 100,
    curveness: (setup.lineCurveness ?? 50) / 100
  }
}

/**
 * 右邊距：取配置值，但不小於最末一列（只進不出的節點）標籤的寬度。
 * 橫向時標籤在節點右側，配置的右邊距（預設 60，舊大屏已儲存）放不下較長的名稱或「名稱: 數值」時，
 * 標籤會被畫布右邊緣裁掉；最多預留元件寬度的 40%，避免名稱過長把圖擠沒。未配置（ECharts 預設 20%）時不處理
 */
function resolveRight() {
  const setup = props.value!.setup
  const right = setup.marginRight
  if (
    right === null ||
    right === '' ||
    !Number.isFinite(Number(right)) ||
    setup.isShow === false ||
    (setup.sankeyOrient || 'horizontal') !== 'horizontal'
  ) {
    return right
  }
  const links: SankeyLink[] = options.value.series[0].links || []
  const sources = new Set(links.map((link) => link.source))
  const sinks = new Map<string, number>() // 只進不出的節點 → 流入合計（標籤裡的數值）
  links.forEach((link) => {
    if (!sources.has(link.target)) {
      sinks.set(link.target, (sinks.get(link.target) || 0) + link.value)
    }
  })
  const font = `${Number(setup.fontSize) || 12}px sans-serif`
  let labelWidth = 0
  sinks.forEach((value, name) => {
    const text = setup.isShowValue ? `${name}: ${value}` : name
    labelWidth = Math.max(labelWidth, echarts.format.getTextRect(text, font).width)
  })
  // 標籤與節點的間距 5（ECharts 預設）+ 留白 4
  const need = Math.ceil(labelWidth) + 9
  const width = Number(props.value!.position?.width)
  return Math.max(Number(right), width > 0 ? Math.min(need, Math.floor(width * 0.4)) : need)
}

/** 靜態資料和動態資料（已整理成行陣列，見 useFlowChartData）按同一規則整形 */
function renderingFn(rows: unknown[]) {
  const { nodes, links, dropped } = buildSankeyData(rows as SankeyRow[])
  if (dropped.length) {
    console.warn('桑基圖不支援環路，已跳過以下連線', dropped)
  }
  options.value.series[0].data = nodes
  options.value.series[0].links = links
  options.value.series[0].right = resolveRight() // 末列標籤隨資料變化
}

/** 樣式配置變化只重新整理 options；資料配置變化由 useFlowChartData 重新取數 */
watch(
  () => props.value!.setup,
  () => editorOptions(),
  { deep: true }
)

editorOptions()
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
