<!-- Excel 報表檢視器（移植自 AJ-Report excelreport/viewer），也供匿名分享頁複用 -->
<!--
 * @Author: qianlishi
 * @Date: 2021-3-19 10:23:24
 * @Last Modified by:   Raod
 * @Last Modified time: 2022-1-26 11:04:24
 *
 * 傳入 shareToken 時使用通用的匿名預覽和匯出介面，並攜帶 Aj-Share-Token，
 * 且不帶登入令牌、401 不跳登入頁。
 * 預覽：服務端按報表編碼與查詢引數展開資料集，返回可直接渲染的工作簿快照（公式格只帶重算值），瀏覽器只讀顯示，不取數、不重算。
 * 匯出 xlsx / pdf / docx、列印：服務端按最近一次預覽的查詢引數重新生成，不提交當前表格內容；列印用的 PDF 與匯出 PDF 同一份。
 * 匯出 xlsx 另可選瀏覽器處理（資源包開放時；後臺、匿名分享相同）：選擇後直接把這一版已完成的預覽快照編碼成 xlsx 下載，
 * 不重新取數、不請求後臺（匿名不帶登入令牌）：公式按預覽帶的展開後公式寫回、預覽值作快取，AJ 圖表轉成 Excel 原生圖表，
 * 有圖表轉不了時不下載、提示原因（選單裡寫明），見 xlsxIo.ts、xlsxNative.ts。
 * 查詢條件在表格上方緊湊排列（上游跟進 AF.23，原為左側欄），控制元件見 QueryParamField；「重置」回到開啟頁面時的條件並重新查詢。
 * 展示分頁（上游跟進 AF.23）：檢視設定開啟後，底部分頁條把一個工作表按行切頁（見 sheetPagination.ts），其他工作表不變；
 * 每次查詢回到第 1 頁；檢視者可臨時關掉分頁看完整工作表。匯出、列印仍是完整工作簿
 !-->
<script lang="ts" setup>
import type { AjShareDocumentRespVO } from '@/api/report/ajreport/share/access'
import type { AjExcelParamConfig, AjExcelViewConfig } from '../components/view-config'
import type { XlsxIoMode } from '../components/xlsx-io'

import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import { exportDocument, getDocumentDesign, previewDocument } from '@/api/report/ajreport/document'
import {
  exportShareDocument,
  getShareDocument,
  previewShareDocument
} from '@/api/report/ajreport/share/access'
import {
  AJ_EXCEL_EXPORT_TYPE,
  AJ_EXCEL_PARAM_TYPE,
  AJ_PERMISSION,
  AJ_REPORT_TYPE
} from '@/utils/constants'
import { AJ_EXCEL_PAGE_SIZES } from '@/views/report/ajreport/utils'
import { canExportXlsxInBrowser, loadUniverSheetsIo } from '@/views/report/ajreport/document/utils'

import QueryParamField from './modules/query-param-field.vue'
import { UniverSheet } from '../components'
import {
  getPagingFallbackReason,
  paginateSnapshot,
  resolvePagedSheetId
} from '../components/sheet-pagination'
import { getViewConfig, parseSnapshot, trimBlank } from '../components/view-config'
import { exportXlsxInBrowser, XLSX_IO_MODE } from '../components/xlsx-io'

defineOptions({ name: 'AjExcelViewer' })

const DOCX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' // 匯出 Word 的檔案型別（docx）
const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' // 瀏覽器處理匯出 xlsx 的檔案型別

const PAGE_SIZE_OPTIONS = [...AJ_EXCEL_PAGE_SIZES].sort((a, b) => a - b) // 分頁條的每頁行數選項，從小到大；源陣列首項是預設值

const props = defineProps({
  // 內嵌檢視時填滿父容器，獨立檢視時使用整屏高度
  embedded: {
    type: Boolean,
    default: false
  },
  // 匿名分享訪問令牌，傳入時使用匿名介面
  shareToken: {
    type: String,
    default: ''
  },
  // 報表編碼；不傳時取路由引數 reportCode（分享場景由令牌決定報表，可不傳）
  reportCode: {
    type: String,
    default: ''
  },
  // 匯出檔名（不含副檔名）；分享場景沒有報表編碼時使用報表名稱
  fileName: {
    type: String,
    default: ''
  },
  // 訪問令牌被服務端判為失效（例如分享被延期後舊令牌作廢）時，換取新令牌的方法；換不到會拋錯
  refreshToken: {
    type: Function as PropType<() => Promise<string>>,
    default: null
  }
})

/** 查詢表單的一組：資料集編碼及其引數；config 是設計器「檢視設定」裡該引數的顯示設定 */
interface ParamGroup {
  name: string
  children: { name: string; value: any; config?: AjExcelParamConfig }[]
}

const route = useRoute()
const message = useMessage()

