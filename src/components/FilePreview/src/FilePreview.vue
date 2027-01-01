<template>
  <div
    class="relative box-border w-full min-w-0 max-w-full overflow-hidden border border-solid border-[var(--el-border-color-lighter)] rounded-[var(--el-border-radius-base)] bg-[var(--el-fill-color-lighter)]"
    :style="{ height }"
  >
    <!-- viewer 掛載點：mountViewer 會在其上建立 Shadow DOM 並接管內容，不能放 Vue 子節點 -->
    <div ref="viewerRef" class="h-full w-full"></div>
    <!-- 引擎載入、出錯、無地址時覆蓋在掛載點上方；文件下載與解析進度由 viewer 自身展示 -->
    <div
      v-if="status !== 'loading' && status !== 'ready'"
      v-loading="status === 'engine'"
      class="absolute inset-0 flex items-center justify-center overflow-auto bg-[var(--el-fill-color-lighter)] p-16px"
      element-loading-background="transparent"
      :element-loading-text="messages.engineLoading"
    >
      <el-empty v-if="status === 'empty'" :description="messages.empty" :image-size="96" />
      <el-result
        v-else-if="status === 'unsupported'"
        icon="info"
        :sub-title="
          downloadable ? messages.unsupportedDownloadable : messages.unsupportedNoPermission
        "
        :title="messages.unsupportedTitle"
      />
      <el-result
        v-else-if="errorTitle"
        icon="warning"
        :sub-title="errorMessage"
        :title="errorTitle"
      >
        <template #extra>
          <el-button type="primary" @click="loadPreview">{{ messages.retry }}</el-button>
        </template>
      </el-result>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { useAppStore } from '@/store/modules/app'
import { useLocaleStore } from '@/store/modules/locale'
import {
  FileViewerLoadError,
  loadFileViewerEngine,
  type FileViewerBeforeOperation,
  type FileViewerController,
  type FileViewerEngine,
  type FileViewerLoadErrorReason,
  type FileViewerOptions
} from './fileViewer'
import {
  describeErrorSafely,
  getFilePreviewMessages,
  resolveFileExtension,
  resolveFileName,
  type FilePreviewDownloadHandler
} from './utils'

defineOptions({ name: 'FilePreview' })

const props = withDefaults(
  defineProps<{
    url: string
    fileName?: string
    fileType?: string
    downloadable?: boolean
    /** 自定義下載：downloadable 為 true 時接管 viewer 的下載按鈕，如 OA 下載前重新驗證許可權 */
    downloadHandler?: FilePreviewDownloadHandler
    height?: string
  }>(),
  {
    fileName: '',
    fileType: '',
    downloadable: false,
    downloadHandler: undefined,
    height: 'min(620px, 70vh)'
  }
)

/**
 * 預覽狀態
 * empty：沒有檔案地址；engine：載入預覽引擎；loading：viewer 載入文件；ready：文件已載入；
 * engine-error：引擎載入或初始化失敗；load-error：檔案下載或解析失敗；unsupported：受限場景下不提供線上預覽
 */
type PreviewStatus =
  'empty' | 'engine' | 'loading' | 'ready' | 'engine-error' | 'load-error' | 'unsupported'

/** 引擎失敗原因：入口指令碼載入失敗，或 mountViewer 初始化失敗 */
type EngineErrorReason = FileViewerLoadErrorReason | 'init'

/** 受 downloadable 控制的操作：下載、列印、匯出 HTML 都會產生檔案副本 */
const RESTRICTED_OPERATIONS = new Set(['download', 'print', 'export-html'])

/**
 * 郵件（eml、msg、mbox）預覽內的附件下載不受下載許可權控制，
 * 受限預覽（不可下載，或下載需由呼叫方重新驗證）時不渲染，與原元件一樣展示不支援線上預覽；
 * 可直接下載的場景（如檔案管理）仍可預覽郵件
 */
const RESTRICTED_UNSUPPORTED_EXTENSIONS = new Set(['eml', 'msg', 'mbox'])

const appStore = useAppStore()
const localeStore = useLocaleStore()

const viewerRef = ref<HTMLDivElement>() // viewer 掛載點
const status = ref<PreviewStatus>(props.url ? 'engine' : 'empty') // 預覽狀態
const engineErrorReason = ref<EngineErrorReason>('network') // 引擎失敗原因

const messages = computed(() => getFilePreviewMessages(localeStore.getCurrentLocale.lang))
const extension = computed(() => resolveFileExtension(props.fileName, props.fileType, props.url))
const fileName = computed(() => resolveFileName(extension.value, props.fileName, props.url))
/** 目前檔案是否因受限預覽而不渲染 */
const restrictedUnsupported = computed(
  () =>
    RESTRICTED_UNSUPPORTED_EXTENSIONS.has(extension.value) &&
    (!props.downloadable || !!props.downloadHandler)
)

const errorTitle = computed(() => {
  if (status.value === 'engine-error') return messages.value.engineErrorTitle
  if (status.value === 'load-error') return messages.value.loadErrorTitle
  return ''
})
const errorMessage = computed(() => {
  if (status.value === 'load-error') return messages.value.loadErrorMessage
  if (engineErrorReason.value === 'timeout') return messages.value.engineErrorTimeout
  if (engineErrorReason.value === 'invalid') return messages.value.engineErrorInvalid
  if (engineErrorReason.value === 'init') return messages.value.engineErrorInit
  return messages.value.engineErrorNetwork
})

