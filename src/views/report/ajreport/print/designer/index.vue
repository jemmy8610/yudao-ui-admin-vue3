<!-- 列印模板設計器（隱藏路由 /report/aj/print/designer?id=）：Element Plus 外殼與屬性面板，HiPrint 畫布在宿主 iframe 裡 -->
<script lang="ts" setup>
import type { AjPrintRespVO } from '@/api/report/ajreport/print'
import type { AjDataSetCodeRespVO, AjDataSetRespVO } from '@/api/report/ajreport/data-set'
import type { DesignElementType, DesignSelection } from './designer-engine'
import type { PrintSampleData } from '../runtime/print-sample'

import { designPrint, getPrint, getPrintData, getPrintDataSet } from '@/api/report/ajreport/print'
import {
  getDataSet,
  getDataSetByCode,
  getSimpleDataSetList,
  testDataSet
} from '@/api/report/ajreport/data-set'
import { parseId, uniqueByField } from '@/utils'
import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import { AJ_DATA_SET_PERMISSION, AJ_PERMISSION } from '@/utils/constants'

import PropertyPanel from './modules/property-panel.vue'
import { DESIGN_ELEMENT_TYPES, PrintDesigner } from './designer-engine'
import { getConfiguredHiprintRuntime } from '../runtime/manifest'
import { validatePrintContent } from '../runtime/template-safety'
import { downloadPrintFile, parsePrintFile } from '../runtime/template-file'
import { collectPrintSampleFields, parsePrintSample } from '../runtime/print-sample'
import { collectPrintDataSetFields, PRINT_DATA_SET_ROWS_FIELD } from '../runtime/print-data-set'

/**
 * 列印模板設計器：需要模板設計許可權（隱藏路由不掛許可權，進入後先用宿主的 checkPermi 校驗，沒有許可權不取詳情、不載入畫布）。
 * 取到模板後才建立宿主 iframe、載入執行時（部署配置，未配置時拒絕載入）。
 * 匯入 JSON 只在瀏覽器解析並替換畫布，點「儲存」才入庫；儲存帶版本號，衝突時提示重新整理。
 * 可選關聯一個資料集（同 Word、PDF：可選列表只有開啟的，已關聯但停用的保留），欄位來自資料集結果樣例與試查結果；
 * 試查已儲存的關聯走模板取數介面，未儲存的新選擇走資料集測試預覽（沿用資料集的許可權）
 */
defineOptions({ name: 'ReportAjPrintDesigner' })

const DESIGN_PERMISSION = AJ_PERMISSION.PRINT.design
/** 未儲存的資料集試查走資料集測試預覽：要能讀取定義（查詢），並能測試預覽（新增或修改） */
const DATA_SET_QUERY_PERMISSION = AJ_DATA_SET_PERMISSION.QUERY
const DATA_SET_TEST_PERMISSIONS = [AJ_DATA_SET_PERMISSION.CREATE, AJ_DATA_SET_PERMISSION.UPDATE]

const route = useRoute()
const router = useRouter()
const message = useMessage()
const { t } = useI18n()

const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5]

const template = ref<AjPrintRespVO>()
const version = ref(0)
const loading = ref(false)
const ready = ref(false)
const saving = ref(false)
const dirty = ref(false)
const errorMessage = ref('')
const droppedKeys = ref<string[]>([])
const selection = ref<DesignSelection | null>(null)
const panelOptions = ref<Record<string, any>>({})
const history = ref({ canUndo: false, canRedo: false })
const zoom = ref(1)
const canvasRef = ref<HTMLElement>()
const fileRef = ref<HTMLInputElement>()
let designer: PrintDesigner | null = null

// ========== 欄位 ==========

interface FieldGroup {
  key: string
  label: string
  empty: string
  fields: { label: string; value: string }[]
}
const sample = ref<PrintSampleData>({}) // 樣例資料：只在本頁記憶體，用來列出可繫結欄位；不儲存、不發後端
const sampleFields = computed(() => collectPrintSampleFields(sample.value))
const sampleDialogVisible = ref(false)
const sampleDraft = ref('{}')
const fieldGroupsOpen = ref<string[]>(['dataSet', 'sample'])

/** 開啟樣例彈窗 */
function openSampleDialog() {
  sampleDraft.value = JSON.stringify(sample.value, null, 2)
  sampleDialogVisible.value = true
}

