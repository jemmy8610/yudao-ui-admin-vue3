<!-- Word 報表設計器（yudao-univer 接入 Y5，佈局同 Excel 報表設計器） -->
<!--
 * 文件引擎是 Univer docs + yudao-univer 的 docs 增強外掛，本頁面只透過 UniverDoc 暴露的方法操作文件；
 * 報表內容是 Univer 文件快照（IDocumentData），單值欄位寫成行內 #{資料集編碼.欄位}，明細行配置在快照的模板後設資料裡，
 * 由服務端按同一份合同取數、填數（AjWordSnapshotFiller）。瀏覽器不取數、不填數。
 * 預設用通用資源包 docs-workbench 入口的 yudao-univer 工作臺（workbench-designer.vue）；地址帶 designer=classic 時用本頁面
 * （經典設計器，同一資源包的經典入口），兩者儲存的內容相同。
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
} from '../components/univer-docs'

import { ElMessageBox } from 'element-plus'

import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import { getDataSetByCode, getSimpleDataSetList } from '@/api/report/ajreport/data-set'
import { designDocument, getDocumentDesign, importDocument } from '@/api/report/ajreport/document'
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@/utils/constants'
import { getReportPagePath } from '@/views/report/ajreport/utils'
import { getUniverIoCapabilities } from '@/views/report/ajreport/document/utils'

import { UniverDoc } from '../components'
import { loadUniverDocsRuntime, parseDocSnapshot } from '../components/univer-docs'

const WorkbenchDesigner = defineAsyncComponent(() => import('./modules/workbench-designer.vue'))

defineOptions({ name: 'AjWordDesigner' })

const IO_MODE = { SERVER: 'server', BROWSER: 'browser' } as const // 匯入匯出的處理方式

const route = useRoute()
const router = useRouter()
const message = useMessage()
const { t } = useI18n()

const hasDesignPermission = checkPermi([AJ_PERMISSION.DOCUMENT.design])
const reportCode = route.query.reportCode as string | undefined

const designerMode: 'workbench' | 'classic' =
  route.query.designer === 'classic' ? 'classic' : 'workbench' // 用哪個設計器：開啟時決定，切換時整頁重新開啟

const docRef = ref<InstanceType<typeof UniverDoc>>()
const fileInputRef = ref<HTMLInputElement>()
const saving = ref(false)
const importing = ref(false)
const reportName = ref('') // 報表管理裡的報表名稱，顯示在工具欄
const activeTab = ref('first') // 右側面板當前的頁籤：first 基礎配置、row 行設定
// 報表編號：詳情裡取（還沒儲存過內容時也有），儲存時帶回，報表刪除後同編碼重建時舊設計器的儲存被拒絕
let reportId: number | null = null
// 報表版本號：取自詳情（還沒有儲存過內容時也有，可能是 0，0 是合法值），改基本資訊和儲存設計共用；儲存必須帶回做樂觀鎖，儲存成功後更新為返回的新版本號
let wordVersion: number | null = null
// 文件是否已按庫裡的內容（或新建的空文件）載入：載入失敗時不允許儲存，避免誤儲存覆蓋
const loaded = ref(false)
// 已儲存的資料集繫結是否還在恢復：恢復完成前儲存會丟掉還沒加回來的繫結，不允許儲存
const restoring = ref(true)
// 正在取欄位與引數的資料集數：取到之前不知道引數預設值，不允許儲存
const pendingDataSets = ref(0)
const canSave = computed(
  () => loaded.value && !restoring.value && pendingDataSets.value === 0 && !saving.value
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
const dataSet = ref<BoundDataSet[]>([]) // 已加入的資料集，含欄位與引數
let savedSetParam: Record<string, any> = {} // 庫裡儲存的查詢引數：不可選的資料集儲存時原樣帶回
const activeNames = ref<string[]>([])
let draggingToken: string | null = null // 當前正在拖拽的欄位佔位符；拖拽結束後清空

const ioCapabilities = ref<UniverIoCapabilities>({}) // 瀏覽器處理能力：隨資源包清單走，未宣告時只有服務端
const importVisible = ref(false)
const importMode = ref<string>(IO_MODE.SERVER)

// 游標位置與所在的表格行
const selection = ref<AjWordSelection | null>(null)
const activeRow = ref<AjWordActiveRow | null>(null)
const rowForm = reactive({
  enabled: false,
  listKey: '',
  emptyStrategy: 'keep-blank' as AjWordEmptyStrategy,
  emptyPlaceholderText: '',
  repeatHeaderRow: true
})

const positionText = computed(() => {
  if (!selection.value) {
    return '未選中'
  }
  if (selection.value.segmentId) {
    return '頁首或頁尾'
  }
  if (activeRow.value) {
    return `表格第 ${activeRow.value.rowIndex + 1} 行`
  }
  return '正文'
})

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
}) // 行設定裡可選的資料集：行內欄位引用的資料集在前，其餘已加入的資料集在後

