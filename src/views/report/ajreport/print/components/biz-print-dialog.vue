<!-- 業務頁「模板列印」彈窗：按業務繫結的模板編碼讀取模板 → 預覽 → 瀏覽器列印 / 下載 PDF -->
<script lang="ts" setup>
import type { PrintContent } from '../runtime/template-safety'

import { isCancel } from 'axios'

import { getPrintByCode } from '@/api/report/ajreport/print'

import PrintPreview from './print-preview.vue'
import { validatePrintContent } from '../runtime/template-safety'

/**
 * 業務頁「模板列印」彈窗：業務頁傳入已對映好的列印資料（只含允許列印的欄位）與繫結的模板編碼，本元件不取業務資料；
 * 開啟即按編碼讀取模板並預覽，讀取失敗按原錯誤展示，不換用其它模板
 */
defineOptions({ name: 'BizPrintDialog' })

defineProps<{
  title: string // 業務名稱，用於彈窗標題
}>()

const message = useMessage()

const dialogVisible = ref(false)
const rows = ref<Record<string, any>[]>([]) // 列印行：業務頁已對映好的資料
const templateCode = ref('') // 業務繫結的模板編碼
const loadedCode = ref('') // 已讀取到的模板編碼，用作 PDF 檔名
const layoutLoading = ref(false)
const pdfLoading = ref(false)
const content = ref<PrintContent>() // 校驗後的模板內容
const loadError = ref('') // 模板讀取或校驗失敗的原因
const rendered = ref(false) // 是否已渲染完成：完成後才可列印、下載
const pageCount = ref<number>()
const renderKey = ref(0) // 每次預覽重建預覽元件
const previewRef = ref<InstanceType<typeof PrintPreview>>()
let previewController: AbortController | undefined // 當前模板請求：再次預覽、重開、關閉時中止

const busy = computed(() => layoutLoading.value || pdfLoading.value) // 讀取模板或生成 PDF 進行中：期間不再預覽、列印

/** 清除當前預覽：內容、頁數、列印與下載狀態 */
function clearPreview() {
  previewController?.abort()
  previewController = undefined
  layoutLoading.value = false
  content.value = undefined
  loadError.value = ''
  rendered.value = false
  pageCount.value = undefined
  loadedCode.value = ''
}

const previewData = computed(() => (rows.value.length === 1 ? rows.value[0] : rows.value)) // 單條傳物件，多條傳陣列（每條一份，頁碼續排）
const emptyText = computed(() => (layoutLoading.value ? '正在讀取列印模板…' : '列印模板未能預覽'))

/**
 * 開啟彈窗，並自動預覽
 *
 * @param data 列印行
 * @param code 模板編碼（列印模板列表裡的模板編碼）
 */
function open(data: Record<string, any> | Record<string, any>[], code: string) {
  const list = Array.isArray(data) ? data : [data]
  if (list.length === 0) {
    message.warning('沒有可列印的資料')
    return
  }
  if (!code) {
    message.warning('未繫結列印模板')
    return
  }
  clearPreview()
  rows.value = list
  templateCode.value = code
  dialogVisible.value = true
  handlePreview()
}

/** 預覽模板 */
async function handlePreview() {
  const code = templateCode.value
  if (!code || busy.value) {
    return
  }
  clearPreview()
  const controller = new AbortController()
  previewController = controller
  // 已再次預覽、重開或關閉（請求被中止），丟棄結果
  const stale = () => controller.signal.aborted || !dialogVisible.value
  layoutLoading.value = true
  try {
    const result = await getPrintByCode(code, controller.signal)
    if (stale()) {
      return
    }
    if (!result) {
      loadError.value = '列印模板不存在'
      return
    }
    try {
      content.value = validatePrintContent(JSON.parse(result.content || '{}'))
    } catch (error: any) {
      loadError.value = `模板內容無法預覽：${error?.message || String(error)}`
      return
    }
    loadedCode.value = result.code
    renderKey.value++
    await nextTick()
    if (stale()) {
      return
    }
    await previewRef.value?.render()
  } catch (error) {
    // 主動中止的請求靜默結束，其餘錯誤原樣丟擲
    if (!isCancel(error)) {
      throw error
    }
  } finally {
    // 只結束自己的載入狀態，不影響之後發起的請求
    if (previewController === controller) {
      layoutLoading.value = false
    }
  }
}

