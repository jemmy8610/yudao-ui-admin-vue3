<script lang="ts" setup>
import type { HiprintCspMode } from '../runtime/hiprint-runtime'
import type { HiprintRuntimeSource } from '../runtime/manifest'

import { HiprintHost, HiprintRuntimeError } from '../runtime/hiprint-runtime'
import { getConfiguredHiprintRuntime } from '../runtime/manifest'
import { preparePrint } from '../runtime/template-safety'

/**
 * 列印模板的預覽、瀏覽器列印與下載 PDF（模板管理樣例預覽與業務頁共用）。
 * 執行時在元件內的宿主 iframe 裡按需載入，渲染、列印都在 iframe 內完成；同一批先預覽、後列印、下載 PDF，用同一份資料，不重新取數。
 * 執行時只取部署配置（VITE_AJREPORT_HIPRINT_BASE_URL），未配置時直接報錯、不載入（fail-closed）。
 * 下載 PDF 只在呼叫 downloadPdf 時另建一個 PDF 專用宿主 iframe 載入 jspdf、canvg，用完即移除。
 * 不提供“已列印”狀態：瀏覽器無法得知使用者點了列印還是取消。
 */
defineOptions({ name: 'PrintPreview' })

const props = withDefaults(
  defineProps<{
    content: Record<string, any> // 模板內容（content 列的 JSON 物件）
    data: Record<string, any> | Record<string, any>[] // 單條傳物件；批次傳陣列，每條一份，頁碼續排
    cspMode?: HiprintCspMode // 宿主 iframe 的 CSP 模式
    /**
     * 呼叫方明確信任的圖片來源（http(s) origin，如獨立部署的檔案服務），加進宿主 iframe 的 img-src；
     * 預設空，只允許本站與 data:、blob:。不放寬 connect-src
     */
    imageOrigins?: string[]
  }>(),
  {
    cspMode: 'strict',
    imageOrigins: () => []
  }
)

interface PrintPreviewState {
  pageCount: number
  droppedKeys: string[]
  records: HiprintHost['records']
  violations: string[]
}

const emit = defineEmits<{
  rendered: [state: PrintPreviewState]
  error: [error: Error]
}>()

const hostRef = ref<HTMLElement>()
const loading = ref(false)
const errorMessage = ref('')
let host: HiprintHost | null = null
let printTarget: { template: any; data: any } | null = null
let printing = false

/** 解析執行時來源：只取部署配置，未配置時拋錯 */
function resolveRuntime(): HiprintRuntimeSource {
  return getConfiguredHiprintRuntime()
}

let hostImageOrigins = ''

/** 取宿主 iframe：CSP 模式、執行時來源或受信圖片來源變化時重建，否則複用 */
function ensureHost() {
  const runtime = resolveRuntime()
  const imageOrigins = props.imageOrigins.join(' ')
  if (
    host &&
    (host.cspMode !== props.cspMode ||
      host.runtime.origin !== runtime.origin ||
      hostImageOrigins !== imageOrigins)
  ) {
    host.destroy()
    host = null
  }
  if (!host) {
    host = new HiprintHost(hostRef.value!, {
      runtime,
      cspMode: props.cspMode,
      imageOrigins: props.imageOrigins
    })
    hostImageOrigins = imageOrigins
  }
  return host
}

/** 載入執行時（失敗可重試）並渲染預覽 */
async function render() {
  loading.value = true
  errorMessage.value = ''
  printTarget = null
  try {
    // 載入執行時（宿主可複用）
    const current = ensureHost()
    const hiprint = await current.load(current.runtime.resources)
    // 生成模板 HTML 寫入預覽，並記下列印用的同一份模板與資料
    const prepared = preparePrint(props.content)
    const template = new hiprint.PrintTemplate({ template: current.adopt(prepared.template) })
    const data = current.adoptData(prepared.prepareData(props.data))
    const preview = current.previewElement
    const $ = current.window.jQuery
    $(preview).empty().append(template.getHtml(data))
    printTarget = { template, data }
    emit('rendered', {
      pageCount: preview.querySelectorAll('.hiprint-printPaper').length,
      droppedKeys: prepared.droppedKeys,
      records: [...current.records],
      violations: [...current.violations]
    })
  } catch (error: any) {
    errorMessage.value = error?.message || String(error)
    emit('error', error)
  } finally {
    loading.value = false
  }
}

