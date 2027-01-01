<!--
 * Word 報表設計器（yudao-univer 工作臺）：畫布、左欄（結構化控制元件 / 資料集欄位樹 / 大綱）、右側屬性面板由資源包的 docs-workbench 入口提供，
 * 本頁面是 AJ 宿主：頂部工具欄（返回、預覽、儲存、匯入 docx、資料集管理、插入 #{} 文字、明細行）與儲存合同。
 * 儲存的內容與經典設計器（designer/index.vue）相同：Univer 文件快照，行內 #{資料集編碼.欄位}、繫結欄位（SDT，bindingPath 為「資料集編碼.欄位」），
 * 明細行在模板後設資料裡，由服務端按同一份合同取數、填數（AjWordSnapshotFiller）；欄位樹、示例值不寫進模板。瀏覽器不取數、不填數。
 * 地址帶 designer=classic 時用同一資源包 docs 入口的經典設計器（designer/index.vue）。
 * 預覽由服務端按庫裡儲存的內容填數後返回文件快照，匯出 docx、列印 PDF 同樣在檢視器裡完成；匯入 docx 只轉換不儲存，返回不保留元素的 warnings。
 * Word 報表儲存時按報表編碼新增或更新，帶版本號做樂觀鎖，另帶詳情返回的 reportId（防報表刪除後同編碼重建被舊設計器覆蓋，Excel 報表同樣如此）。
 !-->
<script lang="ts" setup>
import type { AjDataSetCodeRespVO, AjDataSetRespVO } from '@/api/report/ajreport/data-set'
import type { AjDocumentDesignRespVO } from '@/api/report/ajreport/document'
import type { UniverIoCapabilities } from '@/views/report/ajreport/document/utils'
import type {
  AjWordActiveRow,
  AjWordEmptyStrategy,
  AjWordSelection
} from '../../components/univer-docs'
import type {
  AjWordWorkbenchHandle,
  UniverDocsWorkbenchRuntime
} from '../../components/univer-docs-workbench'

import { ElMessageBox } from 'element-plus'

import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import { getDataSetByCode, getSimpleDataSetList } from '@/api/report/ajreport/data-set'
import { designDocument, getDocumentDesign, importDocument } from '@/api/report/ajreport/document'
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@/utils/constants'
import { getReportPagePath } from '@/views/report/ajreport/utils'

import { parseDocSnapshot } from '../../components/univer-docs'
import {
  AJ_WORD_WORKBENCH_HOST_OPTIONS,
  attachWordWorkbenchStyle,
  getWordWorkbenchIoCapabilities,
  loadUniverDocsWorkbench,
  summarizeContract
} from '../../components/univer-docs-workbench'

defineOptions({ name: 'AjWordWorkbenchDesigner' })

const IO_MODE = { SERVER: 'server', BROWSER: 'browser' } as const // 匯入的處理方式

const route = useRoute()
const router = useRouter()
const message = useMessage()
const { t } = useI18n()

const hasDesignPermission = checkPermi([AJ_PERMISSION.DOCUMENT.design])
const reportCode = route.query.reportCode as string | undefined

const containerRef = ref<HTMLElement>()
const fileInputRef = ref<HTMLInputElement>()
const mounting = ref(false)
const errorMessage = ref('')
const saving = ref(false)
const importing = ref(false)
const reportName = ref('') // 報表管理裡的報表名稱，顯示在工具欄
const runtimeVersion = ref('')

// 工作臺控制代碼：不放進響應式
let runtime: UniverDocsWorkbenchRuntime | null = null
let handle: AjWordWorkbenchHandle | null = null
let mountElement: HTMLElement | null = null
let mountAbort: AbortController | null = null // 進行中的掛載：開始新的掛載、離開頁面時中止，晚到的掛載結果直接銷燬（離開頁面、重複匯入）
let unmounted = false
let releaseStyle: (() => void) | null = null // 移除工作臺樣式；離開頁面時呼叫

