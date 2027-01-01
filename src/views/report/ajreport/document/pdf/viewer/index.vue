<!-- PDF 報表檢視器，也供匿名分享頁複用 -->
<!--
 * 傳入 shareToken 時走 /report/aj/share-access/document-preview 等匿名介面，
 * 帶 Aj-Share-Token，不做許可權檢查、不帶登入令牌、401 不跳登入頁。
 * 預覽：預覽介面按查詢引數返回已填快照（匿名為按渲染白名單組裝的公開快照），資源包 io.encodePdf 用中文字型
 * （見 univerPdfs.ts 的 resolveAjPdfFonts）在瀏覽器生成一次 PDF；只讀檢視顯示它，不可用時由瀏覽器自帶的 PDF 檢視顯示同一份。
 * 失敗時清掉畫面、顯示原因，不改用服務端生成。
 * 列印、瀏覽器處理匯出都用螢幕上這一份；服務端處理匯出按當前查詢條件重新取數，由服務端生成。
 !-->
<script lang="ts" setup>
import type { AjDocumentDesignRespVO } from '@/api/report/ajreport/document'
import type { AjShareDocumentRespVO } from '@/api/report/ajreport/share/access'
import type {
  AjPdfRenderWarning,
  AjPdfViewHandle,
  UniverPdfRuntime
} from '../components/univer-pdfs'

import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import { exportDocument, getDocumentDesign, previewDocument } from '@/api/report/ajreport/document'
import { exportShareDocument, previewShareDocument } from '@/api/report/ajreport/share/access'
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@/utils/constants'

import {
  PDF_MIME_TYPE,
  ajPdfBrowserRenderValidator,
  buildAjPdfRenderOptions,
  describeAjPdfRenderError,
  loadAjPdfBrowserRuntime,
  loadUniverPdfView,
  parsePdfSnapshot,
  resolveAjPdfFonts,
  toPdfBlob
} from '../components/univer-pdfs'

defineOptions({ name: 'AjPdfViewer' })

const IO_MODE = { SERVER: 'server', BROWSER: 'browser' } as const // 匯出的處理方式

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
  // 訪問令牌被服務端判為失效時，換取新令牌的方法；換不到會拋錯
  refreshToken: {
    type: Function as PropType<() => Promise<string>>,
    default: null
  }
})

/** 查詢表單的一組：資料集編碼及其引數 */
interface ParamGroup {
  name: string
  children: { name: string; value: any }[]
}

const route = useRoute()
const message = useMessage()

const containerRef = ref<HTMLElement>() // 只讀檢視的掛載容器
const paramGroups = ref<ParamGroup[]>([]) // 查詢表單
const collapsed = ref(true) // 預設收起查詢欄
const loading = ref(false)
const exporting = ref(false)
const fontLabel = ref('') // 中文字型來源（標題欄懸停提示）
/**
 * 螢幕上這一版預覽：瀏覽器生成成功才記下。blob 是這份 PDF，列印、瀏覽器處理匯出都用它；
 * url 是它的物件地址（列印、回退顯示用，換版、離開頁面時釋放）；
 * setParam 是這一版實際使用的查詢引數 { 資料集編碼: { 引數名: 值 } }，服務端處理匯出原樣回傳重新取數；
 * fallback 為空時由只讀檢視顯示，否則是它不可用的原因，改由瀏覽器自帶的 PDF 檢視顯示。
 * 預覽失敗時清掉（見 failPreview）
 */