/** 應用樣例 */
function applySample() {
  try {
    sample.value = parsePrintSample(sampleDraft.value)
    sampleDialogVisible.value = false
  } catch (error: any) {
    // 不合法時提示原因，保留原來的欄位
    message.error(error?.message || String(error))
  }
}

// ========== 資料集 ==========

const dataSetOptions = ref<AjDataSetRespVO[]>([]) // 可選的資料集（僅開啟的）
const setCode = ref('') // 當前選擇的資料集編碼，空為不關聯
const dataSetMeta = ref<AjDataSetCodeRespVO | null>(null) // 欄位、查詢引數
const dataSetLoading = ref(false)
const tryVisible = ref(false)
const tryLoading = ref(false)
const tryParams = ref<{ name: string; value: string; description?: string; required?: boolean }[]>(
  []
)
const tryRows = ref<Record<string, any>[] | null>(null) // 試查結果；null 為還沒試查
// 當前資料集的請求（欄位與引數、試查）：切換資料集時中止，上一次還沒返回的請求返回後丟棄
let dataSetAbort = new AbortController()

/** 已儲存、但不在可選列表裡的關聯（停用或不可選）：不重新選擇就保留，儲存時原樣帶回 */
const unavailableSetCode = computed(() => {
  const saved = template.value?.setCode
  return saved && !dataSetOptions.value.some((item) => item.code === saved) ? saved : ''
})
const isSavedDataSet = computed(() => !!setCode.value && setCode.value === template.value?.setCode) // 當前選擇與庫裡儲存的關聯一致：試查走模板取數介面
const dataSetTitle = computed(() =>
  dataSetMeta.value ? `${dataSetMeta.value.name}（${setCode.value}）` : setCode.value
)
const dataSetFields = computed(() =>
  setCode.value
    ? collectPrintDataSetFields(dataSetMeta.value?.sampleFields, tryRows.value)
    : collectPrintSampleFields(undefined)
)

/** 載入可選的資料集 */
async function loadDataSetOptions() {
  try {
    dataSetOptions.value = (await getSimpleDataSetList()) || []
  } catch {
    dataSetOptions.value = []
  }
}

/**
 * 載入資料集的欄位與引數：已儲存的關聯按模板讀取（停用的也能讀到），新選擇按編碼讀取；失敗時為空，不影響儲存
 */
async function loadDataSetMeta() {
  dataSetAbort.abort()
  dataSetAbort = new AbortController()
  const signal = dataSetAbort.signal
  dataSetMeta.value = null
  tryRows.value = null
  // 清空選擇時立即結束載入：上一次請求已中止，它的 finally 不會復位
  if (!setCode.value) {
    dataSetLoading.value = false
    return
  }
  dataSetLoading.value = true
  try {
    const result = isSavedDataSet.value
      ? await getPrintDataSet(template.value!.id!)
      : await getDataSetByCode(setCode.value)
    if (!signal.aborted) {
      dataSetMeta.value = result || null
    }
  } catch {
    // 介面錯誤宿主已提示
  } finally {
    if (!signal.aborted) {
      dataSetLoading.value = false
    }
  }
}

/** 資料集的顯示名：可選列表裡的為「名稱（編碼）」，不在列表裡的為已停用或不可選 */
function dataSetLabel(code: string) {
  const option = dataSetOptions.value.find((item) => item.code === code)
  if (option) {
    return `${option.name}（${code}）`
  }
  return code === unavailableSetCode.value ? `${code}（已停用或不可選，儲存時保留關聯）` : code
}

const dataSetVisible = ref(false)
const dataSetDraft = ref('') // 彈窗裡的選擇：點「確定」才應用，取消不改當前關聯

/** 開啟資料集管理：從當前關聯開始選 */
function openDataSetDialog() {
  dataSetDraft.value = setCode.value
  dataSetVisible.value = true
}

/** 應用彈窗裡的選擇：有變化才標記未儲存、重新載入欄位，並展開資料集欄位；畫布裡已繫結的欄位保持不變 */
function applyDataSet() {
  dataSetVisible.value = false
  if (dataSetDraft.value === setCode.value) {
    return
  }
  setCode.value = dataSetDraft.value || ''
  if (setCode.value && !fieldGroupsOpen.value.includes('dataSet')) {
    fieldGroupsOpen.value.push('dataSet')
  }
  markDirty()
  loadDataSetMeta()
}