/** 欄位佔位符：#{資料集編碼.欄位} */
function fieldToken(setCode: string, field: string) {
  return '#{' + setCode + '.' + String(field).trim() + '}'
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
    path: getReportPagePath(AJ_REPORT_TYPE.WORD, 'viewer'),
    query: { reportCode }
  })
  openWindow(routeUrl.href)
}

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

/** 初始化文件（匯入 docx 後同樣）；返回是否建立成功 */
async function createDoc(snapshot: Record<string, any> | null) {
  selection.value = null
  activeRow.value = null
  activeTab.value = 'first'
  try {
    await docRef.value!.create(snapshot, { mode: 'edit' })
    return true
  } catch (error) {
    // 載入失敗時 UniverDoc 已在元件內給出提示
    console.error(error)
    return false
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
  activeNames.value = [...activeNames.value, code]
}

// ========== 欄位插入 ==========

/** 雙擊欄位：插到游標處 */
function insertField(setCode: string, field: string) {
  if (!docRef.value?.isReady()) {
    return
  }
  if (!docRef.value.insertText(fieldToken(setCode, field))) {
    message.warning('請先在正文裡點一下，放好游標再插入欄位')
  }
}

/** 開始拖拽欄位：記下要插入的佔位符 */
function onFieldDragStart(setCode: string, field: string, evt: DragEvent) {
  draggingToken = fieldToken(setCode, field)
  // 只放自定義型別：文件畫布不認它，不會自己再插一次文字
  evt.dataTransfer?.setData('application/x-aj-word-field', draggingToken)
  if (evt.dataTransfer) {
    evt.dataTransfer.effectAllowed = 'copy'
  }
}

/** 結束拖拽：drop 先於 dragend，此時落點已處理完 */
function onFieldDragEnd() {
  draggingToken = null
}

/** 拖拽經過文件：只接受本頁拖出的欄位 */
function onDocDragOver(evt: DragEvent) {
  if (!draggingToken) {
    return
  }
  evt.preventDefault()
  if (evt.dataTransfer) {
    evt.dataTransfer.dropEffect = 'copy'
  }
}

/** 欄位拖到文件上：插到游標處 */
function onDocDrop(evt: DragEvent) {
  if (!draggingToken) {
    return
  }
  evt.preventDefault()
  evt.stopPropagation()
  const token = draggingToken
  draggingToken = null
  if (!docRef.value?.isReady() || !docRef.value.insertText(token)) {
    message.warning('請先在正文裡點一下，放好游標再拖入欄位')
  }
}

// ========== 行設定 ==========

/** 游標變化：在表格行裡時顯示行設定 */
function handleSelection(value: AjWordSelection) {
  selection.value = value
  activeRow.value = value.row
  if (!value.row) {
    if (activeTab.value === 'row') {
      activeTab.value = 'first'
    }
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
  if (!row || !docRef.value?.isReady()) {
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
  if (!docRef.value.setRowLoop(row.tableId, row.rowIndex, config)) {
    message.error('設定明細行失敗')
    return
  }
  activeRow.value = docRef.value.getActiveRow() ?? { ...row, loop: config }
}

// ========== 匯入 docx ==========

/** 開啟匯入彈窗：按資源包清單決定是否提供瀏覽器處理，每次預設服務端 */
async function openImport() {
  ioCapabilities.value = await getUniverIoCapabilities('docs')
  importMode.value = IO_MODE.SERVER
  importVisible.value = true
}

/** 關閉匯入彈窗並開啟檔案選擇框 */
function chooseImportFile() {
  importVisible.value = false
  fileInputRef.value?.click()
}

/**
 * 匯入 docx：按選定的方式轉成文件快照（不落庫），載入替換當前內容，並列出不保留的元素；使用者點儲存才寫庫。
 * 已加入的資料集保持不變。失敗時明確提示，不換另一種方式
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
      const runtime = await loadUniverDocsRuntime()
      const result = await runtime.io.decodeDocx(
        new Uint8Array(await file.arrayBuffer()),
        file.name
      )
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

// ========== 資料集 ==========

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
    await addDataSet(item.code)
  }
}

/**
 * 按資料集編碼取欄位與引數並加入；已加入的不重複加
 *
 * @return 是否已加入（含之前已加入）；取不到資料集時為 false
 */
async function addDataSet(setCode: string) {
  const data = await fetchDataSet(setCode)
  if (!data) {
    return false
  }
  pushDataSet(data)
  return true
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
  activeNames.value = [...activeNames.value, data.code]
}

/** 移除已加入的資料集 */
function removeDataSet(target: AjDataSetCodeRespVO) {
  dataSet.value = dataSet.value.filter((item) => item.code !== target.code)
}

// ========== 儲存 ==========

/** 儲存：提交文件快照（帶明細行配置），連同資料集編碼、引數預設值、報表編號和版本號 */
async function save() {
  if (!reportCode || !reportId || wordVersion == null || !loaded.value) {
    message.error('文件沒有載入成功，不能儲存')
    return
  }
  if (restoring.value || pendingDataSets.value > 0) {
    // 按鈕已禁用；快捷方式等其他入口同樣攔住，避擴音交不完整的資料集繫結
    message.warning('資料集還在載入，載入完成後再儲存')
    return
  }
  if (saving.value) {
    return
  }
  saving.value = true
  try {
    const snapshot = docRef.value!.getSnapshot()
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
      :sub-title="`您沒有 Word 報表的設計許可權（${AJ_PERMISSION.DOCUMENT.design}），請聯絡管理員`"
    />
    <template v-else>
      <!-- 左側：資料集及欄位，欄位拖進正文或雙擊插入到游標處 -->
      <div
        class="aj-word-designer__datasets box-border w-230px flex-[0_0_230px] overflow-y-auto rounded-4px border-r border-r-[#e8eaec] border-r-solid p-20px text-14px"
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
              儲存時保留該繫結，不能插入新欄位；不再需要時刪除
            </div>
            <div v-else class="ml-10px">
              <div
                v-for="field in item.sampleFields"
                :key="field"
                class="relative m-0 block w-full cursor-pointer leading-30px"
                draggable="true"
                :title="'拖入正文，或雙擊插入 ' + fieldToken(item.code, field)"
                @dragstart="onFieldDragStart(item.code, field, $event)"
                @dragend="onFieldDragEnd"
                @dblclick="insertField(item.code, field)"
              >
                <div class="px-10px hover:bg-[#f7fafd]">
                  <span>{{ field }}</span>
                </div>
              </div>
            </div>
          </ElCollapseItem>
        </ElCollapse>
        <div class="mt-10px text-12px leading-18px text-[#909399]">
          欄位拖入正文、或雙擊插入到游標處，寫成
          #{資料集編碼.欄位}；表格裡的明細行在右側「行設定」裡設定
        </div>
      </div>

      <!-- 中間：工具欄與文件 -->
      <div class="relative min-w-0 flex-auto">
        <div class="aj-word-designer__toolbar absolute left-3px top-5px z-100 flex items-center">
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
            <ElButton link :loading="importing" @click="openImport">
              <Icon icon="ep:upload" />
            </ElButton>
          </ElTooltip>
          <input
            ref="fileInputRef"
            class="hidden"
            type="file"
            accept=".docx"
            @change="uploadWord"
          />
          <!-- 報表管理裡的報表名稱（只讀）：名稱在報表管理裡修改 -->
          <span class="ml-12px max-w-240px truncate text-14px text-[#606266]">
            {{ reportName }}
          </span>
        </div>
        <!-- 欄位從左側拖到正文上：插到游標處（先在正文裡點一下放好游標） -->
        <div
          class="absolute inset-x-0 bottom-0 top-45px"
          @dragover.capture="onDocDragOver"
          @drop.capture="onDocDrop"
        >
          <UniverDoc ref="docRef" @selection="handleSelection" />
        </div>
      </div>

      <!-- 右側：當前位置與明細行設定 -->
      <div
        class="box-border w-230px flex-[0_0_230px] overflow-y-auto rounded-4px border-l border-l-[#e8eaec] border-l-solid p-20px text-14px"
      >
        <ElTabs v-model="activeTab">
          <ElTabPane label="基礎配置" name="first">
            <ElForm label-width="70px">
              <ElFormItem label="當前位置">
                <span class="text-13px text-[#606266]">{{ positionText }}</span>
              </ElFormItem>
            </ElForm>
            <div class="text-12px leading-18px text-[#909399]">
              單值欄位寫成
              #{資料集編碼.欄位}，預覽、匯出時服務端按資料集的第一行取值；表格裡含欄位的行可在「行設定」設為明細行
            </div>
          </ElTabPane>
          <ElTabPane v-if="activeRow" label="行設定" name="row">
            <ElForm :model="rowForm" label-width="70px">
              <ElFormItem label="位置">
                <span class="text-13px text-[#606266]">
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

      <!-- 匯入 docx：按次選擇處理方式，預設服務端；兩種方式都只生成可預覽的文件，點儲存才寫庫 -->
      <ElDialog v-model="importVisible" title="匯入docx" width="440px">
        <ElRadioGroup v-model="importMode" class="flex flex-col !items-start">
          <ElRadio :value="IO_MODE.SERVER">服務端處理（預設）：上傳到後端，用 POI 解析</ElRadio>
          <ElRadio v-if="ioCapabilities.docxImport" :value="IO_MODE.BROWSER">
            瀏覽器處理：用 yudao-univer 在本地解析，不上傳檔案
          </ElRadio>
        </ElRadioGroup>
        <div class="mt-10px text-12px leading-18px text-[#909399]">
          匯入後替換當前文件內容並列出不保留的元素，點「儲存」才寫庫；處理失敗時提示錯誤，不會自動換另一種方式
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
.aj-word-designer__toolbar :deep(.el-button) {
  padding: 0 6px;
  font-size: 18px;
  color: #000;
}

// 資料集摺疊面板去掉上下邊框；relative 是刪除按鈕（absolute）的定位參照
.aj-word-designer__datasets {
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
