<!-- PDF 套打設計器（yudao-univer 工作臺，佈局同 Word 設計器工作臺） -->
<!--
 * 左欄（頁面 / 資料集欄位樹）、畫布、右側屬性面板由資源包的 pdf-workbench 入口提供，
 * 本頁面是 AJ 宿主：頂部工具欄（返回、預覽、儲存、匯入 PDF、資料集管理）與儲存合同。
 * 報表內容是 yudao-univer PDF 快照（IPdfUnitData）：底圖、頁尺寸與順序、套打元素，元素的 bindingField 為「資料集編碼.欄位」，
 * 由服務端按同一份合同取數、疊加生成 PDF；欄位樹、示例資料不寫進模板。瀏覽器不取數、不填數。
 * PDF 沒有經典設計器：資源地址未配置、清單讀不到、不是通用資源包或 pdf-workbench 入口介面版本不一致時提示原因。
 * 預覽由服務端按庫裡儲存的內容填數後返回快照，在檢視器裡由瀏覽器生成 PDF；匯出 PDF 在檢視器裡完成；
 * 匯入 PDF 只轉換不儲存（底圖去掉活動內容），服務端返回去掉內容的 warnings。
 * PDF 報表儲存時按報表編碼新增或更新，帶版本號做樂觀鎖，另帶詳情返回的 reportId（防報表刪除後同編碼重建被舊設計器覆蓋，Excel 報表同樣如此）。
 !-->
<script lang="ts" setup>
import type { AjDataSetCodeRespVO, AjDataSetRespVO } from '@/api/report/ajreport/data-set'
import type { AjDocumentDesignRespVO } from '@/api/report/ajreport/document'
import type { UniverIoCapabilities } from '@/views/report/ajreport/document/utils'
import type {
  AjPdfHandle,
  AjPdfHostDataset,
  AjPdfSnapshot,
  UniverPdfRuntime
} from '../components/univer-pdfs'

import { ElMessageBox } from 'element-plus'

import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import { getDataSetByCode, getSimpleDataSetList } from '@/api/report/ajreport/data-set'
import { designDocument, getDocumentDesign, importDocument } from '@/api/report/ajreport/document'
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@/utils/constants'
import { getReportPagePath } from '@/views/report/ajreport/utils'

import {
  AJ_PDF_DECODE_OPTIONS,
  UNIVER_PDF_WORKBENCH_ENTRY,
  assertContentSize,
  attachPdfWorkbenchStyle,
  buildAjPdfHostOptions,
  buildImportedSnapshot,
  checkPdfWorkbench,
  getPdfIoCapabilities,
  loadUniverPdfWorkbench,
  parsePdfSnapshot,
  pickBaselineMetadata,
  stripHostMetadata
} from '../components/univer-pdfs'

defineOptions({ name: 'AjPdfDesigner' })

const IO_MODE = { SERVER: 'server', BROWSER: 'browser' } as const // 匯入的處理方式

const route = useRoute()
const router = useRouter()
const message = useMessage()
const { t } = useI18n()

const hasDesignPermission = checkPermi([AJ_PERMISSION.DOCUMENT.design])
const reportCode = route.query.reportCode as string | undefined

const containerRef = ref<HTMLElement>()
const fileInputRef = ref<HTMLInputElement>()
const unavailableReason = ref('') // 資源包沒有可用的工作臺入口時的原因
const mounting = ref(false)
const errorMessage = ref('')
const saving = ref(false)
const importing = ref(false)
const reportName = ref('') // 報表管理裡的報表名稱，顯示在工具欄
const runtimeVersion = ref('')

// 工作臺入口與控制代碼：不放進響應式
let runtime: UniverPdfRuntime | null = null
let handle: AjPdfHandle | null = null
let mountElement: HTMLElement | null = null
let mountAbort: AbortController | null = null // 進行中的掛載：開始新的掛載、離開頁面時中止，晚到的掛載結果直接銷燬（離開頁面）
let unmounted = false
let releaseStyle: (() => void) | null = null // 移除工作臺樣式；離開頁面時呼叫

