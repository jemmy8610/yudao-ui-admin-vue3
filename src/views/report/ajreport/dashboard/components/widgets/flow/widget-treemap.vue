<!--
  矩形樹圖：靜態資料、動態資料都是「路徑、數值」的行，路徑用 / 分隔各級，整形規則見 core/charts/flowChartData.ts
  （同一路徑相加，父級為自身數值與子級之和）。排序交給 ECharts 的 sort
-->
<script lang="ts" setup>
import type { TreemapRow } from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

import { TreemapChart } from 'echarts/charts'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/Echart'
import { buildTreemapData } from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

import { useFlowChartData } from './use-flow-chart-data'

// 宿主的 ECharts 按需註冊裡沒有矩形樹圖，在本元件註冊（同一個 echarts/core，重複註冊無副作用）
echarts.use([TreemapChart])

defineOptions({ name: 'WidgetTreemap' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

const TREEMAP_SORT = { desc: 'desc', asc: 'asc', none: false } // 「排序」配置對應 ECharts treemap 的 sort，預設按降序

const options = ref<any>({
  color: [],
  title: {},
  tooltip: { trigger: 'item' },
  series: [{ type: 'treemap', data: [] }]
})

/**
 * 提示：完整路徑和數值，如「華東 / 江蘇 / 南京：150」。
 * ECharts 把 formatter 返回的字串當 HTML 顯示，路徑、數值來自資料，按文字編碼後再拼接
 */
function tooltipFormatter(params) {
  const path = (params.treePathInfo || [])
    .slice(1)
    .map((item) => item.name)
    .join(' / ')
  return echarts.format.encodeHTML(`${path || params.name}：${params.value}`)
}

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
    textStyle: { color: setup.tooltipColor, fontSize: setup.tooltipFontSize },
    formatter: tooltipFormatter
  }
  const series = options.value.series[0]
  series.sort = setup.treemapSort in TREEMAP_SORT ? TREEMAP_SORT[setup.treemapSort] : 'desc'
  // 下鑽關閉時點選不放大、不顯示麵包屑、不縮放平移，整張圖固定顯示全部層級
  series.nodeClick = setup.treemapDrill ? 'zoomToNode' : false
  series.breadcrumb = { show: !!setup.treemapDrill }
  series.roam = false
  series.left = setup.marginLeft
  series.right = setup.marginRight
  series.top = setup.marginTop
  series.bottom = setup.marginBottom
  series.label = {
    show: setup.isShow,
    color: setup.fontColor,
    fontSize: setup.fontSize,
    formatter: setup.isShowValue ? '{b}\n{c}' : '{b}'
  }
  series.itemStyle = {
    borderColor: setup.treemapBorderColor,
    gapWidth: setup.treemapGapWidth
  }
}

/** 靜態資料和動態資料（已整理成行陣列，見 useFlowChartData）按同一規則整形 */
function renderingFn(rows: unknown[]) {
  options.value.series[0].data = buildTreemapData(rows as TreemapRow[])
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
