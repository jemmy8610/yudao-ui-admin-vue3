<script setup lang="ts">
/**
 * Excel 設計器工作臺容器（yudao-univer Workbench，資源包的 sheets-workbench 入口）：只給設計器用。
 *
 * 介面與 univer-sheet.vue 相同（快照、單元格、圖表），另有欄位樹（setDatasets）、合同摘要（summarize，宿主側計算）。
 * 圖表同樣由宿主的 ECharts 畫在執行時提供的浮動容器裡；每次 create 都銷燬舊例項、整個工作簿重新掛載（匯入 xlsx 也一樣）。
 * 掛載是非同步的：用序號丟棄晚到的例項（重複建立、離開頁面時）。工作臺樣式按元件掛上、離開時釋放（引用計數見 univerWorkbench.ts）。
 */
import type { AjExcelChart, UniverCellInfo } from '@/views/report/ajreport/document/utils'
import type {
  UniverWorkbenchBlocked,
  UniverWorkbenchContractSummary,
  UniverWorkbenchDataset,
  UniverWorkbenchHandle,
  UniverWorkbenchRuntime
} from '../../components/univer-workbench'

import echarts from '@/plugins/echarts'

import { refreshChartOptions, toEChartsOption } from '../../components/excel-chart'
import {
  AJ_WORKBENCH_OPTIONS,
  attachUniverWorkbenchStyle,
  loadUniverWorkbench,
  summarizeContract
} from '../../components/univer-workbench'

defineOptions({ name: 'AjUniverSheetWorkbench' })

const emit = defineEmits<{
  ready: [info: { version: string }]
  error: [error: Error]
  selection: [cell: UniverCellInfo]
  'chart-click': [chartId: string]
  blocked: [info: UniverWorkbenchBlocked]
}>()

const containerRef = ref<HTMLElement>()
const loading = ref(false)
const errorMessage = ref('')

let runtime: UniverWorkbenchRuntime | null = null
let handle: UniverWorkbenchHandle | null = null
let mountElement: HTMLElement | null = null
// 進行中的掛載：再次 create、銷燬時中止，已中止的掛載完成後直接銷燬
let mountAbort: AbortController | null = null
let releaseStyle: (() => void) | null = null // 釋放工作臺樣式；離開頁面時呼叫
let unmounted = false

/** 記錄錯誤並通知父元件 */
function fail(error: unknown) {
  const failure = error instanceof Error ? error : new Error(String(error))
  errorMessage.value = failure.message
  emit('error', failure)
  return failure
}

/** 在圖表容器裡用 ECharts 畫圖（同 univer-sheet.vue，設計器裡點選圖表選中） */
function renderChart(element: HTMLElement, chart: AjExcelChart, context: { chartId: string }) {
  const instance = echarts.init(element)
  const draw = (next: AjExcelChart) => {
    try {
      instance.setOption(toEChartsOption(refreshChartOptions(next.chartOptions ?? {})), true)
    } catch (error) {
      console.warn(`[AjUniverSheetWorkbench] 圖表 ${context.chartId} 繪製失敗`, error)
    }
  }
  draw(chart)
  const observer = new ResizeObserver(() => instance.resize())
  observer.observe(element)
  const onClick = () => emit('chart-click', context.chartId)
  element.addEventListener('click', onClick)
  return {
    update: draw,
    dispose: () => {
      observer.disconnect()
      element.removeEventListener('click', onClick)
      instance.dispose()
    }
  }
}

/** 銷燬工作臺 */
function destroy() {
  mountAbort?.abort()
  mountAbort = null
  const current = handle
  handle = null
  if (current) {
    try {
      current.dispose()
    } catch (error) {
      console.warn('[AjUniverSheetWorkbench] 銷燬工作臺失敗', error)
    }
  }
  mountElement?.remove()
  mountElement = null
}

/**
 * 建立工作臺（整個工作簿掛載）
 *
 * @param snapshot 工作簿快照；為空時新建空工作簿
 * @param datasets 左欄欄位樹
 */
