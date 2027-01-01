<script lang="ts" setup>
import type {
  AjDashboardGetDataReqVO,
  AjDashboardDataRespVO
} from '@/api/report/ajreport/dashboard'
import type { TableTreeIssue, TableTreeRow } from './table-tree'

import { toDisplayString } from 'vue'

import { isEqual } from '@/utils'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'
import { isAjPageEnabled } from '@/views/report/ajreport/utils'

import RollList from './roll-list.vue'
import { buildXlsxBlob } from './xlsx-writer'
import {
  escapeCsvFormula,
  isHtmlColumn,
  isImageColumn,
  toTableHtmlText,
  vTableHtml
} from './table-html'
import { getTableConditionStyle } from './table-condition'
import TableImageCell from './table-image-cell.vue'
import {
  buildTreeRows,
  describeTreeIssues,
  getTableTreeConfig,
  pageTreeByRoots,
  visibleTreeRows
} from './table-tree'

defineOptions({ name: 'WidgetTable' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const {
  optionsSetup: optionsSetUp,
  optionsData,
  optionsStyle: optionsPosition,
  registerLinkageTarget,
  startRefresh,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData,
  queryEchartsDataPage
} = useWidget(props, { setOptionsData })
const message = useMessage()

const hackReset = ref(true)
// 滾動列表的動畫引數（handlerRollFn 按配置改寫）；可視行數見 rollVis
const options = reactive<Record<string, any>>({
  titCell: '.hd ul',
  mainCell: '.bd ul',
  effect: 'topLoop',
  autoPage: true,
  autoPlay: true,
  rowHeight: '50px'
})
const header = ref<any[]>([])
const list = ref<any>([]) // 表體顯示的行；分頁時為當前頁

// ========== 分頁（setup.pageEnabled） ==========

const DEFAULT_PAGE_SIZE = 10
const pageNo = ref(1) // 已顯示的頁：動態資料分頁時和 list、total 在取數成功後一起更新
const total = ref(0) // 全部行數：靜態資料為陣列長度，動態資料為後端返回的 total
const staticRows = ref<any[]>([]) // 靜態資料分頁時的全部行
const pageLoading = ref(false) // 動態資料分頁：當前要顯示的頁正在取數
const pageError = ref('') // 動態資料分頁：當前要顯示的頁取數失敗的原因（管理端另有右上角提示，匿名分享只有這裡）
/** 動態資料分頁要顯示的頁：取數引數（聯動已寫入 contextData）、頁碼、每頁行數 */
interface PageRequest {
  params: AjDashboardGetDataReqVO
  pageNo: number
  pageSize: number
}
// 當前要顯示的頁。翻頁、換資料或篩選時換成新的物件，之前發出的請求返回時不是它就丟棄：
// 慢的舊頁、舊篩選條件、定時重新整理的結果不會覆蓋之後要顯示的頁
let pageRequest: PageRequest | undefined
// 在途的 pageRequest 是不是定時重新整理（同一頁重取）：滾完翻頁時可以直接替換它，翻頁、篩選的請求則要等它返回
let pageRefreshing = false
/**
 * 是否分頁：配置開啟時生效；舊大屏沒有該項按關閉，仍是原來一次顯示全部、按動畫設定滾動。
 * 取值按 isAjPageEnabled 判定，字串 'false' 等不算開啟
 */
const pageEnabled = computed(() => isAjPageEnabled(optionsSetUp.value.pageEnabled))
const pageSize = computed(() => {
  const size = Number(optionsSetUp.value.pageSize)
  return Number.isInteger(size) && size > 0 ? size : DEFAULT_PAGE_SIZE
}) // 每頁行數：不是正整數時按 10
// 動態資料分頁已顯示的每頁行數：和頁碼、行、總數一起在取數成功後更新。改了每頁行數、新頁還沒返回時
// 分頁條仍按上次成功的每頁行數，避免 Element Plus 按新行數 + 舊總數夾住舊頁碼再觸發換頁
const shownPageSize = ref<number>()
const isDynamicPage = computed(
  () => pageEnabled.value && optionsData.value.dataType !== 'staticData'
) // 動態資料分頁：前端只有當前頁
/** 分頁條的每頁行數：動態資料分頁為已顯示的（還沒有成功取數時同配置），其餘為配置的 */
const pagerPageSize = computed(() =>
  isDynamicPage.value ? (shownPageSize.value ?? pageSize.value) : pageSize.value
)
const PAGER_HEIGHT = 32 // 分頁條的高度：上下內邊距 4px + 小號分頁 24px
/**
 * 滾動列表的可視行數：分頁且不自動滾動時為已顯示頁的每頁行數，顯示當前頁全部行（超出元件高度時在表格區內上下滾動），
 * 改每頁行數後隨新頁取數成功一起變化，「行數隨高度」對這種手動翻頁不生效；其餘按配置的可視行數，
 * 開啟「行數隨高度」（setup.visFitHeight，舊大屏沒有該項按關閉）時為元件高度減去表頭（顯示時）、分頁條後能完整放下的行數，至少 1 行
 */
const rollVis = computed(() => {
  if (pageEnabled.value && !optionsSetUp.value.isRoll) {
    // 樹形按根分頁時一頁的行數隨子樹大小變化，按當前顯示的行數
    return treeActive.value ? Math.max(displayRows.value.length, 1) : pagerPageSize.value
  }
  if (!optionsSetUp.value.visFitHeight) {
    return optionsSetUp.value.vis
  }
  const rowHeight = Number(optionsSetUp.value.rowHeight) || 50
  let height = Number(optionsPosition.value.height) || 0
  if (optionsSetUp.value.isHeader) {
    height -= rowHeight
  }
  if (pageEnabled.value) {
    height -= PAGER_HEIGHT
  }
  return Math.max(1, Math.floor(height / rowHeight))
})
/** 滾到底時的動作（setup.rollEndAction）：refresh 定時重新整理的新資料等滾完一輪再換上；nextPage 滾完當前頁翻到下一頁 */
const rollEndAction = computed(() => optionsSetUp.value.rollEndAction || 'none')
/** 傳給滾動列表的引數：自動翻頁時，當前頁行數少、不滾動也按滾動間隔翻頁 */
const rollOptions = computed(() => ({
  ...options,
  vis: rollVis.value,
  idleEnd: rollEndAction.value === 'nextPage' && pageEnabled.value
}))

// ========== 樹形行（setup.treeIdKey、setup.treeParentKey，見 tableTree.ts） ==========

const treeConfig = computed(() => getTableTreeConfig(optionsSetUp.value)) // 樹形配置：兩個欄位都填了才開啟
/** 是否按樹形顯示：動態資料分頁時後端按明細行分頁、子樹會被切開，不按樹形顯示（見 treeHint） */
const treeActive = computed(() => !!treeConfig.value && !isDynamicPage.value)
const treeIndent = computed(() => {
  const indent = Number(optionsSetUp.value.treeIndent)
  return indent >= 0 ? indent : 16
}) // 每層縮排的畫素
/** 預設展開的層級：0 只顯示根，不是非負整數（-1、舊大屏沒有該項）時全部展開 */
const treeExpandDepth = computed(() => {
  const depth = Number(optionsSetUp.value.treeExpandDepth)
  return Number.isInteger(depth) && depth >= 0 ? depth : Infinity
})
// 點過展開、摺疊的節點鍵（相對預設展開層級取反）；定時重新整理保留，換資料、聯動篩選、改配置時清空（見 initData）
const treeToggledKeys = shallowRef<Set<string>>(new Set())
/** 節點是否摺疊：預設展開層級以下的節點摺疊，點過的取反 */
function isTreeCollapsed(node: TableTreeRow) {
  return (
    node.hasChildren && node.depth >= treeExpandDepth.value !== treeToggledKeys.value.has(node.key)
  )
}

// 靜態資料按根分頁時當前頁的樹形行與全部資料的異常（showStaticPage 計算）：整棵樹按全部行建，不按頁重建
const staticTreePage = shallowRef<{ rows: TableTreeRow[]; issues: TableTreeIssue[] }>()
/** 當前的樹形行（未按摺疊過濾）及異常；不按樹形顯示時為 undefined */
const treeResult = computed(() => {
  if (!treeActive.value) {
    return undefined
  }
  if (pageEnabled.value) {
    return staticTreePage.value
  }
  return buildTreeRows(list.value || [], treeConfig.value!)
})
/** 表體顯示的行：樹形時按摺疊過濾並帶層級資訊；index 用於奇偶行背景 */
const displayRows = computed<{ item: any; index: number; tree?: TableTreeRow }[]>(() => {
  const tree = treeResult.value
  if (!tree) {
    return (list.value || []).map((item, index) => ({ item, index }))
  }
  const collapsedKeys = new Set(tree.rows.filter(isTreeCollapsed).map((node) => node.key))
  return visibleTreeRows(tree.rows, collapsedKeys).map((node, index) => ({
    item: node.row,
    index,
    tree: node
  }))
})
/** 展開、摺疊一個節點；自動滾動時滾動列表按新的行數重新開始 */
function toggleTreeNode(key: string) {
  const keys = new Set(treeToggledKeys.value)
  if (keys.has(key)) {
    keys.delete(key)
  } else {
    keys.add(key)
  }
  treeToggledKeys.value = keys
  if (optionsSetUp.value.isRoll) {
    hackResetFun()
  }
}

const treeHint = computed(() => {
  if (treeConfig.value && isDynamicPage.value) {
    return '樹形：動態資料分頁時按明細行分頁，不按樹形顯示'
  }
  const issues = treeResult.value ? describeTreeIssues(treeResult.value.issues) : ''
  return issues ? '樹形資料異常：' + issues + '（已升為根或掛成葉子顯示）' : ''
}) // 設計器裡的樹形提示
/** 預覽、分享不彈提示，只在控制檯告警 */
watch(treeHint, (hint) => {
  if (hint && props.ispreview) {
    console.warn('[大屏表格]', hint)
  }
})
/** 匯出的行：動態資料分頁時為當前頁（匯出框寫明範圍，不為匯出逐頁拉取全部），其餘為全部行 */
const exportRows = computed<any[]>(() => {
  if (pageEnabled.value && !isDynamicPage.value) {
    return staticRows.value
  }
  return list.value || []
})
const pagerStyle = computed(() => {
  const color = optionsSetUp.value.bodyColor
  return {
    '--el-pagination-bg-color': 'transparent',
    '--el-pagination-button-bg-color': 'transparent',
    '--el-pagination-button-disabled-bg-color': 'transparent',
    '--el-pagination-text-color': color,
    '--el-pagination-button-color': color,
    '--el-pagination-button-disabled-color': color
  }
})

/**
 * 靜態資料分頁：按當前頁擷取；頁碼超出（資料變少）時回到最後一頁。
 * 樹形時按根分頁：總數為根的個數，一個根連同整棵子樹在同一頁
 */
function showStaticPage() {
  const tree = treeConfig.value ? buildTreeRows(staticRows.value, treeConfig.value) : undefined
  total.value = tree ? pageTreeByRoots(tree.rows, 1, 1).total : staticRows.value.length
  const lastPage = Math.max(1, Math.ceil(total.value / pageSize.value))
  if (pageNo.value > lastPage) {
    pageNo.value = lastPage
  }
  if (tree) {
    const rows = pageTreeByRoots(tree.rows, pageNo.value, pageSize.value).rows
    staticTreePage.value = { rows, issues: tree.issues }
    list.value = rows.map((node) => node.row)
  } else {
    staticTreePage.value = undefined
    const start = (pageNo.value - 1) * pageSize.value
    list.value = staticRows.value.slice(start, start + pageSize.value)
  }
  hackResetFun()
}

/**
 * 動態資料分頁：向後端取 request 指定的一頁，成功後頁碼、行、總數一起更新，並清除失敗原因。
 * 資料變少、要的頁已超出時改取最後一頁。失敗時保留已顯示的頁和失敗的目標（pageRequest），顯示失敗原因，不改取全部資料
 *
 * @param refreshing 是否為定時重新整理（重取已顯示的頁，見 refreshDynamicPage）
 */
function loadDynamicPage(request: PageRequest, refreshing = false) {
  pageRequest = request
  pageRefreshing = refreshing
  pageLoading.value = true
  queryEchartsDataPage(request.params, request.pageNo, request.pageSize).then(
    (res) => {
      if (pageRequest !== request) {
        return
      }
      const lastPage = Math.max(1, Math.ceil(res.total / request.pageSize))
      if (!res.list.length && request.pageNo > lastPage) {
        loadDynamicPage({ ...request, pageNo: lastPage })
        return
      }
      pageLoading.value = false
      pageError.value = ''
      // 定時重新整理的是正在顯示的同一頁：不重建滾動列表，否則重新整理間隔比滾完一輪短時永遠到不了「滾到底」
      if (
        refreshing &&
        request.pageNo === pageNo.value &&
        request.pageSize === shownPageSize.value &&
        keepRollOnRefresh(res.list as AjDashboardDataRespVO, res.total)
      ) {
        return
      }
      pendingRows = undefined
      pendingTotal = undefined
      shownPageSize.value = request.pageSize
      pageNo.value = request.pageNo
      list.value = res.list
      total.value = res.total
      hackResetFun()
    },
    (error) => {
      if (pageRequest !== request) {
        return
      }
      pageLoading.value = false
      pageError.value = `第 ${request.pageNo} 頁載入失敗：${error?.message || '請稍後重試'}`
    }
  )
}

// 換頁後表格區回到頂部（定時重新整理同一頁不動）
const pageArea = ref<HTMLElement>()
watch(pageNo, () => {
  if (pageArea.value) {
    pageArea.value.scrollTop = 0
  }
})

/**
 * 定時重新整理：重取最近要顯示的頁（pageRequest）。成功時它就是已顯示的頁；失敗時它是失敗的目標
 * （如新篩選的第 1 頁、翻到的第 2 頁），重新整理即按原目標重試，失敗原因保留到成功為止。
 * 有翻頁、篩選的請求在途時跳過，等它返回
 */
function refreshDynamicPage() {
  if (pageRequest && !pageLoading.value) {
    loadDynamicPage({ ...pageRequest }, true)
  }
}

/**
 * 動態資料分頁定時重新整理同一頁時，儘量不打斷滾動；返回 true 表示已處理、不必重建滾動列表：
 * - 取回的行、總數與正在顯示的相同：不動
 * - 滾完再重新整理、正在滾動：行和總數都等這一輪滾完再換上（見 handleRollEnd），行數不變也不即時切換
 * - 滾完翻頁：總數立即更新（滾完時按它算下一頁）；行數不變時原地換上新行，滾動位置和計時照常，
 *   真實變化即時可見；行數變了、正在滾動時等這一輪滾完（見 handleRollEnd），不從頭滾
 * 其餘（不處理、沒開滾動）同原來，換上新行並重新開始滾動
 */
function keepRollOnRefresh(rows: any[], rowTotal: number) {
  if (rowTotal === total.value && isEqual(rows, list.value)) {
    pendingRows = undefined
    pendingTotal = undefined
    return true
  }
  if (!optionsSetUp.value.isRoll || rollEndAction.value === 'none') {
    return false
  }
  if (rollEndAction.value === 'refresh' && isRolling()) {
    pendingRows = rows
    pendingTotal = rowTotal
    return true
  }
  total.value = rowTotal
  if (rows.length === (list.value || []).length) {
    pendingRows = undefined
    list.value = rows
    return true
  }
  if (isRolling()) {
    pendingRows = rows
    return true
  }
  return false
}

/** 重試失敗的頁 */
function retryPage() {
  if (pageRequest) {
    loadDynamicPage({ ...pageRequest })
  }
}

// 滾到底時重新整理（rollEndAction 為 refresh）：定時重新整理取回、還沒換上的行，等滾完一輪再換上
let pendingRows: any[] | undefined
// 動態資料分頁「滾完再重新整理」：與 pendingRows 一起等待的總數，滾完時一起換上
let pendingTotal: number | undefined

/** 換上等待中的重新整理資料，按新的行數重新開始滾動 */
function applyPendingRows() {
  list.value = pendingRows
  if (pendingTotal !== undefined) {
    total.value = pendingTotal
  }
  pendingRows = undefined
  pendingTotal = undefined
  hackResetFun()
}

/** 滾動列表滾完一輪：換上等待中的重新整理資料，或翻到下一頁（最後一頁之後回到第一頁） */
function handleRollEnd() {
  if (rollEndAction.value === 'refresh' && pendingRows) {
    applyPendingRows()
    return
  }
  if (
    rollEndAction.value === 'nextPage' &&
    pageEnabled.value &&
    (!pageLoading.value || pageRefreshing)
  ) {
    const lastPage = Math.max(1, Math.ceil(total.value / pagerPageSize.value))
    if (lastPage > 1) {
      pendingRows = undefined // 等待中的同頁重新整理不再需要：直接翻到下一頁
      handlePageChange(pageNo.value >= lastPage ? 1 : pageNo.value + 1)
    } else if (pendingRows) {
      // 重新整理後總數只剩一頁、不翻頁：換上等待中的同頁重新整理，不停留在舊的行上
      applyPendingRows()
    }
  }
}

/** 點選頁碼 */
function handlePageChange(page: number) {
  if (!isDynamicPage.value) {
    pageNo.value = page
    showStaticPage()
  } else if (pageRequest) {
    loadDynamicPage({ ...pageRequest, pageNo: page })
  }
}
// 匯出對話方塊相關資料
const exportDialogVisible = ref(false)
const exporting = ref(false)
const exportForm = reactive({
  fileName: '',
  format: 'excel'
})
// 裝置檢測變數
const isMobile = ref(false)
const screenWidth = ref(window.innerWidth)

// 渲染到滾動列表裡的行：迴圈滾動且行數大於可視行數時加上副本（無縫滾動，見下）
const rollList = computed(() => {
  const rows = displayRows.value
  const vis = Number(rollVis.value) || 1
  // 連續平滑滾動、行數不足一屏且開啟「不足一屏也滾動」：第 count 個起依次是第 0、1、2… 行的副本（按行迴圈），
  // 共 count + vis 個，滾到第 count 個時畫面與開頭相同，滾動列表在這裡接回開頭；副本保留原行的序號，奇偶背景一致
  if (isFillShort()) {
    return Array.from({ length: rows.length + vis }, (_, i) => rows[i % rows.length])
  }
  // 上迴圈、連續平滑滾動：末尾追加前 vis 行的副本
  if ((options.effect === 'topLoop' || options.effect === 'smooth') && rows.length > vis) {
    return rows.concat(rows.slice(0, vis))
  }
  // 下迴圈滾動：開頭加上最後 vis 行的副本（滾動列表從第 vis 個開始顯示）
  if (options.effect === 'bottomLoop' && rows.length > vis) {
    return rows.slice(-vis).concat(rows)
  }
  return rows
})
const styleObj = computed(() => {
  const allStyle = optionsPosition.value
  return {
    position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
    width: allStyle.width + 'px',
    height: allStyle.height + 'px',
    left: allStyle.left + 'px',
    top: allStyle.top + 'px',
    background: optionsSetUp.value.tableBgColor
  }
})
const headerTableStyle = computed(() => {
  const headStyle = optionsSetUp.value
  return {
    'text-align': headStyle.textAlignHeader,
    'font-size': headStyle.fontSizeHeader + 'px',
    'font-weight': headStyle.headTextFontWeight,
    'font-style': headStyle.headTextFontStyle,
    'font-family': headStyle.headTextFontFamily,
    'border-style': headStyle.isLine ? 'solid' : 'none',
    'border-width': headStyle.borderWidth + 'px',
    'border-color': headStyle.borderColor,
    'line-height': headStyle.rowHeight + 'px',
    display: headStyle.isHeader ? 'block' : 'none',
    color: headStyle.headColor,
    'background-color': headStyle.headBackColor
  }
})
const bodyTableStyle = computed(() => {
  const bodyStyle = optionsSetUp.value
  return {
    'text-align': bodyStyle.textAlignBody,
    'font-size': bodyStyle.fontSizeBody + 'px',
    'font-weight': bodyStyle.bodyTextFontWeight,
    'font-style': bodyStyle.bodyTextFontStyle,
    'font-family': bodyStyle.bodyTextFontFamily,
    'border-style': bodyStyle.isLine ? 'solid' : 'none',
    'border-width': bodyStyle.borderWidth + 'px',
    'border-color': bodyStyle.borderColor,
    color: bodyStyle.bodyColor
  }
})
const exportButtonStyle = computed(() => {
  // 根據表頭字型大小動態計算按鈕大小
  const headerFontSize = parseInt(optionsSetUp.value.fontSizeHeader || 16)

  // 計算圖示尺寸，基於表頭字型大小
  const iconSize = Math.max(14, Math.min(24, headerFontSize * 1.1))

  // 計算按鈕高度，略大於圖示尺寸
  const buttonHeight = Math.round(iconSize * 1.8)

  return {
    height: `${buttonHeight}px`,
    fontSize: `${iconSize}px`
  }
})
const exportButtonContainerStyle = computed(() => {
  // 計算按鈕容器的位置，使其恰好超出表頭幾個畫素：按鈕高度 + 5px 的間距
  const buttonHeight = parseInt(exportButtonStyle.value.height)
  return {
    top: `-${buttonHeight + 5}px`
  }
})
// 對話方塊寬度
const dialogWidth = computed(() => {
  if (isMobile.value) {
    return '100%'
  } else if (screenWidth.value < 768) {
    return '90%'
  } else if (screenWidth.value < 992) {
    return '80%'
  } else if (screenWidth.value < 1200) {
    return '60%'
  } else {
    return '420px'
  }
})

/** 強制重新整理滾動列表，按新的行數、引數重新開始 */
function hackResetFun() {
  hackReset.value = false
  nextTick(() => {
    hackReset.value = true
  })
}

/** 按配置設定滾動引數 */
function handlerRollFn() {
  const rollSet = optionsSetUp.value
  options.autoPlay = rollSet.isRoll
  options.effect = rollSet.effect
  options.interTime = rollSet.interTime
  options.delayTime = rollSet.delayTime
  options.scroll = rollSet.scroll
  options.speed = rollSet.smoothSpeed
  // 舊大屏沒有這兩項：懸停暫停按開啟（同原來），不足一屏按不滾動（同原來）
  options.pauseOnHover = rollSet.rollPauseOnHover !== false
  options.fillShort = !!rollSet.rollFillShort
  hackResetFun()
}

/** 資料解析；也是聯動目標收到訊息時的處理 */
function setOptionsData(e?, paramsConfig?) {
  // 聯動目標收到訊息：先把聯動值寫進取數引數 contextData（即 props.value 裡的真實引數）。
  // 有值變化時由下方對 props.value 的深度監聽統一重新取數；沒有變化（如相同引數再次查詢）時監聽不觸發，
  // 由這裡接著取一次。同一次聯動只請求一次；變化的判斷同 Vue（Object.is）。靜態資料、沒有對應引數時不取數
  // 沒有選資料集（dynamicData 為空串、空物件）時不取數，也不改寫它
  const hasDataSet = !!optionsData.value.dynamicData?.setCode
  if (e) {
    if (!hasDataSet) {
      return
    }
    const contextData = optionsData.value.dynamicData.contextData || {}
    const keys = (paramsConfig || [])
      .map((conf) => conf.targetKey)
      .filter((key) => key in contextData)
    const before = keys.map((key) => contextData[key])
    mapLinkageParams(e, paramsConfig)
    const changed = keys.some((key, i) => !Object.is(contextData[key], before[i]))
    if (changed || !keys.length || optionsData.value.dataType === 'staticData') {
      return
    }
  }
  stopRefresh() // 先停掉上一次的定時任務，避免重複重新整理
  pendingRows = undefined
  pendingTotal = undefined
  // 之前在途的分頁請求作廢；分頁時換資料、聯動、篩選都回到第一頁
  pageRequest = undefined
  pageLoading.value = false
  pageError.value = ''
  const tableData = optionsData.value
  if (tableData.dataType == 'staticData') {
    pageNo.value = 1
    shownPageSize.value = undefined
    if (pageEnabled.value) {
      staticRows.value = Array.isArray(tableData.staticData) ? tableData.staticData : []
      showStaticPage()
    } else {
      list.value = tableData.staticData
    }
    return
  }
  if (!hasDataSet) {
    pageNo.value = 1
    shownPageSize.value = undefined
    list.value = []
    total.value = 0
    return
  }
  const dynamicData = mapLinkageParams(e, paramsConfig)
  if (pageEnabled.value) {
    // 動態資料分頁：取第一頁，成功後頁碼才回到 1；預覽時按重新整理時間定時重新整理已顯示的頁（設計器裡只取一次）
    loadDynamicPage({ params: dynamicData, pageNo: 1, pageSize: pageSize.value })
    if (props.ispreview) {
      startRefresh(refreshDynamicPage, tableData.refreshTime)
    }
  } else {
    let firstLoad = true // 這次換資料後的第一次取數立即顯示，之後的定時重新整理才按「滾到底時重新整理」等待
    loadDynamicData(dynamicData, tableData.refreshTime, (res) => {
      // 返回前已改成靜態資料或分頁：丟棄
      if (optionsData.value.dataType == 'staticData' || pageEnabled.value) {
        return
      }
      const refreshing = !firstLoad
      firstLoad = false
      // 定時重新整理取回的行與正在顯示的相同時不重建滾動列表：重建會讓自動滾動回到第一行，
      // 重新整理間隔比滾完一輪短時，預覽裡表格一直滾不下去
      if (isEqual(res, list.value)) {
        pendingRows = undefined
        return
      }
      // 滾到底時重新整理：正在自動滾動時，新資料等滾完這一輪再換上（見 handleRollEnd），不打斷滾動
      if (refreshing && rollEndAction.value === 'refresh' && isRolling()) {
        pendingRows = res
        return
      }
      list.value = res
      hackResetFun()
    })
  }
}

/** 連續平滑滾動、開啟「不足一屏也滾動」且有行、行數不超過可視行數：按行迴圈補足後滾動（與 RollList 的 fillShort 一致） */
function isFillShort() {
  return (
    !!optionsSetUp.value.isRoll &&
    options.effect === 'smooth' &&
    !!options.fillShort &&
    displayRows.value.length > 0 &&
    displayRows.value.length <= (Number(rollVis.value) || 1)
  )
}

/** 表體是否在自動滾動：開啟滾動且行數多於可視行數，或平滑滾動補足一屏 */
function isRolling() {
  return (
    (!!optionsSetUp.value.isRoll && displayRows.value.length > (Number(rollVis.value) || 1)) ||
    isFillShort()
  )
}

/** 初始化表格 */
function initData() {
  treeToggledKeys.value = new Set()
  handlerRollFn()
  header.value = optionsSetUp.value.dynamicAddTable
  setOptionsData()
}

const JUSTIFY_CONTENT = { left: 'flex-start', center: 'center', right: 'flex-end' } // 單元格是 flex 容器，按對齊方式設定 justify-content

/** 表頭的列對齊：列設定了對齊方式時覆蓋「表頭設定」的文字位置，沒設定時跟隨它 */
function headerAlign(column) {
  return column.align ? { 'text-align': column.align } : {}
}

/** 表體的列對齊：列的對齊方式優先，沒設定時跟隨「表體設定」的文字位置；老配置沒有文字位置時同原來居中 */
function bodyAlign(column) {
  const align = column.align || optionsSetUp.value.textAlignBody
  return { 'text-align': align, 'justify-content': JUSTIFY_CONTENT[align] || 'center' }
}

/** 計算 奇偶背景色 */
function bodyTable(index) {
  return {
    'background-color': index % 2 ? optionsSetUp.value.eventColor : optionsSetUp.value.oldColor
  }
}

/** 行高樣式 */
function tableRowHeight() {
  return {
    height: optionsSetUp.value.rowHeight ? optionsSetUp.value.rowHeight + 'px' : options.rowHeight
  }
}

/** 文字單元格的懸浮提示：與單元格顯示的文字相同（物件、陣列按 JSON），空值不提示 */
function toCellTitle(value) {
  return value === null || value === undefined ? undefined : toDisplayString(value)
}

/** 列寬樣式 */
function tableFiledWidth(index) {
  const styleJson: Record<string, any> = {}
  if (optionsSetUp.value.dynamicAddTable[index].width) {
    styleJson['width'] = optionsSetUp.value.dynamicAddTable[index].width
  }
  return styleJson
}

/** 裝置型別檢測 */
function checkDeviceType() {
  screenWidth.value = window.innerWidth
  isMobile.value = screenWidth.value <= 576
}

/** 開啟匯出對話方塊前先檢查裝置型別 */
function openExportDialog() {
  if (exportRows.value.length === 0) {
    message.warning('沒有資料可匯出')
    return
  }

  // 重新檢查裝置型別
  checkDeviceType()

  // 設定預設檔名（表格名稱+日期時間）
  const now = new Date()
  const dateStr = `${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}`
  const timeStr = `${now.getHours().toString().padStart(2, '0')}${now.getMinutes().toString().padStart(2, '0')}`

  // 準備對話方塊資料
  exportForm.fileName = `表格資料_${dateStr}_${timeStr}`
  exportForm.format = 'excel' // 預設選擇Excel格式

  // 顯示匯出對話方塊
  exportDialogVisible.value = true
}

/** 確認匯出：檔名不能為空，按所選格式匯出 */
function confirmExport() {
  // 檢查檔名是否為空
  if (!exportForm.fileName || exportForm.fileName.trim() === '') {
    message.warning('請輸入檔名')
    return
  }

  // 設定匯出中狀態
  exporting.value = true

  // 根據選擇的格式執行不同的匯出方法
  try {
    if (exportForm.format === 'excel') {
      doExportExcel()
    } else {
      doExportCSV()
      // 只有CSV匯出直接在這裡顯示成功訊息和關閉對話方塊
      message.success('匯出成功')
      exportDialogVisible.value = false
      exporting.value = false
    }
  } catch (error) {
    console.error('匯出失敗:', error)
    message.error('匯出失敗，請重試')
    exporting.value = false
  }
}

/** 匯出 Excel */
function doExportExcel() {
  try {
    // 準備資料：表頭和內容
    const tableHeaders = header.value.map((header) => header.name)

    // 二維行資料，按列順序從列表資料對映；HTML 列匯出淨化後的可見文字（br 為換行），其餘列原值
    const rows = exportRows.value.map((row) =>
      header.value.map((column) =>
        isHtmlColumn(column) ? toTableHtmlText(row[column.key]) : row[column.key]
      )
    )

    // 列寬：標題和內容的最大長度 + 2，最大 50 個字元
    const colWidths = tableHeaders.map((header, index) => {
      const headerLength = header ? header.toString().length : 0
      let maxLength = headerLength
      rows.forEach((row) => {
        const cellValue = row[index]
        const cellLength = cellValue ? cellValue.toString().length : 0
        maxLength = Math.max(maxLength, cellLength)
      })
      return Math.min(50, maxLength + 2)
    })

    // 零依賴寫出 xlsx，工作表名固定為「資料表」
    const blob = buildXlsxBlob(tableHeaders, rows, { sheetName: '資料表', colWidths })

    // 匯出檔案，使用使用者指定的檔名
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${exportForm.fileName}.xlsx`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(link.href)

    // 匯出成功
    message.success('匯出成功')
    exportDialogVisible.value = false
    exporting.value = false
  } catch (err) {
    console.error('匯出Excel失敗:', err)
    message.error('匯出Excel失敗，請重試')
    exporting.value = false
  }
}

/** 匯出 CSV */
function doExportCSV() {
  // 準備表頭和資料
  const tableHeaders = header.value.map((header) => header.name)

  // 建立CSV內容
  let csvContent = '\uFEFF' // 新增BOM標記以支援中文

  // 新增表頭
  csvContent += tableHeaders.join(',') + '\r\n'

  // 新增資料行
  exportRows.value.forEach((row) => {
    const rowValues = header.value.map((column) => {
      // HTML 列：取淨化後的可見文字，防公式誤識別後固定加引號作為一個欄位（文字可能以 br 轉成的換行開頭）
      const cell = isHtmlColumn(column) ? toTableHtmlText(row[column.key]) : row[column.key]
      if (isHtmlColumn(column) && typeof cell === 'string') {
        return `"${escapeCsvFormula(cell).replace(/"/g, '""')}"`
      }
      // 其餘列原值；HTML 列中不是字串的值（空、數字、布林）同樣走原邏輯
      const value = cell !== undefined && cell !== null ? cell : ''
      // 如果值包含逗號、引號或換行符，需要用引號包裹並轉義內部引號
      if (
        typeof value === 'string' &&
        (value.includes(',') || value.includes('"') || value.includes('\n'))
      ) {
        return `"${value.replace(/"/g, '""')}"`
      }
      return value
    })
    csvContent += rowValues.join(',') + '\r\n'
  })

  // 建立Blob物件
  const blob = new Blob([csvContent], {
    type: 'text/csv;charset=utf-8'
  })

  // 建立下載連結，使用使用者指定的檔名
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `${exportForm.fileName}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

watch(
  () => props.value,
  () => initData(),
  { deep: true }
)

/** 初始化 */
onMounted(() => {
  initData()
  registerLinkageTarget() // 聯動-目標元件邏輯
  checkDeviceType()
  // 新增視窗大小變化監聽
  window.addEventListener('resize', checkDeviceType)
})

/** 解除安裝 */
onBeforeUnmount(() => {
  // 移除視窗大小變化監聽（動態資料重新整理定時器由 useWidget 在解除安裝時清理）
  window.removeEventListener('resize', checkDeviceType)
})
</script>

<template>
  <!-- 分頁時上下排列：表格區佔剩餘高度、內容超出時可上下滾動看完當前頁，分頁條在下方佔自己的高度；不分頁時同原來 -->
  <div :class="pageEnabled ? 'flex flex-col' : ''" :style="styleObj">
    <div ref="pageArea" :class="pageEnabled ? 'min-h-0 flex-1 overflow-y-auto' : ''">
      <roll-list
        v-if="hackReset"
        :options="rollOptions"
        :count="displayRows.length"
        :row-height="tableRowHeight().height"
        @end="handleRollEnd"
      >
        <!--表頭-->
        <template #head>
          <div class="w-full flex flex-row">
            <div
              v-for="(item, index) in header"
              :key="index"
              class="h-50px w-full leading-50px"
              :style="[
                headerTableStyle,
                tableFiledWidth(index),
                tableRowHeight(),
                headerAlign(item)
              ]"
            >
              {{ item.name }}
            </div>
          </div>
        </template>
        <!--資料（上迴圈、連續平滑滾動時末尾追加前 vis 行的副本，下迴圈時開頭加上最後 vis 行的副本，用於無縫滾動；
            平滑滾動「不足一屏也滾動」時按行迴圈補足一屏再加副本）-->
        <template #default>
          <li
            v-for="(row, rowIdx) in rollList"
            :key="rowIdx"
            class="h-50px flex flex-row"
            :style="tableRowHeight()"
          >
            <!-- 列的條件樣式（見 tableCondition.ts）排在最後，命中時覆蓋表體文字顏色和奇偶行背景；
               min-w-0：單行省略時長文字不把未指定寬度的列撐寬，各列同表頭等分；水平位置見 bodyAlign -->
            <div
              v-for="(itemChild, idx) in header"
              :key="idx"
              class="min-w-0 w-full flex flex-wrap items-center"
              :class="row.tree && idx === 0 ? '!flex-nowrap' : ''"
              :style="[
                bodyTableStyle,
                bodyTable(row.index),
                tableFiledWidth(idx),
                tableRowHeight(),
                bodyAlign(itemChild),
                getTableConditionStyle(itemChild.conditions, row.item[itemChild.key])
              ]"
            >
              <!-- 樹形行：首列按層級縮排，有子節點的行顯示展開、摺疊圖示（葉子留同寬空位，同層對齊） -->
              <span
                v-if="row.tree && idx === 0"
                class="inline-flex shrink-0 items-center"
                :style="{ paddingLeft: row.tree.depth * treeIndent + 'px' }"
              >
                <span
                  v-if="row.tree.hasChildren"
                  class="inline-flex h-16px w-16px cursor-pointer items-center justify-center"
                  :title="isTreeCollapsed(row.tree) ? '展開' : '摺疊'"
                  @click.stop="toggleTreeNode(row.tree.key)"
                >
                  <Icon :icon="isTreeCollapsed(row.tree) ? 'ep:caret-right' : 'ep:caret-bottom'" />
                </span>
                <span v-else class="inline-block w-16px"></span>
              </span>
              <!-- 顯示方式為 HTML 且值是字串時按淨化後的 HTML 渲染；
                 HTML 限制在單元格寬高內，換行多時超出部分隱藏，不蓋住下一行 -->
              <span
                v-if="isHtmlColumn(itemChild) && typeof row.item[itemChild.key] === 'string'"
                v-table-html="row.item[itemChild.key]"
                class="max-h-full max-w-full overflow-hidden"
              ></span>
              <!-- 顯示方式為圖片：只把可信地址作為 img 的 src，空值、地址無效、載入失敗顯示文字（見 TableImageCell） -->
              <table-image-cell
                v-else-if="isImageColumn(itemChild)"
                :value="row.item[itemChild.key]"
                :alt="itemChild.name"
              />
              <!-- 文字同樣限制在單元格內、不蓋住下一行：預設單行，超出顯示省略號；開啟「文字換行」時在行高內折行，
                 超出部分隱藏。懸浮顯示全文 -->
              <span
                v-else
                class="max-h-full max-w-full overflow-hidden"
                :class="optionsSetUp.bodyTextWrap ? 'break-words' : 'truncate'"
                :title="toCellTitle(row.item[itemChild.key])"
              >
                {{ row.item[itemChild.key] }}
              </span>
            </div>
          </li>
        </template>
      </roll-list>
    </div>

    <!-- 樹形提示只在設計器裡顯示：資料裡的缺父、環、重複編號彙總；動態資料分頁時不按樹形顯示 -->
    <div
      v-if="!ispreview && treeHint"
      class="shrink-0 truncate px-6px py-2px text-12px text-[#e6a23c]"
      :title="treeHint"
    >
      {{ treeHint }}
    </div>

    <!-- 分頁（setup.pageEnabled 開啟時）：在表格下方，文字顏色跟隨表體文字顏色。
         頁碼是已顯示的頁：翻頁取數成功後才和行、總數一起更新；失敗時顯示原因，可再點頁碼或「重試」 -->
    <div
      v-if="pageEnabled"
      class="flex shrink-0 items-center justify-end gap-8px px-6px py-4px text-12px"
      :style="{ color: optionsSetUp.bodyColor }"
    >
      <span v-if="pageError" class="min-w-0 truncate" :title="pageError">{{ pageError }}</span>
      <span v-if="pageError" class="shrink-0 cursor-pointer underline" @click="retryPage"
        >重試</span
      >
      <!-- 顏色變數定義在 .el-pagination 自身上，覆蓋值要寫在同一元素上 -->
      <ElPagination
        :style="pagerStyle"
        size="small"
        layout="total, prev, pager, next"
        :current-page="pageNo"
        :page-size="pagerPageSize"
        :pager-count="5"
        :total="total"
        @current-change="handlePageChange"
      />
    </div>

    <!-- 匯出按鈕，僅在預覽模式顯示；高度、字號隨表頭字號計算，其餘為固定樣式 -->
    <div
      v-if="ispreview && optionsSetUp.showExportButton"
      class="absolute right-10px z-100"
      :style="exportButtonContainerStyle"
    >
      <div
        class="flex cursor-pointer items-center justify-center rounded-4px bg-[rgb(39_174_96/90%)] px-12px text-white shadow-[0_2px_12px_0_rgb(0_0_0/10%)] transition-all duration-300 hover:scale-105 hover:bg-[rgb(39_174_96)]"
        :style="exportButtonStyle"
        @click="openExportDialog"
      >
        <span class="text-14px font-500">匯出</span>
      </div>
    </div>

    <!-- 匯出對話方塊 -->
    <ElDialog
      title="匯出表格資料"
      v-model="exportDialogVisible"
      :width="dialogWidth"
      :fullscreen="isMobile"
      :close-on-click-modal="false"
      center
      append-to-body
      :z-index="9999"
      class="aj-dashboard-table-export-dialog"
    >
      <ElForm :model="exportForm" label-width="100px" size="small">
        <ElFormItem label="檔名稱">
          <ElInput v-model="exportForm.fileName" placeholder="請輸入檔名稱" clearable />
        </ElFormItem>
        <ElFormItem label="匯出格式">
          <ElRadioGroup v-model="exportForm.format">
            <ElRadio value="excel">Excel格式(.xlsx)</ElRadio>
            <ElRadio value="csv">CSV格式(.csv)</ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem>
          <div class="mt-5px rounded-4px bg-[#f5f7fa] px-15px py-10px">
            <p class="mx-0 my-5px flex items-center text-13px text-[#606266]">
              <Icon icon="ep:info-filled" class="mr-5px text-[#409eff]" /> 表格名稱：資料表
            </p>
            <!-- 動態資料分頁時只有當前頁在前端，匯出當前頁並寫明範圍；其餘情況匯出全部行 -->
            <p v-if="isDynamicPage" class="mx-0 my-5px flex items-center text-13px text-[#606266]">
              <Icon icon="ep:tickets" class="mr-5px text-[#409eff]" /> 匯出範圍：當前第
              {{ pageNo }} 頁 {{ exportRows.length }}行 {{ header.length }}列（共 {{ total }} 行）
            </p>
            <p v-else class="mx-0 my-5px flex items-center text-13px text-[#606266]">
              <Icon icon="ep:tickets" class="mr-5px text-[#409eff]" /> 資料總量：{{
                exportRows.length
              }}行 {{ header.length }}列
            </p>
          </div>
        </ElFormItem>
      </ElForm>
      <template #footer>
        <span class="dialog-footer">
          <ElButton size="small" @click="exportDialogVisible = false">取 消</ElButton>
          <ElButton size="small" type="primary" @click="confirmExport" :loading="exporting"
            >確定匯出</ElButton
          >
        </span>
      </template>
    </ElDialog>
  </div>
</template>

<style lang="scss">
/*
 * 匯出對話方塊：append-to-body 後對話方塊不在本元件 DOM 下，scoped 的 :deep 匹配不到，這裡不用 scoped，
 * 全部限定在對話方塊自身的專屬類 .aj-dashboard-table-export-dialog 下，只作用於本元件的匯出對話方塊
 * 窄屏（≤ 576px）由 fullscreen 屬性切到全屏，下面按 Element Plus 的 .is-fullscreen 調整內部佈局，寬高仍由 Element Plus 控制
 */
.el-dialog.aj-dashboard-table-export-dialog {
  padding: 0;
  border-radius: 6px;
  box-shadow: 0 3px 10px rgb(0 0 0 / 30%);

  @media screen and (width <= 768px) {
    .el-form-item__label {
      width: 80px !important;
    }

    .el-radio-group {
      flex-wrap: wrap;
    }
  }

  .el-dialog__header {
    padding: 15px 20px;
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  .el-dialog__body {
    padding: 20px;
  }

  .el-dialog__footer {
    padding: 10px 20px 15px;
    border-top: 1px solid var(--el-border-color-lighter);
  }

  .el-form-item {
    margin-bottom: 15px;
  }

  &.is-fullscreen {
    display: flex;
    flex-direction: column;
    border-radius: 0;

    .el-dialog__body {
      min-height: 0;
      padding: 15px;
      overflow-y: auto;
      flex: 1;
    }

    .el-radio-group {
      display: flex;
      flex-direction: column;
      align-items: flex-start;

      .el-radio {
        margin-right: 0;
        margin-bottom: 10px;
      }
    }
  }
}
</style>