// 報表編號：詳情裡取，儲存時帶回，報表刪除後同編碼重建時舊設計器的儲存被拒絕
let reportId: number | null = null
// 報表版本號：取自詳情（還沒有儲存過內容時也有，可能是 0，0 是合法值），改基本資訊和儲存設計共用；儲存必須帶回做樂觀鎖，儲存成功後更新為返回的新版本號
let wordVersion: number | null = null
// 當前掛載的文件（庫裡的或匯入的）自帶的模板後設資料鍵：儲存時不能多出宿主注入的欄位樹、示例資料
let baselineMetadataKeys: string[] = []

// 文件是否已按庫裡的內容（或新建的空文件）載入：載入失敗時不允許儲存，避免誤儲存覆蓋
const loaded = ref(false)
// 已儲存的資料集繫結是否還在恢復：恢復完成前儲存會丟掉還沒加回來的繫結，不允許儲存
const restoring = ref(true)
// 正在取欄位與引數的資料集數：取到之前不知道引數預設值，不允許儲存
const pendingDataSets = ref(0)
const canSave = computed(
  () =>
    loaded.value &&
    !restoring.value &&
    pendingDataSets.value === 0 &&
    !saving.value &&
    !mounting.value
)
const saveTip = computed(() => {
  if (loaded.value && (restoring.value || pendingDataSets.value > 0)) {
    return '資料集載入中，稍後儲存'
  }
  return '儲存'
})

const dataSetOptions = ref<AjDataSetRespVO[]>([]) // 可選的資料集（僅開啟的）
const dataSetVisible = ref(false)
const dataSetSelection = ref<AjDataSetRespVO[]>([])
/** 已加入的資料集；unavailable 表示已登記但不在可選列表（已停用或不可選），只保留繫結，不載入欄位與引數 */
type BoundDataSet = AjDataSetCodeRespVO & { unavailable?: boolean }
const dataSet = ref<BoundDataSet[]>([])
let savedSetParam: Record<string, any> = {} // 庫裡儲存的查詢引數：不可選的資料集儲存時原樣帶回

const ioCapabilities = ref<UniverIoCapabilities>({}) // 瀏覽器處理能力：隨資源包清單走，未宣告時只有服務端
const importVisible = ref(false)
const importMode = ref<string>(IO_MODE.SERVER)

// 游標位置與所在的表格行
const selection = ref<AjWordSelection | null>(null)
const activeRow = ref<AjWordActiveRow | null>(null)
const rowVisible = ref(false)
const rowForm = reactive({
  enabled: false,
  listKey: '',
  emptyStrategy: 'keep-blank' as AjWordEmptyStrategy,
  emptyPlaceholderText: '',
  repeatHeaderRow: true
})

const positionText = computed(() => {
  if (!selection.value) {
    return ''
  }
  if (selection.value.segmentId) {
    return '· 頁首或頁尾'
  }
  if (activeRow.value) {
    return `· 表格第 ${activeRow.value.rowIndex + 1} 行`
  }
  return '· 正文'
})

const availableFields = computed(() =>
  dataSet.value
    .filter((item) => !item.unavailable)
    .flatMap((item) =>
      (item.sampleFields || []).map((field) => ({
        token: '#{' + item.code + '.' + String(field).trim() + '}'
      }))
    )
) // 行內佔位符 #{資料集編碼.欄位}：已加入且可選的資料集的欄位

const rowDataSetOptions = computed(() => {
  const codes = [...(activeRow.value?.setCodes ?? [])]
  for (const item of dataSet.value) {
    if (!codes.includes(item.code)) {
      codes.push(item.code)
    }
  }
  if (rowForm.listKey && !codes.includes(rowForm.listKey)) {
    codes.push(rowForm.listKey)
  }
  return codes
}) // 明細行可選的資料集：行內欄位引用的資料集在前，其餘已加入的資料集在後

/** 左欄欄位樹：可選的資料集及其欄位（欄位鍵由工作臺加上資料集字首） */
function treeDatasets() {
  return dataSet.value
    .filter((item) => !item.unavailable)
    .map((item) => ({ code: item.code, name: item.name, fields: item.sampleFields || [] }))
}

