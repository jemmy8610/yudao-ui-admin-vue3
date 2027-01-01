<!--
 * Excel 報表設計器（yudao-univer Workbench）：表格、左欄欄位樹與繫結項、右側單元格屬性由資源包的 sheets-workbench 入口提供，
 * 本頁面是 AJ 宿主：頂部工具欄（返回、預覽、儲存、檢視設定、匯入 xlsx、插入圖表、資料集管理）、圖表設定、儲存合同。
 * 儲存的內容與原設計器相同：Univer 工作簿快照（custom.ajFormat、單元格 custom 的 expand / group / hideIf / auto、AjExcelChart 圖表），
 * 原設計器、後臺預覽、匿名分享都能開啟。沒有配置工作臺地址時用原設計器（designer/index.vue）。
 * 預覽、匯出（xlsx、pdf、docx）都在檢視器裡由服務端按庫裡儲存的內容展開資料集後生成；瀏覽器不取數、不展開資料集。
 * 匯入 xlsx 見 xlsx-import-form.vue：服務端或瀏覽器處理（資源包開放時），解析成功即替換整個工作簿；匯入與儲存互斥。
 * Excel 報表儲存時按報表編碼新增或更新，帶版本號做樂觀鎖，另帶詳情返回的 reportId（防報表刪除後同編碼重建被舊設計器覆蓋，同 Word、PDF 報表）。
 !-->
<script lang="ts" setup>
import type { AjDataSetCodeRespVO, AjDataSetRespVO } from '@/api/report/ajreport/data-set'
import type { AjDocumentDesignReqVO, AjDocumentDesignRespVO } from '@/api/report/ajreport/document'
import type { AjExcelChart } from '@/views/report/ajreport/document/utils'
import type {
  UniverWorkbenchBlocked,
  UniverWorkbenchContractSummary,
  UniverWorkbenchDataset
} from '../../components/univer-workbench'
import type { AjExcelViewConfig } from '../../components/view-config'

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
} from '../../components/excel-chart'
import UniverSheetWorkbench from './univer-sheet-workbench.vue'
import XlsxImportForm from './xlsx-import-form.vue'
import { blankChartData, readSeriesChartData } from '../../components/xlsx-native'
import { checkContract } from '../../components/univer-workbench'
import {
  getViewConfig,
  listSheets,
  parseSnapshot,
  setViewConfig
} from '../../components/view-config'

const ViewConfigDialog = defineAsyncComponent(() => import('./view-config-dialog.vue'))
const ChartPanel = defineAsyncComponent(() => import('./chart-panel.vue'))

defineOptions({ name: 'AjExcelWorkbenchDesigner' })

const route = useRoute()
const router = useRouter()
const message = useMessage()
const { t } = useI18n()

const hasDesignPermission = checkPermi([AJ_PERMISSION.DOCUMENT.design])
const reportCode = route.query.reportCode as string | undefined

const frameRef = ref<InstanceType<typeof UniverSheetWorkbench>>()
const importRef = ref<InstanceType<typeof XlsxImportForm>>()
const ready = ref(false) // 工作臺已掛載：之前不允許儲存、匯入，避免儲存空工作簿覆蓋
const runtimeVersion = ref('')
const saving = ref(false)
const importing = ref(false) // 匯入進行中：解析、掛載（見 XlsxImportForm）
/** 儲存或匯入進行中：不能切換到經典設計器（整頁跳轉會丟下進行中的儲存、匯入） */
const busy = computed(() => saving.value || importing.value)
const reportName = ref('') // 報表管理裡的報表名稱，顯示在工具欄
// 當前選中的圖表（點選表格裡的圖表選中）；沒有選中時不顯示圖表設定
const currentChart = ref<AjExcelChart | null>(null)
// 報表版本號：取自詳情（還沒有儲存過內容時也有，可能是 0，0 是合法值），改基本資訊和儲存設計共用；儲存必須帶回做樂觀鎖，儲存成功後更新為返回的新版本號；衝突時後端拒絕、不更新
let excelVersion: number | null = null
// 詳情返回的報表編號：儲存時帶回，報表刪除後同編碼重建時後端拒絕舊頁面的儲存；載入失敗時為空，不允許儲存
let reportId: number | null = null

