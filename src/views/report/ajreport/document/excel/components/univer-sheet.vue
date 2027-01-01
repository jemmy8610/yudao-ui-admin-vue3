<script setup lang="ts">
/**
 * Excel 表格容器（Univer，上游跟進 AF.24）：設計器、後臺預覽、匿名分享三個入口共用。
 *
 * 表格執行時是外接的資源包，首次用到時才下載（見 document/utils/univer-runtime.ts）；本元件只透過它暴露的介面操作表格，
 * 宿主的包裡沒有 Univer。圖表由宿主的 ECharts 畫在執行時提供的浮動容器裡（見 excelChart.ts）。
 * 元件解除安裝、重建表格時銷燬 Univer 例項與各圖表例項。
 * 檢視（view）顯示的是服務端展開資料集後的工作簿快照（公式格只帶重算值，瀏覽器不重算）；設計器（edit）讀寫模板快照。
 */
import type {
  AjExcelChart,
  UniverCellInfo,
  UniverHandle,
  UniverMountOptions
} from '@/views/report/ajreport/document/utils'

import echarts from '@/plugins/echarts'
import { loadUniverRuntime } from '@/views/report/ajreport/document/utils'

import { refreshChartOptions, toEChartsOption } from './excel-chart'
import { AJ_SHEETS_CONTRACT_OPTIONS } from './univer-workbench'

defineOptions({ name: 'AjUniverSheet' })

const emit = defineEmits<{
  ready: []
  error: [error: Error]
  selection: [cell: UniverCellInfo] // 選區變化（設計器）
  drop: [cell: { row: number; column: number; sheetId: string }] // 外部元素拖放到單元格上（設計器的欄位拖入）
  'chart-click': [chartId: string] // 點選了圖表（設計器）
}>()

const containerRef = ref<HTMLElement>()
const loading = ref(false)
const errorMessage = ref('')

let handle: UniverHandle | null = null
// 當前表格掛載的節點：每次建立各用一個子節點，銷燬時連同節點一起移除
let mountElement: HTMLElement | null = null
// 元件是否已解除安裝：解除安裝後才完成的建立直接銷燬
let destroyed = false

/** 在元件內顯示載入失敗的提示並通知宿主；返回統一成 Error 的失敗原因，由呼叫方繼續丟擲 */
function fail(error: unknown) {
  const failure = error instanceof Error ? error : new Error(String(error))
  errorMessage.value = failure.message
  emit('error', failure)
  return failure
}

/** 在圖表容器裡用 ECharts 畫圖；返回給執行時的控制代碼負責更新與銷燬 */
function renderChart(
  element: HTMLElement,
  chart: AjExcelChart,
  context: { mode: 'edit' | 'view'; chartId: string }
) {
  const instance = echarts.init(element)
  const draw = (next: AjExcelChart) => {
    try {
      // 按圖表設定裡的單元格資料、標題行列、轉置與系列順序重新生成系列再畫，不用設定裡快取的舊系列
      instance.setOption(toEChartsOption(refreshChartOptions(next.chartOptions ?? {})), true)
    } catch (error) {
      console.warn(`[AjUniverSheet] 圖表 ${context.chartId} 繪製失敗`, error)
    }
  }
  draw(chart)
  const observer = new ResizeObserver(() => instance.resize())
  observer.observe(element)
  const onClick = () => emit('chart-click', context.chartId)
  if (context.mode === 'edit') {
    element.addEventListener('click', onClick)
  }
  return {
    update: draw,
    dispose: () => {
      observer.disconnect()
      element.removeEventListener('click', onClick)
      instance.dispose()
    }
  }
}

/** 銷燬當前表格 */
async function destroy() {
  const current = handle
  handle = null
  if (current) {
    try {
      current.dispose()
    } catch (error) {
      console.warn('[AjUniverSheet] 銷燬表格失敗', error)
    }
  }
  mountElement?.remove()
  mountElement = null
}

/**
 * 建立表格
 *
 * @param snapshot Univer 工作簿快照；為空時新建空工作簿
 * @param options mode 為 edit（設計器）或 view（只讀檢視）；hideHeaders 隱藏行號列標
 */
async function create(
  snapshot: Record<string, any> | null,
  options: Pick<UniverMountOptions, 'mode' | 'hideHeaders'> = {}
) {
  await destroy()
  loading.value = true
  errorMessage.value = ''
  try {
    // 1. 載入外接執行時（首次下載，之後複用）
    const runtime = await loadUniverRuntime()
    if (destroyed || !containerRef.value) {
      return
    }
    // 2. 掛到新的子節點上建立工作簿；建立失敗時移除節點
    const element = document.createElement('div')
    element.style.cssText = 'width:100%;height:100%'
    containerRef.value.appendChild(element)
    mountElement = element
    let created: UniverHandle
    try {
      created = await runtime.mountWorkbook(element, snapshot, {
        ...options,
        // AJ 合同由宿主傳入（見 univerWorkbench.ts）
        ...AJ_SHEETS_CONTRACT_OPTIONS,
        renderChart,
        onSelection: (cell) => emit('selection', cell),
        onDrop: (cell) => emit('drop', cell)
      })
    } catch (error) {
      element.remove()
      throw error
    }
    // 3. 建立期間已離開頁面：解除安裝時的銷燬拿不到這個例項，在這裡銷燬
    if (destroyed) {
      created.dispose()
      element.remove()
      return
    }
    handle = created
    emit('ready')
  } catch (error) {
    throw fail(error)
  } finally {
    loading.value = false
  }
}

/** 表格尚未建立（或已銷燬）時拋錯 */
function requireHandle() {
  if (!handle) {
    throw new Error('Excel 表格尚未就緒')
  }
  return handle
}

/** 當前工作簿的快照（設計器儲存用） */
function getSnapshot() {
  return requireHandle().save()
}

/** 提交正在編輯的單元格（同按回車）；不在編輯時什麼也不做 */
async function endEditing() {
  await handle?.endEditing()
}

/** 當前選中的單元格 */
function getActiveCell() {
  return handle?.getActiveCell() ?? null
}

/** 設定單元格的值 */
function setCellValue(row: number, column: number, value: any) {
  return requireHandle().setCellValue(row, column, value)
}

/** 設定單元格的自定義屬性 */
function setCellCustom(row: number, column: number, patch: Record<string, any>) {
  return requireHandle().setCellCustom(row, column, patch)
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

/** 解除安裝 */
onBeforeUnmount(() => {
  destroyed = true
  destroy()
})

defineExpose({
  create,
  destroy,
  getSnapshot,
  endEditing,
  getActiveCell,
  setCellValue,
  setCellCustom,
  getSelectionRange,
  getRangeValues,
  listCharts,
  addChart,
  updateChart,
  removeChart
})
</script>

<template>
  <div v-loading="loading" class="relative wh-full">
    <!-- 表格直接掛在宿主頁面裡（不再用 iframe）：執行時的樣式都帶 univer- 字首，不影響宿主 -->
    <div ref="containerRef" class="aj-univer-sheet wh-full"></div>
    <ElAlert
      v-if="errorMessage"
      class="absolute left-16px right-16px top-16px z-10 !w-auto"
      type="error"
      show-icon
      :closable="false"
      :title="errorMessage"
    />
  </div>
</template>