// 報表編號：詳情裡取（還沒儲存過內容時也有），儲存時帶回，報表刪除後同編碼重建時舊設計器的儲存被拒絕
let reportId: number | null = null
// 報表版本號：取自詳情（還沒有儲存過內容時也有，可能是 0，0 是合法值），改基本資訊和儲存設計共用；儲存必須帶回做樂觀鎖，儲存成功後更新為返回的新版本號
let pdfVersion: number | null = null
// 當前內容（庫裡的或匯入的）自帶的 metadata.datasets、sampleData：儲存時還原，不寫進宿主注入的欄位樹；只在內容替換成功後更新
let baselineMetadata: Record<string, unknown> = {}

// 是否已按庫裡的內容（或新建的空白文件）載入：載入失敗時不允許儲存，避免誤儲存覆蓋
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
    !mounting.value &&
    !importing.value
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

/** 左欄欄位樹的資料集（宿主形狀，交給入口的 datasets、setDatasets；入口生成「資料集編碼.欄位」的欄位鍵） */
function hostDatasets(): AjPdfHostDataset[] {
  return dataSet.value
    .filter((item) => !item.unavailable)
    .map((item) => ({
      code: item.code,
      name: item.name,
      fields: (item.sampleFields || []).map((field) => String(field).trim())
    }))
}

/**
 * 資料集增刪後更新左欄欄位樹：setDatasets 只改 metadata.datasets、不進撤銷棧，撤銷不會把已刪資料集的欄位樹帶回來。
 * 匯入進行中不更新：匯入替換快照時會帶上當時的欄位樹
 */
watch(
  () => hostDatasets(),
  async () => {
    if (!handle || !loaded.value || mounting.value || importing.value) {
      return
    }
    try {
      await applyDatasets()
    } catch (error: any) {
      message.error('更新資料集欄位失敗：' + (error?.message || String(error)))
    }
  },
  { deep: true }
)

/** 把當前資料集寫進左欄欄位樹（不進撤銷棧） */
async function applyDatasets() {
  if (!handle) {
    return
  }
  await handle.setDatasets(hostDatasets())
}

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
    path: getReportPagePath(AJ_REPORT_TYPE.PDF, 'viewer'),
    query: { reportCode }
  })
  openWindow(routeUrl.href)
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
      console.warn('[AjPdfDesigner] 銷燬工作臺失敗', error)
    }
  }
  mountElement?.remove()
  mountElement = null
}