const dataSetOptions = ref<AjDataSetRespVO[]>([]) // 可選的資料集（僅開啟的）
const dataSetVisible = ref(false)
const dataSetSelection = ref<AjDataSetRespVO[]>([])
/** 已加入的資料集；unavailable 表示已登記但不在可選列表（已停用或不可選），只保留繫結 */
type BoundDataSet = AjDataSetCodeRespVO & { unavailable?: boolean }
const dataSet = ref<BoundDataSet[]>([])
// 還沒加入的可選資料集（computed：引用穩定，表格的勾選不會因為重新渲染被清空）
const addableDataSets = computed(() =>
  dataSetOptions.value.filter((item) => !dataSet.value.some((added) => added.code === item.code))
)
let savedSetParam: Record<string, any> = {} // 庫裡儲存的查詢引數：不可選的資料集儲存時原樣帶回
// 檢視設定：開啟時從工作簿快照的 custom 取出，儲存時寫回；沒有設定時不寫，同舊報表
const viewConfig = ref<AjExcelViewConfig>({})
const viewConfigVisible = ref(false)
const viewConfigLoaded = ref(false) // 首次開啟時才渲染（載入）彈窗元件，之後關閉時保留
const sheets = ref<{ id: string; name: string }[]>([]) // 開啟檢視設定時工作臺裡的工作表，展示分頁選擇用

const debug = reactive<{
  lastPayload: AjDocumentDesignReqVO | null
  lastSummary: UniverWorkbenchContractSummary | null
  blocked: UniverWorkbenchBlocked[]
}>({ lastPayload: null, lastSummary: null, blocked: [] }) // 開發環境的除錯資訊（只讀）
if (import.meta.env.DEV) {
  ;(window as any).__ajExcelWorkbench = { debug, frame: frameRef }
}

/** 欄位樹：已加入的資料集 → 工作臺左欄（鍵為「資料集編碼.欄位」，不帶示例值） */
function toWorkbenchDatasets(): UniverWorkbenchDataset[] {
  return dataSet.value.map((item) => ({
    code: item.code,
    name: item.name,
    fields: item.sampleFields ?? [],
    unavailable: item.unavailable
  }))
}

watch(dataSet, () => frameRef.value?.setDatasets(toWorkbenchDatasets()), { deep: true })

/** 工作臺掛載完成：之後才允許儲存、匯入 */
function onReady(info: { version: string }) {
  ready.value = true
  runtimeVersion.value = info.version
  // 掛載期間（含匯入後重掛載）資料集有增刪時，watch 推給的是舊例項或空控制代碼：就緒後按最新的資料集再推一次
  frameRef.value?.setDatasets(toWorkbenchDatasets())
}

/**
 * 圖表設定與屬性面板二選一：開啟圖表設定時收起工作臺的屬性面板（記下原來是否顯示），關閉圖表設定後按原狀恢復。
 * 圖表之間切換不變；重新掛載（匯入）時不恢復，新例項預設顯示屬性面板
 */
let inspectorBeforeChart: boolean | null = null
watch(
  () => currentChart.value !== null,
  (open) => {
    if (open) {
      inspectorBeforeChart = frameRef.value?.isInspectorOpen() ?? false
      frameRef.value?.setInspectorOpen(false)
    } else if (inspectorBeforeChart !== null) {
      if (inspectorBeforeChart && ready.value) {
        frameRef.value?.setInspectorOpen(true)
      }
      inspectorBeforeChart = null
    }
  }
)

/** 工作臺攔截了元件裡不支援的命令：記入除錯資訊並提示原因 */
function onBlocked(info: UniverWorkbenchBlocked) {
  debug.blocked.push(info)
  message.warning(info.reason)
}