const frameRef = ref<InstanceType<typeof UniverSheet>>()
const paramGroups = ref<ParamGroup[]>([]) // 查詢表單
const collapsed = ref(false) // 查詢條件預設展開
const querying = ref(false) // 開啟頁面的首次載入（讀模板、首次預覽）、查詢、重置進行中：期間不再發起查詢、重置
const exporting = ref(false)
const xlsxExportCapable = ref(false) // 資源包開放瀏覽器 xlsx 匯出（見 canExportXlsxInBrowser）
// 展示分頁的狀態：available 為檢視設定開啟了分頁且有可分頁的工作表；on 為檢視者沒有臨時關掉分頁；
// fallback 為分頁的工作表不能分頁的原因（生效的篩選、不能按頁對映的條件格式），非空時回退到完整工作表並提示
const paging = reactive({
  available: false,
  on: true,
  fallback: '',
  page: 1,
  pageSize: AJ_EXCEL_PAGE_SIZES[0],
  total: 0, // 表體行數（不含表頭、隱藏行）
  sheetName: ''
})
// 最近一次預覽的完整快照與檢視設定：翻頁、切換分頁開關時由它重新切頁，不再請求服務端
let currentSnapshot: Record<string, any> | null = null
let currentViewConfig: AjExcelViewConfig | undefined
// 上面這份快照所屬的報表（見 viewIdentity）；換報表時清空，與當前不一致時重建只銷毀舊錶格，不再顯示、翻頁
let currentIdentity = ''
// 檢視者在分頁條改過每頁行數後，重新查詢時沿用，不再回到檢視設定裡的行數
let pageSizeChosen = false
// 表格重建序列執行：正在重建時又翻頁，等這次完成後只按最新的頁碼再建一次；結果為最後一次重建是否成功
let rendering: Promise<boolean> | null = null
let renderAgain = false
// 當前快照的表格已完整掛載：重建（查詢、翻頁、換報表）進行中或最後一次重建失敗時為 false
const sheetReady = ref(false)
// 開啟頁面時的查詢引數（JSON 字串），「重置」回到它：URL 初值合併後的模板引數，或首次預覽實際使用的引數；
// 首次載入完成前為 null
let initialSetParamText: string | null = null
// 查詢表單最近一次使用的檢視設定：重置時按它重新渲染表單
let formViewConfig: AjExcelViewConfig | undefined
// 查詢表單對應的查詢引數 { 資料集編碼: { 引數名: 值 } }：預覽成功時取服務端返回的，讀模板時取模板儲存的（或合併 URL 初值）；
// 儲存的分組可能是 null
let setParamObject: Record<string, Record<string, any> | null> = {}
// 匯出、列印的依據：當前快照（currentSnapshot）所屬的報表（見 viewIdentity）、取數實際使用的查詢引數（服務端返回的，同 setParamObject 的形狀）。
// 隨快照一起記下，翻頁重建失敗後再翻頁成功時仍按它匯出；首次預覽成功前、快照為空、換了報表後為空，
// 不用模板或空引數代替，避免匯出與螢幕上的表格不一致。取數、解析失敗時舊快照、舊錶格還在，保持不變
const output = shallowRef<{
  identity: string
  setParam: Record<string, Record<string, any> | null>
} | null>(null)
// 同一路由原地換了報表、而首次載入或查詢還在進行：等它結束（結果按報表身份丟棄）後按新報表重新載入
let reloadPending = false
// 當前報表的非同步載入（讀模板、預覽）：換報表、離開頁面時中止，在途的請求返回後見已中止即丟棄，隨後換新的；
// 只比較報表身份不夠，A→B→A 快速回跳後舊 A 的響應會被當成新的
let viewAbort = new AbortController()
// 點選“查詢”時提交的查詢引數（JSON 字串），首次預覽為空，由後端按儲存的預設值取數
let setParamText = ''
// 列印用的隱藏 iframe 及其 PDF 地址：下次列印或離開頁面時移除、釋放
let printFrame: HTMLIFrameElement | null = null
let printUrl = ''
let unmounted = false // 頁面已離開：列印請求返回後不再建立 iframe 與 PDF 地址

const currentReportCode = computed(
  () => props.reportCode || (route.query.reportCode as string | undefined) || ''
)
/** 分享場景由令牌決定報表，沒有 reportCode，也要顯示匯出按鈕 */
const canExport = computed(() => !!props.shareToken || !!currentReportCode.value)
// 當前檢視的報表：管理端為報表編碼；匿名分享的報表由分享頁按分享編碼決定，同一檢視器內不變，
// 訪問令牌續期（換新令牌）不算換報表，不清匯出依據
const viewIdentity = computed(() =>
  props.shareToken ? 'share' : 'report:' + currentReportCode.value
)
// 匯出、列印：首次載入、查詢、重置進行中，表格重建中或沒有完整掛載，或沒有當前報表的預覽結果時不可用（同 Word、PDF 檢視器）
const outputReady = computed(
  () => !querying.value && sheetReady.value && output.value?.identity === viewIdentity.value
)
const hasViewPermission = computed(
  () =>
    !!props.shareToken || checkPermi([AJ_PERMISSION.DOCUMENT.query, AJ_PERMISSION.DOCUMENT.design])
)
const hasParams = computed(() => paramGroups.value.some((group) => group.children.length > 0)) // 有查詢引數時才顯示查詢條件區及其開關
const showGroupName = computed(
  () => paramGroups.value.filter((group) => group.children.length > 0).length > 1
) // 不止一個資料集有引數時，在每組前標出資料集編碼，區分同名引數

