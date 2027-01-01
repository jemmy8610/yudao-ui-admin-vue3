<!--
  旭日圖：與矩形樹圖同為「路徑、數值」的行（路徑用 / 分隔各級），直接複用 core/charts/flowChartData.ts 的 buildTreemapData
  （同一路徑相加，父級為自身數值與子級之和；空段忽略）。數值為 0 的分支保留在資料裡，扇區角度為 0
-->
<script lang="ts" setup>
import type { TreemapRow } from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

import { SunburstChart } from 'echarts/charts'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/Echart'
import { buildTreemapData } from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

import { useFlowChartData } from './use-flow-chart-data'
import { buildColors, buildTitle, buildTooltip, encodeHTML } from '../stat/stat-options'

// 宿主的 ECharts 按需註冊裡沒有旭日圖，在本元件註冊；本元件非同步載入（見 registry.ts），不進首屏
echarts.use([SunburstChart])

defineOptions({ name: 'WidgetSunburst' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

const SUNBURST_SORT = { desc: 'desc', asc: 'asc', none: null } // 「排序」配置對應 ECharts sunburst 的 sort

let data: ReturnType<typeof buildTreemapData> = []
const options = ref<any>({ series: [] })

/** 提示：完整路徑、數值和占上一級的百分比 */
function tooltipFormatter(params) {
  const path = (params.treePathInfo || [])
    .slice(1)
    .map((item) => item.name)
    .join(' / ')
  const info = params.treePathInfo || []
  const parent = info[info.length - 2]
  const parentValue = parent ? Number(parent.value) : 0
  const percent =
    parentValue > 0 ? `（占上級 ${((Number(params.value) / parentValue) * 100).toFixed(1)}%）` : ''
  return encodeHTML(`${path || params.name}：${params.value}${percent}`)
}

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  const setup = props.value!.setup
  const inner = Math.min(Math.max(Number(setup.sunburstInnerRadius ?? 12), 0), 80)
  options.value = {
    color: buildColors(setup),
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, { formatter: tooltipFormatter }),
    series: [
      {
        type: 'sunburst',
        data,
        radius: [inner + '%', (setup.sunburstOuterRadius ?? 88) + '%'],
        center: ['50%', '55%'],
        sort: setup.sunburstSort in SUNBURST_SORT ? SUNBURST_SORT[setup.sunburstSort] : 'desc',
        // 下鑽關閉時點選不放大，整張圖固定顯示全部層級
        nodeClick: setup.sunburstDrill ? 'rootToNode' : false,
        label: {
          show: setup.isShow !== false,
          color: setup.fontColor,
          fontSize: setup.fontSize,
          minAngle: 8,
          rotate: 'radial',
          formatter: setup.isShowValue ? '{b}\n{c}' : '{b}'
        },
        itemStyle: {
          borderColor: setup.sunburstBorderColor || '#0e1a2b',
          borderWidth: setup.sunburstBorderWidth ?? 1
        },
        emphasis: { focus: 'ancestor' }
      }
    ]
  }
}

/** 渲染靜態或動態資料的行 */
function renderingFn(rows: unknown[]) {
  data = buildTreemapData(rows as TreemapRow[])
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