watch(
  () => treeDatasets(),
  (value) => handle?.setDatasets(value),
  { deep: true }
)

/** 返回：有上一頁時後退，否則回到資料包表列表 */
function goBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push({ name: 'ReportAjDocument' })
  }
}

/** 預覽：新視窗開啟檢視器（服務端按庫裡儲存的內容取數，未儲存的修改不在預覽裡） */
function preview() {
  const routeUrl = router.resolve({
    path: getReportPagePath(AJ_REPORT_TYPE.WORD, 'viewer'),
    query: { reportCode }
  })
  openWindow(routeUrl.href)
}

/** 改用經典設計器（同一路由，帶 designer=classic，整頁開啟以免兩個文件元件同時在頁面裡） */
function openClassic() {
  const href = router.resolve({
    path: route.path,
    query: { ...route.query, designer: 'classic' }
  }).href
  window.location.assign(href)
}

// ========== 工作臺掛載 ==========

/** 銷燬當前工作臺例項並移除掛載節點 */
function destroyHandle() {
  const current = handle
  handle = null
  if (current) {
    try {
      current.dispose()
    } catch (error) {
      console.warn('[AjWordWorkbenchDesigner] 銷燬工作臺失敗', error)
    }
  }
  mountElement?.remove()
  mountElement = null
}

/** 掛載工作臺（匯入 docx 後同樣重新掛載）；返回是否成功 */
async function createDoc(snapshot: Record<string, any> | null) {
  mountAbort?.abort()
  const signal = (mountAbort = new AbortController()).signal
  destroyHandle()
  selection.value = null
  activeRow.value = null
  rowVisible.value = false
  mounting.value = true
  errorMessage.value = ''
  try {
    // 1. 樣式與入口指令碼（首次下載，之後複用）；樣式本元件只持有一份：併發掛載多掛的、離開後才掛上的立即釋放
    if (!releaseStyle) {
      const release = await attachWordWorkbenchStyle()
      if (unmounted || releaseStyle) {
        release()
      } else {
        releaseStyle = release
      }
      if (unmounted) {
        return false
      }
    }
    runtime = await loadUniverDocsWorkbench()
    runtimeVersion.value = runtime.RUNTIME.version
    if (signal.aborted || unmounted || !containerRef.value) {
      return false
    }
    // 2. 掛到新的子節點上；建立失敗時移除節點
    const element = document.createElement('div')
    element.style.cssText = 'width:100%;height:100%'
    containerRef.value.appendChild(element)
    let created: AjWordWorkbenchHandle
    try {
      created = await runtime.mountWorkbench(element, snapshot, {
        // AJ 宿主選項（features 裁剪、佔位符寫法、頁首頁尾拖入、儲存剝離、命令攔截）
        ...AJ_WORD_WORKBENCH_HOST_OPTIONS,
        datasets: treeDatasets(),
        onSelection: handleSelection,
        onBlocked: (blocked) => message.warning(blocked.reason),
        onNotice: (text) => message.warning(text)
      })
    } catch (error) {
      element.remove()
      throw error
    }
    // 3. 建立期間已離開頁面或又開始了新的掛載：直接銷燬
    if (signal.aborted || unmounted) {
      created.dispose()
      element.remove()
      return false
    }
    handle = created
    mountElement = element
    baselineMetadataKeys = summarizeContract(snapshot).metadataKeys
    return true
  } catch (error: any) {
    errorMessage.value = error?.message || String(error)
    console.error(error)
    return false
  } finally {
    if (!signal.aborted) {
      mounting.value = false
    }
  }
}

// ========== 載入 ==========