/** 掛載工作臺；返回是否成功 */
async function mountWorkbench(snapshot: AjPdfSnapshot | null) {
  mountAbort?.abort()
  const signal = (mountAbort = new AbortController()).signal
  destroyHandle()
  mounting.value = true
  errorMessage.value = ''
  try {
    // 1. 樣式與入口指令碼（首次下載，之後複用）；樣式本元件只持有一份，離開後才掛上的立即釋放
    if (!releaseStyle) {
      const release = await attachPdfWorkbenchStyle()
      if (unmounted || releaseStyle) {
        release()
      } else {
        releaseStyle = release
      }
      if (unmounted) {
        return false
      }
    }
    runtime = await loadUniverPdfWorkbench()
    runtimeVersion.value = runtime.RUNTIME.version
    if (signal.aborted || unmounted || !containerRef.value) {
      return false
    }
    // 2. 掛到新的子節點上；建立失敗時移除節點
    const element = document.createElement('div')
    element.style.cssText = 'width:100%;height:100%'
    containerRef.value.appendChild(element)
    let created: AjPdfHandle
    try {
      created = await runtime.mountPdf(element, {
        mode: 'workbench',
        locale: 'zh-CN',
        // 新建時為空，入口按預設 A4 空白頁建立
        snapshot: snapshot ?? undefined,
        datasets: hostDatasets(),
        // AJ 合同由宿主傳入：設計時開放後端已支援的單頁表格
        // （明細表，bindingField 為資料集編碼）、功能區選單與命令攔截、校驗、匯入匯出必須顯式指定 target 等，見 buildAjPdfHostOptions
        ...buildAjPdfHostOptions(),
        // 只在 handle.save() 時回撥（入口沒有儲存快捷鍵，宿主也不呼叫它）；接上是為了萬一被呼叫時仍走宿主的儲存合同
        onSave: () => save(),
        // 同 Word 工作臺：被攔截的元件能力、需要告知的結果都提示出來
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

/** 載入已儲存的設計：先加回已引用且仍開啟的資料集（欄位樹隨快照注入），再掛載工作臺 */
async function design() {
  if (!reportCode) {
    message.error('缺少報表編碼 reportCode')
    return
  }
  let data: AjDocumentDesignRespVO | null
  try {
    data = await getDocumentDesign(reportCode)
  } catch {
    // 請求失敗時宿主已提示；不建立空白文件，避免誤儲存覆蓋
    return
  }
  // 介面按庫裡報表的型別返回內容：不是 PDF 報表時不能當 PDF 模板開啟
  if (!data?.reportId || data.reportType !== AJ_REPORT_TYPE.PDF) {
    message.error('報表不存在或不是 PDF 報表')
    return
  }
  reportId = data.reportId
  pdfVersion = data.version ?? null
  reportName.value = data.reportName ?? ''
  // 還沒有儲存過內容時為空，新建空白文件（儲存仍帶詳情裡的 reportId 和 version）
  let snapshot: AjPdfSnapshot | null
  try {
    snapshot = parsePdfSnapshot(data.content)
  } catch {
    message.error('報表內容格式不正確，無法載入')
    return
  }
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
  if (!(await mountWorkbench(snapshot))) {
    return
  }
  baselineMetadata = pickBaselineMetadata(snapshot)
  loaded.value = true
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

// ========== 匯入 PDF（同 Word） ==========

/** 開啟匯入彈窗：按資源包清單決定是否提供瀏覽器處理，每次預設服務端 */
async function openImport() {
  // 瀏覽器處理：宿主開放且清單宣告支援、工作臺已載入時才出現
  const capabilities = await getPdfIoCapabilities(UNIVER_PDF_WORKBENCH_ENTRY)
  ioCapabilities.value = {
    ...capabilities,
    pdfImport: !!capabilities.pdfImport && !!runtime
  }
  importMode.value = IO_MODE.SERVER
  importVisible.value = true
}

/** 用匯入的快照替換工作臺內容；失敗時儘量還原替換前的內容再丟擲，不留下半個模板 */
async function replaceSnapshot(next: AjPdfSnapshot) {
  const current = handle!
  const previous = current.getSnapshot()
  try {
    await current.loadSnapshot(next)
  } catch (error) {
    try {
      await current.loadSnapshot(previous)
    } catch (restoreError) {
      console.error('[AjPdfDesigner] 還原匯入前的內容失敗', restoreError)
    }
    throw error
  }
}

/** 關閉匯入彈窗並開啟檔案選擇框 */
function chooseImportFile() {
  importVisible.value = false
  fileInputRef.value?.click()
}

/**
 * 匯入 PDF：兩種方式都得到同形的乾淨快照（只有底圖、頁數與頁尺寸，替換整個模板），載入工作臺並列出提示；
 * 使用者點儲存才寫庫。已加入的資料集保持不變，匯入後左欄欄位樹照常可用。失敗時明確提示、匯入前的模板不變，不換另一種方式
 */
async function uploadPdf(evt: Event) {
  const input = evt.target as HTMLInputElement
  const file = input.files?.[0]
  // 清空 input，同一個檔案可以再次選擇
  input.value = ''
  if (!file) {
    return
  }
  if (file.name.split('.').pop()?.toLowerCase() !== 'pdf') {
    message.error('只支援上傳 pdf 檔案')
    return
  }
  if (!handle) {
    message.error('工作臺沒有載入成功，不能匯入')
    return
  }
  const mode = importMode.value
  importing.value = true
  try {
    // 1. 兩種方式都先得到一份乾淨快照（只有底圖、頁數與頁尺寸），這一步失敗時工作臺裡的模板不動
    let snapshot: AjPdfSnapshot | null
    let warnings: { message: string }[]
    if (mode === IO_MODE.BROWSER) {
      // 瀏覽器處理：由資源包嚴格解析（壞檔案、加密、非 PDF 直接報錯），不用元件原生的原位換底圖匯入
      const decodePdf = runtime?.io.decodePdf
      if (!decodePdf) {
        throw new Error('工作臺尚未載入完成，請稍後再匯入')
      }
      const decoded = await decodePdf(
        new Uint8Array(await file.arrayBuffer()),
        file.name,
        AJ_PDF_DECODE_OPTIONS
      )
      snapshot = buildImportedSnapshot(decoded, file.name)
      // 超過 content 列上限的內容無法儲存：替換當前內容前攔下，當前模板不變（服務端匯入由後端校驗）
      assertContentSize(snapshot)
      warnings = (decoded.warnings ?? []).map((item) => ({ message: String(item) }))
    } else {
      const result = await importDocument(AJ_REPORT_TYPE.PDF, file)
      snapshot = parsePdfSnapshot(result?.content)
      // 服務端去掉的活動內容（指令碼、開啟動作、附件等）逐條提示
      warnings = result?.warnings ?? []
    }
    if (!snapshot) {
      message.error('讀取 PDF 檔案內容失敗')
      return
    }
    // 2. 替換工作臺內容；成功後才換底稿 metadata，失敗時還原匯入前的模板
    await replaceSnapshot(snapshot)
    baselineMetadata = pickBaselineMetadata(snapshot)
    // 換內容後重新寫入欄位樹（不進撤銷棧）
    await handle.setDatasets(hostDatasets())
    const pageCount = snapshot.document?.pageOrder?.length
    const via = (mode === IO_MODE.BROWSER ? '瀏覽器處理' : '服務端處理') + `，共 ${pageCount} 頁`
    if (warnings.length) {
      // 提示逐條顯示（文位元組點，不按 HTML 解析）
      ElMessageBox.alert(
        h(
          'div',
          warnings.map((item) => h('div', '· ' + item.message))
        ),
        `已匯入（${via}），以下內容不保留或有限制，點儲存才寫庫`
      ).catch(() => {})
    } else {
      message.success(`已匯入（${via}），點儲存才寫庫`)
    }
  } catch (error: any) {
    // 介面錯誤宿主已提示；瀏覽器解析等本地錯誤在此提示，不自動改用另一種方式。
    // 頁面帶旋轉、裁剪或頁面框原點不是 (0, 0)（PDF_PAGE_UNSUPPORTED）時服務端同樣拒絕，不建議改用服務端處理；
    // 表單域無法固化（PDF_FORM_FLATTEN）時服務端去掉沒拍平的控制元件後照常匯入，可以改用服務端處理
    if (error instanceof Error && !(error as any).isAxiosError) {
      let tip = ''
      if (mode === IO_MODE.BROWSER) {
        tip =
          (error as any).code === 'PDF_PAGE_UNSUPPORTED'
            ? '；服務端處理同樣不支援，請先把 PDF 轉正、去掉裁剪（或重新列印為 PDF）後再匯入'
            : '；可以改用服務端處理再試'
      }
      message.error(`匯入失敗：${error.message}${tip}`)
    }
  } finally {
    importing.value = false
  }
}

// ========== 資料集（同 Word） ==========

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

/** 移除已加入的資料集：先確認（同 Word） */
async function confirmRemoveDataSet(target: BoundDataSet) {
  try {
    await message.confirm('確定刪除' + target.name + '嗎？')
  } catch {
    return
  }
  dataSet.value = dataSet.value.filter((item) => item.code !== target.code)
}

// ========== 儲存 ==========

/** 儲存：提交快照（去掉宿主注入的欄位樹），連同資料集編碼、引數預設值、報表編號和版本號 */
async function save() {
  if (!reportCode || !reportId || pdfVersion == null || !loaded.value || !handle) {
    message.error('文件沒有載入成功，不能儲存')
    return
  }
  if (restoring.value || pendingDataSets.value > 0) {
    // 按鈕已禁用；元件內部觸發的儲存同樣攔住，避擴音交不完整的資料集繫結
    message.warning('資料集還在載入，載入完成後再儲存')
    return
  }
  if (importing.value || mounting.value) {
    message.warning('正在匯入或載入，完成後再儲存')
    return
  }
  if (saving.value) {
    return
  }
  saving.value = true
  try {
    const snapshot = stripHostMetadata(handle.getSnapshot(), baselineMetadata)
    const setParams: Record<string, Record<string, any>> = {}
    for (const item of dataSet.value) {
      if (item.unavailable) {
        // 不可選的資料集：儲存的查詢引數原樣帶回
        if (savedSetParam[item.code] !== undefined) {
          setParams[item.code] = savedSetParam[item.code]
        }
      } else if (item.dataSetParams?.length) {
        // 同 Excel、Word 報表：引數預設值用資料集的示例值
        setParams[item.code] = Object.fromEntries(
          item.dataSetParams.map((param) => [param.name, param.sampleValue])
        )
      }
    }
    // 版本號不一致（別人已儲存，或報表已刪除重建）時後端返回衝突提示，不覆蓋；需重新整理後再改
    pdfVersion = await designDocument({
      reportId,
      reportCode,
      setCodes: dataSet.value.map((item) => item.code),
      setParam: JSON.stringify(setParams),
      content: JSON.stringify(snapshot),
      version: pdfVersion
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
  const workbench = await checkPdfWorkbench()
  if (!workbench.available) {
    // 沒有經典設計器可回退：原因裡含資源地址未配置、清單讀不到、入口缺失或介面版本不一致
    unavailableReason.value = workbench.reason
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
      :sub-title="`您沒有 PDF 報表的設計許可權（${AJ_PERMISSION.DOCUMENT.design}），請聯絡管理員`"
    />
    <ElResult
      v-else-if="unavailableReason"
      class="w-full"
      icon="error"
      title="PDF 報表設計器不可用"
      :sub-title="unavailableReason"
    >
      <template #extra>
        <ElButton @click="goBack">返回</ElButton>
      </template>
    </ElResult>
    <template v-else>
      <!-- 頂部：AJ 宿主工具欄 -->
      <div
        class="aj-pdf-workbench__toolbar box-border h-40px flex flex-[0_0_40px] items-center border-b border-b-[#e8eaec] border-b-solid px-6px"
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
        <ElTooltip effect="dark" content="匯入PDF" placement="bottom-start">
          <ElButton link :loading="importing" :disabled="!loaded || mounting" @click="openImport">
            <Icon icon="ep:upload" />
          </ElButton>
        </ElTooltip>
        <input ref="fileInputRef" class="hidden" type="file" accept=".pdf" @change="uploadPdf" />
        <ElTooltip
          effect="dark"
          content="資料集管理：欄位在左欄「資料集」頁籤，點選或拖到畫布插入繫結元素"
          placement="bottom-start"
        >
          <ElButton link @click="dataSetVisible = true">
            <Icon icon="ep:coin" />
            <span class="ml-2px text-13px">資料集（{{ dataSet.length }}）</span>
          </ElButton>
        </ElTooltip>
        <!-- 報表管理裡的報表名稱（只讀）：名稱在報表管理裡修改 -->
        <span class="ml-12px max-w-240px truncate text-14px text-[#606266]">{{ reportName }}</span>
        <span class="flex-auto"></span>
        <span v-if="runtimeVersion" class="mr-8px text-12px text-[#909399]">
          工作臺 {{ runtimeVersion }}
        </span>
      </div>

      <!-- yudao-univer PDF 工作臺：左欄、畫布、右側屬性面板 -->
      <div v-loading="mounting" class="relative min-h-0 flex-auto">
        <div ref="containerRef" class="wh-full"></div>
        <ElAlert
          v-if="errorMessage"
          class="absolute left-16px right-16px top-16px z-10 !w-auto"
          type="error"
          show-icon
          :closable="false"
          :title="errorMessage"
        />
      </div>

      <!-- 資料集管理：已加入的資料集（欄位在工作臺左欄「資料集」頁籤），以及可加入的資料集 -->
      <ElDialog v-model="dataSetVisible" title="資料集管理" width="640px">
        <div class="mb-8px text-13px text-[#606266]">
          已加入（欄位在工作臺左欄「資料集」頁籤，點選或拖到畫布插入）：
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

      <!-- 匯入 PDF：同 Word，按次選擇處理方式，預設服務端；只生成可預覽的內容，點儲存才寫庫 -->
      <ElDialog v-model="importVisible" title="匯入PDF" width="440px">
        <ElRadioGroup v-model="importMode" class="flex flex-col !items-start">
          <ElRadio :value="IO_MODE.SERVER">
            服務端處理（預設）：上傳到後端，用 PDFBox 解析
          </ElRadio>
          <ElRadio v-if="ioCapabilities.pdfImport" :value="IO_MODE.BROWSER">
            瀏覽器處理：用 yudao-univer 在本地解析，不上傳檔案
          </ElRadio>
        </ElRadioGroup>
        <div class="mt-10px text-12px leading-18px text-[#909399]">
          匯入的檔案作為新模板的底圖（保留頁數、頁尺寸），替換當前全部內容，點「儲存」才寫庫；處理失敗時提示錯誤、當前內容不變，不會自動換另一種方式；已加入的資料集保持不變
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
.aj-pdf-workbench__toolbar :deep(.el-button) {
  padding: 0 6px;
  margin-left: 0;
  font-size: 18px;
  color: #000;
}
</style>
