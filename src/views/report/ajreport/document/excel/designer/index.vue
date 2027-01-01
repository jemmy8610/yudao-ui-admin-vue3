<!-- Excel 報表設計器（移植自 AJ-Report excelreport/designer） -->
<!--
 * @Author: lide1202@hotmail.com
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   lide1202@hotmail.com
 * @Last Modified time: 2021-3-13 11:04:24
 *
 * 表格引擎是 Univer（上游跟進 AF.24，原為 Luckysheet），本頁面只透過 UniverSheet 暴露的方法操作表格；
 * 報表內容是 Univer 工作簿快照，單元格的擴充套件屬性在單元格 custom 裡，檢視設定在工作簿 custom 裡。
 * 預設用通用資源包 sheets-workbench 入口的 yudao-univer 工作臺（workbench-designer.vue）；地址帶 designer=classic 時用本頁面
 * （經典設計器，同一資源包的經典入口），兩者儲存的內容相同。
 * 預覽、匯出（xlsx、pdf、docx）都在檢視器裡由服務端按庫裡儲存的內容展開資料集後生成；瀏覽器不取數、不展開資料集。
 * 匯入 xlsx 見 xlsx-import-form.vue：服務端或瀏覽器處理（資源包開放時），解析成功即替換整個工作簿；匯入與儲存互斥。
 * Excel 報表儲存時按報表編碼新增或更新，帶版本號做樂觀鎖，另帶詳情返回的 reportId（防報表刪除後同編碼重建被舊設計器覆蓋，同 Word、PDF 報表）。
 !-->
<script lang="ts" setup>
// 不能叫 draggable：unplugin-vue-components 會把它解析成宿主 src/components/Draggable，覆蓋這裡的匯入
// 用 vue-draggable-plus 的 ESM 元件：vuedraggable 的 UMD 包載入時會呼叫 Function()，觸發 CSP 的 eval 攔截
import type { SortableEvent } from 'vue-draggable-plus'
import type { AjDataSetCodeRespVO, AjDataSetRespVO } from '@/api/report/ajreport/data-set'
import type { AjDocumentDesignReqVO, AjDocumentDesignRespVO } from '@/api/report/ajreport/document'
import type { AjExcelChart, UniverCellInfo } from '@/views/report/ajreport/document/utils'
import type { AjExcelViewConfig } from '../components/view-config'

import { VueDraggable as AjFieldDraggable } from 'vue-draggable-plus'

import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import { getDataSetByCode, getSimpleDataSetList } from '@/api/report/ajreport/data-set'
import { designDocument, getDocumentDesign } from '@/api/report/ajreport/document'
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@/utils/constants'
import { getReportPagePath } from '@/views/report/ajreport/utils'

import {
  createChartOptions,
  newChartId,
  rangeText,
  refreshChartOptions
} from '../components/excel-chart'
import { UniverSheet } from '../components'
import XlsxImportForm from './modules/xlsx-import-form.vue'
import { blankChartData, readSeriesChartData } from '../components/xlsx-native'
import { getViewConfig, listSheets, parseSnapshot, setViewConfig } from '../components/view-config'

const ViewConfigDialog = defineAsyncComponent(() => import('./modules/view-config-dialog.vue'))
const ChartPanel = defineAsyncComponent(() => import('./modules/chart-panel.vue'))
const WorkbenchDesigner = defineAsyncComponent(() => import('./modules/workbench-designer.vue'))

defineOptions({ name: 'AjExcelDesigner' })

const route = useRoute()
const router = useRouter()
const message = useMessage()
const { t } = useI18n()

const designerMode: 'workbench' | 'classic' =
  route.query.designer === 'classic' ? 'classic' : 'workbench' // 用哪個設計器：開啟時決定，切換時整頁重新開啟

const hasDesignPermission = checkPermi([AJ_PERMISSION.DOCUMENT.design])
const reportCode = route.query.reportCode as string | undefined

const frameRef = ref<InstanceType<typeof UniverSheet>>()
const importRef = ref<InstanceType<typeof XlsxImportForm>>()
const ready = ref(false) // 表格已按詳情（或匯入）建立成功：之前不允許儲存、匯入，避免詳情返回後覆蓋匯入或儲存空工作簿
const saving = ref(false)
const importing = ref(false)
const reportName = ref('') // 報表管理裡的報表名稱，顯示在工具欄
const activeTab = ref('first') // 右側面板當前的頁籤：first 單元格、chart 圖表
// 當前選中的圖表（點選表格裡的圖表選中）；沒有選中時不顯示圖表頁籤
const currentChart = ref<AjExcelChart | null>(null)
// 報表版本號：取自詳情（還沒有儲存過內容時也有，可能是 0，0 是合法值），改基本資訊和儲存設計共用；儲存必須帶回做樂觀鎖，儲存成功後更新為返回的新版本號
let excelVersion: number | null = null
// 詳情返回的報表編號：儲存時帶回，報表刪除後同編碼重建時後端拒絕舊頁面的儲存；載入失敗時為空，不允許儲存
let reportId: number | null = null

