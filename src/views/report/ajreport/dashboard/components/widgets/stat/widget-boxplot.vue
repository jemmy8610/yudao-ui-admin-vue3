<!--
  箱線圖：每行是「分類 + 樣本值」或「分類 + 最小、Q1、中位、Q3、最大」，整形規則見 core/charts/statChartData.ts 的 buildBoxplotData
  （五值嚴格按用途讀取、不完整或無序的行跳過；樣本按四分位計算，1.5 倍四分位距外為離群點）
-->
<script lang="ts" setup>
import type { BoxplotRow } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { BoxplotChart } from 'echarts/charts'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/Echart'
import { buildBoxplotData } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import {
  buildAxisStyle,
  buildColors,
  buildMargin,
  buildTitle,
  buildTooltip,
  encodeHTML
} from './stat-options'

// 宿主的 ECharts 按需註冊裡沒有箱線圖，在本元件註冊；本元件非同步載入（見 registry.ts），不進首屏
echarts.use([BoxplotChart])

defineOptions({ name: 'WidgetBoxplot' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: BoxplotRow[] = []
const options = ref<any>({ series: [] })

const BOX_LABELS = ['最小值', '下四分位', '中位數', '上四分位', '最大值']

/** 提示：箱體顯示五個統計量，離群點顯示分類和值 */
function tooltipFormatter(params) {
  if (params.seriesType === 'scatter') {
    return `${encodeHTML(params.name)}<br/>離群點：${encodeHTML(params.value[1])}`
  }
  // 箱線圖的 value 前面帶分類下標，後五個是統計量
  const values = (params.value || []).slice(-5)
  return [encodeHTML(params.name)]
    .concat(BOX_LABELS.map((label, index) => `${label}：${encodeHTML(values[index])}`))
    .join('<br/>')
}

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  const setup = props.value!.setup
  const { categories, boxes, outliers, invalid } = buildBoxplotData(rows)
  if (invalid) {
    console.warn(`箱線圖有 ${invalid} 行缺少統計量、不是數字或五個值不是從小到大，已跳過`)
  }
  const colors = buildColors(setup)
  const color = colors[0] || '#0CD2E6'
  const axisStyle = buildAxisStyle(setup)
  options.value = {
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, { formatter: tooltipFormatter }),
    grid: { ...buildMargin(setup), containLabel: true },
    xAxis: {
      type: 'category',
      data: categories,
      boundaryGap: true,
      axisLabel: axisStyle.axisLabel,
      axisLine: axisStyle.axisLine
    },
    yAxis: { type: 'value', scale: true, ...axisStyle },
    series: [
      {
        type: 'boxplot',
        data: boxes,
        boxWidth: [8, (setup.boxWidth ?? 40) + '%'],
        itemStyle: {
          color: setup.boxFillColor || 'rgba(12,210,230,0.25)',
          borderColor: color,
          borderWidth: 2
        }
      },
      {
        type: 'scatter',
        data: setup.isShowOutlier === false ? [] : outliers,
        symbolSize: 8,
        itemStyle: { color: setup.outlierColor || '#FFC722' }
      }
    ]
  }
}

/** 渲染靜態或動態資料的行 */
function renderingFn(list: unknown[]) {
  rows = list as BoxplotRow[]
  editorOptions()
}

watch(
  () => props.value!.setup,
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