/** 載入已儲存的設計：建立文件，再加入已引用且仍開啟的資料集 */
async function design() {
  if (!reportCode) {
    message.error('缺少報表編碼 reportCode')
    return
  }
  let data: AjDocumentDesignRespVO | null
  try {
    data = await getDocumentDesign(reportCode)
  } catch {
    // 請求失敗時宿主已提示；不建立空文件，避免誤儲存覆蓋
    return
  }
  // 介面按庫裡報表的型別返回內容：不是 Word 報表時不能當文件開啟
  if (!data?.reportId || data.reportType !== AJ_REPORT_TYPE.WORD) {
    message.error('報表不存在或不是 Word 報表')
    return
  }
  reportId = data.reportId
  wordVersion = data.version ?? null
  reportName.value = data.reportName ?? ''
  // 還沒有儲存過內容時為空，新建一個空文件
  let snapshot: Record<string, any> | null
  try {
    snapshot = parseDocSnapshot(data.content)
  } catch {
    message.error('報表內容格式不正確，無法載入')
    return
  }
  if (!(await createDoc(snapshot))) {
    return
  }
  loaded.value = true
  savedSetParam = parseSetParam(data.setParam)
  try {
    // 可選（開啟）的資料集載入欄位與引數；不在可選列表或載入失敗的，保留繫結、標為不可選，不載入欄位。
    // 併發取、按儲存的順序加回；全部加回之前不允許儲存
    const codes = data.setCodes ?? []
    const results = await Promise.all(
      codes.map((code) =>
        dataSetOptions.value.some((option) => option.code === code)
          ? fetchDataSet(code)
          : Promise.resolve(null)
      )
    )
    codes.forEach((code, index) => {
      const item = results[index]
      if (item && item.code === code) {
        pushDataSet(item)
      } else {
        addUnavailableDataSet(code)
      }
    })
  } finally {
    restoring.value = false
  }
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

/** 加入已登記但不可選的資料集：只有編碼，不能插入新欄位；儲存時連同儲存的查詢引數原樣帶回 */
function addUnavailableDataSet(code: string) {
  if (dataSet.value.some((item) => item.code === code)) {
    return
  }
  dataSet.value.push({ code, name: code, type: '', unavailable: true })
}

// ========== 行內欄位與明細行 ==========

/** 插入行內佔位符 #{資料集.欄位}（頁首頁尾也可以）；左欄欄位樹插入的是繫結欄位（SDT） */
function insertToken(token: string) {
  if (!handle || !handle.insertText(token)) {
    message.warning('請先在正文裡點一下，放好游標再插入欄位')
  }
}

/** 游標變化：在表格行裡時可以設定明細行 */
function handleSelection(value: AjWordSelection) {
  selection.value = value
  activeRow.value = value.row
  if (!value.row) {
    rowVisible.value = false
    return
  }
  const loop = value.row.loop
  rowForm.enabled = !!loop
  rowForm.listKey = loop?.listKey || value.row.setCodes[0] || dataSet.value[0]?.code || ''
  rowForm.emptyStrategy = loop?.emptyStrategy || 'keep-blank'
  rowForm.emptyPlaceholderText = loop?.emptyPlaceholderText || ''
  rowForm.repeatHeaderRow = loop ? loop.repeatHeaderRow !== false : true
}

/** 寫回當前行的明細行配置；關閉時清除 */
function applyRowLoop() {
  const row = activeRow.value
  if (!row || !handle) {
    return
  }
  if (rowForm.enabled && !rowForm.listKey) {
    message.warning('請先加入資料集，再設定明細行')
    rowForm.enabled = false
    return
  }
  const config = rowForm.enabled
    ? {
        listKey: rowForm.listKey,
        repeatHeaderRow: row.rowIndex > 0 && rowForm.repeatHeaderRow,
        emptyStrategy: rowForm.emptyStrategy,
        emptyPlaceholderText:
          rowForm.emptyStrategy === 'placeholder'
            ? rowForm.emptyPlaceholderText.trim() || undefined
            : undefined
      }
    : null
  if (!handle.setRowLoop(row.tableId, row.rowIndex, config)) {
    message.error('設定明細行失敗')
    return
  }
  activeRow.value = handle.getActiveRow() ?? { ...row, loop: config }
}

// ========== 匯入 docx（同經典設計器） ==========

/** 開啟匯入彈窗：按資源包清單決定是否提供瀏覽器處理，每次預設服務端 */
async function openImport() {
  ioCapabilities.value = await getWordWorkbenchIoCapabilities()
  importMode.value = IO_MODE.SERVER
  importVisible.value = true
}

/** 關閉匯入彈窗並開啟檔案選擇框 */
function chooseImportFile() {
  importVisible.value = false
  fileInputRef.value?.click()
}

/**
 * 匯入 docx：按選定的方式轉成文件快照（不落庫），重新掛載工作臺，並列出不保留的元素；使用者點儲存才寫庫。
 * 已加入的資料集保持不變，匯入後左欄欄位樹照常可用。失敗時明確提示，不換另一種方式
 */
async function uploadWord(evt: Event) {
  const input = evt.target as HTMLInputElement
  const file = input.files?.[0]
  // 清空 input，同一個檔案可以再次選擇
  input.value = ''
  if (!file) {
    return
  }
  if (file.name.split('.').pop()?.toLowerCase() !== 'docx') {
    message.error('只支援上傳 docx 檔案')
    return
  }
  const mode = importMode.value
  importing.value = true
  try {
    let snapshot: Record<string, any> | null
    let warnings: { message: string }[]
    if (mode === IO_MODE.BROWSER) {
      // 瀏覽器處理用工作臺入口自帶的編解碼，不再載入 docs 入口
      const result = await (
        await loadUniverDocsWorkbench()
      ).io.decodeDocx(new Uint8Array(await file.arrayBuffer()), file.name)
      snapshot = result.snapshot
      warnings = result.warnings
    } else {
      const result = await importDocument(AJ_REPORT_TYPE.WORD, file)
      snapshot = parseDocSnapshot(result?.content)
      warnings = result?.warnings ?? []
    }
    if (!snapshot) {
      message.error('讀取 docx 檔案內容失敗')
      return
    }
    if (!(await createDoc(snapshot))) {
      return
    }
    const via = mode === IO_MODE.BROWSER ? '瀏覽器處理' : '服務端處理'
    if (warnings.length) {
      // 丟失清單逐條顯示（文位元組點，不按 HTML 解析）
      ElMessageBox.alert(
        h(
          'div',
          warnings.map((item) => h('div', '· ' + item.message))
        ),
        `已匯入（${via}），以下元素不保留或已降級，點儲存才寫庫`
      ).catch(() => {})
    } else {
      message.success(`已匯入（${via}），點儲存才寫庫`)
    }
  } catch (error: any) {
    // 介面錯誤宿主已提示；瀏覽器解析等本地錯誤在此提示，不自動改用另一種方式
    if (error instanceof Error && !(error as any).isAxiosError) {
      const tip = mode === IO_MODE.BROWSER ? '；可以改用服務端處理再試' : ''
      message.error(`匯入失敗：${error.message}${tip}`)
    }
  } finally {
    importing.value = false
  }
}

// ========== 資料集（同經典設計器） ==========

/** 載入可選的資料集 */
async function loadDataSetOptions() {
  try {
    dataSetOptions.value = (await getSimpleDataSetList()) || []
  } catch {
    dataSetOptions.value = []
  }
}

/** 加入彈窗裡勾選的資料集 */
async function addSelectedDataSets() {
  dataSetVisible.value = false
  for (const item of dataSetSelection.value) {
    const data = await fetchDataSet(item.code)
    if (data) {
      pushDataSet(data)
    }
  }
}

/** 取資料集的欄位與引數；請求期間計入 pendingDataSets（不允許儲存），失敗時為 null */
async function fetchDataSet(setCode: string) {
  pendingDataSets.value++
  try {
    return (await getDataSetByCode(setCode)) || null
  } catch {
    return null
  } finally {
    pendingDataSets.value--
  }
}

/** 加入取到的資料集；已加入的不重複加 */
function pushDataSet(data: AjDataSetCodeRespVO) {
  if (dataSet.value.some((item) => item.code === data.code)) {
    return
  }
  dataSet.value.push(data)
}

/** 移除已加入的資料集：先確認（同經典設計器） */
async function confirmRemoveDataSet(target: BoundDataSet) {
  try {
    await message.confirm('確定刪除' + target.name + '嗎？')
  } catch {
    return
  }
  dataSet.value = dataSet.value.filter((item) => item.code !== target.code)
}

// ========== 儲存 ==========

/** 儲存：提交文件快照（帶明細行配置），連同資料集編碼、引數預設值、報表編號和版本號 */
async function save() {
  if (!reportCode || !reportId || wordVersion == null || !loaded.value || !handle || !runtime) {
    message.error('文件沒有載入成功，不能儲存')
    return
  }
  if (restoring.value || pendingDataSets.value > 0) {
    // 按鈕已禁用；其他入口同樣攔住，避擴音交不完整的資料集繫結
    message.warning('資料集還在載入，載入完成後再儲存')
    return
  }
  if (saving.value) {
    return
  }
  saving.value = true
  try {
    const snapshot = handle.save()
    // 欄位樹、示例資料是宿主注入的，不能寫進模板（工作臺儲存時已剝離，這裡再核對一次）
    const leaked = ['datasets', 'sampleData'].filter(
      (key) =>
        summarizeContract(snapshot).metadataKeys.includes(key) &&
        !baselineMetadataKeys.includes(key)
    )
    if (leaked.length) {
      message.error(`儲存內容帶了不屬於模板的後設資料（${leaked.join('、')}），已取消儲存`)
      return
    }
    const setParams: Record<string, Record<string, any>> = {}
    for (const item of dataSet.value) {
      if (item.unavailable) {
        // 不可選的資料集：儲存的查詢引數原樣帶回
        if (savedSetParam[item.code] !== undefined) {
          setParams[item.code] = savedSetParam[item.code]
        }
      } else if (item.dataSetParams?.length) {
        // 同 Excel 報表：引數預設值用資料集的示例值
        setParams[item.code] = Object.fromEntries(
          item.dataSetParams.map((param) => [param.name, param.sampleValue])
        )
      }
    }
    // 版本號不一致（別人已儲存，或報表已刪除重建）時後端返回衝突提示，不覆蓋；需重新整理後再改
    wordVersion = await designDocument({
      reportId,
      reportCode,
      setCodes: dataSet.value.map((item) => item.code),
      setParam: JSON.stringify(setParams),
      content: JSON.stringify(snapshot),
      version: wordVersion
    })
    savedSetParam = setParams
    message.success(t('common.saveSuccess'))
  } catch (error: any) {
    // 介面錯誤宿主已提示；文件未就緒等本地錯誤在此提示
    if (error instanceof Error && !(error as any).isAxiosError) {
      message.error(error.message)
    }
  } finally {
    saving.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  if (!hasDesignPermission) {
    return
  }
  await loadDataSetOptions()
  await design()
})

/** 離開頁面：銷燬工作臺例項、移除掛載節點與工作臺樣式；還在進行的掛載完成後直接銷燬 */
onBeforeUnmount(() => {
  unmounted = true
  mountAbort?.abort()
  destroyHandle()
  releaseStyle?.()
  releaseStyle = null
})
</script>

<template>
  <div
    class="box-border h-100vh w-full flex flex-col overflow-hidden border border-[#d7dde4] border-solid bg-white"
  >
    <ElResult
      v-if="!hasDesignPermission"
      class="w-full"
      icon="warning"
      title="無許可權"
      :sub-title="`您沒有 Word 報表的設計許可權（${AJ_PERMISSION.DOCUMENT.design}），請聯絡管理員`"
    />
    <template v-else>
      <!-- 頂部：AJ 宿主工具欄 -->
      <div
        class="aj-word-workbench__toolbar box-border h-40px flex flex-[0_0_40px] items-center border-b border-b-[#e8eaec] border-b-solid px-6px"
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
        <ElTooltip effect="dark" :content="saveTip" placement="bottom-start">
          <ElButton link :loading="saving" :disabled="!canSave" @click="save">
            <Icon icon="ep:document-checked" />
          </ElButton>
        </ElTooltip>
        <ElTooltip effect="dark" content="匯入docx" placement="bottom-start">
          <ElButton link :loading="importing" :disabled="!loaded" @click="openImport">
            <Icon icon="ep:upload" />
          </ElButton>
        </ElTooltip>
        <input ref="fileInputRef" class="hidden" type="file" accept=".docx" @change="uploadWord" />
        <ElTooltip
          effect="dark"
          content="資料集管理：欄位在左欄「資料集」頁籤，點選或拖到正文插入繫結欄位"
          placement="bottom-start"
        >
          <ElButton link @click="dataSetVisible = true">
            <Icon icon="ep:coin" />
            <span class="ml-2px text-13px">資料集（{{ dataSet.length }}）</span>
          </ElButton>
        </ElTooltip>
        <ElDropdown
          trigger="click"
          :disabled="!availableFields.length || !loaded"
          @command="insertToken"
        >
          <ElButton link :disabled="!availableFields.length || !loaded">
            <Icon icon="ep:edit-pen" />
            <span class="ml-2px text-13px">插入 #{} 文字</span>
          </ElButton>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem
                v-for="item in availableFields"
                :key="item.token"
                :command="item.token"
              >
                {{ item.token }}
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
        <ElPopover
          v-model:visible="rowVisible"
          placement="bottom-start"
          :width="300"
          trigger="click"
          :disabled="!activeRow"
        >
          <template #reference>
            <ElButton link :disabled="!activeRow">
              <Icon icon="ep:list" />
              <span class="ml-2px text-13px">明細行{{ activeRow?.loop ? '（已設）' : '' }}</span>
            </ElButton>
          </template>
          <ElForm v-if="activeRow" :model="rowForm" label-width="70px" size="small">
            <ElFormItem label="位置">
              <span class="text-12px text-[#606266]">
                表格 {{ activeRow.tableId }} · 第 {{ activeRow.rowIndex + 1 }} 行
              </span>
            </ElFormItem>
            <ElFormItem label="明細行">
              <ElSwitch v-model="rowForm.enabled" @change="applyRowLoop" />
            </ElFormItem>
            <template v-if="rowForm.enabled">
              <ElFormItem label="資料集">
                <ElSelect v-model="rowForm.listKey" class="!w-full" @change="applyRowLoop">
                  <ElOption
                    v-for="code in rowDataSetOptions"
                    :key="code"
                    :label="code"
                    :value="code"
                  />
                </ElSelect>
              </ElFormItem>
              <ElFormItem label="無資料時">
                <ElSelect v-model="rowForm.emptyStrategy" class="!w-full" @change="applyRowLoop">
                  <ElOption label="保留空行" value="keep-blank" />
                  <ElOption label="刪除該行" value="remove" />
                  <ElOption label="顯示提示" value="placeholder" />
                </ElSelect>
              </ElFormItem>
              <ElFormItem v-if="rowForm.emptyStrategy === 'placeholder'" label="提示文字">
                <ElInput
                  v-model="rowForm.emptyPlaceholderText"
                  placeholder="暫無明細資料"
                  @change="applyRowLoop"
                />
              </ElFormItem>
              <ElFormItem label="表頭">
                <ElCheckbox
                  v-model="rowForm.repeatHeaderRow"
                  :disabled="activeRow.rowIndex === 0"
                  @change="applyRowLoop"
                >
                  跨頁重複第一行
                </ElCheckbox>
              </ElFormItem>
            </template>
            <div class="text-12px leading-18px text-[#909399]">
              明細行按資料集的每行資料複製一行，只支援單層；行裡不能有跨行合併的單元格
            </div>
          </ElForm>
        </ElPopover>
        <!-- 報表管理裡的報表名稱（只讀）：名稱在報表管理裡修改 -->
        <span class="ml-12px max-w-240px truncate text-14px text-[#606266]">{{ reportName }}</span>
        <span class="ml-6px text-12px text-[#909399]">{{ positionText }}</span>
        <span class="flex-auto"></span>
        <span v-if="runtimeVersion" class="mr-8px text-12px text-[#909399]">
          工作臺 {{ runtimeVersion }}
        </span>
        <ElButton link class="!text-13px" @click="openClassic">經典設計器</ElButton>
      </div>

      <!-- yudao-univer docs 工作臺：左欄、功能區、畫布、右側屬性面板；左欄欄位可拖到正文（落點由工作臺處理） -->
      <div v-loading="mounting" class="relative min-h-0 flex-auto">
        <div ref="containerRef" class="wh-full"></div>
        <ElAlert
          v-if="errorMessage"
          class="absolute left-16px right-16px top-16px z-10 !w-auto"
          type="error"
          show-icon
          :closable="false"
          :title="errorMessage"
        >
          <ElButton link type="primary" @click="openClassic">改用經典設計器</ElButton>
        </ElAlert>
      </div>

      <!-- 資料集管理：已加入的資料集（欄位在工作臺左欄「資料集」頁籤），以及可加入的資料集 -->
      <ElDialog v-model="dataSetVisible" title="資料集管理" width="640px">
        <div class="mb-8px text-13px text-[#606266]">
          已加入（欄位在工作臺左欄「資料集」頁籤，點選或拖到正文插入）：
        </div>
        <div class="mb-12px flex flex-wrap gap-6px">
          <ElTag
            v-for="item in dataSet"
            :key="item.code"
            :type="item.unavailable ? 'info' : 'primary'"
            closable
            @close="confirmRemoveDataSet(item)"
          >
            {{
              item.unavailable
                ? item.code + '（已停用或不可選，儲存時保留繫結）'
                : item.name + '（' + item.code + '）'
            }}
          </ElTag>
          <span v-if="!dataSet.length" class="text-12px text-[#909399]">暫無</span>
        </div>
        <ElTable
          :data="dataSetOptions"
          class="w-full"
          max-height="50vh"
          @selection-change="(rows: AjDataSetRespVO[]) => (dataSetSelection = rows)"
        >
          <ElTableColumn type="selection" width="55" />
          <ElTableColumn label="資料集名稱" width="140" prop="name" />
          <ElTableColumn prop="description" label="資料集描述" width="180" />
          <ElTableColumn prop="code" label="資料集編碼" show-overflow-tooltip />
        </ElTable>
        <template #footer>
          <ElButton @click="dataSetVisible = false">取 消</ElButton>
          <ElButton type="primary" @click="addSelectedDataSets">確定</ElButton>
        </template>
      </ElDialog>

      <!-- 匯入 docx：同經典設計器，按次選擇處理方式，預設服務端；只生成可預覽的文件，點儲存才寫庫 -->
      <ElDialog v-model="importVisible" title="匯入docx" width="440px">
        <ElRadioGroup v-model="importMode" class="flex flex-col !items-start">
          <ElRadio :value="IO_MODE.SERVER">服務端處理（預設）：上傳到後端，用 POI 解析</ElRadio>
          <ElRadio v-if="ioCapabilities.docxImport" :value="IO_MODE.BROWSER">
            瀏覽器處理：用 yudao-univer 在本地解析，不上傳檔案
          </ElRadio>
        </ElRadioGroup>
        <div class="mt-10px text-12px leading-18px text-[#909399]">
          匯入後替換當前文件內容並列出不保留的元素，點「儲存」才寫庫；處理失敗時提示錯誤，不會自動換另一種方式；已加入的資料集保持不變
        </div>
        <template #footer>
          <ElButton @click="importVisible = false">取 消</ElButton>
          <ElButton type="primary" @click="chooseImportFile">選擇檔案</ElButton>
        </template>
      </ElDialog>
    </template>
  </div>
</template>

<style scoped lang="scss">
// 工具欄的圖示按鈕：覆蓋 el-button 連結按鈕的內邊距、字號、顏色
.aj-word-workbench__toolbar :deep(.el-button) {
  padding: 0 6px;
  margin-left: 0;
  font-size: 18px;
  color: #000;
}
</style>
