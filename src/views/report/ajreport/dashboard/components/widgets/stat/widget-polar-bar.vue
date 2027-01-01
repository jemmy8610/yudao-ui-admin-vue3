<!--
  極座標柱：每行是「名稱、數值」，整形見 core/charts/statChartData.ts 的 buildPolarBarData（數值不是數字的保留位置、柱子為空）。
  方向：徑向（每個名稱佔一個角度扇區，柱子從內向外）或環形（每個名稱一圈，柱子沿圓周）。
  徑向刻度預設放在 0° 方向並隱藏與柱子重疊的分隔線，避免刻度文字壓在柱子上
-->
<script lang="ts" setup>
import type { PolarBarRow } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { Echart } from '@/components/Echart'
import { buildPolarBarData } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import { buildColors, buildTitle, buildTooltip, encodeHTML } from './stat-options'

// 柱狀圖、極座標系已全域性註冊，本元件不額外註冊圖型

defineOptions({ name: 'WidgetPolarBar' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: PolarBarRow[] = []
const options = ref<any>({ series: [] })

/** 數字框清空時為 undefined（按資料自動） */
function toMax(value: unknown) {
  return value === null || value === undefined || value === '' || !(Number(value) > 0)
    ? undefined
    : Number(value)
}

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  const setup = props.value!.setup
  const { categories, values } = buildPolarBarData(rows)
  const colors = buildColors(setup)
  const radial = setup.polarDirection !== 'ring' // 預設徑向
  const labelColor = setup.axisLabelColor || '#c0c4cc'
  const lineColor = setup.axisLineColor || '#5b6b7f'
  const showValueAxis = setup.isShowValueAxis !== false
  const categoryAxis = {
    type: 'category',
    data: categories,
    axisLabel: { color: labelColor, fontSize: setup.axisFontSize || 12, interval: 0 },
    axisLine: { lineStyle: { color: lineColor } },
    axisTick: { show: false }
  }
  const valueAxis = {
    type: 'value',
    max: toMax(setup.polarMax),
    axisLabel: { show: showValueAxis, color: labelColor, fontSize: 10, margin: 4 },
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: {
      show: setup.isShowSplitLine !== false,
      lineStyle: { color: setup.splitLineColor || 'rgba(255,255,255,0.12)' }
    }
  }
  options.value = {
    color: colors,
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, {
      formatter: (params) => `${encodeHTML(params.name)}：${encodeHTML(params.value)}`
    }),
    polar: {
      radius: [(setup.polarInnerRadius ?? 15) + '%', (setup.polarOuterRadius ?? 72) + '%'],
      center: ['50%', '55%']
    },
    // 徑向：角度軸為分類、半徑軸為數值，數值刻度放在 0° 一側；環形：半徑軸為分類、角度軸為數值
    angleAxis: radial ? { ...categoryAxis, startAngle: 90 } : { ...valueAxis, startAngle: 90 },
    radiusAxis: radial
      ? { ...valueAxis, axisLabel: { ...valueAxis.axisLabel, inside: false } }
      : categoryAxis,
    series: [
      {
        type: 'bar',
        coordinateSystem: 'polar',
        data: values.map((value, index) => ({
          value,
          itemStyle: { color: colors.length ? colors[index % colors.length] : undefined }
        })),
        barWidth: (setup.polarBarWidth ?? 60) + '%',
        roundCap: setup.polarRoundCap !== false,
        label: {
          show: !!setup.isShowValue,
          position: radial ? 'end' : 'middle',
          color: setup.fontColor,
          fontSize: setup.fontSize
        }
      }
    ]
  }
}

/** 渲染靜態或動態資料的行 */
function renderingFn(list: unknown[]) {
  rows = list as PolarBarRow[]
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