/** 匿名請求：提示「連結已失效」時先換一次新令牌再重試一次（延期會讓舊令牌作廢）；換不到則由分享頁切到失效狀態 */
async function withShareToken<T>(request: (token: string) => Promise<T>): Promise<T> {
  try {
    return await request(props.shareToken)
  } catch (error: any) {
    if (!props.refreshToken || !/失效/.test(error?.message || '')) {
      throw error
    }
    const token = await props.refreshToken()
    return await request(token)
  }
}

/** 展開、收起查詢條件；表格隨容器大小自動調整 */
function toggleQueryBar() {
  collapsed.value = !collapsed.value
}

/** 控制元件寬度：日期時間、多選下拉放寬，其餘統一寬度，保持一行能放下多個條件 */
function fieldWidthClass(config?: AjExcelParamConfig) {
  if (config?.type === AJ_EXCEL_PARAM_TYPE.DATETIME) {
    return '!w-200px'
  }
  if (config?.type === AJ_EXCEL_PARAM_TYPE.SELECT && config.multiple) {
    return '!w-220px'
  }
  return '!w-160px'
}

/** 查詢：按表單裡的引數重新預覽，分頁回到第 1 頁（見 preview） */
async function searchPreview() {
  if (querying.value) {
    return
  }
  setParamText = JSON.stringify(buildFormSetParam())
  // 每次都重新載入需要改成重新整理
  // 說明：本輪有意保持與 AJ 一致，查詢時銷燬並重建表格（見 createSheet），不改成區域性重新整理
  querying.value = true
  try {
    await preview()
  } finally {
    endQuery()
  }
}

/**
 * 重置：表單回到開啟頁面時的查詢引數（含 URL 初值）並重新查詢。
 * 重查取數失敗時不改匯出依據 output：匯出、列印仍按畫面上這份快照的引數，與表格一致
 */
async function handleReset() {
  if (querying.value || initialSetParamText == null) {
    return
  }
  renderForm(formViewConfig, parseJson(initialSetParamText, {}))
  setParamText = initialSetParamText
  querying.value = true
  try {
    await preview()
  } finally {
    endQuery()
  }
}

/** 首次載入、查詢、重置結束：放開查詢；期間同路由換了報表的，按新報表重新載入 */
function endQuery() {
  querying.value = false
  if (reloadPending) {
    reloadPending = false
    loadInitial()
  }
}

/** 表單裡的引數轉成提交的查詢引數 { 資料集編碼: { 引數名: 值 } } */
function buildFormSetParam() {
  return Object.fromEntries(
    paramGroups.value
      .filter((group) => group.name)
      .map((group) => [
        group.name,
        Object.fromEntries(group.children.map((param) => [param.name, toParamValue(param.value)]))
      ])
  )
}

/**
 * 表單值轉成提交的引數值：多選用英文逗號拼接（與 SQL 的 in (${引數}) 配合）；undefined（清空的下拉）提交空串，保留引數鍵
 * （JSON 會丟掉 undefined 的鍵，回顯後查詢項消失）；null（模板已有的 NULL、清空的日期）原樣提交，JSON 保留鍵，仍繫結 SQL NULL；其他原樣
 */
function toParamValue(value: any) {
  if (Array.isArray(value)) {
    return value.join(',')
  }
  return value === undefined ? '' : value
}

/** 引數值轉成表單值：顯示為多選下拉時拆成陣列；顯示為下拉時轉成字串，與選項的值一致 */
function toFormValue(value: any, config?: AjExcelParamConfig) {
  if (config?.type !== AJ_EXCEL_PARAM_TYPE.SELECT || !config.options || value == null) {
    return value
  }
  if (!config.multiple) {
    return String(value)
  }
  return String(value) === '' ? [] : String(value).split(',')
}

/** URL 查詢引數裡可能是報表引數的鍵：管理端的 reportCode 是報表編碼，不當作引數 */
function isUrlParamKey(key: string) {
  return !!props.shareToken || key !== 'reportCode'
}

/**
 * URL 中的查詢引數初值（上游跟進 UP-F02）：只取持久模板 setParam 已宣告的引數，鍵為「資料集編碼.引數名」或「引數名」（前者優先，
 * 後者對所有宣告瞭該引數的資料集生效），同一個鍵出現多次時用英文逗號拼接，不丟值；未宣告的鍵忽略，不進入取數。
 * 匿名分享時後端仍按資料集宣告的引數過濾（AjDataSetServiceImpl#filterShareContext）
 *
 * @return 合併了 URL 初值的查詢引數；URL 沒有命中宣告的引數時返回 null
 */
function buildUrlSetParam() {
  const urlValue = (key: string) => {
    if (!isUrlParamKey(key)) {
      return undefined
    }
    const value = route.query[key]
    if (value == null) {
      return undefined
    }
    return Array.isArray(value) ? value.filter((item) => item != null).join(',') : value
  }
  let hit = false
  const setParam = Object.fromEntries(
    Object.entries(setParamObject).map(([setCode, params]) => {
      if (!params) {
        return [setCode, params]
      }
      const merged = { ...params }
      for (const paramName of Object.keys(params)) {
        const value = urlValue(setCode + '.' + paramName) ?? urlValue(paramName)
        if (value === undefined) {
          continue
        }
        merged[paramName] = value
        hit = true
      }
      return [setCode, merged]
    })
  )
  return hit ? setParam : null
}