/** 開啟試查：引數預設值為資料集的示例值 */
function openTryDialog() {
  tryParams.value = (dataSetMeta.value?.dataSetParams || []).map((param) => ({
    name: param.name,
    value: param.sampleValue ?? '',
    description: param.description,
    required: param.required
  }))
  tryVisible.value = true
}

const tryColumns = computed(() => {
  const columns = new Set<string>()
  for (const row of (tryRows.value || []).slice(0, 20))
    Object.keys(row).forEach((key) => columns.add(key))
  return [...columns]
}) // 試查結果的列：前 20 行欄位的並集

/** 試查：已儲存的關聯按模板取數；未儲存的新選擇用資料集測試預覽，沿用資料集的許可權 */
async function handleTry() {
  if (!setCode.value || tryLoading.value) {
    return
  }
  const values = Object.fromEntries(tryParams.value.map((param) => [param.name, param.value]))
  const signal = dataSetAbort.signal
  tryLoading.value = true
  try {
    let rows: Record<string, any>[]
    if (isSavedDataSet.value) {
      // 帶上本頁已知的版本號（開啟或上次儲存的）：模板在別處被修改後服務端拒絕，提示重新開啟
      rows = await getPrintData({
        id: template.value!.id!,
        version: version.value,
        setParam: JSON.stringify({ [setCode.value]: values })
      })
    } else {
      if (!checkPermi([DATA_SET_QUERY_PERMISSION]) || !checkPermi(DATA_SET_TEST_PERMISSIONS)) {
        message.warning(
          '當前選擇尚未儲存：需要資料集查詢及新增或修改許可權才能試查，也可以先儲存再試查'
        )
        return
      }
      const option = dataSetOptions.value.find((item) => item.code === setCode.value)
      const detail = option ? await getDataSet(option.id) : null
      if (!detail) {
        message.warning('資料集不存在或不可選，請重新選擇')
        return
      }
      const result = await testDataSet({
        id: detail.id,
        type: detail.type,
        sourceCode: detail.sourceCode,
        query: detail.query,
        params: (detail.params || []).map((param) => ({
          ...param,
          sampleValue: values[param.name] ?? param.sampleValue
        })),
        transforms: detail.transforms || []
      })
      rows = result?.list || []
    }
    if (!signal.aborted) {
      tryRows.value = rows || []
    }
  } finally {
    tryLoading.value = false
  }
}

/** 欄位分組：資料集在前；明細陣列（表格）在前，其餘欄位按 a.b 路徑 */
const fieldGroups = computed<FieldGroup[]>(() => {
  const groups: FieldGroup[] = []
  if (setCode.value) {
    groups.push({
      key: 'dataSet',
      label: `資料集：${dataSetTitle.value}`,
      empty: '資料集沒有結果樣例，點「試查」列出欄位',
      fields: dataSetFields.value.fields.length
        ? [
            ...Object.entries(dataSetFields.value.tables).map(([path]) => ({
              label:
                path === PRINT_DATA_SET_ROWS_FIELD
                  ? `${path}（表格：資料集全部行）`
                  : `${path}（表格：全部行）`,
              value: path
            })),
            ...dataSetFields.value.fields
          ]
        : []
    })
  }
  groups.push({
    key: 'sample',
    label: '樣例資料',
    empty: '樣例裡沒有可繫結的欄位，點「編輯樣例 JSON」',
    fields: [
      ...Object.entries(sampleFields.value.tables).map(([path]) => ({
        label: `${path}（表格：全部行）`,
        value: path
      })),
      ...sampleFields.value.fields
    ]
  })
  return groups
})

const fieldOptions = computed(() =>
  uniqueByField(
    fieldGroups.value.flatMap((group) => group.fields),
    'value'
  ).map((field) => ({ ...field, label: `${field.label} · ${field.value}` }))
) // 屬性面板的欄位下拉：同一欄位只列一次

/** 明細表格的列：樣例優先，其次資料集（兩者都是無原型物件，按路徑取不會命中原型屬性） */
function tableColumns(path: string): string[] | undefined {
  return sampleFields.value.tables[path] || dataSetFields.value.tables[path]
}

