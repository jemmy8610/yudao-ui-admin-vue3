<!--
  K 線圖：每行是「日期、開盤、收盤、最低、最高」，按用途讀取（與資料集列順序無關），整形規則見
  core/charts/statChartData.ts 的 buildCandlestickData：缺值或高低不合法的日期保留位置、K 線為空。
  上漲（收盤 ≥ 開盤）、下跌顏色可配置，預設紅漲綠跌
-->
<script lang="ts" setup>
import type { CandlestickRow } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { CandlestickChart } from 'echarts/charts'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/Echart'
import { buildCandlestickData } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import { buildAxisStyle, buildMargin, buildTitle, buildTooltip, encodeHTML } from './stat-options'

// 宿主的 ECharts 按需註冊裡沒有 K 線圖，在本元件註冊；本元件非同步載入（見 registry.ts），不進首屏
echarts.use([CandlestickChart])

defineOptions({ name: 'WidgetCandlestick' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: CandlestickRow[] = []
let values: (number[] | string)[] = []
const options = ref<any>({ series: [] })

/** 提示：開、收、低、高和漲跌；空 K 線顯示「資料不完整」 */
function tooltipFormatter(params) {
  const list = Array.isArray(params) ? params : [params]
  const item = list[0]
  if (!item) {
    return ''
  }
  const value = values[item.dataIndex]
  if (!Array.isArray(value)) {
    return `${encodeHTML(item.name)}<br/>資料不完整`
  }
  const [open, close, low, high] = value
  const trend = close >= open ? '漲' : '跌'
  return [
    `${encodeHTML(item.name)}（${trend}）`,
    `開盤：${open}`,
    `收盤：${close}`,
    `最低：${low}`,
    `最高：${high}`
  ].join('<br/>')
}

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  const setup = props.value!.setup
  const data = buildCandlestickData(rows)
  values = data.values
  if (data.invalid) {
    console.warn(`K 線圖有 ${data.invalid} 行開收高低不完整或最高、最低不合法，已留空`)
  }
  const up = setup.upColor || '#F56C6C'
  const down = setup.downColor || '#2EC7A0'
  const axisStyle = buildAxisStyle(setup)
  options.value = {
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, {
      trigger: 'axis',
      axisPointer: { type: 'cross' },
      formatter: tooltipFormatter
    }),
    grid: { ...buildMargin(setup), containLabel: true },
    xAxis: {
      type: 'category',
      data: data.categories,
      boundaryGap: true,
      axisLabel: axisStyle.axisLabel,
      axisLine: axisStyle.axisLine
    },
    yAxis: { type: 'value', scale: true, ...axisStyle },
    series: [
      {
        type: 'candlestick',
        data: data.values,
        barMaxWidth: setup.candleMaxWidth || 24,
        itemStyle: { color: up, color0: down, borderColor: up, borderColor0: down }
      }
    ]
  }
}

/** 渲染靜態或動態資料的行 */
function renderingFn(list: unknown[]) {
  rows = list as CandlestickRow[]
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