const rendered = shallowRef<{
  blob: Blob
  url: string
  setParam: Record<string, Record<string, any> | null>
  fallback: string
} | null>(null)
const previewError = ref('') // 預覽失敗的原因：螢幕上還沒有預覽時顯示在空白處
// 當前的只讀檢視及其掛載節點：每次預覽各用一個子節點，換版、離開頁面時連同節點一起銷燬
let viewHandle: AjPdfViewHandle | null = null
let viewElement: HTMLElement | null = null
// 列印用的隱藏 iframe：下次列印或離開頁面時移除（PDF 地址歸 rendered，不在這裡釋放）
let printFrame: HTMLIFrameElement | null = null
// 查詢表單對應的查詢引數：預覽成功時取服務端返回的，首次預覽失敗時（僅後臺）取模板儲存的
let setParamObject: Record<string, Record<string, any> | null> = {}
// 點選“查詢”時提交的查詢引數（JSON 字串），首次預覽為空，由後端按儲存的預設值取數
let setParamText = ''
// 頁面已離開：預覽請求返回後不再更新頁面（不再建立 PDF 物件地址）
let unmounted = false

const currentReportCode = computed(
  () => props.reportCode || (route.query.reportCode as string | undefined) || ''
)
const canExport = computed(() => !!props.shareToken || !!currentReportCode.value)
const hasViewPermission = computed(
  () =>
    !!props.shareToken || checkPermi([AJ_PERMISSION.DOCUMENT.query, AJ_PERMISSION.DOCUMENT.design])
)
const outputReady = computed(() => !loading.value && !!rendered.value) // 列印：查詢中、或螢幕上沒有成功的預覽時不可用

/** 匿名請求：提示「連結已失效」時先換一次新令牌再重試一次；換不到則由分享頁切到失效狀態 */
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

/** 解析 JSON 物件文字；不是物件或解析失敗時返回 fallback */
function parseJson<T>(text: string | undefined, fallback: T): T {
  try {
    const value = text ? JSON.parse(text) : null
    return value && typeof value === 'object' ? value : fallback
  } catch {
    return fallback
  }
}

/** 按 setParamObject 渲染查詢表單：分組為 null 時同 Excel 檢視器，當作沒有引數的空分組 */
function renderForm() {
  paramGroups.value = Object.entries(setParamObject).map(([name, params]) => ({
    name,
    children: Object.entries(params ?? {}).map(([paramName, value]) => ({
      name: paramName,
      value
    }))
  }))
}

/**
 * 表單值轉成提交的引數值（同 Excel、Word 檢視器）：陣列用英文逗號拼接；undefined 提交空串，保留引數鍵；
 * null（模板已有的 NULL）原樣提交，仍繫結 SQL NULL；其他原樣
 */
function toParamValue(value: any) {
  if (Array.isArray(value)) {
    return value.join(',')
  }
  return value === undefined ? '' : value
}

/** 查詢：按表單裡的引數重新預覽；預覽、匯出進行中時不改查詢引數（防重入，見 preview） */
function searchPreview() {
  if (loading.value || exporting.value) {
    return
  }
  const setParam = Object.fromEntries(
    paramGroups.value.map((group) => [
      group.name,
      Object.fromEntries(group.children.map((param) => [param.name, toParamValue(param.value)]))
    ])
  )
  setParamText = JSON.stringify(setParam)
  preview()
}

/**
 * URL 中的查詢引數初值（同 Excel、Word 檢視器）：只取模板已宣告的引數，鍵為「資料集編碼.引數名」或「引數名」，前者優先；
 * 未宣告的鍵忽略。只有後臺能讀到模板的引數宣告，匿名分享不讀模板
 */
