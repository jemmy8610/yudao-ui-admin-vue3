<!--
  樹圖：靜態資料、動態資料都是「節點編號、父節點編號、名稱、數值」的行，父節點為空或 0 時為根。
  建樹複用表格樹形行的規則（見 texts/tableTree.ts）：缺父的行升為根、環斷開、重複編號掛成葉子，都不丟行。
  ECharts 樹圖只有一個根：資料裡有多個根時，掛到「根節點名稱」配置的虛擬根下
-->
<script lang="ts" setup>
import { TreeChart } from 'echarts/charts'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/Echart'
import {
  toName,
  toNumber
} from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

import { useFlowChartData } from './use-flow-chart-data'
import { buildTreeRows, nestTreeRows } from '../texts/table-tree'
import { buildColors, buildTitle, buildTooltip, encodeHTML } from '../stat/stat-options'

// 宿主的 ECharts 按需註冊裡沒有樹圖，在本元件註冊；本元件非同步載入（見 registry.ts），不進首屏
echarts.use([TreeChart])

defineOptions({ name: 'WidgetTree' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

interface TreeNode {
  name: string
  value?: number
  children?: TreeNode[]
}

const LABEL_POSITION = {
  LR: ['left', 'right'],
  RL: ['right', 'left'],
  TB: ['top', 'bottom'],
  BT: ['bottom', 'top']
} // 各方向下，有子節點的標籤、葉子標籤的位置

let roots: TreeNode[] = []
const options = ref<any>({ series: [] })

/** 提示：從根到當前節點的路徑，有數值時帶上數值 */
function tooltipFormatter(params) {
  const path = (params.treeAncestors || [])
    .slice(1)
    .map((item) => item.name)
    .join(' / ')
  const value = params.value === undefined || params.value === null ? '' : `：${params.value}`
  return encodeHTML(`${path || params.name}${value}`)
}

/** 按當前配置重新整理圖表 options */
function editorOptions() {
  const setup = props.value!.setup
  const colors = buildColors(setup)
  const radial = setup.treeLayout === 'radial'
  const orient = setup.treeOrient in LABEL_POSITION ? setup.treeOrient : 'LR'
  const [labelPosition, leafPosition] = radial ? [undefined, undefined] : LABEL_POSITION[orient]
  const depth = Number(setup.treeInitialDepth)
  const data = roots.length > 1 ? [{ name: setup.treeRootName || '全部', children: roots }] : roots
  options.value = {
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, { formatter: tooltipFormatter }),
    series: [
      {
        type: 'tree',
        data,
        layout: radial ? 'radial' : 'orthogonal',
        orient,
        // ECharts 只有正交佈局支援折線，徑向佈局固定曲線
        edgeShape: !radial && setup.treeEdgeShape === 'polyline' ? 'polyline' : 'curve',
        // 小於 0 或未配置時全部展開
        initialTreeDepth: Number.isInteger(depth) && depth >= 0 ? depth : -1,
        expandAndCollapse: setup.treeExpand !== false,
        roam: !!setup.treeRoam,
        symbolSize: setup.treeSymbolSize ?? 8,
        left: setup.marginLeft,
        right: setup.marginRight,
        top: setup.marginTop,
        bottom: setup.marginBottom,
        itemStyle: colors.length ? { color: colors[0], borderColor: colors[0] } : undefined,
        lineStyle: { color: setup.treeLineColor || '#4a6b8a', width: 1.5 },
        label: {
          show: setup.isShow !== false,
          position: labelPosition,
          color: setup.fontColor,
          fontSize: setup.fontSize,
          formatter: (params) =>
            setup.isShowValue && params.value !== undefined && params.value !== null
              ? `${params.name}\n${params.value}`
              : params.name
        },
        leaves: { label: { position: leafPosition } },
        emphasis: { focus: 'descendant' }
      }
    ]
  }
}

/** 靜態資料和動態資料（已整理成行陣列，見 useFlowChartData）按同一規則建樹；名稱為空時用節點編號 */
function renderingFn(rows: unknown[]) {
  const treeRows = buildTreeRows(rows, { idKey: 'id', parentKey: 'parent' }).rows
  roots = nestTreeRows<TreeNode>(treeRows, (item) => {
    const value = toNumber(item.row && item.row.value)
    const node: TreeNode = { name: toName(item.row && item.row.name) || item.key }
    if (Number.isFinite(value)) {
      node.value = value
    }
    return node
  })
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