const dataSetOptions = ref<AjDataSetRespVO[]>([]) // 可選的資料集（僅開啟的）
const dataSetVisible = ref(false)
const dataSetSelection = ref<AjDataSetRespVO[]>([])
/** 已加入的資料集；unavailable 表示已登記但不在可選列表（已停用或不可選），只保留繫結，不載入欄位與引數 */
type BoundDataSet = AjDataSetCodeRespVO & { sampleFields: string[]; unavailable?: boolean }
const dataSet = ref<BoundDataSet[]>([]) // 已加入的資料集，含欄位與引數
let savedSetParam: Record<string, any> = {} // 庫裡儲存的查詢引數：不可選的資料集儲存時原樣帶回
const activeNames = ref<string[]>([])
// 檢視設定：開啟時從工作簿快照的 custom 取出，儲存時寫回；沒有設定時不寫，同舊報表
const viewConfig = ref<AjExcelViewConfig>({})
const viewConfigVisible = ref(false)
const viewConfigLoaded = ref(false) // 首次開啟時才渲染（載入）彈窗元件，之後關閉時保留
const sheets = ref<{ id: string; name: string }[]>([]) // 開啟檢視設定時表格裡的工作表，展示分頁選擇用
// 當前正在拖拽的欄位佔位符，如 #{資料集編碼.欄位}；拖拽結束後清空
let draggableFieldLabel: string | null = null

const cellForm = reactive({
  coordinate: '',
  value: '',
  r: 0,
  c: 0,
  auto: false,
  autoIsShow: false,
  dynamic: false, // 是否動態單元格（含 #{ 佔位符）
  merged: false, // 是否合併單元格（合併的動態單元格只支援縱向擴充套件、不分組）
  expand: 'v', // 擴充套件方向：v 縱向、h 橫向
  group: false, // 是否分組
  hideIf: '' // 隱藏行條件
})

/**
 * 匯入 xlsx：按解析出的工作簿快照（服務端或瀏覽器處理，不落庫）重建表格、替換當前內容；使用者點儲存才寫庫。
 * 檢視設定、已加入的資料集保持不變。正在儲存、表格未就緒時不替換；匯入的工作簿掛載失敗時恢復匯入前的內容（含未儲存的修改）
 */
async function applyImport(snapshot: Record<string, any>): Promise<boolean> {
  if (saving.value || !ready.value) {
    message.warning('正在儲存或表格還沒就緒，請稍後再匯入')
    return false
  }
  let previous: Record<string, any> | null = null
  try {
    await frameRef.value!.endEditing()
    previous = frameRef.value!.getSnapshot()
  } catch {
    // 當前沒有可用的表格（如上次載入失敗）：掛載失敗時沒有可恢復的內容
    previous = null
  }
  if (await createSheet(snapshot)) {
    return true
  }
  if (previous && (await createSheet(previous))) {
    message.error('匯入的工作簿沒能顯示出來，已恢復匯入前的內容')
  }
  return false
}

/** 返回：有上一頁時後退，否則回到資料包表列表 */
function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push({ name: 'ReportAjDocument' })
  }
}