function buildUrlSetParam(declared: Record<string, Record<string, any> | null>) {
  const urlValue = (key: string) => {
    if (key === 'reportCode') {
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
    Object.entries(declared).map(([setCode, params]) => {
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

/** 銷燬當前的只讀檢視並移除掛載節點 */
function destroyView() {
  const current = viewHandle
  viewHandle = null
  if (current) {
    Promise.resolve()
      .then(() => current.dispose())
      .catch((error) => console.warn('[AjPdfViewer] 銷燬只讀檢視失敗', error))
  }
  viewElement?.remove()
  viewElement = null
}

/**
 * 用資源包 pdf 入口的只讀檢視（mountPdf 的 view 模式）顯示這份 PDF，換掉上一版
 *
 * @return 不可用的原因（資源包載入、掛載失敗）；為空表示已顯示
 */
async function showInView(blob: Blob): Promise<string> {
  destroyView()
  try {
    const runtime = await loadUniverPdfView()
    if (unmounted || !containerRef.value) {
      return ''
    }
    // 掛到新的子節點上；掛載失敗時移除節點
    const element = document.createElement('div')
    element.style.cssText = 'width:100%;height:100%'
    containerRef.value.appendChild(element)
    let created: AjPdfViewHandle
    try {
      created = await runtime.mountPdf(element, { mode: 'view', pdf: blob })
    } catch (error) {
      element.remove()
      throw error
    }
    // 掛載期間已離開頁面：解除安裝時的銷燬拿不到這個例項，在這裡銷燬
    if (unmounted) {
      Promise.resolve()
        .then(() => created.dispose())
        .catch(() => {})
      element.remove()
      return ''
    }
    viewHandle = created
    viewElement = element
    return ''
  } catch (error: any) {
    console.error('[AjPdfViewer] 只讀檢視不可用，改用瀏覽器自帶的 PDF 檢視', error)
    return error?.message || String(error)
  }
}

/** 換成新的一版預覽：新的物件地址；舊地址等畫面換掉後釋放 */
function setRendered(
  blob: Blob,
  setParam: Record<string, Record<string, any> | null>,
  fallback: string
) {
  const previous = rendered.value
  rendered.value = { blob, url: URL.createObjectURL(blob), setParam, fallback }
  previewError.value = ''
  if (previous) {
    nextTick(() => URL.revokeObjectURL(previous.url))
  }
}

/**
 * 預覽失敗：清掉螢幕上的上一版（銷燬只讀檢視、移除列印 iframe、釋放物件地址），在空白處顯示原因，
 * 不改用服務端生成；瀏覽器處理匯出因此不可用，服務端處理匯出照常可選
 *
 * @param notify 是否另彈出提示（管理端介面錯誤宿主已提示）
 */
function failPreview(text: string, notify: boolean) {
  destroyView()
  removePrintFrame()
  const previous = rendered.value
  rendered.value = null
  if (previous) {
    nextTick(() => URL.revokeObjectURL(previous.url))
  }
  if (notify) {
    message.error(text)
  }
  previewError.value = text
  return false
}

let browserRuntime: UniverPdfRuntime | null = null // 生成 PDF 用的 pdf 入口：只記成功的載入，失敗時下次預覽重試

/**
 * 預覽：
 * 1. 已填快照：預覽介面按查詢引數取數填好（後臺為已填快照，匿名為公開快照）；
 * 2. 生成：io.encodePdf 只用 resolveAjPdfFonts 的字型，字型地址無效、下載失敗、不可用、缺字、超出範圍都報錯；
 * 3. 只讀檢視顯示這同一份位元組，列印、瀏覽器處理匯出也用它。
 * 任一步失敗都清掉畫面、顯示原因（見 failPreview）
 *
 * @return 是否預覽成功
 */
async function render() {
  // 1. 已填快照
  let data: AjShareDocumentRespVO | null
  try {
    data = props.shareToken
      ? await withShareToken((token) => previewShareDocument(token, { setParam: setParamText }))
      : await previewDocument({
          reportCode: currentReportCode.value,
          setParam: setParamText
        })
  } catch (error: any) {
    // 管理端介面錯誤宿主已提示；匿名介面的錯誤在這裡提示
    return failPreview(
      '預覽失敗：' + (error?.message || error),
      !!props.shareToken && error instanceof Error
    )
  }
  if (unmounted) {
    return false
  }
  if (!data) {
    message.warning('報表還沒有儲存過內容')
    return failPreview('報表還沒有儲存過內容', false)
  }
  if (data.reportType !== AJ_REPORT_TYPE.PDF) {
    return failPreview('報表不存在或不是 PDF 報表', true)
  }
  // 匿名預覽不返回查詢引數，沒有查詢表單，按庫裡儲存的預設值取數（服務端匯出回傳空物件）
  const setParam = data.setParam !== undefined ? parseJson(data.setParam, {}) : {}
  if (data.setParam !== undefined) {
    setParamObject = setParam
    renderForm()
  }
  // 2. 在瀏覽器生成
  const warnings: AjPdfRenderWarning[] = []
  let blob: Blob
  try {
    if (!data.content) {
      throw new Error('預覽沒有返回已填快照')
    }
    const snapshot = parsePdfSnapshot(data.content)!
    if (!browserRuntime) {
      browserRuntime = await loadAjPdfBrowserRuntime()
    }
    const runtime = browserRuntime
    fontLabel.value = ''
    const { fonts, label } = await resolveAjPdfFonts(runtime)
    if (unmounted) {
      return false
    }
    fontLabel.value = '中文字型：' + label
    let bytes: Uint8Array
    try {
      bytes = await runtime.io.encodePdf(snapshot, {
        validator: ajPdfBrowserRenderValidator,
        stripSampleDataWhenNoData: true,
        render: buildAjPdfRenderOptions(fonts, (warning) => warnings.push(warning))
      })
    } catch (error) {
      throw new Error(describeAjPdfRenderError(error))
    }
    blob = toPdfBlob(bytes, '瀏覽器生成的結果')
  } catch (error: any) {
    if (unmounted) {
      return false
    }
    return failPreview('瀏覽器生成失敗：' + (error?.message || error), true)
  }
  if (unmounted) {
    return false
  }
  // 3. 只讀檢視顯示這份 PDF；不可用時改由瀏覽器自帶的 PDF 檢視顯示同一份
  const fallback = await showInView(blob)
  if (unmounted) {
    return false
  }
  setRendered(blob, setParam, fallback)
  if (warnings.length) {
    const texts = [...new Set(warnings.map((warning) => warning.message))]
    message.warning(
      `瀏覽器生成提示：${texts.slice(0, 3).join('；')}${texts.length > 3 ? ' 等' : ''}`
    )
  }
  return true
}

/**
 * 預覽（見 render）；上一次預覽未結束、匯出進行中時不開始（不改查詢引數，也不換掉匯出所用的這一版）
 *
 * @return 是否預覽成功
 */
async function preview() {
  if (loading.value || exporting.value) {
    return false
  }
  loading.value = true
  try {
    return await render()
  } finally {
    loading.value = false
  }
}

/**
 * 讀取模板儲存的查詢引數作為查詢表單（僅後臺，get 查詢或設計許可權都可訪問）；匿名分享不讀模板
 *
 * @param mergeUrl 是否按已宣告的引數合併 URL 初值，作為首次預覽的查詢引數
 * @return 是否讀到了模板
 */
async function loadTemplate(mergeUrl: boolean) {
  if (props.shareToken) {
    return false
  }
  let detail: AjDocumentDesignRespVO | null
  try {
    detail = await getDocumentDesign(currentReportCode.value)
  } catch {
    // 介面錯誤宿主已提示；讀不到模板時照常按儲存的預設值預覽
    return false
  }
  if (!detail || detail.reportType !== AJ_REPORT_TYPE.PDF) {
    return false
  }
  setParamObject = parseJson(detail.setParam, {})
  const urlSetParam = mergeUrl ? buildUrlSetParam(setParamObject) : null
  if (urlSetParam) {
    setParamObject = urlSetParam
    setParamText = JSON.stringify(urlSetParam)
  }
  renderForm()
  return true
}

/**
 * 開啟頁面（同 Word 檢視器）：URL 帶了查詢引數時（僅後臺），先讀模板、按已宣告的引數合併 URL 初值，再做首次預覽；
 * 首次預覽失敗（如必填引數沒有預設值）時，讀模板渲染查詢表單並展開，供修改引數後重查
 */
async function loadInitial() {
  const templateLoaded =
    !props.shareToken &&
    Object.keys(route.query).some((key) => key !== 'reportCode') &&
    (await loadTemplate(true))
  if (await preview()) {
    return
  }
  if ((templateLoaded || (await loadTemplate(false))) && paramGroups.value.length) {
    collapsed.value = false
  }
}

/** 匯出檔名 */
function exportFileName() {
  return (currentReportCode.value || props.fileName || 'report') + '.pdf'
}

/**
 * 匯出 PDF，失敗時明確提示，不自動換另一種方式：
 * - 瀏覽器處理：儲存螢幕上這一份（同一份位元組），不重新請求、不重新生成；沒有時不下載任何檔案；
 * - 服務端處理：按螢幕上這一版的查詢引數重新取數生成；預覽失敗（螢幕上沒有）時按最近一次提交的查詢引數
 */
async function handleExport(mode: string) {
  // 防重入：匯出進行中、預覽（查詢、換令牌重試）進行中時不匯出，不拿正在被換掉的舊位元組或舊引數
  if (exporting.value || loading.value) {
    return
  }
  exporting.value = true
  try {
    let blob: Blob
    const current = rendered.value
    if (mode === IO_MODE.BROWSER) {
      if (!current) {
        throw new Error('螢幕上沒有預覽，沒有可下載的檔案')
      }
      blob = current.blob
    } else {
      const data = { setParam: current ? JSON.stringify(current.setParam) : setParamText }
      blob = props.shareToken
        ? await withShareToken((token) => exportShareDocument(token, data))
        : await exportDocument({ reportCode: currentReportCode.value, ...data })
    }
    // 匯出期間已離開頁面：不再下載
    if (unmounted) {
      return
    }
    download.file(blob, exportFileName(), PDF_MIME_TYPE)
  } catch (error: any) {
    // 管理端介面錯誤宿主已提示；匿名介面與本地錯誤在這裡提示
    if (error instanceof Error && (props.shareToken || !(error as any).isAxiosError)) {
      const tip = mode === IO_MODE.BROWSER ? '；可以改用服務端處理' : ''
      message.error(`匯出失敗：${error.message}${tip}`)
    }
  } finally {
    exporting.value = false
  }
}

/** 移除列印用的 iframe */
function removePrintFrame() {
  printFrame?.remove()
  printFrame = null
}

/**
 * 列印：螢幕上這一份 PDF 載入隱藏 iframe 後開啟瀏覽器的列印預覽，不重新請求；
 * 瀏覽器不允許在 iframe 裡列印 PDF 時，改為新視窗開啟，由使用者在 PDF 檢視器裡列印（同 Word 檢視器）
 */
function handlePrint() {
  const current = rendered.value
  // 預覽進行中不列印：螢幕上這一版正被換掉
  if (!current || loading.value) {
    return
  }
  removePrintFrame()
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  frame.onload = () => {
    try {
      frame.contentWindow!.focus()
      frame.contentWindow!.print()
    } catch {
      // 未傳 noopener，返回 null 即新視窗被瀏覽器攔截
      if (!window.open(current.url, '_blank')) {
        message.warning('瀏覽器阻止了新視窗，請允許彈出視窗後重試')
      }
    }
  }
  frame.src = current.url
  document.body.appendChild(frame)
  printFrame = frame
}

/** 初始化 */
onMounted(() => {
  if (!hasViewPermission.value) {
    return
  }
  loadInitial()
})

/** 離開頁面：銷燬只讀檢視、移除列印 iframe，釋放這一版 PDF 的物件地址 */
onBeforeUnmount(() => {
  unmounted = true
  destroyView()
  removePrintFrame()
  if (rendered.value) {
    URL.revokeObjectURL(rendered.value.url)
  }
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
      :sub-title="`您沒有檢視該 PDF 報表的許可權（${AJ_PERMISSION.DOCUMENT.query}），請聯絡管理員`"
    />
    <template v-else>
      <div
        class="flex flex-[0_0_36px] items-center overflow-x-auto overflow-y-hidden border-b border-b-[#e8eaec] border-b-solid px-12px"
      >
        <ElButton
          v-if="paramGroups.length"
          class="mr-16px !text-[#444]"
          link
          @click="collapsed = !collapsed"
        >
          <Icon :icon="collapsed ? 'ep:d-arrow-right' : 'ep:d-arrow-left'" class="mr-4px" />
          查詢條件
        </ElButton>
        <!-- 匯出 PDF：瀏覽器處理儲存螢幕上這一份；服務端處理按當前查詢條件重新取數生成 -->
        <ElDropdown
          v-if="canExport"
          trigger="click"
          :disabled="exporting || loading"
          @command="handleExport"
        >
          <ElButton class="mr-16px !text-[#444]" link :loading="exporting" :disabled="loading">
            <Icon icon="ep:download" class="mr-4px" />匯出PDF
            <Icon icon="ep:arrow-down" class="ml-2px" />
          </ElButton>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem :command="IO_MODE.BROWSER" :disabled="!rendered">
                瀏覽器處理：儲存螢幕上的預覽（同一份瀏覽器生成的 PDF）
              </ElDropdownItem>
              <ElDropdownItem :command="IO_MODE.SERVER">
                服務端處理：按當前查詢條件重新取數，由服務端生成
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
        <!-- 列印：列印螢幕上這一份 PDF（隱藏 iframe），不重新請求 -->
        <ElButton
          v-if="canExport"
          class="mr-16px !text-[#444]"
          link
          :disabled="!outputReady"
          @click="handlePrint"
        >
          <Icon icon="ep:printer" class="mr-4px" />列印
        </ElButton>
        <span class="ml-auto truncate text-12px text-[#909399]" :title="fontLabel">
          只讀預覽 · 瀏覽器生成
        </span>
      </div>
      <div class="relative min-h-0 flex flex-auto">
        <!-- 查詢欄：引數來自服務端返回的查詢引數（資料集宣告的引數） -->
        <div
          v-if="paramGroups.length"
          class="box-border rounded-4px bg-white text-14px transition-all duration-200 ease-in-out"
          :class="
            collapsed
              ? 'flex-[0_0_0px] w-0 overflow-hidden p-0'
              : 'flex-[0_0_200px] w-200px overflow-y-auto p-20px border-r border-r-[#e8eaec] border-r-solid shadow-[2px_0_8px_rgba(0,0,0,0.1)]'
          "
        >
          <ElForm @submit.prevent>
            <h2 class="text-14px leading-30px">查詢條件</h2>
            <div v-for="group in paramGroups" :key="group.name">
              <h4 class="text-12px">{{ group.name }}</h4>
              <div v-for="param in group.children" :key="param.name" class="mb-10px text-12px">
                <label class="leading-20px">{{ param.name }}：</label>
                <ElInput v-model="param.value" />
              </div>
            </div>
            <ElButton
              class="w-full"
              :loading="loading"
              :disabled="exporting"
              @click="searchPreview"
            >
              查詢
            </ElButton>
          </ElForm>
        </div>
        <!-- 瀏覽器生成的 PDF：資源包 pdf 入口的只讀檢視；不可用時退回瀏覽器自帶的 PDF 檢視（物件地址，換版或離開頁面時釋放） -->
        <div
          v-loading="loading"
          class="relative min-w-0 flex-auto bg-[#f5f7fa]"
          :data-render-source="rendered ? 'browser' : ''"
        >
          <div v-show="!rendered?.fallback" ref="containerRef" class="wh-full"></div>
          <div v-if="rendered?.fallback" class="absolute inset-0 flex flex-col">
            <ElAlert
              class="flex-none"
              type="warning"
              show-icon
              :closable="false"
              :title="`報表元件不可用，已改用瀏覽器自帶的 PDF 檢視：${rendered.fallback}`"
            />
            <iframe
              :key="rendered.url"
              class="block min-h-0 w-full flex-auto border-0"
              :src="rendered.url"
              :title="fileName || currentReportCode || 'PDF'"
            ></iframe>
          </div>
          <ElEmpty
            v-else-if="!rendered && !loading"
            class="absolute inset-0"
            :description="previewError || '暫無預覽'"
          />
        </div>
      </div>
    </template>
  </div>
</template>
