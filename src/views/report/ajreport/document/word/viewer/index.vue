<!-- Word 報表檢視器（yudao-univer 接入 Y5，佈局同 Excel 報表檢視器），也供匿名分享頁複用 -->
<!--
 * 傳入 shareToken 時使用通用的匿名預覽、匯出和列印介面，攜帶 Aj-Share-Token，且不帶登入令牌。
 * 正文是服務端按報表編碼與查詢引數取數、填好資料的文件快照，只讀顯示；瀏覽器不取數、不填數。
 * 匯出 docx 按次選擇：服務端處理（預設）按螢幕上這一版預覽的查詢引數重新取數生成；瀏覽器處理只把螢幕上這一版預覽編碼成 docx。
 * 列印用服務端按同樣條件生成的 PDF。預覽失敗（取數失敗或文件沒顯示出來）時不算這一版，匯出、列印仍用上一版成功的預覽，沒有時不可用。
 !-->
<script lang="ts" setup>
import type { AjDocumentDesignRespVO } from '@/api/report/ajreport/document'
import type { AjShareDocumentRespVO } from '@/api/report/ajreport/share/access'

import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import {
  exportDocument,
  getDocumentDesign,
  previewDocument,
  printDocument
} from '@/api/report/ajreport/document'
import {
  exportShareDocument,
  previewShareDocument,
  printShareDocument
} from '@/api/report/ajreport/share/access'
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@/utils/constants'
import { getUniverIoCapabilities } from '@/views/report/ajreport/document/utils'

import { UniverDoc } from '../components'
import { DOCX_MIME_TYPE, loadUniverDocsRuntime, parseDocSnapshot } from '../components/univer-docs'

defineOptions({ name: 'AjWordViewer' })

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

const docRef = ref<InstanceType<typeof UniverDoc>>()
const paramGroups = ref<ParamGroup[]>([]) // 查詢表單
const collapsed = ref(true) // 預設收起查詢欄
const loading = ref(false)
const exporting = ref(false)
const printing = ref(false)
const docxExportCapable = ref(false) // 資源包是否宣告瀏覽器 docx 匯出
/**
 * 螢幕上這一版預覽：文件建立成功才記下。snapshot 是服務端按許可權取數、填好資料的快照，瀏覽器處理只編碼它；
 * setParam 是這一版實際使用的查詢引數 { 資料集編碼: { 引數名: 值 } }，服務端匯出、列印原樣回傳重新取數。
 * 取數失敗時螢幕上還是上一版，保持不變；文件建立失敗時螢幕上沒有預覽，清空
 */
const rendered = shallowRef<{
  snapshot: Record<string, any>
  setParam: Record<string, Record<string, any> | null>
} | null>(null)
// 查詢表單對應的查詢引數：預覽成功時取服務端返回的，首次預覽失敗時（僅後臺）取模板儲存的
let setParamObject: Record<string, Record<string, any> | null> = {}
// 點選“查詢”時提交的查詢引數（JSON 字串），首次預覽為空，由後端按儲存的預設值取數
let setParamText = ''
// 列印用的隱藏 iframe 及其 PDF 地址：下次列印或離開頁面時移除、釋放
let printFrame: HTMLIFrameElement | null = null
let printUrl = ''
let unmounted = false // 頁面已離開：列印請求返回後不再建立 iframe 與 PDF 地址

const currentReportCode = computed(
  () => props.reportCode || (route.query.reportCode as string | undefined) || ''
)
const canExport = computed(() => !!props.shareToken || !!currentReportCode.value)
const hasViewPermission = computed(
  () =>
    !!props.shareToken || checkPermi([AJ_PERMISSION.DOCUMENT.query, AJ_PERMISSION.DOCUMENT.design])
)
const browserExportEnabled = computed(() => docxExportCapable.value) // 瀏覽器處理：後臺與匿名分享相同，以資源包宣告的能力為準
const outputReady = computed(() => !loading.value && !!rendered.value) // 匯出、列印：查詢中、或螢幕上沒有成功的預覽時不可用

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
 * 表單值轉成提交的引數值（同 Excel 檢視器）：陣列用英文逗號拼接；undefined 提交空串，保留引數鍵；
 * null（模板已有的 NULL）原樣提交，仍繫結 SQL NULL；其他原樣
 */
function toParamValue(value: any) {
  if (Array.isArray(value)) {
    return value.join(',')
  }
  return value === undefined ? '' : value
}