/**
 * 按查詢引數與檢視設定渲染查詢表單：分組為 null 時同 AJ 的 for...in，當作沒有引數的空分組
 *
 * @param source 表單的取值，預設為 setParamObject；重置時傳入開啟頁面時的引數
 */
function renderForm(
  viewConfig?: AjExcelViewConfig,
  source: Record<string, Record<string, any> | null> = setParamObject
) {
  formViewConfig = viewConfig
  paramGroups.value = Object.entries(source).map(([name, params]) => ({
    name,
    children: Object.entries(params ?? {}).map(([paramName, value]) => {
      const config = viewConfig?.params?.[name]?.[paramName]
      return { name: paramName, value: toFormValue(value, config), config }
    })
  }))
}

/** 解析報表內容裡的檢視設定；內容為空或不是快照時沒有設定 */
function parseViewConfig(content?: string) {
  try {
    return getViewConfig(parseSnapshot(content))
  } catch {
    return undefined
  }
}

/** 解析 JSON 物件文字；不是物件或解析失敗時返回 fallback */
function parseJson<T>(text: string | undefined, fallback: T): T {
  try {
    const value = text ? JSON.parse(text) : null
    return value && typeof value === 'object' ? value : fallback
  } catch {
    return fallback
  }
}

/**
 * 讀取持久模板（查詢引數的宣告與預設值、檢視設定），渲染查詢表單：管理端用 get（查詢或設計許可權都可訪問），匿名用分享令牌的詳情。
 * 預覽失敗時（如模板預設值不可查詢）使用者仍可在表單裡改引數重新查詢
 *
 * @param mergeUrl 是否按已宣告的引數合併 URL 初值，作為首次正式預覽的查詢引數
 * @return 是否讀到了模板
 */
async function loadTemplate(mergeUrl: boolean) {
  const signal = viewAbort.signal
  let detail: { reportType?: string; setParam?: string; content?: string } | null
  try {
    detail = props.shareToken
      ? await withShareToken((token) => getShareDocument(token))
      : await getDocumentDesign(currentReportCode.value)
  } catch {
    // 管理端介面錯誤宿主已提示；讀不到模板時照常按儲存的預設值預覽
    return false
  }
  // 讀取期間同路由換了報表：舊模板丟棄；不是 Excel 報表的內容不能當工作簿讀
  if (!detail || detail.reportType !== AJ_REPORT_TYPE.EXCEL || signal.aborted) {
    return false
  }
  setParamObject = parseJson(detail.setParam, {})
  const urlSetParam = mergeUrl ? buildUrlSetParam() : null
  if (urlSetParam) {
    setParamObject = urlSetParam
    setParamText = JSON.stringify(urlSetParam)
  }
  renderForm(parseViewConfig(detail.content))
  return true
}

/**
 * 開啟頁面：URL 帶了查詢引數時，先讀持久模板，按已宣告的引數合併 URL 初值後再做首次正式預覽（模板預設值不可查詢時也能用 URL 的值）；
 * 首次預覽失敗且還沒有表單時，讀模板渲染表單，供修改引數後重查
 */
async function loadInitial() {
  // 整段佔用 querying：讀模板到首次預覽（及失敗後讀模板）完成前，不響應查詢、重置，避免與首次預覽交錯
  const signal = viewAbort.signal
  querying.value = true
  try {
    const templateLoaded =
      Object.keys(route.query).some(isUrlParamKey) && (await loadTemplate(true))
    // 期間同路由換了報表：不再繼續，結束後按新報表重新載入（見 endQuery）
    if (signal.aborted) {
      return
    }
    // 「重置」的基線：URL 命中宣告的引數時為合併後的引數（首次預覽就按它取數）；否則為首次預覽返回的引數
    if (templateLoaded && setParamText) {
      initialSetParamText = setParamText
    }
    // 首次預覽失敗且還沒有表單時，讀模板渲染表單，基線為模板裡的引數
    if (!(await preview()) && !templateLoaded && !signal.aborted) {
      await loadTemplate(false)
    }
    if (signal.aborted) {
      return
    }
    if (initialSetParamText == null) {
      initialSetParamText = JSON.stringify(setParamObject)
    }
  } finally {
    endQuery()
  }
}

/**
 * 預覽：取數後渲染查詢表單和表格；呼叫方用 querying 保證同一時間只有一次預覽
 *
 * @return 是否預覽成功（當前報表的快照渲染成功）；取數、解析失敗時不改表單、表格、匯出引數
 */