/** 渲染完成：記錄頁數，放開列印與下載 */
function handleRendered(state: { pageCount: number }) {
  pageCount.value = state.pageCount
  rendered.value = true
}

/** 渲染失敗：錯誤由預覽元件展示，這裡只禁用列印與下載 */
function handleError() {
  rendered.value = false
}

/** 瀏覽器列印：未完成預覽或上一次列印未結束時提示 */
function handlePrint() {
  if (busy.value) {
    return
  }
  if (!previewRef.value?.print()) {
    message.warning('請先完成預覽，或等待上一次列印結束')
  }
}

/** 下載 PDF：檔名為模板編碼加時間戳；有圖片未寫進 PDF 時只提示數量 */
async function handleDownloadPdf() {
  if (!previewRef.value || busy.value || !rendered.value) {
    return
  }
  pdfLoading.value = true
  try {
    const result = await previewRef.value.downloadPdf(`${loadedCode.value}_${Date.now()}`)
    const failedCount = result?.failedImages?.length || 0
    if (failedCount > 0) {
      message.warning(`PDF 已生成，但有 ${failedCount} 張受信圖片未能讀取，未寫進 PDF`)
    } else {
      message.success('PDF 已生成')
    }
  } catch (error: any) {
    message.error(`下載 PDF 失敗：${error?.message || String(error)}`)
  } finally {
    pdfLoading.value = false
  }
}

/** 關閉後清理：預覽元件隨 v-if 解除安裝時回收宿主 iframe */
function reset() {
  rows.value = []
  templateCode.value = ''
  clearPreview()
}

/** 供父元件開啟彈窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="`模板列印 - ${title}`" width="960px" @closed="reset">
    <div class="biz-print__bar">
      <span class="biz-print__code">
        列印模板：<ElTag type="info">{{ templateCode }}</ElTag>
      </span>
      <ElButton
        :disabled="!templateCode || pdfLoading"
        :loading="layoutLoading"
        @click="handlePreview"
      >
        <Icon icon="ep:refresh" class="mr-5px" /> 重新預覽
      </ElButton>
      <ElButton :disabled="!rendered || busy" @click="handlePrint">
        <Icon icon="ep:printer" class="mr-5px" /> 瀏覽器列印
      </ElButton>
      <ElButton
        :disabled="!rendered || layoutLoading"
        :loading="pdfLoading"
        @click="handleDownloadPdf"
      >
        <Icon icon="ep:download" class="mr-5px" /> 下載 PDF
      </ElButton>
      <span class="biz-print__summary">
        共
        {{ rows.length }}
        條<template v-if="pageCount !== undefined">，{{ pageCount }} 頁</template>
      </span>
    </div>
    <ElAlert
      v-if="loadError"
      type="error"
      :title="loadError"
      :closable="false"
      show-icon
      class="mb-8px"
    />
    <div class="biz-print__canvas">
      <PrintPreview
        v-if="dialogVisible && content"
        ref="previewRef"
        :key="renderKey"
        :content="content"
        :data="previewData"
        @rendered="handleRendered"
        @error="handleError"
      />
      <ElEmpty v-else :description="emptyText" />
    </div>
    <div class="biz-print__tip">
      按業務配置繫結的模板編碼自動預覽，更換模板請修改業務配置；預覽、列印、下載 PDF
      用同一份資料。瀏覽器無法得知是否真的列印；PDF 為柵格圖片。
    </div>
  </Dialog>
</template>

<style lang="scss" scoped>
.biz-print {
  &__bar {
    display: flex;
    margin-bottom: 8px;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  &__code {
    font-size: 13px;
    color: var(--el-text-color-regular);
  }

  // 條數、頁數靠右
  &__summary {
    margin-left: auto;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  // 固定高度的預覽殼：預覽元件撐滿後在 iframe 內滾動
  &__canvas {
    height: 520px;
  }

  &__tip {
    margin-top: 8px;
    font-size: 12px;
    line-height: 1.6;
    color: var(--el-text-color-secondary);
  }
}
</style>
