<!--
 * Excel 設計器（經典、工作臺）共用的匯入 xlsx：選處理方式和檔案，解析成功即交給設計器替換整個工作簿，點儲存才寫庫。
 * 資源包開放瀏覽器處理時（見 getUniverIoCapabilities）先選處理方式，否則直接選檔案、服務端處理（同原來）。
 * 1. 從解析開始到設計器掛載完成，loading 為 true：設計器據此禁用儲存、匯入和切換設計器；設計器正在儲存（disabled）時不匯入；
 * 2. 解析失敗、工作簿在 AJ 裡不能正常儲存時提示原因，不替換；取消選檔案時表格不變；解析期間離開頁面或換了路由，結果丟棄，掛載返回時已離開的也不再提示；
 * 3. 瀏覽器處理沒有匯入的內容（原生圖表等）在替換後用通知列出，不阻塞。解析見 xlsxIo.ts
 !-->
<script setup lang="ts">
import type { XlsxIoMode } from '../../components/xlsx-io'

import { getUniverIoCapabilities, loadUniverSheetsIo } from '@/views/report/ajreport/document/utils'

import {
  importXlsxInBrowser,
  importXlsxOnServer,
  XLSX_IO_MODE,
  xlsxIoModeLabel
} from '../../components/xlsx-io'

defineOptions({ name: 'AjExcelXlsxImportForm' })

const props = defineProps<{
  entry: 'sheets' | 'sheets-workbench' // 設計器所用的資源包入口：經典設計器 sheets，工作臺 sheets-workbench（瀏覽器處理用它自帶的編解碼）
  disabled?: boolean // 設計器忙（正在儲存、表格未就緒）：不能匯入
  apply: (snapshot: Record<string, any>) => Promise<boolean> // 替換工作簿：設計器按快照重建表格，返回是否替換成功；完成前 loading 保持 true
}>()

const loading = defineModel<boolean>('loading', { default: false }) // 匯入進行中（解析、掛載），設計器據此禁用儲存和切換

const message = useMessage()
const route = useRoute()

const fileInputRef = ref<HTMLInputElement>()
const modeVisible = ref(false)
const mode = ref<XlsxIoMode>(XLSX_IO_MODE.SERVER)
const browserCapable = ref(false) // 資源包開放瀏覽器 XLSX 匯入
let unmounted = false // 頁面已離開：解析返回後丟棄

/** 設計器正在儲存等不能匯入時提示；返回是否可以繼續 */
function ensureIdle() {
  if (!props.disabled) {
    return true
  }
  message.warning('正在儲存或表格還沒就緒，請稍後再匯入')
  return false
}

/** 開啟匯入：可選瀏覽器處理時先選處理方式（預設服務端），否則直接選檔案 */
function open() {
  if (loading.value || !ensureIdle()) {
    return
  }
  mode.value = XLSX_IO_MODE.SERVER
  if (browserCapable.value) {
    modeVisible.value = true
  } else {
    chooseFile()
  }
}

/** 關閉選擇框並開啟檔案選擇 */
function chooseFile() {
  modeVisible.value = false
  fileInputRef.value?.click()
}

/** 按選定的方式解析（不落庫），成功即替換工作簿；離開頁面、換了路由後返回的結果丟棄 */
async function handleFile(evt: Event) {
  const input = evt.target as HTMLInputElement
  const file = input.files?.[0]
  // 清空 input，同一個檔案可以再次選擇
  input.value = ''
  if (!file || loading.value || !ensureIdle()) {
    return
  }
  if (!/\.xlsx$/i.test(file.name)) {
    message.error('現在只支援上傳xlsx檔案')
    return
  }
  const current = mode.value
  const path = route.fullPath
  const stale = () => unmounted || route.fullPath !== path
  loading.value = true
  try {
    const { snapshot, warnings } =
      current === XLSX_IO_MODE.BROWSER
        ? await importXlsxInBrowser(file, await loadUniverSheetsIo(props.entry, 'decodeXlsx'))
        : await importXlsxOnServer(file)
    if (stale() || !(await props.apply(snapshot)) || stale()) {
      return
    }
    message.success('已匯入，點儲存才寫庫')
    if (warnings.length) {
      message.notifyWarning(`以下內容沒有匯入：${warnings.join('；')}`)
    }
  } catch (error: any) {
    if (stale()) {
      return
    }
    // 介面錯誤宿主已提示；瀏覽器解析、返回內容解析、合同檢查等本地錯誤在此提示，不自動改用另一種方式
    if (error instanceof Error && !(error as any).isAxiosError) {
      message.error(`匯入失敗（${xlsxIoModeLabel(current)}）：${error.message}`)
    }
  } finally {
    if (!unmounted) {
      loading.value = false
    }
  }
}

/** 初始化 */
onMounted(async () => {
  browserCapable.value = !!(await getUniverIoCapabilities(props.entry)).xlsxImport
})

/** 解除安裝 */
onBeforeUnmount(() => {
  unmounted = true
})

/** 供父元件開啟表單彈窗 */
defineExpose({ open })
</script>

<template>
  <ElDialog v-model="modeVisible" title="匯入xlsx" width="460px">
    <ElRadioGroup v-model="mode" class="flex flex-col !items-start">
      <ElRadio :value="XLSX_IO_MODE.SERVER">服務端處理（預設）：上傳到後端，用 POI 解析</ElRadio>
      <ElRadio :value="XLSX_IO_MODE.BROWSER">
        瀏覽器處理：用 yudao-univer 在本地解析，不上傳檔案
      </ElRadio>
    </ElRadioGroup>
    <div class="mt-10px text-12px text-[#909399]">匯入會替換整個工作簿，儲存才寫庫</div>
    <template #footer>
      <ElButton @click="modeVisible = false">取 消</ElButton>
      <ElButton type="primary" @click="chooseFile">選擇檔案</ElButton>
    </template>
  </ElDialog>
  <input ref="fileInputRef" class="hidden" type="file" accept=".xlsx" @change="handleFile" />
</template>