/** 查詢：按表單裡的引數重新預覽 */
function searchPreview() {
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
 * URL 中的查詢引數初值（同 Excel 檢視器）：只取模板已宣告的引數，鍵為「資料集編碼.引數名」或「引數名」，前者優先；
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

/**
 * 預覽：服務端按報表編碼與查詢引數取數、填好資料，返回快照後只讀顯示
 *
 * @return 是否預覽成功
 */
async function preview() {
  loading.value = true
  try {
    let data: AjShareDocumentRespVO | null
    try {
      data = props.shareToken
        ? await withShareToken((token) => previewShareDocument(token, { setParam: setParamText }))
        : await previewDocument({
            reportCode: currentReportCode.value,
            setParam: setParamText
          })
    } catch (error) {
      // 管理端介面錯誤宿主已提示；匿名介面的錯誤在這裡提示。螢幕上仍是上一版預覽，匯出、列印照舊用它
      if (props.shareToken && error instanceof Error) {
        message.error(error.message)
      }
      return false
    }
    // 介面按庫裡報表的型別返回內容：不是 Word 報表的快照不能交給文件渲染
    if (data && data.reportType !== AJ_REPORT_TYPE.WORD) {
      message.error('報表不存在或不是 Word 報表')
      return false
    }
    let snapshot: Record<string, any> | null = null
    try {
      snapshot = data ? parseDocSnapshot(data.content) : null
    } catch {
      message.error('報表內容格式不正確，無法顯示')
      return false
    }
    if (!data || !snapshot) {
      message.warning('報表還沒有儲存過內容')
      return false
    }
    // 匿名預覽不返回查詢引數時沒有查詢表單，按庫裡儲存的預設值取數（匯出、列印回傳空物件）
    const setParam = data.setParam !== undefined ? parseJson(data.setParam, {}) : {}
    if (data.setParam !== undefined) {
      setParamObject = setParam
      renderForm()
    }
    try {
      await docRef.value!.create(snapshot, { mode: 'view' })
    } catch (error) {
      // 載入失敗時 UniverDoc 已在元件內給出提示；舊文件已銷燬，螢幕上沒有預覽，匯出、列印不可用
      console.error(error)
      rendered.value = null
      return false
    }
    rendered.value = { snapshot, setParam }
    return true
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
  if (!detail || detail.reportType !== AJ_REPORT_TYPE.WORD) {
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
 * 開啟頁面（同 Excel 檢視器）：URL 帶了查詢引數時（僅後臺），先讀模板、按已宣告的引數合併 URL 初值，再做首次預覽；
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
function exportFileName(ext: string) {
  return (currentReportCode.value || props.fileName || 'report') + ext
}

/** 匯出 docx：服務端按螢幕上這一版預覽的查詢引數重新取數生成；瀏覽器只編碼當前預覽快照。失敗時明確提示，不自動換另一種方式 */
async function handleExport(mode: string) {
  exporting.value = true
  try {
    let blob: Blob
    const current = rendered.value
    if (!current) {
      throw new Error('還沒有預覽結果，請先查詢')
    }
    if (mode === IO_MODE.BROWSER) {
      const snapshot = current.snapshot
      const runtime = await loadUniverDocsRuntime()
      const report = runtime.io.inspectDocx(snapshot)
      try {
        await message.confirm(
          `瀏覽器處理只把當前預覽（${(report.snapshotByteSize / 1024).toFixed(1)} KiB，表格 ${report.tableCount}、圖片 ${report.imageCount}、頁首 ${report.headerCount}、頁尾 ${report.footerCount}）編碼成 docx，不重新取數；` +
            '複雜樣式、多組頁首頁尾、浮動物件的保真度不如服務端，要保真請用服務端處理。繼續嗎？',
          '瀏覽器處理匯出'
        )
      } catch {
        return
      }
      // 確認期間離開頁面（換頁、分享失效）時不下載；預覽已換版時不編碼舊快照
      if (unmounted) {
        return
      }
      if (!outputReady.value || rendered.value !== current) {
        throw new Error('預覽已經更新，請重新匯出')
      }
      blob = new Blob([runtime.io.encodeDocx(snapshot)], { type: DOCX_MIME_TYPE })
    } else {
      const data = { setParam: JSON.stringify(current.setParam) }
      blob = props.shareToken
        ? await withShareToken((token) => exportShareDocument(token, data))
        : await exportDocument({ reportCode: currentReportCode.value, ...data })
    }
    download.file(blob, exportFileName('.docx'), DOCX_MIME_TYPE)
  } catch (error: any) {
    // 管理端介面錯誤宿主已提示；匿名介面與本地錯誤在這裡提示
    if (error instanceof Error && (props.shareToken || !(error as any).isAxiosError)) {
      const tip = mode === IO_MODE.BROWSER ? '；可以改用服務端處理再試' : ''
      message.error(`匯出失敗：${error.message}${tip}`)
    }
  } finally {
    exporting.value = false
  }
}

/** 移除列印用的 iframe，釋放 PDF 地址 */
function removePrintFrame() {
  printFrame?.remove()
  printFrame = null
  if (printUrl) {
    URL.revokeObjectURL(printUrl)
  }
  printUrl = ''
}

/**
 * 列印：服務端按螢幕上這一版預覽的查詢引數重新取數，用同一份填好資料的文件生成 PDF，載入隱藏 iframe 後開啟瀏覽器的列印預覽；
 * 瀏覽器不允許在 iframe 裡列印 PDF 時，改為新視窗開啟，由使用者在 PDF 檢視器裡列印（同 Excel 檢視器）
 */
async function handlePrint() {
  printing.value = true
  try {
    const current = rendered.value
    if (!current) {
      throw new Error('還沒有預覽結果，請先查詢')
    }
    const data = { setParam: JSON.stringify(current.setParam) }
    const blob = props.shareToken
      ? await withShareToken((token) => printShareDocument(token, data))
      : await printDocument({ reportCode: currentReportCode.value, ...data })
    if (unmounted) {
      return
    }
    removePrintFrame()
    printUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
    const frame = document.createElement('iframe')
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
    frame.onload = () => {
      try {
        frame.contentWindow!.focus()
        frame.contentWindow!.print()
      } catch {
        // 未傳 noopener，返回 null 即新視窗被瀏覽器攔截
        if (!window.open(printUrl, '_blank')) {
          message.warning('瀏覽器阻止了新視窗，請允許彈出視窗後重試')
        }
      }
    }
    frame.src = printUrl
    document.body.appendChild(frame)
    printFrame = frame
  } catch (error: any) {
    if (error instanceof Error && (props.shareToken || !(error as any).isAxiosError)) {
      message.error(`列印失敗：${error.message}`)
    }
  } finally {
    printing.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  if (!hasViewPermission.value) {
    return
  }
  docxExportCapable.value = !!(await getUniverIoCapabilities('docs')).docxExport
  loadInitial()
})

/** 解除安裝 */
onBeforeUnmount(() => {
  unmounted = true
  removePrintFrame()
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
      :sub-title="`您沒有檢視該 Word 報表的許可權（${AJ_PERMISSION.DOCUMENT.query}），請聯絡管理員`"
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
        <!-- 匯出 docx：瀏覽器處理只在資源包宣告支援時出現（後臺、匿名分享相同）；預設服務端 -->
        <ElDropdown
          v-if="canExport && browserExportEnabled"
          trigger="click"
          :disabled="exporting || !outputReady"
          @command="handleExport"
        >
          <ElButton class="mr-16px !text-[#444]" link :loading="exporting" :disabled="!outputReady">
            <Icon icon="ep:download" class="mr-4px" />匯出docx
            <Icon icon="ep:arrow-down" class="ml-2px" />
          </ElButton>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem :command="IO_MODE.SERVER">
                服務端處理（預設）：按當前查詢條件重新取數生成
              </ElDropdownItem>
              <ElDropdownItem :command="IO_MODE.BROWSER" :disabled="!rendered">
                瀏覽器處理：把當前預覽編碼成 docx，不重新取數
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
        <ElButton
          v-else-if="canExport"
          class="mr-16px !text-[#444]"
          link
          :loading="exporting"
          :disabled="!outputReady"
          @click="handleExport(IO_MODE.SERVER)"
        >
          <Icon icon="ep:download" class="mr-4px" />匯出docx
        </ElButton>
        <!-- 列印：服務端用同一份填好資料的文件生成 PDF，在瀏覽器列印預覽裡列印 -->
        <ElButton
          v-if="canExport"
          class="mr-16px !text-[#444]"
          link
          :loading="printing"
          :disabled="!outputReady"
          @click="handlePrint"
        >
          <Icon icon="ep:printer" class="mr-4px" />列印
        </ElButton>
        <span class="ml-auto truncate text-12px text-[#909399]">只讀預覽</span>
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
            <ElButton class="w-full" :loading="loading" @click="searchPreview">查詢</ElButton>
          </ElForm>
        </div>
        <div class="relative min-w-0 flex-auto">
          <UniverDoc ref="docRef" />
        </div>
      </div>
    </template>
  </div>
</template>