/** 失敗細節只寫入開發控制檯，並去掉其中的地址，頁面上只展示友好提示 */
const logError = (title: string, error: unknown) => {
  console.error(`[FilePreview] ${title}`, describeErrorSafely(error))
}

/**
 * 操作前置驗證：與 toolbar.permissions 一起兜底，始終讀取最新的 downloadable 與 downloadHandler
 *
 * 有 downloadHandler 時由呼叫方完成下載（如重新查詢許可權後取得新地址），返回 false 阻止 viewer 下載記憶體中的副本
 */
const guardOperation: FileViewerBeforeOperation = async ({ operation }) => {
  if (!RESTRICTED_OPERATIONS.has(operation)) return true
  if (!props.downloadable) return false
  const downloadHandler = props.downloadHandler
  if (operation !== 'download' || !downloadHandler) return true
  try {
    await downloadHandler()
  } catch (error) {
    // 介面異常由呼叫方的請求攔截器提示，這裡只記錄並取消 viewer 下載
    logError('自定義下載失敗', error)
  }
  return false
}

/** viewer 配置：主題、語言跟隨專案設定；下載、列印、匯出由 downloadable 顯式控制 */
const viewerOptions = computed<FileViewerOptions>(() => {
  const allowed = props.downloadable
  return {
    theme: appStore.getIsDark ? 'dark' : 'light',
    locale: localeStore.getCurrentLocale.lang === 'en' ? 'en-US' : 'zh-CN',
    toolbar: {
      download: allowed,
      print: allowed,
      exportHtml: allowed,
      // 主題由專案設定決定，不在 viewer 內單獨切換
      theme: false,
      // permissions 是硬性開關，同時攔截內建按鈕和 controller API
      permissions: { download: allowed, print: allowed, 'export-html': allowed }
    },
    // 有自定義下載時，所有下載都要經過呼叫方驗證，以下兩個不經過或無法區分 download 鉤子的入口一併關閉：
    // 壓縮包條目下載只看 entryActions，不走 beforeOperation；CAD 圖片匯出以 download 操作走鉤子，與原檔案下載無法區分
    archive: { entryActions: { download: allowed && !props.downloadHandler } },
    cad: { showImageExport: allowed && !props.downloadHandler },
    // 只在頂層註冊：viewer 會依次執行頂層與 toolbar 上的鉤子，重複註冊會導致自定義下載執行兩次
    beforeOperation: guardOperation
  }
})

let controller: FileViewerController | null = null // 目前元件獨佔的 viewer 控制器
let requestId = 0 // 每次載入遞增，用於丟棄過期的非同步結果
let unmounted = false // 元件是否已解除安裝

/** 銷燬 viewer：取消進行中的請求，解除安裝目前文件並釋放 worker */
const destroyViewer = () => {
  const current = controller
  controller = null
  try {
    current?.destroy()
  } catch (error) {
    logError('銷燬預覽失敗', error)
  }
}

/** 載入預覽：首次呼叫時注入引擎指令碼，之後複用；切換檔案或解除安裝時丟棄舊結果 */
const loadPreview = async () => {
  const currentId = ++requestId
  const isStale = () => unmounted || currentId !== requestId
  if (!props.url) {
    destroyViewer()
    status.value = 'empty'
    return
  }
  // 受限預覽不載入引擎；已載入的文件（如許可權由允許變為受限）一併銷燬，不只隱藏工具列
  if (restrictedUnsupported.value) {
    destroyViewer()
    status.value = 'unsupported'
    return
  }

  if (!controller) {
    status.value = 'engine'
  }
  let engine: FileViewerEngine
  try {
    engine = await loadFileViewerEngine()
  } catch (error) {
    if (isStale()) return
    logError('預覽元件載入失敗', error)
    engineErrorReason.value = error instanceof FileViewerLoadError ? error.reason : 'network'
    status.value = 'engine-error'
    return
  }
  if (isStale() || !viewerRef.value) return

  if (!controller) {
    try {
      controller = engine.mountViewer(viewerRef.value, { options: viewerOptions.value })
    } catch (error) {
      logError('預覽元件初始化失敗', error)
      engineErrorReason.value = 'init'
      status.value = 'engine-error'
      return
    }
  }
  status.value = 'loading'
  try {
    // 同一個 controller 內部也會取消上一次未完成的載入
    await controller.load({
      url: props.url,
      filename: fileName.value,
      type: extension.value || undefined,
      options: viewerOptions.value
    })
    if (isStale()) return
    status.value = 'ready'
  } catch (error) {
    if (isStale()) return
    logError('檔案載入失敗', error)
    status.value = 'load-error'
  }
}

/**
 * 切換檔案或受限狀態變化時重新載入：變為受限時同步銷燬已載入的文件
 * 須定義在下方配置 watch 之前，保證先於 controller.update 執行
 */
watch([() => props.url, fileName, extension, restrictedUnsupported], () => loadPreview())

/** 許可權、主題、語言變化時更新 viewer 配置；同一檔案只在渲染相關配置變化時由 viewer 重新渲染 */
watch(viewerOptions, async (options) => {
  if (!controller || (status.value !== 'loading' && status.value !== 'ready')) return
  const currentId = requestId
  try {
    await controller.update({ options })
  } catch (error) {
    if (unmounted || currentId !== requestId) return
    logError('檔案載入失敗', error)
    status.value = 'load-error'
  }
})

onMounted(() => loadPreview())

/** 解除安裝時銷燬 viewer，不保留文件 */
onBeforeUnmount(() => {
  unmounted = true
  requestId++
  destroyViewer()
})
</script>