async function create(snapshot: Record<string, any> | null, datasets: UniverWorkbenchDataset[]) {
  destroy()
  const signal = (mountAbort = new AbortController()).signal
  loading.value = true
  errorMessage.value = ''
  try {
    // 樣式按元件掛一次：併發建立時多掛的、離開後才掛上的立即釋放
    if (!releaseStyle) {
      const release = await attachUniverWorkbenchStyle()
      if (unmounted || releaseStyle) {
        release()
      } else {
        releaseStyle = release
      }
    }
    const loaded = await loadUniverWorkbench()
    if (signal.aborted || !containerRef.value) {
      return
    }
    runtime = loaded.runtime
    const element = document.createElement('div')
    element.style.cssText = 'width:100%;height:100%'
    containerRef.value.appendChild(element)
    mountElement = element
    let created: UniverWorkbenchHandle
    try {
      created = await runtime.mountWorkbench(element, snapshot, {
        // AJ 合同由宿主傳入（見 univerWorkbench.ts）
        ...AJ_WORKBENCH_OPTIONS,
        datasets,
        renderChart,
        onSelection: (cell) => emit('selection', cell),
        onBlocked: (info) => emit('blocked', info)
      })
    } catch (error) {
      element.remove()
      if (mountElement === element) {
        mountElement = null
      }
      throw error
    }
    if (signal.aborted) {
      created.dispose()
      element.remove()
      return
    }
    handle = created
    emit('ready', { version: loaded.manifest.version })
  } catch (error) {
    if (!signal.aborted) {
      throw fail(error)
    }
  } finally {
    if (!signal.aborted) {
      loading.value = false
    }
  }
}

/** 取工作臺例項，未就緒時報錯 */
function requireHandle() {
  if (!handle) {
    throw new Error('Excel 工作臺尚未就緒')
  }
  return handle
}

/** 當前工作簿的快照 */
function getSnapshot() {
  return requireHandle().save()
}

/** 結束單元格編輯 */
async function endEditing() {
  await handle?.endEditing()
}

/** 設定左欄的資料集 */
function setDatasets(datasets: UniverWorkbenchDataset[]) {
  return handle?.setDatasets(datasets)
}

/** 快照的合同摘要（宿主側計算）；不傳快照時取當前工作簿 */
function summarize(snapshot?: Record<string, any>): UniverWorkbenchContractSummary {
  return summarizeContract(snapshot ?? requireHandle().save())
}

/** 工作臺不開放的能力 */
function getBlocked() {
  return handle?.getBlocked() ?? []
}

/** 當前選中的單元格 */
function getActiveCell() {
  return handle?.getActiveCell() ?? null
}

/** 設定單元格的值 */
function setCellValue(row: number, column: number, value: any) {
  return requireHandle().setCellValue(row, column, value)
}

/** 當前選區 */
function getSelectionRange() {
  return handle?.getSelectionRange() ?? null
}

/** 讀取區域內單元格的值 */
function getRangeValues(
  sheetId: string,
  range: { row: [number, number]; column: [number, number] }
) {
  return requireHandle().getRangeValues(sheetId, range)
}

/** 查詢圖表列表 */
function listCharts() {
  return handle?.listCharts() ?? []
}

/** 新增圖表 */
function addChart(
  chart: AjExcelChart,
  box: { left: number; top: number; width: number; height: number }
) {
  return requireHandle().addChart(chart, box)
}

/** 更新圖表 */
function updateChart(id: string, chart: AjExcelChart) {
  return requireHandle().updateChart(id, chart)
}

/** 刪除圖表 */
function removeChart(id: string) {
  return requireHandle().removeChart(id)
}

/** 工作臺例項，未掛載時為 null */
function getHandle() {
  return handle
}

/** 右側屬性面板（Univer 側欄）是否顯示；未掛載時為 false */
function isInspectorOpen() {
  return handle?.isInspectorOpen() ?? false
}

/** 顯示或隱藏右側屬性面板 */
function setInspectorOpen(open: boolean) {
  return handle?.setInspectorOpen(open)
}

/** 離開頁面：銷燬例項、釋放工作臺樣式；還在進行的掛載完成後直接銷燬、釋放 */
onBeforeUnmount(() => {
  unmounted = true
  destroy()
  releaseStyle?.()
  releaseStyle = null
})

defineExpose({
  create,
  destroy,
  getSnapshot,
  endEditing,
  setDatasets,
  summarize,
  getBlocked,
  getActiveCell,
  setCellValue,
  getSelectionRange,
  getRangeValues,
  listCharts,
  addChart,
  updateChart,
  removeChart,
  getHandle,
  isInspectorOpen,
  setInspectorOpen
})
</script>

<template>
  <div v-loading="loading" class="relative wh-full">
    <div ref="containerRef" class="aj-univer-sheet-workbench wh-full"></div>
    <ElAlert
      v-if="errorMessage"
      class="absolute left-16px right-16px top-16px z-10 !w-auto"
      type="error"
      show-icon
      :closable="false"
      :title="errorMessage"
    >
      <slot name="error"></slot>
    </ElAlert>
  </div>
</template>