async function preview(): Promise<boolean> {
  // 發起時的報表：同路由換了報表（含換走再換回）後返回的舊響應丟棄，不渲染、不改表單與匯出引數
  const identity = viewIdentity.value
  const signal = viewAbort.signal
  // 分享場景請求體只帶查詢引數；報表由令牌決定。渲染只用公開欄位，管理端、匿名的預覽結果都滿足
  let data: AjShareDocumentRespVO | null
  try {
    data = props.shareToken
      ? await withShareToken((token) => previewShareDocument(token, { setParam: setParamText }))
      : await previewDocument({
          reportCode: currentReportCode.value,
          setParam: setParamText
        })
  } catch (error) {
    // 管理端介面錯誤宿主已提示；匿名介面的錯誤在這裡提示
    if (props.shareToken && error instanceof Error) {
      message.error(error.message)
    }
    return false
  }
  if (!data || signal.aborted) {
    return false
  }
  // 介面按庫裡報表的型別返回內容：不是 Excel 報表的快照不能交給表格渲染
  if (data.reportType !== AJ_REPORT_TYPE.EXCEL) {
    message.error('報表不存在或不是 Excel 報表')
    return false
  }
  let snapshot: Record<string, any> | null
  let nextSetParam: Record<string, Record<string, any> | null>
  try {
    snapshot = parseSnapshot(data.content)
    nextSetParam = data.setParam ? JSON.parse(data.setParam) : {}
  } catch {
    message.error('報表內容格式不正確，無法顯示')
    return false
  }
  // 解析都成功後，表單按這次實際使用的引數渲染（保留原值）
  setParamObject = nextSetParam
  const viewConfig = getViewConfig(snapshot)
  renderForm(viewConfig)
  // 展示分頁：每次查詢回到第 1 頁；每頁行數用檢視設定的，檢視者改過時沿用
  currentSnapshot = snapshot
  currentViewConfig = viewConfig
  currentIdentity = identity
  // 匯出、列印的依據隨快照更新；空快照（沒有內容）不放開
  output.value = snapshot ? { identity, setParam: nextSetParam } : null
  paging.page = 1
  if (!pageSizeChosen) {
    paging.pageSize = viewConfig?.pagination?.pageSize || AJ_EXCEL_PAGE_SIZES[0]
  }
  // 以最後一次重建為準：當前報表的快照掛載成功才算預覽成功（匯出、列印同時可用，見 outputReady）
  const rendered = await requestRender()
  return rendered && !!snapshot && !signal.aborted
}

/** 分頁條改了每頁行數：回到第 1 頁，之後的查詢沿用這個行數 */
function handlePageSizeChange() {
  pageSizeChosen = true
  paging.page = 1
  requestRender()
}

/**
 * 重建表格，序列執行：上一次還在重建時只記下「還要再建」，完成後按最新的頁碼、開關再建一次，
 * 連續翻頁不會同時掛載多個工作簿
 */
async function requestRender(): Promise<boolean> {
  if (rendering) {
    renderAgain = true
    return rendering
  }
  sheetReady.value = false
  rendering = (async () => {
    let created = false
    do {
      renderAgain = false
      created = await renderPage()
    } while (renderAgain)
    sheetReady.value = created
    return created
  })()
  try {
    return await rendering
  } finally {
    rendering = null
  }
}

/**
 * 按當前頁碼切出分頁的工作表後建表格：檢視設定沒有開啟分頁、沒有可分頁的工作表（如都已隱藏）或檢視者關掉了分頁時，
 * 顯示完整的快照；頁碼超出範圍時收回到首頁或末頁。
 * 分頁的工作表不能分頁時（生效的篩選、不能按頁對映的條件格式，見 getPagingFallbackReason）也顯示完整的快照，分頁條只給提示
 */
async function renderPage() {
  // 換了報表、新報表還沒有預覽成功：銷燬上一報表的表格，收起分頁條
  if (currentIdentity !== viewIdentity.value) {
    paging.available = false
    paging.fallback = ''
    await frameRef.value?.destroy()
    return false
  }
  let data = currentSnapshot
  const pagination = currentViewConfig?.pagination
  const sheetId = data && pagination?.enabled ? resolvePagedSheetId(data, pagination) : null
  paging.available = !!sheetId
  paging.fallback = (data && sheetId && getPagingFallbackReason(data, sheetId)) || ''
  if (paging.fallback) {
    paging.sheetName = data!.sheets[sheetId!].name || sheetId!
  }
  if (data && pagination && paging.available && paging.on && !paging.fallback) {
    const result = paginateSnapshot(data, pagination, paging.page, paging.pageSize)
    if (result) {
      data = result.snapshot
      paging.page = result.page
      paging.total = result.total
      paging.sheetName = result.sheetName
    }
  }
  return await createSheet(data, currentViewConfig)
}

/**
 * 按最近一次成功預覽的查詢引數生成匯出檔案：服務端按儲存的模板和查詢引數生成，不提交當前表格的資料。
 * 沒有預覽結果、匿名介面失敗時在這裡提示並返回 undefined（匿名介面不走統一請求客戶端）
 */
async function fetchExportFile(exportType: string): Promise<Blob | undefined> {
  // 按鈕在 outputReady 之前已禁用；這裡再攔一次，不用空引數或模板引數匯出
  if (!outputReady.value) {
    message.error('還沒有預覽結果，請先查詢')
    return
  }
  const data = { setParam: JSON.stringify(output.value!.setParam), exportType }
  if (!props.shareToken) {
    return await exportDocument({ reportCode: currentReportCode.value, ...data })
  }
  try {
    return await withShareToken((token) => exportShareDocument(token, data))
  } catch (error) {
    // 使用者已離開頁面時不再提示過期的錯誤
    if (!unmounted && error instanceof Error) {
      message.error(error.message)
    }
  }
}