/** 瀏覽器列印：用預覽時的同一份資料；序列，防連點 */
function print() {
  if (!printTarget || printing) {
    return false
  }
  printing = true
  const reset = () => (printing = false)
  try {
    printTarget.template.print(printTarget.data, {}, { callback: reset })
  } catch (error) {
    reset()
    throw error
  }
  // 上游回撥在調起列印後立即執行；兜底復位，避免列印 iframe 異常時一直鎖住
  window.setTimeout(reset, 3000)
  return true
}

let pdfHost: HiprintHost | null = null

/** 下載 PDF：用預覽時的同一份模板與資料，生成柵格 PDF（文字不可選） */
async function downloadPdf(fileName: string) {
  // 校驗：必須先完成預覽；同一時間只允許一個下載任務
  if (!printTarget) {
    throw new HiprintRuntimeError('請先完成預覽，再下載 PDF')
  }
  if (pdfHost) {
    throw new HiprintRuntimeError('正在生成 PDF，請稍候')
  }
  // 準備 PDF 專用宿主 iframe：點選時才建，完成或失敗後移除
  const runtime = resolveRuntime()
  const prepared = preparePrint(props.content)
  const container = document.createElement('div')
  container.dataset.ajHiprintPdf = 'true'
  // 離屏但保留尺寸：toPdf 要在 iframe 裡實際排版後再截圖
  container.style.cssText =
    'position:fixed;left:-20000px;top:0;width:1200px;height:900px;overflow:hidden;pointer-events:none'
  document.body.appendChild(container)
  pdfHost = new HiprintHost(container, {
    runtime,
    cspMode: props.cspMode,
    imageOrigins: props.imageOrigins
  })
  try {
    // 載入 jspdf、canvg 與外掛
    const hiprint = await pdfHost.load(runtime.pdfResources)
    // 內聯圖片：先在 PDF 宿主裡轉成 data URL（上游柵格化用 XHR 取圖，宿主 CSP 不放行連線）；讀不到的列在 failedImages
    const preparedData = prepared.prepareData(props.data)
    const { images, failed: failedImages } = await pdfHost.inlineImages(
      prepared.imageSources(preparedData)
    )
    const inlined = prepared.replaceImages(preparedData, images)
    const template = new hiprint.PrintTemplate({ template: pdfHost.adopt(inlined.template) })
    const data = pdfHost.adoptData(inlined.data)
    // 生成 PDF：超時 2 分鐘
    const blob: Blob = await new Promise((resolve, reject) => {
      const timer = window.setTimeout(
        () => reject(new HiprintRuntimeError('生成 PDF 超時')),
        120000
      )
      try {
        template
          .toPdf(data, fileName, { isDownload: false, type: 'blob', bgcolor: '#fff' })
          .then((result: Blob) => {
            window.clearTimeout(timer)
            resolve(result)
          })
      } catch (error) {
        window.clearTimeout(timer)
        reject(error)
      }
    })
    // 在主文件觸發下載
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName.toLowerCase().endsWith('.pdf') ? fileName : `${fileName}.pdf`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
    return {
      size: blob.size,
      records: [...pdfHost.records],
      violations: [...pdfHost.violations],
      failedImages
    }
  } finally {
    // 清理 PDF 宿主
    pdfHost?.destroy()
    pdfHost = null
    container.remove()
  }
}

/** 關閉宿主 iframe，回收執行時 */
function destroy() {
  host?.destroy()
  host = null
  printTarget = null
}

/** 宿主 iframe（驗收指令碼檢查用） */
function getHost() {
  return host
}

/** 解除安裝 */
onBeforeUnmount(destroy)

defineExpose({ render, print, downloadPdf, destroy, getHost })
</script>

<template>
  <div class="aj-print-preview">
    <ElAlert
      v-if="errorMessage"
      class="aj-print-preview__error"
      type="error"
      :title="errorMessage"
      :closable="false"
      show-icon
    >
      <ElButton size="small" type="primary" plain @click="render">重試</ElButton>
    </ElAlert>
    <div ref="hostRef" v-loading="loading" class="aj-print-preview__host"></div>
  </div>
</template>

<style lang="scss" scoped>
.aj-print-preview {
  display: flex;
  height: 100%;
  min-height: 360px;
  flex-direction: column;

  &__error {
    margin-bottom: 8px;
  }

  &__host {
    flex: 1;
    min-height: 0;
    border: 1px solid var(--el-border-color-lighter);
  }
}
</style>
