<!--
  瀑布圖：靜態資料、動態資料都是「名稱、數值、型別（可選）」的行，累計規則見 core/charts/statChartData.ts 的 buildWaterfallData
  （首行期初、增減累計、合計柱、自動追加期末）。透明墊底系列 + 正、負兩段堆疊，累計跨過 0 時也畫在正確位置
-->
<script lang="ts" setup>
import type {
  WaterfallBar,
  WaterfallRow
} from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { Echart } from '@/components/Echart'
import {
  buildWaterfallData,
  EMPTY_VALUE,
  toWaterfallSeries
} from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import {
  buildAxisStyle,
  buildMargin,
  buildTitle,
  buildTooltip,
  encodeHTML,
  formatValue
} from './stat-options'

defineOptions({ name: 'WidgetWaterfall' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: WaterfallRow[] = [] // 最近一次的資料行：改「首行為期初」等配置時按新配置重算，不重新取數
let bars: WaterfallBar[] = []

const options = ref<any>({
  title: {},
  tooltip: {},
  grid: {},
  xAxis: { type: 'category', data: [] },
  yAxis: { type: 'value' },
  series: []
})

/** 柱子顏色：期初、合計一色，增加、減少各一色 */
function barColor(bar: WaterfallBar, setup: Record<string, any>) {
  return bar.kind === 'increase'
    ? setup.increaseColor || '#36CBCB'
    : bar.kind === 'decrease'
      ? setup.decreaseColor || '#F56C6C'
      : setup.totalColor || '#409EFF'
}

/** 柱頂文字：期初、合計為累計值，增減帶正負號 */
function barLabel(bar: WaterfallBar) {
  return bar.kind === 'increase'
    ? '+' + formatValue(bar.change)
    : bar.kind === 'decrease'
      ? formatValue(bar.change)
      : formatValue(bar.end)
}

/** 提示：名稱、本行變化、變化後的累計 */
function tooltipFormatter(params) {
  const list = Array.isArray(params) ? params : [params]
  const bar = bars[list[0]?.dataIndex]
  if (!bar) {
    return ''
  }
  const kindText = { start: '期初', increase: '增加', decrease: '減少', total: '合計' }[bar.kind]
  const lines = [encodeHTML(bar.name), `${kindText}：${encodeHTML(barLabel(bar))}`]
  if (bar.kind === 'increase' || bar.kind === 'decrease') {
    lines.push(`累計：${encodeHTML(formatValue(bar.end))}`)
  }
  return lines.join('<br/>')
}

/** 按當前配置和最近一次的資料行重新整理圖表 options */
function editorOptions() {
  const setup = props.value!.setup
  bars = buildWaterfallData(rows, {
    firstAsStart: setup.waterfallFirstAsStart !== false,
    appendTotal: setup.waterfallAppendTotal !== false,
    totalName: setup.waterfallTotalName
  })
  const { categories, assist, positive, negative } = toWaterfallSeries(bars)
  const axisStyle = buildAxisStyle(setup)
  const labelShow = setup.isShow !== false
  const label = { color: setup.fontColor, fontSize: setup.fontSize }
  // 柱頂文字只標一次：有正半段標在正半段頂端，只有負半段時標在底端
  const segment = (values: (number | string)[], positiveSide: boolean) =>
    values.map((value, index) => {
      const bar = bars[index]
      const show =
        labelShow && value !== EMPTY_VALUE && (positiveSide || positive[index] === EMPTY_VALUE)
      return {
        value,
        itemStyle: { color: barColor(bar, setup), borderRadius: 2 },
        label: {
          show,
          position: positiveSide ? 'top' : 'bottom',
          formatter: () => barLabel(bar),
          ...label
        }
      }
    })
  const barWidth = (setup.waterfallBarWidth ?? 50) + '%'
  options.value = {
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: tooltipFormatter
    }),
    grid: { ...buildMargin(setup), containLabel: true },
    xAxis: {
      type: 'category',
      data: categories,
      axisLabel: { ...axisStyle.axisLabel, interval: 0 },
      axisLine: axisStyle.axisLine
    },
    yAxis: { type: 'value', ...axisStyle },
    series: [
      {
        name: 'assist',
        type: 'bar',
        stack: 'waterfall',
        silent: true,
        barWidth,
        itemStyle: { color: 'transparent', borderColor: 'transparent' },
        emphasis: { disabled: true },
        tooltip: { show: false },
        data: assist
      },
      {
        name: 'positive',
        type: 'bar',
        stack: 'waterfall',
        barWidth,
        data: segment(positive, true)
      },
      {
        name: 'negative',
        type: 'bar',
        stack: 'waterfall',
        barWidth,
        data: segment(negative, false)
      }
    ]
  }
}

/** 靜態資料和動態資料（已整理成行陣列，見 useFlowChartData）按同一規則整形 */
function renderingFn(list: unknown[]) {
  rows = list as WaterfallRow[]
  editorOptions()
}

/** 樣式配置變化只按最近一次的資料重算 options；資料配置變化由 useFlowChartData 重新取數 */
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