const columnFieldOptions = computed(() => {
  const path = selection.value?.options.field
  return (tableColumns(path) || []).map((field) => ({ label: field, value: field }))
}) // 表格列欄位：選中表格繫結的明細陣列的行內欄位

/** 欄位轉畫布元素 */
function fieldPayload(field: { label: string; value: string }) {
  // 情況一：明細陣列，生成表格，最多帶 6 列
  const setFields = tableColumns(field.value)
  if (setFields) {
    const names = setFields.slice(0, 6)
    return {
      type: 'table' as DesignElementType,
      options: {
        field: field.value,
        width: 400,
        // 沒有欄位樣例時給一列未繫結欄位的佔位列（不寫 field 鍵）
        columns: [
          names.length
            ? names.map((name) => ({
                title: name,
                field: name,
                width: Math.floor(400 / names.length)
              }))
            : [{ title: '列 1', width: 400 }]
        ]
      }
    }
  }
  // 情況二：其餘欄位，生成繫結欄位的文字
  const title = field.label.split('（')[0]
  return { type: 'text' as DesignElementType, options: { title, field: field.value, width: 160 } }
}

/** 點選欄位與拖入畫布使用同一份元素型別與屬性 */
function handleFieldAdd(field: { label: string; value: string }) {
  const payload = fieldPayload(field)
  handleAdd(payload.type, payload.options)
}

// ========== 畫布 ==========

/** 同步面板屬性與撤銷、重做狀態 */
function refreshState() {
  if (!designer) {
    return
  }
  panelOptions.value = designer.getPanelOptions()
  history.value = designer.historyState()
}

/** 儲存期間又有修改：儲存開始時復位，儲存中畫布變化時置上；儲存成功時沒有新修改才清除未儲存標記 */
let editedWhileSaving = false

/** 標記未儲存 */
function markDirty() {
  if (saving.value) {
    editedWhileSaving = true
  }
  dirty.value = true
}

/** 畫布變化 */
function handleChange() {
  markDirty()
  refreshState()
}

/** 換模板：回收舊畫布，清掉舊模板的狀態 */
function resetTemplate() {
  designer?.destroy()
  designer = null
  template.value = undefined
  version.value = 0
  loading.value = false
  ready.value = false
  saving.value = false
  dirty.value = false
  editedWhileSaving = false
  errorMessage.value = ''
  droppedKeys.value = []
  selection.value = null
  panelOptions.value = {}
  history.value = { canUndo: false, canRedo: false }
  zoom.value = 1
  sample.value = {}
  sampleDialogVisible.value = false
  fieldGroupsOpen.value = ['dataSet', 'sample']
  setCode.value = ''
  dataSetMeta.value = null
  dataSetLoading.value = false
  dataSetVisible.value = false
  tryVisible.value = false
  tryLoading.value = false
  tryRows.value = null
}

/** 載入模板 */
async function loadTemplate() {
  // 校驗設計許可權：沒有許可權不取詳情、不載入畫布
  if (!checkPermi([DESIGN_PERMISSION])) {
    errorMessage.value = '沒有列印模板設計許可權，不能開啟設計器'
    return
  }
  const id = parseId(route.query.id)
  if (!id) {
    errorMessage.value = '缺少模板編號'
    return
  }
  // 讀取模板
  loading.value = true
  try {
    const result = await getPrint(id)
    if (!result) {
      errorMessage.value = '列印模板不存在'
      return
    }
    template.value = result
    version.value = result.version ?? 0
    // 資料集：先取可選列表，再載入已儲存關聯的欄位與引數（不阻塞畫布）
    setCode.value = result.setCode || ''
    loadDataSetOptions().then(loadDataSetMeta)
    // 校驗內容後再建立畫布
    const content = validatePrintContent(JSON.parse(result.content || '{}'))
    const runtime = getConfiguredHiprintRuntime()
    designer = new PrintDesigner(canvasRef.value!, runtime, {
      onSelect: (value) => {
        selection.value = value
        refreshState()
      },
      onChange: handleChange
    })
    await designer.mount(content)
    droppedKeys.value = [...designer.droppedKeys]
    ready.value = true
    refreshState()
  } catch (error: any) {
    errorMessage.value = error?.message || String(error)
  } finally {
    loading.value = false
  }
}