/** 改用經典設計器（同一路由，帶 designer=classic，整頁開啟以免兩個表格元件同時在頁面裡）；儲存、匯入進行中不切換，同按鈕 */
function openClassic() {
  if (busy.value) {
    return
  }
  const href = router.resolve({
    path: route.path,
    query: { ...route.query, designer: 'classic' }
  }).href
  window.location.assign(href)
}

/** 返回：有上一頁時後退，否則回到資料包表列表 */
function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push({ name: 'ReportAjDocument' })
  }
}

/** 建立工作臺（匯入 xlsx 後同樣）：整個工作簿重新掛載，取消圖表的選中；返回是否建立成功 */
async function createSheet(snapshot: Record<string, any> | null) {
  inspectorBeforeChart = null
  currentChart.value = null
  ready.value = false
  try {
    await frameRef.value!.create(snapshot, toWorkbenchDatasets())
    return true
  } catch (error) {
    // 載入失敗時 UniverSheetWorkbench 已在元件內給出提示
    console.error(error)
    return false
  }
}

/** 載入已儲存的設計：先取資料集（欄位樹隨工作臺一起掛載），再建立工作臺 */
async function design() {
  if (!reportCode) {
    message.error('缺少報表編碼 reportCode')
    return
  }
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
  // 還沒有儲存過內容時為空，工作臺新建一個空工作簿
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
  dataSet.value.push({ code, name: code, type: '', unavailable: true })
}

/**
 * 匯入 xlsx：按解析出的工作簿快照（服務端或瀏覽器處理，不落庫）整個工作簿重新掛載（所有工作表、圖片）；
 * 使用者點儲存才寫庫。檢視設定、已加入的資料集保持不變。正在儲存、工作臺未就緒時不替換；
 * 匯入的工作簿掛載失敗時恢復匯入前的內容（含未儲存的修改）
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

/** 載入可選的資料集 */
async function loadDataSetOptions() {
  try {
    dataSetOptions.value = (await getSimpleDataSetList()) || []
  } catch {
    dataSetOptions.value = []
  }
}

/**
 * 儲存：提交工作簿快照，連同資料集編碼、引數預設值、報表編號和版本號（同原設計器）。
 * 工作臺未就緒、匯入進行中（解析、掛載）不儲存，同按鈕；儲存前檢查 AJ 合同（checkContract），有問題時不儲存
 */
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
    let payload: AjDocumentDesignReqVO
    try {
      // 先提交正在編輯的單元格，再按表格當前的內容重新整理圖表資料後取快照
      await frameRef.value!.endEditing()
      syncChartData()
      const snapshot = frameRef.value!.getSnapshot()
      const summary = frameRef.value!.summarize(snapshot)
      debug.lastSummary = summary
      const broken = checkContract(summary)[0]
      if (broken) {
        message.error(`${broken}，沒有儲存`)
        return
      }
      // 合併的動態單元格後端只支援縱向擴充套件、不分組：不允許儲存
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
      payload = {
        reportId,
        reportCode,
        setCodes: dataSet.value.map((item) => item.code),
        setParam: JSON.stringify(setParams),
        content: JSON.stringify(snapshot),
        version: excelVersion
      }
    } catch (error) {
      // 工作臺未就緒等本地錯誤
      if (error instanceof Error) {
        message.error(error.message)
      }
      return
    }
    debug.lastPayload = payload
    // 版本號或報表編號不一致（別人已儲存，或報表已刪除重建）時後端返回衝突提示，不覆蓋、不更新本地版本號
    excelVersion = await designDocument(payload)
    message.success(t('common.saveSuccess'))
  } finally {
    saving.value = false
  }
}

