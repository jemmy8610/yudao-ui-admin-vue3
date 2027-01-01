<!--
  主題河流：每行是「日期、數值、主題」，整形規則見 core/charts/statChartData.ts 的 buildThemeRiverData
  （日期無法識別、主題為空、負數的行跳過；某主題缺的日期補 0，ECharts 主題河流要求各主題日期對齊）。
  時間軸按日期顯示（YYYY-MM-DD），右側邊距留給主題標籤，標籤預設顯示在河道內
-->
<script lang="ts" setup>
import type { ThemeRiverRow } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { ThemeRiverChart } from 'echarts/charts'
import { SingleAxisComponent } from 'echarts/components'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/Echart'
import { buildThemeRiverData } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import {
  buildAxisStyle,
  buildColors,
  buildMargin,
  buildTitle,
  buildTooltip,
  encodeHTML
} from './stat-options'

// 宿主的 ECharts 按需註冊裡沒有主題河流和單軸，在本元件註冊；本元件非同步載入（見 registry.ts），不進首屏
echarts.use([ThemeRiverChart, SingleAxisComponent])

defineOptions({ name: 'WidgetThemeRiver' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: ThemeRiverRow[] = []
const options = ref<any>({ series: [] })

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  const setup = props.value!.setup
  const { data, names, invalid } = buildThemeRiverData(rows)
  if (invalid) {
    console.warn(`主題河流有 ${invalid} 行日期無法識別、主題為空或數值不是非負數，已跳過`)
  }
  const axisStyle = buildAxisStyle(setup)
  options.value = {
    color: buildColors(setup),
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, {
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: 'rgba(255,255,255,0.4)' } },
      formatter: (params) => {
        const list = Array.isArray(params) ? params : [params]
        if (!list.length) {
          return ''
        }
        const date = list[0].value?.[0]
        return [encodeHTML(date)]
          .concat(
            list.map(
              (item) => `${item.marker}${encodeHTML(item.value[2])}：${encodeHTML(item.value[1])}`
            )
          )
          .join('<br/>')
      }
    }),
    legend: {
      show: setup.isShowLegend !== false,
      data: names,
      top: 4,
      right: 8,
      type: 'scroll',
      textStyle: { color: setup.fontColor }
    },
    singleAxis: {
      ...buildMargin(setup),
      type: 'time',
      axisLabel: { ...axisStyle.axisLabel, formatter: '{yyyy}-{MM}-{dd}', hideOverlap: true },
      axisLine: axisStyle.axisLine,
      axisPointer: { animation: true, label: { show: true } },
      splitLine: { ...axisStyle.splitLine, show: setup.isShowSplitLine !== false }
    },
    series: [
      {
        type: 'themeRiver',
        data,
        // 標籤放在河道內側，過窄（主題少）時不溢位元件
        label: {
          show: setup.isShow !== false,
          position: 'inside',
          color: setup.fontColor,
          fontSize: setup.fontSize
        },
        emphasis: { focus: 'self' }
      }
    ]
  }
}

/** 渲染靜態或動態資料的行 */
function renderingFn(list: unknown[]) {
  rows = list as ThemeRiverRow[]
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
