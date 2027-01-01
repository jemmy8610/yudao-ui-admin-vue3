<!--
  日曆熱力圖：每行是「日期、數值」，按日期和色階填充日曆（與日期選擇元件 widget-calendar 無關、互不影響），
  整形規則見 core/charts/statChartData.ts 的 buildCalendarHeatmapData：不存在的日期（如 2023-02-29）跳過、閏日保留，
  沒有資料的日子按「無觀測」顯示底色，不補 0。範圍可配置為年份（YYYY）或月份（YYYY-MM），留空時按資料自動
-->
<script lang="ts" setup>
import type { CalendarHeatmapRow } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { CalendarComponent } from 'echarts/components'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/Echart'
import { buildCalendarHeatmapData } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import { buildColors, buildMargin, buildTitle, buildTooltip, encodeHTML } from './stat-options'

// 熱力圖、視覺對映已全域性註冊，日曆座標系在本元件註冊；本元件非同步載入（見 registry.ts），不進首屏
echarts.use([CalendarComponent])

defineOptions({ name: 'WidgetCalendarHeatmap' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: CalendarHeatmapRow[] = []
const options = ref<any>({ series: [] })

/** 配置的範圍：YYYY 或 YYYY-MM 原樣交給 ECharts；其餘（留空、格式不對）為 null，按資料自動 */
function toRange(value: unknown) {
  const text = String(value ?? '').trim()
  return /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(text) ? text : null
}

/** 數字框清空時為 null */
function toLimit(value: unknown) {
  return value === null || value === undefined || value === '' || !Number.isFinite(Number(value))
    ? null
    : Number(value)
}

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  const setup = props.value!.setup
  const { data, range, min, max, invalid } = buildCalendarHeatmapData(rows)
  if (invalid) {
    console.warn(`日曆熱力圖有 ${invalid} 行日期無法識別、日期不存在或數值不是數字，已跳過`)
  }
  const colors = buildColors(setup)
  const visualMin = toLimit(setup.visualMin) ?? min
  const visualMax = Math.max(toLimit(setup.visualMax) ?? max, visualMin)
  options.value = {
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, {
      formatter: (params) => `${encodeHTML(params.value[0])}：${encodeHTML(params.value[1])}`
    }),
    visualMap: {
      show: setup.isShowVisualMap !== false,
      min: visualMin,
      max: visualMax === visualMin ? visualMin + 1 : visualMax,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: 4,
      itemHeight: 120,
      textStyle: { color: setup.fontColor },
      inRange: { color: colors.length ? colors : ['#0e3a5a', '#0CD2E6', '#FFC722', '#F56C6C'] }
    },
    calendar: {
      ...buildMargin(setup),
      range: toRange(setup.calendarRange) || range || String(new Date().getFullYear()),
      orient: setup.calendarOrient === 'vertical' ? 'vertical' : 'horizontal',
      cellSize: ['auto', 'auto'],
      yearLabel: { show: setup.isShowYearLabel !== false, color: setup.fontColor },
      monthLabel: { color: setup.fontColor, nameMap: 'ZH' },
      dayLabel: { color: setup.fontColor, nameMap: 'ZH', firstDay: 1 },
      splitLine: { lineStyle: { color: setup.calendarSplitColor || '#3a4659' } },
      // 無觀測日的底色
      itemStyle: {
        color: setup.calendarEmptyColor || 'rgba(255,255,255,0.06)',
        borderColor: setup.calendarBorderColor || '#0e1a2b',
        borderWidth: 1
      }
    },
    series: [
      {
        type: 'heatmap',
        coordinateSystem: 'calendar',
        data,
        label: { show: !!setup.isShowValue, color: setup.fontColor, fontSize: setup.fontSize }
      }
    ]
  }
}

/** 渲染靜態或動態資料的行 */
function renderingFn(list: unknown[]) {
  rows = list as CalendarHeatmapRow[]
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