/** 屬性面板的修改轉交畫布 */
function handleOption(key: string, value: any) {
  return designer?.setOption(key, value)
}

/** 修改元素位置和尺寸 */
function handleGeometry(patch: { left?: number; top?: number; width?: number; height?: number }) {
  return designer?.setGeometry(patch)
}

/** 修改表格列 */
function handleColumns(columns: any[][]) {
  return designer?.setColumns(columns)
}

/** 修改面板屬性 */
function handlePanel(patch: Record<string, any>) {
  return designer?.setPanelOptions(patch)
}

/** 刪除選中的元素 */
function handleDelete() {
  return designer?.deleteSelected()
}

/** 新增元素 */
function handleAdd(type: DesignElementType, options?: Record<string, any>) {
  if (!ready.value) {
    return
  }
  designer?.addElement(type, options)
}

/** 拖拽開始：寫入元素型別與屬性，由畫布 drop 時讀取 */
function handleDragStart(
  event: DragEvent,
  payload: { type: string; options?: Record<string, any> }
) {
  event.dataTransfer?.setData('application/x-aj-print-element', JSON.stringify(payload))
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'copy'
  }
}

/** 撤銷 */
function handleUndo() {
  return designer?.undo()
}

/** 重做 */
function handleRedo() {
  return designer?.redo()
}

/** 縮放畫布 */
function handleZoom(value: number) {
  return designer?.zoom(value)
}

// ========== 匯入匯出、儲存 ==========

/** 匯出模板 */
function handleExport() {
  if (!designer || !template.value) {
    return
  }
  try {
    downloadPrintFile(designer.getContent(), {
      code: template.value.code,
      name: template.value.name
    })
  } catch (error: any) {
    message.error(error?.message || String(error))
  }
}

/** 匯入模板 */
async function handleImport(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !designer) {
    return
  }
  // 瀏覽器內解析與結構檢查，只替換畫布；點「儲存」才入庫
  try {
    const parsed = await parsePrintFile(file)
    droppedKeys.value = designer.replace(parsed.content)
    parsed.warnings.forEach((item) => message.warning(item))
    markDirty()
    selection.value = null
    refreshState()
    message.success('已匯入到畫布，點「儲存」才會入庫')
  } catch (error: any) {
    message.error(`匯入失敗：${error?.message || String(error)}`)
  }
}

/** 儲存模板 */
async function handleSave() {
  // 儲存中不再進入：按鈕 loading 與 Ctrl+S 共用
  if (saving.value || !ready.value || !designer || !template.value) {
    return
  }
  // 取開始儲存時的畫布快照
  let content
  try {
    content = designer.getContent()
  } catch (error: any) {
    message.error(`模板內容不合法：${error?.message || String(error)}`)
    return
  }
  editedWhileSaving = false
  saving.value = true
  try {
    const current = template.value
    // 資料集：空串解除關聯
    const savingSetCode = setCode.value || ''
    // 只儲存版式和資料集關聯；名稱、備註在列表的編輯彈窗裡改，與這裡共用版本號
    version.value = await designPrint({
      id: current.id!,
      content: JSON.stringify(content),
      setCode: savingSetCode,
      version: version.value
    })
    // 記下已儲存的關聯，之後試查走模板取數（選項編碼取自資料集列表）
    template.value = { ...current, setCode: savingSetCode || undefined }
    droppedKeys.value = []
    // 儲存期間沒有新修改，才清除未儲存標記
    if (!editedWhileSaving) {
      dirty.value = false
      message.success(t('common.saveSuccess'))
    } else {
      message.warning('已儲存開始儲存時的內容；儲存期間的修改尚未儲存')
    }
  } finally {
    saving.value = false
  }
}

/** 預覽已儲存版本 */
function openPreview() {
  if (!template.value) {
    return
  }
  if (dirty.value) {
    message.warning('預覽的是已儲存的版本，當前修改尚未儲存')
  }
  const target = router.resolve({
    path: '/report/aj/print/viewer',
    query: { id: template.value.id }
  })
  openWindow(target.href)
}

/** 快捷鍵 Ctrl / Cmd + S 儲存 */
function handleKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault()
    handleSave()
  }
}