/** 載入已儲存的設計：建立表格，再加入已引用且仍開啟的資料集 */
async function design() {
  if (!reportCode) {
    message.error('缺少報表編碼 reportCode')
    return
  }
  // 按報表編碼取詳情（沒有儲存過內容時只有報表基本資訊）
  let data: AjDocumentDesignRespVO | null
  try {
    data = await getDocumentDesign(reportCode)
  } catch {
    // 請求失敗時宿主已提示；不建立空表格，避免誤儲存覆蓋
    return
  }
  // 介面按庫裡報表的型別返回內容：不是 Excel 報表時不能當工作簿開啟
  if (!data?.reportId || data.reportType !== AJ_REPORT_TYPE.EXCEL) {
    message.error('報表不存在或不是 Excel 報表')
    return
  }
  reportId = data.reportId
  excelVersion = data.version ?? null
  reportName.value = data.reportName ?? ''
  // 還沒有儲存過內容時為空，表格新建一個空工作簿
  let snapshot: Record<string, any> | null
  try {
    snapshot = parseSnapshot(data.content)
  } catch {
    // 內容不是工作簿快照：不建立表格，避免誤儲存覆蓋
    message.error('報表內容格式不正確，無法載入')
    return
  }
  viewConfig.value = getViewConfig(snapshot) ?? {}
  savedSetParam = parseSetParam(data.setParam)
  for (const code of data.setCodes ?? []) {
    // 可選（開啟）的資料集載入欄位與引數；不在可選列表或載入失敗的，保留繫結、標為不可選，不載入欄位
    const available = dataSetOptions.value.some((option) => option.code === code)
    if (!available || !(await addDataSet(code))) {
      addUnavailableDataSet(code)
    }
  }
  // 資料集都載入完再建立表格（同工作臺）：ready 之後才能儲存，避免未載入完的繫結、引數被儲存覆蓋
  await createSheet(snapshot)
}