/** 找出設定了橫向擴充套件或分組的合併動態單元格（同原設計器） */
function findMergedLayoutCell(snapshot: Record<string, any>): string | undefined {
  for (const sheetId of snapshot.sheetOrder ?? []) {
    const sheet = snapshot.sheets?.[sheetId]
    for (const merge of sheet?.mergeData ?? []) {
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

// ========== 圖表（同原設計器：AjExcelChart 浮動圖表，設定結構不變） ==========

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
}

/** 點選表格裡的圖表：右側顯示它的設定 */
function selectChart(chartId: string) {
  const found = frameRef.value?.listCharts().find((item) => item.id === chartId)
  if (!found) {
    return
  }
  currentChart.value = found.chart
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
  // 圖表的資料區域只能在圖表所在的工作表裡（同原設計器）：選區在別的工作表時拒絕，圖表不變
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
}

/**
 * 各圖表的 chartData 按資料區域當前的單元格內容重新整理（儲存前呼叫）；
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
  for (const item of dataSetSelection.value) {
    await addDataSet(item.code)
  }
  dataSetSelection.value = []
}

/** 按資料集編碼取欄位與引數並加入；已加入的不重複加 */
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
  dataSet.value.push(data)
  return true
}

/** 移除已加入的資料集 */
function removeDataSet(target: BoundDataSet) {
  dataSet.value = dataSet.value.filter((item) => item.code !== target.code)
}

/** 開啟檢視設定：按工作臺當前的工作表（含匯入、新增、改名後未儲存的）填充展示分頁的工作表選項 */
function openViewConfig() {
  try {
    sheets.value = ready.value ? listSheets(frameRef.value?.getSnapshot()) : []
  } catch {
    // 工作臺未就緒：工作表選項為空，展示分頁預設第一個可見的工作表
    sheets.value = []
  }
  viewConfigLoaded.value = true
  viewConfigVisible.value = true
}

/** 初始化 */
onMounted(async () => {
  if (!hasDesignPermission) {
    return
  }
  await loadDataSetOptions()
  await design()
})
</script>

<template>
  <div
    class="box-border h-100vh w-full flex flex-col overflow-hidden border border-[#d7dde4] border-solid bg-white"
  >
    <!-- 頂部：AJ 宿主工具欄 -->
    <div
      class="aj-excel-workbench__toolbar box-border h-40px flex flex-[0_0_40px] items-center border-b border-b-[#e8eaec] border-b-solid px-6px"
    >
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
        <ElButton link :loading="importing" :disabled="!ready || saving" @click="importRef?.open()">
          <Icon icon="ep:upload" />
        </ElButton>
      </ElTooltip>
      <ElTooltip effect="dark" content="插入圖表（先選中資料區域）" placement="bottom-start">
        <ElButton link :disabled="!ready" @click="insertChart">
          <Icon icon="ep:histogram" />
        </ElButton>
      </ElTooltip>
      <ElTooltip effect="dark" content="資料集管理" placement="bottom-start">
        <ElButton link @click="dataSetVisible = true">
          <Icon icon="ep:coin" />
          <span class="ml-2px text-13px">資料集（{{ dataSet.length }}）</span>
        </ElButton>
      </ElTooltip>
      <span class="ml-12px max-w-240px truncate text-14px text-[#606266]">{{ reportName }}</span>
      <span class="flex-auto"></span>
      <span v-if="runtimeVersion" class="mr-8px text-12px text-[#909399]">
        工作臺 {{ runtimeVersion }}
      </span>
      <ElButton link class="!text-13px" :disabled="busy" @click="openClassic">經典設計器</ElButton>
    </div>

    <ElResult
      v-if="!hasDesignPermission"
      class="w-full"
      icon="warning"
      title="無許可權"
      :sub-title="`您沒有 Excel 報表的設計許可權（${AJ_PERMISSION.DOCUMENT.design}），請聯絡管理員`"
    />
    <!-- 工作臺：左欄欄位可拖進單元格（落點由工作臺寫入） -->
    <div v-else class="min-h-0 flex flex-auto" @dragover.prevent>
      <div class="relative min-w-0 flex-auto">
        <UniverSheetWorkbench
          ref="frameRef"
          @ready="onReady"
          @chart-click="selectChart"
          @blocked="onBlocked"
        >
          <template #error>
            <ElButton size="small" class="mt-6px" :disabled="busy" @click="openClassic">
              改用經典設計器
            </ElButton>
          </template>
        </UniverSheetWorkbench>
      </div>

      <!--
        圖表設定：點選表格裡的圖表後顯示在工作臺右側（與表格並排，不疊在上面，不設層級，不擋全域性彈窗）；
        顯示時收起工作臺的屬性面板，關閉後恢復（見 watch currentChart）
      -->
      <div
        v-if="currentChart"
        class="aj-excel-workbench__chart box-border flex-[0_0_320px] overflow-y-auto border-l border-l-[#e8eaec] border-l-solid bg-white p-16px text-14px"
      >
        <div class="mb-8px flex items-center justify-between">
          <span class="font-bold">圖表設定</span>
          <ElButton link @click="currentChart = null">
            <Icon icon="ep:close" />
          </ElButton>
        </div>
        <ChartPanel
          :options="currentChart.chartOptions"
          @change="updateCurrentChart"
          @use-selection="useSelectionAsChartRange"
          @remove="removeCurrentChart"
        />
      </div>
    </div>

    <!-- 資料集管理：已加入的資料集（刪除），可加入的資料集（勾選後確定） -->
    <ElDialog v-model="dataSetVisible" title="資料集管理" width="720px">
      <div class="mb-8px text-14px font-bold">已加入</div>
      <ElTable :data="dataSet" class="w-full" max-height="30vh" empty-text="還沒有加入資料集">
        <ElTableColumn label="資料集名稱" min-width="140">
          <template #default="{ row }">
            {{ row.name }}
            <ElTag v-if="row.unavailable" type="info" size="small" class="ml-4px">
              已停用或不可選
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="code" label="資料集編碼" min-width="160" show-overflow-tooltip />
        <ElTableColumn label="欄位" min-width="80">
          <template #default="{ row }">
            {{ row.unavailable ? '-' : (row.sampleFields?.length ?? 0) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="80">
          <template #default="{ row }">
            <ElPopconfirm :title="'確定刪除' + row.name + '嗎？'" @confirm="removeDataSet(row)">
              <template #reference>
                <ElButton link type="danger">刪除</ElButton>
              </template>
            </ElPopconfirm>
          </template>
        </ElTableColumn>
      </ElTable>
      <div class="mb-8px mt-16px text-14px font-bold">可加入</div>
      <ElTable
        :data="addableDataSets"
        tooltip-effect="dark"
        class="w-full"
        max-height="36vh"
        @selection-change="(rows: AjDataSetRespVO[]) => (dataSetSelection = rows)"
      >
        <ElTableColumn type="selection" width="55" />
        <ElTableColumn label="資料集名稱" width="140" prop="name" />
        <ElTableColumn prop="description" label="資料集描述" width="180" />
        <ElTableColumn prop="code" label="資料集編碼" show-overflow-tooltip />
      </ElTable>
      <template #footer>
        <ElButton @click="dataSetVisible = false">關 閉</ElButton>
        <ElButton type="primary" :disabled="!dataSetSelection.length" @click="addSelectedDataSets">
          加入所選
        </ElButton>
      </template>
    </ElDialog>

    <ViewConfigDialog
      v-if="viewConfigLoaded"
      v-model="viewConfigVisible"
      :config="viewConfig"
      :data-sets="dataSet.filter((item) => !item.unavailable)"
      :sheets="sheets"
      @confirm="(config: AjExcelViewConfig) => (viewConfig = config)"
    />

    <!-- 匯入 xlsx：解析成功即整個工作簿重新掛載；瀏覽器處理用工作臺入口自帶的編解碼 -->
    <XlsxImportForm
      ref="importRef"
      v-model:loading="importing"
      entry="sheets-workbench"
      :disabled="saving || !ready"
      :apply="applyImport"
    />
  </div>
</template>

<style scoped lang="scss">
.aj-excel-workbench__toolbar :deep(.el-button) {
  padding: 0 6px;
  font-size: 18px;
  color: #000;
}
</style>
