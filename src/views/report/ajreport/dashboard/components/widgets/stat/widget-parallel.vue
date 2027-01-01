<!--
  平行座標：每行是一條折線，name 為折線名稱，其餘鍵各是一根座標軸（動態資料按欄位用途「座標軸」的欄位順序），
  整形規則見 core/charts/statChartData.ts 的 buildParallelData：有非數字值的軸按分類軸，缺值在該軸斷開、不補 0
-->
<script lang="ts" setup>
import type { ParallelRow } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { ParallelChart } from 'echarts/charts'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/Echart'
import { buildParallelData } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import { buildColors, buildMargin, buildTitle, buildTooltip, encodeHTML } from './stat-options'

// 平行座標系已全域性註冊，平行座標系列在本元件註冊；本元件非同步載入（見 registry.ts），不進首屏
echarts.use([ParallelChart])

defineOptions({ name: 'WidgetParallel' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: ParallelRow[] = []
const options = ref<any>({ series: [] })

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  const setup = props.value!.setup
  const { axes, series } = buildParallelData(rows)
  const colors = buildColors(setup)
  const axisColor = setup.axisLabelColor || '#c0c4cc'
  const margin = buildMargin(setup)
  options.value = {
    color: colors,
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, {
      formatter: (params) =>
        [encodeHTML(params.seriesName)]
          .concat(
            axes.map(
              (axis, i) => `${encodeHTML(axis.name)}：${encodeHTML(params.value?.[i] ?? '--')}`
            )
          )
          .join('<br/>')
    }),
    legend: {
      show: setup.isShowLegend !== false,
      bottom: 4,
      type: 'scroll',
      textStyle: { color: setup.fontColor }
    },
    parallel: {
      ...margin,
      parallelAxisDefault: {
        nameLocation: 'end',
        nameGap: 14,
        nameTextStyle: { color: setup.fontColor, fontSize: setup.fontSize },
        axisLine: { lineStyle: { color: setup.axisLineColor || '#5b6b7f' } },
        axisLabel: { color: axisColor, fontSize: setup.axisFontSize || 12 },
        splitLine: { show: false }
      }
    },
    parallelAxis: axes.map((axis, dim) =>
      axis.type === 'category'
        ? { dim, name: axis.name, type: 'category', data: axis.data }
        : { dim, name: axis.name, type: 'value', scale: true }
    ),
    series: series.map((item) => ({
      name: item.name,
      type: 'parallel',
      data: [item.values],
      smooth: !!setup.parallelSmooth,
      lineStyle: { width: setup.parallelLineWidth || 2, opacity: (setup.lineOpacity ?? 85) / 100 },
      emphasis: { lineStyle: { width: (setup.parallelLineWidth || 2) + 2, opacity: 1 } }
    }))
  }
}

/** 渲染靜態或動態資料的行 */
function renderingFn(list: unknown[]) {
  rows = list as ParallelRow[]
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