/** 有未儲存修改時，關閉或重新整理頁面前提示 */
function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (!dirty.value) {
    return
  }
  event.preventDefault()
  event.returnValue = ''
}

/** 同一標籤頁換模板編號時元件複用：按新編號重新載入 */
watch(
  () => route.query.id,
  () => {
    resetTemplate()
    loadTemplate()
  }
)

/** 初始化 */
onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('beforeunload', handleBeforeUnload)
  loadTemplate()
})

/** 同一標籤頁換模板：有未儲存修改時先確認 */
onBeforeRouteUpdate(async (to, from) => {
  if (to.query.id === from.query.id || !dirty.value) {
    return true
  }
  try {
    await message.confirm('當前模板有未儲存的修改，切換後將丟失，確定切換嗎？')
    return true
  } catch {
    return false
  }
})

/** 解除安裝 */
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('beforeunload', handleBeforeUnload)
  designer?.destroy()
  designer = null
})
</script>

<template>
  <div class="aj-print-designer">
    <div class="aj-print-designer__toolbar">
      <div class="aj-print-designer__title">
        <Icon icon="ep:printer" class="mr-6px" />
        <span>{{ template ? `${template.name}（${template.code}）` : '列印模板設計器' }}</span>
        <ElTag v-if="template" size="small" class="ml-8px" type="info">版本 {{ version }}</ElTag>
        <ElTag v-if="dirty" size="small" class="ml-6px" type="warning">未儲存</ElTag>
      </div>
      <div class="flex items-center gap-6px">
        <ElButtonGroup>
          <ElButton :disabled="!ready || !history.canUndo" title="撤銷" @click="handleUndo">
            <Icon icon="ep:refresh-left" />
          </ElButton>
          <ElButton :disabled="!ready || !history.canRedo" title="重做" @click="handleRedo">
            <Icon icon="ep:refresh-right" />
          </ElButton>
        </ElButtonGroup>
        <ElSelect v-model="zoom" :disabled="!ready" class="!w-100px" @change="handleZoom">
          <ElOption v-for="item in ZOOMS" :key="item" :label="`${item * 100}%`" :value="item" />
        </ElSelect>
        <ElButton :disabled="!ready" @click="fileRef?.click()">
          <Icon icon="ep:upload" class="mr-5px" /> 匯入 JSON
        </ElButton>
        <input
          ref="fileRef"
          type="file"
          accept=".json,application/json"
          class="hidden"
          @change="handleImport"
        />
        <ElButton :disabled="!ready" @click="handleExport">
          <Icon icon="ep:download" class="mr-5px" /> 匯出 JSON
        </ElButton>
        <ElButton :disabled="!template" @click="openPreview">
          <Icon icon="ep:view" class="mr-5px" /> 預覽（已儲存版本）
        </ElButton>
        <ElButton type="primary" :disabled="!ready" :loading="saving" @click="handleSave">
          <Icon icon="ep:check" class="mr-5px" /> 儲存
        </ElButton>
      </div>
    </div>
    <ElAlert
      v-if="errorMessage"
      type="error"
      :title="errorMessage"
      :closable="false"
      show-icon
      class="!rounded-0"
    />
    <ElAlert
      v-if="droppedKeys.length"
      type="warning"
      :title="`以下屬性不在允許清單裡，未交給引擎，儲存後不再保留：${droppedKeys.slice(0, 6).join('，')}${droppedKeys.length > 6 ? ` 等 ${droppedKeys.length} 項` : ''}`"
      show-icon
      class="!rounded-0"
    />
    <div class="aj-print-designer__body">
      <div class="aj-print-designer__palette">
        <div class="palette-title">元素（拖入畫布或點選新增）</div>
        <div class="palette-grid">
          <div
            v-for="item in DESIGN_ELEMENT_TYPES"
            :key="item.type"
            class="palette-item"
            :class="{ 'is-disabled': !ready }"
            draggable="true"
            :data-type="item.type"
            @dragstart="(event) => handleDragStart(event, { type: item.type })"
            @click="handleAdd(item.type)"
          >
            <Icon :icon="item.icon" :size="18" />
            <span>{{ item.title }}</span>
          </div>
        </div>
        <div class="palette-title flex items-center">
          <ElButton
            link
            type="primary"
            data-testid="aj-print-dataset-manage"
            :disabled="!ready"
            @click="openDataSetDialog"
          >
            <Icon icon="ep:coin" class="mr-4px" /> 資料集管理
          </ElButton>
          <ElButton
            link
            type="primary"
            class="ml-8px"
            data-testid="aj-print-dataset-try"
            :disabled="!ready || !setCode || dataSetLoading"
            @click="openTryDialog"
          >
            試查
          </ElButton>
        </div>
        <div class="palette-empty" data-testid="aj-print-dataset-current">
          {{ setCode ? dataSetLabel(setCode) : '不關聯：資料由業務傳入（可選關聯一個）' }}
        </div>
        <div class="palette-title">
          欄位（單擊或拖入畫布，生成繫結的元素或明細表格）
          <ElButton link type="primary" class="ml-4px" @click="openSampleDialog">
            編輯樣例 JSON
          </ElButton>
        </div>
        <ElCollapse v-model="fieldGroupsOpen">
          <ElCollapseItem
            v-for="group in fieldGroups"
            :key="group.key"
            :name="group.key"
            :title="group.label"
          >
            <div v-if="!group.fields.length" class="palette-empty">{{ group.empty }}</div>
            <div
              v-for="field in group.fields"
              :key="field.value"
              class="palette-field"
              draggable="true"
              @dragstart="(event) => handleDragStart(event, fieldPayload(field))"
              @click="handleFieldAdd(field)"
            >
              <span class="truncate">{{ field.label }}</span>
              <span class="palette-field__code truncate">{{ field.value }}</span>
            </div>
          </ElCollapseItem>
        </ElCollapse>
      </div>
      <div ref="canvasRef" v-loading="loading" class="aj-print-designer__canvas"></div>
      <div class="aj-print-designer__property">
        <PropertyPanel
          v-if="ready"
          :selection="selection"
          :panel-options="panelOptions"
          :field-options="fieldOptions"
          :column-field-options="columnFieldOptions"
          @option="handleOption"
          @geometry="handleGeometry"
          @columns="handleColumns"
          @panel="handlePanel"
          @delete="handleDelete"
        />
      </div>
    </div>
    <Dialog v-model="sampleDialogVisible" title="樣例 JSON" width="640px">
      <div class="aj-print-designer__sample-tip">
        物件為單份，物件陣列為批次；巢狀物件按「a.b」繫結，陣列欄位作為表格（明細）。樣例只用於列出欄位，不儲存、不發後端。
      </div>
      <ElInput v-model="sampleDraft" type="textarea" :rows="16" />
      <template #footer>
        <ElButton @click="sampleDialogVisible = false">取 消</ElButton>
        <ElButton type="primary" @click="applySample">應 用</ElButton>
      </template>
    </Dialog>
    <!-- 資料集管理（同 Word、PDF 的彈窗）：本版單選一個，點「確定」才應用到設計器，點「儲存」才寫庫 -->
    <ElDialog v-model="dataSetVisible" title="資料集管理" width="640px">
      <div class="mb-8px flex items-center gap-6px text-13px">
        <span>關聯：</span>
        <ElTag
          v-if="dataSetDraft"
          :type="dataSetOptions.some((item) => item.code === dataSetDraft) ? 'primary' : 'info'"
          data-testid="aj-print-dataset-draft"
        >
          {{ dataSetLabel(dataSetDraft) }}
        </ElTag>
        <span v-else class="text-12px text-[var(--el-text-color-secondary)]">
          不關聯：資料由業務傳入
        </span>
        <ElButton
          v-if="dataSetDraft"
          link
          type="danger"
          data-testid="aj-print-dataset-unbind"
          @click="dataSetDraft = ''"
        >
          解除關聯
        </ElButton>
      </div>
      <ElTable
        :data="dataSetOptions"
        class="w-full"
        max-height="50vh"
        data-testid="aj-print-dataset-table"
        @row-click="(row: AjDataSetRespVO) => (dataSetDraft = row.code)"
      >
        <ElTableColumn width="55">
          <template #default="{ row }">
            <ElRadio
              v-model="dataSetDraft"
              :value="row.code"
              :aria-label="row.code"
              :data-testid="`aj-print-dataset-radio-${row.code}`"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="資料集名稱" width="140" prop="name" />
        <ElTableColumn prop="description" label="資料集描述" width="180" />
        <ElTableColumn prop="code" label="資料集編碼" show-overflow-tooltip />
      </ElTable>
      <template #footer>
        <ElButton data-testid="aj-print-dataset-cancel" @click="dataSetVisible = false">
          取 消
        </ElButton>
        <ElButton type="primary" data-testid="aj-print-dataset-confirm" @click="applyDataSet">
          確定
        </ElButton>
      </template>
    </ElDialog>
    <Dialog v-model="tryVisible" :title="`試查資料集：${dataSetTitle}`" width="760px">
      <div class="aj-print-designer__sample-tip">
        {{
          isSavedDataSet
            ? '按已儲存的關聯取數，同預覽、列印。'
            : '當前選擇尚未儲存：用資料集的測試預覽取數，需要資料集查詢及新增或修改許可權，引數值作為示例值。'
        }}
        結果只用於列出欄位，不儲存。
      </div>
      <ElForm v-if="tryParams.length" label-width="110px" @submit.prevent>
        <ElFormItem
          v-for="param in tryParams"
          :key="param.name"
          :label="param.name"
          :required="param.required"
        >
          <ElInput v-model="param.value" :placeholder="param.description || ''" />
        </ElFormItem>
      </ElForm>
      <div class="mb-8px flex items-center gap-8px">
        <ElButton type="primary" :loading="tryLoading" @click="handleTry">查詢</ElButton>
        <span v-if="tryRows" class="text-12px text-[var(--el-text-color-secondary)]">
          共 {{ tryRows.length }} 行{{ tryRows.length > 20 ? '，下表只列前 20 行' : '' }}
        </span>
      </div>
      <ElTable
        v-if="tryRows && tryRows.length"
        :data="tryRows.slice(0, 20)"
        max-height="320px"
        border
      >
        <ElTableColumn
          v-for="column in tryColumns"
          :key="column"
          :prop="column"
          :label="column"
          min-width="120"
          show-overflow-tooltip
        />
      </ElTable>
      <ElEmpty v-else-if="tryRows" description="查詢結果為空" :image-size="60" />
    </Dialog>
  </div>