/**
 * 瀏覽器處理匯出 xlsx：只把螢幕上這一版預覽的完整快照（後臺或匿名預覽介面按同一許可權取好數，不是分頁、收起空白後的顯示用快照）編碼成 xlsx，
 * 不重新取數、不請求服務端。載入編解碼、編碼期間離開頁面時不下載（返回 null）；重新查詢、換了報表時不匯出，避免與螢幕上的表格不一致。
 * warnings 是編碼器報告的沒有保留或已降級的內容，檔案照常下載
 */
async function encodeBrowserXlsx(): Promise<{ blob: Blob; warnings: string[] } | null> {
  const snapshot = currentSnapshot
  const identity = output.value?.identity
  if (!outputReady.value || !snapshot) {
    throw new Error('還沒有預覽結果，請先查詢')
  }
  const assertCurrent = () => {
    if (!outputReady.value || currentSnapshot !== snapshot || output.value?.identity !== identity) {
      throw new Error('預覽已經更新，請重新匯出')
    }
  }
  const io = await loadUniverSheetsIo('sheets', 'encodeXlsxWithReport')
  if (unmounted) {
    return null
  }
  assertCurrent()
  const { bytes, warnings } = await exportXlsxInBrowser(snapshot, io)
  if (unmounted) {
    return null
  }
  assertCurrent()
  return { blob: new Blob([bytes], { type: XLSX_MIME_TYPE }), warnings }
}

/**
 * 匯出 Excel、PDF 或 Word：預設服務端按最近一次成功預覽的查詢引數重新生成；xlsx 可選瀏覽器處理（見 encodeBrowserXlsx）。
 * 失敗時明確提示，不自動換另一種方式
 */
async function handleExport(exportType: string, mode: XlsxIoMode = XLSX_IO_MODE.SERVER) {
  const isPdf = exportType === AJ_EXCEL_EXPORT_TYPE.PDF
  const isWord = exportType === AJ_EXCEL_EXPORT_TYPE.WORD
  const browser = mode === XLSX_IO_MODE.BROWSER && exportType === AJ_EXCEL_EXPORT_TYPE.EXCEL
  const fileName =
    (currentReportCode.value || props.fileName || 'report') +
    (isPdf ? '.pdf' : isWord ? '.docx' : '.xlsx')
  // 上一次匯出、列印還沒結束時不重複發起
  if (exporting.value) {
    return
  }
  exporting.value = true
  try {
    if (browser) {
      try {
        // download.excel 的型別是 .xls 的 application/vnd.ms-excel，瀏覽器編碼的 xlsx 用自己的型別
        const encoded = await encodeBrowserXlsx()
        if (!encoded) {
          return
        }
        download.file(encoded.blob, fileName, XLSX_MIME_TYPE)
        if (encoded.warnings.length) {
          message.notifyWarning(
            `檔案已匯出，但以下內容可能沒有保留：${encoded.warnings.join('；')}`
          )
        }
      } catch (error) {
        // 使用者已離開頁面時不再提示過期的匯出錯誤
        if (!unmounted && error instanceof Error) {
          message.error(`匯出失敗：${error.message}；可以改用服務端處理再試`)
        }
      }
      return
    }
    const blob = await fetchExportFile(exportType)
    if (!blob) {
      return
    }
    if (isPdf) {
      download.pdf(blob, fileName)
    } else if (isWord) {
      // download.word 的型別是 .doc 的 application/msword，docx 用自己的型別
      download.file(blob, fileName, DOCX_MIME_TYPE)
    } else {
      download.excel(blob, fileName)
    }
  } finally {
    exporting.value = false
  }
}

/** 移除列印用的 iframe，釋放 PDF 地址 */
function removePrintFrame() {
  printFrame?.remove()
  printFrame = null
  if (printUrl) {
    URL.revokeObjectURL(printUrl)
  }
  printUrl = ''
}

/**
 * 列印（上游跟進 UP-F03）：生成與匯出 PDF 相同的檔案（A4，紙張方向按檢視設定，超出一頁時分頁），載入隱藏 iframe 後
 * 開啟瀏覽器的列印預覽；瀏覽器不允許在 iframe 裡列印 PDF 時，改為新視窗開啟，由使用者在 PDF 檢視器裡列印
 */
async function handlePrint() {
  exporting.value = true
  try {
    const blob = await fetchExportFile(AJ_EXCEL_EXPORT_TYPE.PDF)
    // 生成 PDF 期間已離開頁面：不再建立 iframe 與 PDF 地址
    if (!blob || unmounted) {
      return
    }
    removePrintFrame()
    printUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
    const frame = document.createElement('iframe')
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
    frame.onload = () => {
      try {
        frame.contentWindow!.focus()
        frame.contentWindow!.print()
      } catch {
        // 未傳 noopener，返回 null 即新視窗被瀏覽器攔截
        if (!window.open(printUrl, '_blank')) {
          message.warning('瀏覽器阻止了新視窗，請允許彈出視窗後重試')
        }
      }
    }
    frame.src = printUrl
    document.body.appendChild(frame)
    printFrame = frame
  } finally {
    exporting.value = false
  }
}