/** 解析庫裡儲存的查詢引數；不是 JSON 物件時按空處理 */
function parseSetParam(setParam?: string) {
  try {
    const value = setParam ? JSON.parse(setParam) : {}
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

/** 加入已登記但不可選的資料集：只有編碼，不能拖入新欄位；儲存時連同儲存的查詢引數原樣帶回 */
function addUnavailableDataSet(code: string) {
  if (dataSet.value.some((item) => item.code === code)) {
    return
  }
  dataSet.value.push({ code, name: code, type: '', sampleFields: [], unavailable: true })
  activeNames.value = [...activeNames.value, code]
}

/** 初始化表格（匯入 xlsx 後同樣）：重建時取消圖表的選中；建立成功才就緒（ready），返回是否建立成功 */
async function createSheet(snapshot: Record<string, any> | null) {
  currentChart.value = null
  activeTab.value = 'first'
  ready.value = false
  try {
    await frameRef.value!.create(snapshot, { mode: 'edit' })
    ready.value = true
    return true
  } catch (error) {
    // 載入失敗時 UniverSheet 已在元件內給出提示
    console.error(error)
    return false
  }
}

/** 選區變化：右側顯示當前單元格的值與擴充套件屬性（在單元格的 custom 裡） */
function handleSelection(cell: UniverCellInfo) {
  const text = String(cell.value ?? '')
  cellForm.coordinate = cell.row + ',' + cell.column
  cellForm.r = cell.row
  cellForm.c = cell.column
  cellForm.value = cell.formula || text
  cellForm.autoIsShow = true
  // 靜態資料（不含 #{ 佔位符）的單元格才可自動擴充套件
  cellForm.auto = !text.includes('#{') && cell.custom.auto == '1'
  // 動態單元格的擴充套件方式
  cellForm.dynamic = text.includes('#{')
  cellForm.merged = cell.merged
  cellForm.expand = cell.custom.expand === 'h' ? 'h' : 'v'
  cellForm.group = cell.custom.group == '1'
  cellForm.hideIf = cell.custom.hideIf ?? ''
  if (activeTab.value !== 'chart') {
    activeTab.value = 'first'
  }
}

/** 欄位拖放到單元格上：寫入佔位符 */
function handleDrop(cell: { row: number; column: number }) {
  if (!draggableFieldLabel) {
    return
  }
  frameRef.value?.setCellValue(cell.row, cell.column, draggableFieldLabel)
}

/** 開始拖拽欄位：記下要寫進單元格的佔位符 */
function onDragStart(setCode: string, evt: SortableEvent) {
  const dataset = dataSet.value.find((item) => item.code === setCode)
  // 列名稱：優先按拖拽起點的下標取，取不到時退回元素文字
  const field = evt.oldIndex == null ? undefined : dataset?.sampleFields[evt.oldIndex]
  const fieldLabel = field ?? evt.item.innerText
  draggableFieldLabel = '#{' + setCode + '.' + String(fieldLabel).trim() + '}'
}

/** 結束拖拽：drop 先於 dragend，此時落點已處理完 */
function onDragEnd() {
  draggableFieldLabel = null
}

/** 載入可選的資料集 */
async function loadDataSetOptions() {
  try {
    dataSetOptions.value = (await getSimpleDataSetList()) || []
  } catch {
    dataSetOptions.value = []
  }
}

/** 儲存：提交工作簿快照，連同資料集編碼、引數預設值、報表編號和版本號；表格未就緒、匯入進行中（解析、掛載）不儲存，同按鈕 */
async function save() {
  if (saving.value || importing.value || !ready.value) {
    return
  }
  if (!reportCode || !reportId || excelVersion == null) {
    message.error('表格沒有載入成功，不能儲存')
    return
  }
  saving.value = true
  try {
    let data: AjDocumentDesignReqVO
    try {
      // 先提交正在編輯的單元格（同在單元格里按回車）：點儲存時輸入框還開著的話，不提交取到的是修改前的值
      await frameRef.value!.endEditing()
      // 圖表裡的單元格資料按表格當前的內容重新整理後再取快照
      syncChartData()
      const snapshot = frameRef.value!.getSnapshot()
      // 合併的動態單元格後端只支援縱向擴充套件、不分組：先合併後設定、或設定後再合併的，不允許儲存
      const unsupported = findMergedLayoutCell(snapshot)
      if (unsupported) {
        message.warning(
          `${unsupported} 是合併的動態單元格，只支援縱向擴充套件、不分組，請改為縱向、關閉分組或取消合併後再儲存`
        )
        return
      }
      setViewConfig(snapshot, viewConfig.value)
      const setParams: Record<string, Record<string, any>> = {}
      for (const item of dataSet.value) {
        if (item.unavailable) {
          // 不可選的資料集：儲存的查詢引數原樣帶回
          if (savedSetParam[item.code] !== undefined) {
            setParams[item.code] = savedSetParam[item.code]
          }
        } else if (item.dataSetParams?.length) {
          // 檢視設定裡填了預設值的引數用預設值，其餘同舊報表用資料集的示例值
          setParams[item.code] = Object.fromEntries(
            item.dataSetParams.map((param) => [
              param.name,
              viewConfig.value.params?.[item.code]?.[param.name]?.defaultValue ?? param.sampleValue
            ])
          )
        }
      }
      data = {
        reportId,
        reportCode,
        setCodes: dataSet.value.map((item) => item.code),
        setParam: JSON.stringify(setParams),
        content: JSON.stringify(snapshot),
        version: excelVersion
      }
    } catch (error) {
      // 表格未就緒等本地錯誤
      if (error instanceof Error) {
        message.error(error.message)
      }
      return
    }
    // 版本號或報表編號不一致（別人已儲存，或報表已刪除重建）時後端返回衝突提示，不覆蓋；需重新整理後再改
    excelVersion = await designDocument(data)
    message.success(t('common.saveSuccess'))
  } finally {
    saving.value = false
  }
}

/**
 * 找出設定了橫向擴充套件或分組的合併動態單元格，返回「工作表 單元格」，沒有時返回 undefined。
 * 合併區域裡的每一格都查：左上角之外被蓋住的格也可能留有內容（如匯入、遷移來的模板），同舊設計器對帶合併資訊的單元格逐個檢查
 */
function findMergedLayoutCell(snapshot: Record<string, any>): string | undefined {
  for (const sheetId of snapshot.sheetOrder ?? []) {
    const sheet = snapshot.sheets?.[sheetId]
    for (const merge of sheet?.mergeData ?? []) {
      // 只看有內容的行、列，整行整列的合併也不會逐格空轉
      for (const r of Object.keys(sheet.cellData ?? {})) {
        if (Number(r) < merge.startRow || Number(r) > merge.endRow) {
          continue
        }
        for (const c of Object.keys(sheet.cellData[r] ?? {})) {
          if (Number(c) < merge.startColumn || Number(c) > merge.endColumn) {
            continue
          }
          const cell = sheet.cellData[r][c]
          if (!cell || !String(cell.v ?? '').includes('#{')) {
            continue
          }
          if (cell.custom?.expand === 'h' || cell.custom?.group == '1') {
            return `工作表「${sheet.name}」的 ${rangeText({ row: [Number(r), Number(r)], column: [Number(c), Number(c)] })}`
          }
        }
      }
    }
  }
  return undefined
}

// ========== 圖表（上游跟進 AF.24：原圖表外掛的插入、設定換引擎後重做，圖表設定的結構不變） ==========

/** 資料區域各單元格的值與顯示文字，作為圖表的 chartData */
function readChartData(sheetId: string, range: { row: number[]; column: number[] }) {
  return frameRef.value!.getRangeValues(sheetId, {
    row: [range.row[0], range.row[1]],
    column: [range.column[0], range.column[1]]
  })
}

/** 插入圖表：以當前選區為資料區域，預設折線圖，放在選區右側 */
function insertChart() {
  const selection = frameRef.value?.getSelectionRange()
  if (!selection) {
    message.warning('請先在表格裡選中圖表的資料區域')
    return
  }
  const id = newChartId()
  const range = { row: selection.row, column: selection.column }
  const chart: AjExcelChart = {
    chart_id: id,
    sheetIndex: selection.sheetId,
    needRangeShow: false,
    chartOptions: createChartOptions(
      id,
      'echarts|line|default',
      readChartData(selection.sheetId, range),
      [range],
      rangeText(range)
    )
  }
  // 位置：資料區域右邊隔一列，按預設列寬行高估算；之後可以在表格裡拖動、縮放
  const box = {
    left: (selection.column[1] + 2) * 74,
    top: Math.max(selection.row[0], 1) * 20,
    width: 400,
    height: 250
  }
  if (!frameRef.value!.addChart(chart, box)) {
    message.error('插入圖表失敗')
    return
  }
  currentChart.value = chart
  activeTab.value = 'chart'
}

/** 點選表格裡的圖表：右側顯示它的設定 */
function selectChart(chartId: string) {
  const found = frameRef.value?.listCharts().find((item) => item.id === chartId)
  if (!found) {
    return
  }
  currentChart.value = found.chart
  activeTab.value = 'chart'
}

/** 圖表設定有修改：寫回表格裡的圖表 */
function updateCurrentChart(chartOptions: Record<string, any>) {
  if (!currentChart.value) {
    return
  }
  const chart = { ...currentChart.value, chartOptions }
  if (frameRef.value?.updateChart(chart.chart_id, chart)) {
    currentChart.value = chart
  }
}

/** 把當前選區設為當前圖表的資料區域，標題行列重新識別 */
function useSelectionAsChartRange() {
  const selection = frameRef.value?.getSelectionRange()
  if (!currentChart.value || !selection) {
    message.warning('請先在表格裡選中資料區域')
    return
  }
  // 圖表的資料區域只能在圖表所在的工作表裡（同舊設計器；資料區域只記行列，預覽、匯出都按圖表所在的工作表取數）：
  // 選區在別的工作表時明確拒絕，圖表不變
  const chartId = currentChart.value.chart_id
  const chartSheetId = frameRef.value?.listCharts().find((item) => item.id === chartId)?.sheetId
  if (chartSheetId !== selection.sheetId) {
    message.warning(
      '圖表的資料區域只能選圖表所在工作表裡的單元格，請切回圖表所在的工作表選好區域後再點「取當前選區」'
    )
    return
  }
  // 匯入的顯式系列（seriesRefs）隨之換成這塊資料區域
  const range = { row: selection.row, column: selection.column }
  updateCurrentChart(
    refreshChartOptions(
      {
        ...currentChart.value.chartOptions,
        chartData: readChartData(selection.sheetId, range),
        rangeArray: [range],
        rangeTxt: rangeText(range),
        seriesRefs: undefined
      },
      true
    )
  )
}

/** 刪除當前選中的圖表 */
function removeCurrentChart() {
  if (!currentChart.value) {
    return
  }
  frameRef.value?.removeChart(currentChart.value.chart_id)
  currentChart.value = null
  activeTab.value = 'first'
}

/**
 * 各圖表的 chartData 按資料區域當前的單元格內容重新整理（儲存前呼叫），圖表隨之重畫；
 * 顯式系列（匯入的跨工作表圖表，見 xlsxNative.ts 的 seriesRefs）按引用從當前工作簿取，引用失效時提示並清空資料點（保留系列名），不儲存舊的資料
 */
function syncChartData() {
  let snapshot: Record<string, any> | null = null
  for (const item of frameRef.value?.listCharts() ?? []) {
    const options = item.chart.chartOptions
    const range = options?.rangeArray?.[0]
    let chartData: any[][]
    if (options?.seriesRefs) {
      snapshot ??= frameRef.value!.getSnapshot()
      const data = readSeriesChartData(snapshot, options.seriesRefs)
      if (typeof data === 'string') {
        message.warning(`有圖表的系列引用失效（${data}），已清空圖表資料，請重新選擇資料區域`)
        chartData = blankChartData(options.chartData ?? [])
      } else {
        chartData = data
      }
    } else if (range?.row && range?.column) {
      chartData = readChartData(item.sheetId, range)
    } else {
      continue
    }
    if (JSON.stringify(chartData) === JSON.stringify(item.chart.chartOptions.chartData)) {
      continue
    }
    const chart = {
      ...item.chart,
      chartOptions: refreshChartOptions({ ...item.chart.chartOptions, chartData })
    }
    frameRef.value!.updateChart(item.id, chart)
    if (currentChart.value?.chart_id === item.id) {
      currentChart.value = chart
    }
  }
}

/** 預覽：新視窗開啟檢視器（服務端按庫裡儲存的內容展開資料集，未儲存的修改不在預覽裡） */
function preview() {
  const routeUrl = router.resolve({
    path: getReportPagePath(AJ_REPORT_TYPE.EXCEL, 'viewer'),
    query: { reportCode }
  })
  openWindow(routeUrl.href)
}

/** 加入彈窗裡勾選的資料集 */
async function addSelectedDataSets() {
  dataSetVisible.value = false
  for (const item of dataSetSelection.value) {
    await addDataSet(item.code)
  }
}

/**
 * 按資料集編碼取欄位與引數並加入（get-by-code 只披露設計器需要的最少欄位）；已加入的不重複加
 *
 * @return 是否已加入（含之前已加入）；取不到資料集時為 false
 */
async function addDataSet(setCode: string) {
  let data: AjDataSetCodeRespVO | null
  try {
    data = await getDataSetByCode(setCode)
  } catch {
    return false
  }
  if (!data) {
    return false
  }
  if (dataSet.value.some((item) => item.code === data.code)) {
    return true
  }
  dataSet.value.push({ ...data, sampleFields: data.sampleFields ?? [] })
  activeNames.value = [...activeNames.value, data.code]
  return true
}

/** 移除已加入的資料集 */
function removeDataSet(target: AjDataSetCodeRespVO) {
  dataSet.value = dataSet.value.filter((item) => item.code !== target.code)
}

/** 開啟檢視設定：按表格當前的工作表（含匯入、新增、改名後未儲存的）填充展示分頁的工作表選項 */
function openViewConfig() {
  try {
    sheets.value = listSheets(frameRef.value?.getSnapshot())
  } catch {
    // 表格未就緒：工作表選項為空，展示分頁預設第一個可見的工作表
    sheets.value = []
  }
  viewConfigLoaded.value = true
  viewConfigVisible.value = true
}

/** 切換當前單元格的自動擴充套件 */
function handleAutoChange(auto: string | number | boolean) {
  frameRef.value?.setCellCustom(cellForm.r, cellForm.c, { auto: auto ? '1' : '0' })
}

/** 切換當前動態單元格的擴充套件方向 */
function handleExpandChange(expand: string | number | boolean | undefined) {
  frameRef.value?.setCellCustom(cellForm.r, cellForm.c, { expand: expand === 'h' ? 'h' : 'v' })
}

/** 切換當前動態單元格的分組 */
function handleGroupChange(group: string | number | boolean) {
  frameRef.value?.setCellCustom(cellForm.r, cellForm.c, { group: group ? '1' : '0' })
}

/** 修改當前動態單元格的隱藏行條件；清空時去掉該屬性 */
function handleHideIfChange(hideIf: string) {
  frameRef.value?.setCellCustom(cellForm.r, cellForm.c, { hideIf: hideIf.trim() })
}

/** 初始化 */
onMounted(async () => {
  if (!hasDesignPermission) {
    return
  }
  // 工作臺由 WorkbenchDesigner 自己載入
  if (designerMode === 'workbench') {
    return
  }
  await loadDataSetOptions()
  await design()
})
</script>

<template>
  <WorkbenchDesigner v-if="designerMode === 'workbench'" />
  <div
    v-else
    class="box-border h-100vh w-full flex overflow-hidden border border-[#d7dde4] border-solid bg-white"
  >
    <ElResult
      v-if="!hasDesignPermission"
      class="w-full"
      icon="warning"
      title="無許可權"
      :sub-title="`您沒有 Excel 報表的設計許可權（${AJ_PERMISSION.DOCUMENT.design}），請聯絡管理員`"
    />
    <template v-else>
      <!-- 左側：資料集及欄位，欄位可拖進單元格 -->
      <div
        class="aj-excel-designer__datasets box-border w-230px flex-[0_0_230px] overflow-y-auto rounded-4px border-r border-r-[#e8eaec] border-r-solid p-20px text-14px"
      >
        <div class="leading-30px">
          資料集管理
          <ElButton class="ml-20px align-middle !text-16px" link @click="dataSetVisible = true">
            <Icon icon="ep:circle-plus" />
          </ElButton>
        </div>
        <ElCollapse v-model="activeNames">
          <ElCollapseItem
            v-for="item in dataSet"
            :key="item.code"
            :title="item.unavailable ? item.name + '（已停用或不可選）' : item.name"
            :name="item.code"
          >
            <ElPopconfirm :title="'確定刪除' + item.name + '嗎？'" @confirm="removeDataSet(item)">
              <template #reference>
                <ElButton link class="absolute right-30px top-10px !text-[#333]">
                  <Icon icon="ep:close" />
                </ElButton>
              </template>
            </ElPopconfirm>
            <div v-if="item.unavailable" class="ml-10px text-12px leading-20px text-[#909399]">
              儲存時保留該繫結，不能拖入新欄位；不再需要時刪除
            </div>
            <AjFieldDraggable
              v-else
              v-model="item.sampleFields"
              :sort="false"
              group="people"
              class="ml-10px"
              @start="onDragStart(item.code, $event)"
              @end="onDragEnd"
            >
              <div
                v-for="field in item.sampleFields"
                :key="field"
                class="relative m-0 block w-full cursor-pointer leading-30px"
              >
                <div class="px-10px hover:bg-[#f7fafd]">
                  <span>{{ field }}</span>
                </div>
              </div>
            </AjFieldDraggable>
          </ElCollapseItem>
        </ElCollapse>
      </div>

      <!-- 中間：工具欄與表格 -->
      <div class="relative min-w-0 flex-auto">
        <div class="aj-excel-designer__toolbar absolute left-3px top-5px z-100 flex items-center">
          <ElTooltip effect="dark" content="返回" placement="bottom-start">
            <ElButton link @click="goBack">
              <Icon icon="ep:back" />
            </ElButton>
          </ElTooltip>
          <ElTooltip effect="dark" content="預覽" placement="bottom-start">
            <ElButton link @click="preview">
              <Icon icon="ep:view" />
            </ElButton>
          </ElTooltip>
          <ElTooltip effect="dark" content="儲存" placement="bottom-start">
            <ElButton link :loading="saving" :disabled="!ready || importing" @click="save">
              <Icon icon="ep:document-checked" />
            </ElButton>
          </ElTooltip>
          <ElTooltip effect="dark" content="檢視設定" placement="bottom-start">
            <ElButton link @click="openViewConfig">
              <Icon icon="ep:setting" />
            </ElButton>
          </ElTooltip>
          <ElTooltip
            effect="dark"
            content="匯入xlsx：匯入會替換整個工作簿，儲存才寫庫"
            placement="bottom-start"
          >
            <ElButton
              link
              :loading="importing"
              :disabled="!ready || saving"
              @click="importRef?.open()"
            >
              <Icon icon="ep:upload" />
            </ElButton>
          </ElTooltip>
          <ElTooltip effect="dark" content="插入圖表（先選中資料區域）" placement="bottom-start">
            <ElButton link @click="insertChart">
              <Icon icon="ep:histogram" />
            </ElButton>
          </ElTooltip>
          <!-- 報表管理裡的報表名稱（只讀）：名稱在報表管理裡修改 -->
          <span class="ml-12px max-w-240px truncate text-14px text-[#606266]">
            {{ reportName }}
          </span>
        </div>
        <!-- 欄位從左側拖到單元格上：落點由表格給出（drop 事件） -->
        <div class="absolute inset-x-0 bottom-0 top-45px" @dragover.prevent>
          <UniverSheet
            ref="frameRef"
            @selection="handleSelection"
            @drop="handleDrop"
            @chart-click="selectChart"
          />
        </div>
      </div>

      <!-- 右側：當前單元格配置 -->
      <div
        class="box-border w-230px flex-[0_0_230px] overflow-y-auto rounded-4px border-l border-l-[#e8eaec] border-l-solid p-20px text-14px"
      >
        <ElTabs v-model="activeTab">
          <ElTabPane label="基礎配置" name="first">
            <ElForm :model="cellForm" label-width="70px">
              <ElFormItem label="座標">
                <ElInput v-model="cellForm.coordinate" />
              </ElFormItem>
              <ElFormItem label="值">
                <ElInput v-model="cellForm.value" />
              </ElFormItem>
              <ElFormItem v-if="cellForm.autoIsShow" label="自動擴充套件">
                <ElCol :span="12">
                  <ElSwitch v-model="cellForm.auto" @change="handleAutoChange" />
                </ElCol>
                <ElCol :span="12">
                  <ElTooltip
                    effect="dark"
                    content="只針對靜態資料的單元格，具體參考文件"
                    placement="top"
                  >
                    <Icon icon="ep:question-filled" />
                  </ElTooltip>
                </ElCol>
              </ElFormItem>
              <!-- 動態單元格的擴充套件方式（上游跟進 UP-F05）：橫向擴充套件、分組（交叉表）、條件隱藏行 -->
              <template v-if="cellForm.dynamic">
                <ElFormItem label="擴充套件方向">
                  <ElRadioGroup v-model="cellForm.expand" @change="handleExpandChange">
                    <ElRadio value="v">縱向</ElRadio>
                    <!-- 合併的動態單元格後端只支援縱向擴充套件、不分組，不允許選 -->
                    <ElRadio value="h" :disabled="cellForm.merged && cellForm.expand !== 'h'">
                      橫向
                    </ElRadio>
                  </ElRadioGroup>
                </ElFormItem>
                <ElFormItem label="分組">
                  <ElCol :span="12">
                    <ElSwitch
                      v-model="cellForm.group"
                      :disabled="cellForm.merged && !cellForm.group"
                      @change="handleGroupChange"
                    />
                  </ElCol>
                  <ElCol :span="12">
                    <ElTooltip
                      effect="dark"
                      content="相同的值只出一格；同一行左側有縱向分組、或同一列上方有橫向分組的單元格按分組彙總（數值求和），兩者都有即交叉表"
                      placement="top"
                    >
                      <Icon icon="ep:question-filled" />
                    </ElTooltip>
                  </ElCol>
                </ElFormItem>
                <ElFormItem v-if="cellForm.merged" label=" ">
                  <span class="text-12px text-[var(--el-text-color-secondary)]">
                    合併的單元格只支援縱向擴充套件、不分組
                  </span>
                </ElFormItem>
                <ElFormItem v-if="cellForm.expand !== 'h'" label="隱藏行">
                  <ElInput
                    v-model="cellForm.hideIf"
                    placeholder="如 <0、=0、空"
                    clearable
                    @change="handleHideIfChange"
                  />
                </ElFormItem>
              </template>
            </ElForm>
          </ElTabPane>
          <!-- 圖表設定：點選表格裡的圖表後顯示 -->
          <ElTabPane v-if="currentChart" label="圖表" name="chart">
            <ChartPanel
              :options="currentChart.chartOptions"
              @change="updateCurrentChart"
              @use-selection="useSelectionAsChartRange"
              @remove="removeCurrentChart"
            />
          </ElTabPane>
        </ElTabs>
      </div>

      <ElDialog v-model="dataSetVisible" title="資料集管理">
        <ElTable
          :data="dataSetOptions"
          tooltip-effect="dark"
          class="w-full"
          max-height="60vh"
          @selection-change="(rows: AjDataSetRespVO[]) => (dataSetSelection = rows)"
        >
          <ElTableColumn type="selection" width="55" />
          <ElTableColumn label="資料集名稱" width="120" prop="name" />
          <ElTableColumn prop="description" label="資料集描述" width="180" />
          <ElTableColumn prop="code" label="資料集編碼" show-overflow-tooltip />
        </ElTable>
        <template #footer>
          <ElButton @click="dataSetVisible = false">取 消</ElButton>
          <ElButton type="primary" @click="addSelectedDataSets">確定 </ElButton>
        </template>
      </ElDialog>

      <!-- 檢視設定（上游跟進 UP-F01、UP-F03、UP-F04）：首次開啟時才載入元件，確定後隨“儲存”寫入報表 -->
      <ViewConfigDialog
        v-if="viewConfigLoaded"
        v-model="viewConfigVisible"
        :config="viewConfig"
        :data-sets="dataSet.filter((item) => !item.unavailable)"
        :sheets="sheets"
        @confirm="(config: AjExcelViewConfig) => (viewConfig = config)"
      />

      <!-- 匯入 xlsx：解析成功即替換工作簿；匯入與儲存互斥 -->
      <XlsxImportForm
        ref="importRef"
        v-model:loading="importing"
        entry="sheets"
        :disabled="saving || !ready"
        :apply="applyImport"
      />
    </template>
  </div>
</template>

<style scoped lang="scss">
// 工具欄的圖示按鈕：覆蓋 el-button 連結按鈕的內邊距、字號、顏色
.aj-excel-designer__toolbar :deep(.el-button) {
  padding: 0 6px;
  font-size: 18px;
  color: #000;
}

// 資料集摺疊面板去掉上下邊框；relative 是刪除按鈕（absolute）的定位參照
.aj-excel-designer__datasets {
  :deep(.el-collapse) {
    position: relative;
    border-top: 0;
    border-bottom: 0;
  }

  :deep(.el-collapse-item__header) {
    border-bottom: 0 !important;
  }
}
</style>