</template>

<style lang="scss" scoped>
// 整頁三欄：左側元素與欄位、中間畫布、右側屬性面板，各自滾動
.aj-print-designer {
  display: flex;
  height: 100vh;
  flex-direction: column;
  background: var(--el-bg-color-page);

  &__toolbar {
    display: flex;
    height: 52px;
    padding: 0 12px;
    background: var(--el-bg-color);
    border-bottom: 1px solid var(--el-border-color-light);
    align-items: center;
    justify-content: space-between;
  }

  &__title {
    display: flex;
    min-width: 0;
    font-size: 15px;
    font-weight: 600;
    align-items: center;
  }

  &__body {
    display: flex;
    min-height: 0;
    flex: 1;
  }

  &__palette {
    width: 230px;
    padding: 8px 12px;
    overflow: auto;
    background: var(--el-bg-color);
    border-right: 1px solid var(--el-border-color-light);
  }

  &__canvas {
    min-width: 0;
    flex: 1;
  }

  &__property {
    width: 320px;
    overflow: auto;
    background: var(--el-bg-color);
    border-left: 1px solid var(--el-border-color-light);
  }

  &__sample-tip {
    margin-bottom: 8px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

.palette-title {
  margin: 10px 0 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--el-text-color-secondary);
}

.palette-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

// 拖拽元素與欄位行：帶懸停、禁用狀態
.palette-item {
  display: flex;
  padding: 6px 8px;
  font-size: 13px;
  cursor: grab;
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
  align-items: center;
  gap: 6px;

  &:hover {
    color: var(--el-color-primary);
    border-color: var(--el-color-primary);
  }

  &.is-disabled {
    pointer-events: none;
    opacity: 0.5;
  }
}

.palette-field {
  display: flex;
  padding: 3px 4px;
  font-size: 12px;
  cursor: grab;
  border-radius: 3px;
  justify-content: space-between;
  gap: 6px;

  &:hover {
    background: var(--el-fill-color-light);
  }

  &__code {
    max-width: 50%;
    color: var(--el-text-color-secondary);
  }
}

.palette-empty {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}
</style>