/**
 * 初始化表格（只讀：不顯示工具欄、公式欄，不可編輯；公式格顯示服務端算好的值，瀏覽器裡不重算）
 *
 * 檢視設定（上游跟進 UP-F04）：hideHeaders 隱藏行號列標；hideBlank 把每個工作表收到有內容的行列（含只有樣式的空白單元格、
 * 合併、圖片、圖表），隻影響檢視，匯出仍是完整工作簿；都沒有設定時同舊報表。
 * 圖表按後端展開後的資料畫、只讀（上游 IB74GZ），見 UniverSheet
 *
 * @return 是否建立成功；失敗時舊錶格已銷燬，匯出、列印不可用（見 sheetReady），同一查詢的引數保留，之後掛載成功即恢復
 */
async function createSheet(
  snapshot: Record<string, any> | null,
  viewConfig?: AjExcelViewConfig
): Promise<boolean> {
  const data = snapshot && viewConfig?.hideBlank ? trimBlank(snapshot) : snapshot
  try {
    // 重新查詢時先銷燬舊錶格再建立（create 內部處理）
    await frameRef.value!.create(data, { mode: 'view', hideHeaders: !!viewConfig?.hideHeaders })
    if (unmounted) {
      return false
    }
    // 表格掛載成功後再查瀏覽器 xlsx 匯出能力：複用表格已載入的 sheets 入口，資源包首次載入失敗、之後恢復時隨之重新整理
    xlsxExportCapable.value = await canExportXlsxInBrowser()
    return !unmounted
  } catch (error) {
    // 載入失敗（如資源包下載失敗）時 UniverSheet 已在元件內給出提示；螢幕上沒有表格，匯出、列印不可用（見 sheetReady）
    console.error(error)
    return false
  }
}

/**
 * 同一路由原地切換報表（只改 reportCode）：清掉上一報表的匯出依據、查詢條件、表格與分頁，按新報表重新載入；
 * 正在載入、查詢時等它結束（舊響應按報表身份丟棄）再載入。表格經序列重建銷燬（見 renderPage），
 * 上一報表的表格還在建立時，等它建立完再銷燬。匿名分享的身份不隨訪問令牌續期變化，不會觸發
 */
watch(viewIdentity, () => {
  viewAbort.abort()
  viewAbort = new AbortController()
  output.value = null
  currentSnapshot = null
  currentViewConfig = undefined
  // 快照不再屬於任何報表：換回原報表時也不會按空快照建表格，等新的預覽成功
  currentIdentity = ''
  requestRender()
  initialSetParamText = null
  setParamText = ''
  setParamObject = {}
  formViewConfig = undefined
  paramGroups.value = []
  if (!hasViewPermission.value) {
    return
  }
  if (querying.value) {
    reloadPending = true
  } else {
    loadInitial()
  }
})

/** 初始化 */
onMounted(() => {
  if (hasViewPermission.value) {
    loadInitial()
  }
})

/** 解除安裝 */
onBeforeUnmount(() => {
  unmounted = true
  viewAbort.abort()
  removePrintFrame()
})
</script>

<template>
  <div
    class="w-full flex flex-col overflow-hidden bg-white"
    :class="embedded ? 'h-full' : 'h-100vh'"
  >
    <ElResult
      v-if="!hasViewPermission"
      class="w-full"
      icon="warning"
      title="無許可權"
      :sub-title="`您沒有檢視該 Excel 報表的許可權（${AJ_PERMISSION.DOCUMENT.query}），請聯絡管理員`"
    />
    <template v-else>
      <!-- 窄屏放不下時工具欄橫向滾動，按鈕不被截斷 -->
      <div
        class="flex flex-[0_0_36px] items-center overflow-x-auto overflow-y-hidden border-b border-b-[#e8eaec] border-b-solid px-12px"
      >
        <!-- 查詢條件的展開、收起：收起後表格佔滿高度 -->
        <ElButton v-if="hasParams" class="mr-16px !text-[#444]" link @click="toggleQueryBar">
          <Icon :icon="collapsed ? 'ep:arrow-down' : 'ep:arrow-up'" class="mr-4px" />
          查詢條件
        </ElButton>
        <!-- 匯出 xlsx：瀏覽器處理只在資源包開放時出現（後臺、匿名分享相同）；預設服務端 -->
        <ElDropdown
          v-if="canExport && xlsxExportCapable"
          trigger="click"
          :disabled="exporting || !outputReady"
          @command="(mode: XlsxIoMode) => handleExport(AJ_EXCEL_EXPORT_TYPE.EXCEL, mode)"
        >
          <ElButton class="mr-16px !text-[#444]" link :loading="exporting" :disabled="!outputReady">
            <Icon icon="ep:download" class="mr-4px" />匯出excel
            <Icon icon="ep:arrow-down" class="ml-2px" />
          </ElButton>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem :command="XLSX_IO_MODE.SERVER">
                服務端處理（預設）：按當前查詢條件重新取數生成
              </ElDropdownItem>
              <ElDropdownItem :command="XLSX_IO_MODE.BROWSER">
                瀏覽器處理：直接匯出當前預覽，保留公式，常見圖表轉為 Excel 原生圖表
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
        <ElButton
          v-else-if="canExport"
          class="mr-16px !text-[#444]"
          link
          :loading="exporting"
          :disabled="!outputReady"
          @click="handleExport(AJ_EXCEL_EXPORT_TYPE.EXCEL)"
        >
          <Icon icon="ep:download" class="mr-4px" />匯出excel
        </ElButton>
        <ElButton
          v-if="canExport"
          class="mr-16px !text-[#444]"
          link
          :loading="exporting"
          :disabled="!outputReady"
          @click="handleExport(AJ_EXCEL_EXPORT_TYPE.PDF)"
        >
          <Icon icon="ep:document" class="mr-4px" />匯出pdf
        </ElButton>
        <!-- 匯出 Word：服務端把第一個工作表寫成可編輯的 docx 表格，取數、許可權同匯出 Excel、PDF -->
        <ElButton
          v-if="canExport"
          class="mr-16px !text-[#444]"
          link
          :loading="exporting"
          :disabled="!outputReady"
          @click="handleExport(AJ_EXCEL_EXPORT_TYPE.WORD)"
        >
          <Icon icon="ep:tickets" class="mr-4px" />匯出word
        </ElButton>
        <!-- 列印：按檢視設定的 A4 紙張方向生成 PDF（與匯出 PDF 同一份），在瀏覽器列印預覽裡列印（上游跟進 UP-F03） -->
        <ElButton
          v-if="canExport"
          class="mr-16px !text-[#444]"
          link
          :loading="exporting"
          :disabled="!outputReady"
          @click="handlePrint"
        >
          <Icon icon="ep:printer" class="mr-4px" />列印
        </ElButton>
      </div>
      <!-- 查詢條件：表格上方緊湊排列，放不下時換行；多個資料集都有引數時在每組前標出資料集編碼 -->
      <div
        v-if="hasParams && !collapsed"
        class="flex flex-[0_0_auto] flex-wrap items-center gap-x-16px gap-y-8px border-b border-b-[#e8eaec] border-b-solid px-12px py-8px text-12px"
      >
        <template v-for="(group, groupIndex) in paramGroups" :key="groupIndex + 'excel'">
          <span
            v-if="showGroupName && group.children.length"
            class="rounded-2px bg-[#f4f4f5] px-6px leading-20px text-[#909399]"
          >
            {{ group.name }}
          </span>
          <div
            v-for="(param, paramIndex) in group.children"
            :key="paramIndex + 'excel2'"
            class="flex items-center"
          >
            <!-- 按檢視設定顯示中文標籤與控制元件（上游跟進 UP-F01）；沒有設定時同舊報表：引數名 + 文字框 -->
            <label
              class="mr-6px whitespace-nowrap text-[#606266]"
              :title="group.name + '.' + param.name"
            >
              {{ param.config?.label || param.name }}：
            </label>
            <QueryParamField
              v-model="param.value"
              :config="param.config"
              size="small"
              :width-class="fieldWidthClass(param.config)"
            />
          </div>
        </template>
        <div class="flex items-center">
          <ElButton type="primary" size="small" :loading="querying" @click="searchPreview">
            查詢
          </ElButton>
          <ElButton size="small" :disabled="querying" @click="handleReset">重置</ElButton>
        </div>
      </div>
      <div class="relative min-h-0 flex-auto">
        <UniverSheet ref="frameRef" />
      </div>
      <!-- 展示分頁：檢視設定開啟且有可分頁的工作表時顯示；關掉開關看完整工作表，查詢後回到第 1 頁 -->
      <div
        v-if="paging.available"
        class="flex flex-[0_0_auto] flex-wrap items-center gap-x-12px gap-y-4px border-t border-t-[#e8eaec] border-t-solid px-12px py-4px text-12px text-[#606266]"
      >
        <!-- 分頁的工作表不能分頁（生效的篩選、不能按頁對映的條件格式）時，顯示完整工作表，只提示原因 -->
        <span v-if="paging.fallback" class="text-[#e6a23c]">
          工作表「{{ paging.sheetName }}」{{ paging.fallback }}，已顯示完整工作表
        </span>
        <ElSwitch
          v-else
          v-model="paging.on"
          size="small"
          active-text="分頁顯示"
          @change="requestRender"
        />
        <template v-if="!paging.fallback && paging.on">
          <span class="max-w-240px truncate" :title="paging.sheetName">
            工作表「{{ paging.sheetName }}」
          </span>
          <ElPagination
            v-model:current-page="paging.page"
            v-model:page-size="paging.pageSize"
            :page-sizes="PAGE_SIZE_OPTIONS"
            :total="paging.total"
            size="small"
            background
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handlePageSizeChange"
            @current-change="requestRender"
          />
        </template>
        <span v-else-if="!paging.fallback" class="text-[#909399]">當前顯示完整工作表</span>
      </div>
    </template>
  </div>
</template>
