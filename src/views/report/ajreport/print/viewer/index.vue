<!-- 列印模板預覽頁，也供匿名分享頁複用 -->
<!--
 * 關聯資料集按查詢引數取數，或樣例 JSON（只在本頁記憶體）→ 預覽 → 瀏覽器列印 / 下載 PDF。
 * 傳入 shareToken 時憑令牌取模板版式和資料（服務端按模板關聯的資料集取數，單份方式），
 * 只讀：不顯示側欄（樣例、查詢條件、列印方式），只提供瀏覽器列印；沒有關聯資料集或資料為空時用空資料展示版式。
-->
<script lang="ts" setup>
import type { AjPrintRespVO } from '@/api/report/ajreport/print'
import type { AjDataSetCodeRespVO } from '@/api/report/ajreport/data-set'
import type { PrintContent } from '../runtime/template-safety'
import type { PrintSampleData } from '../runtime/print-sample'
import type { PrintDataSetMode } from '../runtime/print-data-set'

import { getPrint, getPrintData, getPrintDataSet } from '@/api/report/ajreport/print'
import { getSharePrint, getSharePrintData } from '@/api/report/ajreport/share/access'
import { AJ_SHARE_LINK_INVALID_CODE } from '@/utils/constants'
import { parseId } from '@/utils'

import { PrintPreview } from '../components'
import { validatePrintContent } from '../runtime/template-safety'
import { parsePrintSample, summarizePrintSample } from '../runtime/print-sample'
import { PRINT_DATA_SET_MODES, buildPrintDataSetData } from '../runtime/print-data-set'

/**
 * 列印模板的預覽頁（隱藏路由 /report/aj/print/viewer?id=）：需要模板查詢或設計許可權。
 * 資料兩種來源：模板關聯了資料集時，按模板已儲存的關聯與頁面上的查詢條件由服務端取數（不能換資料集）；
 * 或頁面裡的樣例 JSON（不儲存、不發後端）。同一份資料交給 HiPrint 預覽、列印、下載 PDF；執行時取部署配置，未配置時拒絕載入
 */
defineOptions({ name: 'ReportAjPrintViewer' })

const props = defineProps({
  // 匿名分享訪問令牌，傳入時使用匿名介面、只讀展示
  shareToken: {
    type: String,
    default: ''
  },
  // 模板名稱（分享資訊裡的報表名稱），取到模板前先顯示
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

const SOURCE = { DATA_SET: 'dataSet', SAMPLE: 'sample' } as const // 資料來源

const route = useRoute()
const message = useMessage()

const shareName = ref(props.fileName) // 分享：模板名稱，取到模板後換成服務端返回的

const template = ref<AjPrintRespVO>()
const content = ref<PrintContent>()
const data = ref<PrintSampleData>()
const loadError = ref('')
const sampleText = ref('{}')
const previewLoading = ref(false)
const pdfLoading = ref(false)
const rendered = ref(false)
const renderKey = ref(0)
const state = ref<{ pageCount: number }>()
const previewRef = ref<InstanceType<typeof PrintPreview>>()
const source = ref<(typeof SOURCE)[keyof typeof SOURCE]>(SOURCE.SAMPLE)
const dataSet = ref<AjDataSetCodeRespVO | null>(null) // 模板關聯的資料集：欄位、查詢引數
const dataSetLoading = ref(false)
const dataSetParams = ref<
  { name: string; value: string; description?: string; required?: boolean }[]
>([])
const dataSetMode = ref<PrintDataSetMode>('single')
const emptyResult = ref(false) // 上一次查詢沒有資料

const title = computed(() => {
  if (props.shareToken) {
    return shareName.value || '列印模板'
  }
  return template.value ? `${template.value.name}（${template.value.code}）` : '列印模板預覽'
})
const rowSummary = computed(() => summarizePrintSample(data.value))
const dataSetReady = computed(
  () => source.value !== SOURCE.DATA_SET || (!dataSetLoading.value && !!dataSet.value)
) // 按資料集取數時需等資料集載入完且可用；樣例 JSON 不受影響

/** 樣例、查詢條件變化或解析失敗時清掉舊預覽，避免列印、下載的不是當前資料 */
function clearPreview() {
  data.value = undefined
  rendered.value = false
  state.value = undefined
  emptyResult.value = false
}

/** 換模板：清掉舊模板的狀態與預覽 */
function resetTemplate() {
  clearPreview()
  template.value = undefined
  content.value = undefined
  loadError.value = ''
  sampleText.value = '{}'
  previewLoading.value = false
  pdfLoading.value = false
  source.value = SOURCE.SAMPLE
  dataSet.value = null
  dataSetLoading.value = false
  dataSetParams.value = []
  dataSetMode.value = 'single'
}

/** 載入模板關聯的資料集：查詢條件的預設值為資料集的示例值 */
async function loadDataSet(id: number) {
  dataSetLoading.value = true
  try {
    dataSet.value = (await getPrintDataSet(id)) || null
    dataSetParams.value = (dataSet.value?.dataSetParams || []).map((param) => ({
      name: param.name,
      value: param.sampleValue ?? '',
      description: param.description,
      required: param.required
    }))
  } catch {
    dataSet.value = null // 介面錯誤宿主已提示
  } finally {
    dataSetLoading.value = false
  }
}

/**
 * 按模板關聯的資料集取數：資料集只由服務端按模板確定，這裡只傳查詢條件；
 * 帶上開啟時的版本號，模板在別處被修改（如改綁資料集）後服務端拒絕，提示重新開啟，不按舊版式取新資料
 */
async function fetchDataSetData() {
  const setCode = template.value!.setCode!
  const values = Object.fromEntries(dataSetParams.value.map((param) => [param.name, param.value]))
  const rows = await getPrintData({
    id: template.value!.id!,
    version: template.value!.version ?? 0,
    setParam: JSON.stringify({ [setCode]: values })
  })
  return buildPrintDataSetData(rows, dataSetMode.value)
}

/** 載入模板 */
async function loadTemplate() {
  const id = parseId(route.query.id)
  if (!id) {
    loadError.value = '缺少模板編號'
    return
  }
  try {
    const result = await getPrint(id)
    if (!result) {
      loadError.value = '列印模板不存在'
      return
    }
    template.value = result
    // 關聯了資料集時預設按資料集取數
    if (result.setCode) {
      source.value = SOURCE.DATA_SET
      loadDataSet(id)
    }
    // 校驗內容：不合法時在側欄提示，不渲染
    content.value = validatePrintContent(JSON.parse(result.content || '{}'))
  } catch (error: any) {
    loadError.value = `模板內容無法預覽：${error?.message || String(error)}`
  }
}

/** 預覽：按資料集取數，或按樣例 */
async function handlePreview() {
  if (!template.value || !content.value || previewLoading.value || pdfLoading.value) {
    return
  }
  if (!dataSetReady.value) {
    return
  }
  // 先清掉舊預覽，樣例不合法時提示原因
  clearPreview()
  let sample: PrintSampleData | undefined
  if (source.value === SOURCE.SAMPLE) {
    try {
      sample = parsePrintSample(sampleText.value)
    } catch (error: any) {
      message.error(error?.message || String(error))
      return
    }
  }
  previewLoading.value = true
  try {
    // 資料集：取數失敗時介面錯誤宿主已提示；沒有資料時不渲染，提示調整查詢條件
    if (source.value === SOURCE.DATA_SET) {
      sample = await fetchDataSetData()
      if (!sample) {
        emptyResult.value = true
        message.warning('查詢結果為空，沒有可列印的資料')
        return
      }
    }
    data.value = sample
    renderKey.value++
    await nextTick()
    await previewRef.value?.render()
  } finally {
    previewLoading.value = false
  }
}

/** 匿名請求：令牌失效時先換一次新令牌再重試一次；換不到則由分享頁切到失效狀態 */
async function withShareToken<T>(request: (token: string) => Promise<T>): Promise<T> {
  try {
    return await request(props.shareToken)
  } catch (error: any) {
    const invalid =
      String(error?.code) === AJ_SHARE_LINK_INVALID_CODE || /失效/.test(error?.message || '')
    if (!props.refreshToken || !invalid) {
      throw error
    }
    const token = await props.refreshToken()
    return await request(token)
  }
}

/** 分享：載入模板版式，模板關聯了資料集時再取數（單份方式），然後渲染；沒有資料時用空資料展示版式 */
async function loadShare() {
  previewLoading.value = true
  loadError.value = ''
  clearPreview()
  content.value = undefined
  try {
    const print = await withShareToken((token) => getSharePrint(token))
    if (!print || !print.content) {
      loadError.value = '列印模板不存在或還沒有儲存過內容'
      return
    }
    if (print.reportName) {
      shareName.value = print.reportName
    }
    let validated: PrintContent
    try {
      validated = validatePrintContent(JSON.parse(print.content))
    } catch (error: any) {
      loadError.value = `模板內容無法預覽：${error?.message || String(error)}`
      return
    }
    let rows: Record<string, any>[] = []
    if (print.dataSetBound) {
      rows = await withShareToken((token) => getSharePrintData(token, {}))
    }
    const built = buildPrintDataSetData(rows, 'single')
    emptyResult.value = !built
    content.value = validated
    data.value = built ?? {}
    renderKey.value++
    await nextTick()
    await previewRef.value?.render()
  } catch (error: any) {
    loadError.value = error?.message || '列印模板載入失敗'
  } finally {
    previewLoading.value = false
  }
}

/** 渲染完成：記錄頁數，放開列印與下載 */
function handleRendered(value: { pageCount: number }) {
  state.value = value
  rendered.value = true
}

/** 渲染失敗：錯誤由預覽元件展示，這裡只禁用列印與下載 */
function handleError() {
  rendered.value = false
}

/** 瀏覽器列印：未完成預覽或上一次列印未結束時提示 */
function handlePrint() {
  if (!previewRef.value?.print()) {
    message.warning('請先完成預覽，或等待上一次列印結束')
  }
}

/** 下載 PDF：點選時才載入 jspdf、canvg（PDF 專用宿主 iframe） */
async function handleDownloadPdf() {
  if (!previewRef.value || !template.value) {
    return
  }
  pdfLoading.value = true
  try {
    const result = await previewRef.value.downloadPdf(template.value.code)
    const failedCount = result?.failedImages?.length || 0
    if (failedCount > 0) {
      // 只提示數量，不展示圖片地址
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

/** 同一標籤頁換模板編號時元件複用：按新編號重新載入 */
watch(
  () => route.query.id,
  () => {
    if (props.shareToken) {
      return
    }
    resetTemplate()
    loadTemplate()
  }
)

/** 初始化：分享按令牌載入，後臺按路由的模板編號載入 */
onMounted(() => (props.shareToken ? loadShare() : loadTemplate()))
</script>

<template>
  <div class="aj-print-preview-page">
    <div class="aj-print-preview-page__toolbar">
      <div class="aj-print-preview-page__title">
        <Icon icon="ep:printer" class="mr-6px" />
        <span>{{ title }}</span>
      </div>
      <div class="flex items-center gap-8px">
        <ElButton
          v-if="!shareToken"
          :disabled="!content || !dataSetReady"
          :loading="previewLoading"
          type="primary"
          @click="handlePreview"
        >
          <Icon icon="ep:refresh" class="mr-5px" />
          {{ source === SOURCE.DATA_SET ? '查詢並預覽' : '按樣例預覽' }}
        </ElButton>
        <ElButton :disabled="!rendered || previewLoading" @click="handlePrint">
          <Icon icon="ep:printer" class="mr-5px" /> 瀏覽器列印
        </ElButton>
        <ElButton
          v-if="!shareToken"
          :disabled="!rendered || previewLoading"
          :loading="pdfLoading"
          @click="handleDownloadPdf"
        >
          <Icon icon="ep:download" class="mr-5px" /> 下載 PDF
        </ElButton>
      </div>
    </div>
    <div class="aj-print-preview-page__body">
      <div v-if="!shareToken" class="aj-print-preview-page__side">
        <ElAlert
          v-if="loadError"
          type="error"
          :title="loadError"
          :closable="false"
          show-icon
          class="mb-12px"
        />
        <template v-if="template">
          <!-- 資料來源：模板關聯了資料集時預設按資料集取數，樣例 JSON 試打照常可用 -->
          <ElRadioGroup
            v-if="template.setCode"
            v-model="source"
            size="small"
            :disabled="previewLoading || pdfLoading"
            @change="clearPreview"
          >
            <ElRadioButton :value="SOURCE.DATA_SET">資料集</ElRadioButton>
            <ElRadioButton :value="SOURCE.SAMPLE">樣例 JSON</ElRadioButton>
          </ElRadioGroup>
          <template v-if="source === SOURCE.DATA_SET">
            <div class="side-label">資料集</div>
            <div class="side-value">
              {{ dataSet ? `${dataSet.name}（${dataSet.code}）` : template.setCode }}
            </div>
            <ElAlert
              v-if="!dataSetLoading && !dataSet"
              type="warning"
              title="關聯的資料集不存在（可能已刪除），請在設計器裡重新選擇"
              :closable="false"
              show-icon
              class="mt-8px"
            />
            <template v-if="dataSetParams.length">
              <div class="side-label">查詢條件</div>
              <ElForm label-position="top" size="small" @submit.prevent>
                <ElFormItem
                  v-for="param in dataSetParams"
                  :key="param.name"
                  :label="param.description ? `${param.name}（${param.description}）` : param.name"
                  :required="param.required"
                  class="!mb-8px"
                >
                  <ElInput
                    v-model="param.value"
                    :disabled="previewLoading || pdfLoading"
                    @input="clearPreview"
                  />
                </ElFormItem>
              </ElForm>
            </template>
            <div class="side-label">列印方式</div>
            <ElRadioGroup
              v-model="dataSetMode"
              class="flex flex-col !items-start"
              :disabled="previewLoading || pdfLoading"
              @change="clearPreview"
            >
              <ElRadio v-for="item in PRINT_DATA_SET_MODES" :key="item.value" :value="item.value">
                {{ item.label }}
              </ElRadio>
            </ElRadioGroup>
          </template>
          <template v-else>
            <div class="side-label">
              樣例 JSON（物件為單份，物件陣列為批次；只在本頁使用，不儲存、不發後端）
            </div>
            <!-- 預覽渲染、PDF 生成期間暫時禁用編輯：進行中的任務不能被中途取消，避免改了樣例後舊任務結束時誤解鎖 -->
            <ElInput
              v-model="sampleText"
              type="textarea"
              :rows="12"
              :disabled="previewLoading || pdfLoading"
              @input="clearPreview"
            />
          </template>
          <div class="side-label">{{ source === SOURCE.DATA_SET ? '查詢結果' : '樣例資料' }}</div>
          <div class="side-value">{{ emptyResult ? '查詢結果為空' : rowSummary }}</div>
          <div class="side-label">頁數</div>
          <div class="side-value">{{ state?.pageCount }}</div>
          <div class="side-tip">
            {{
              source === SOURCE.DATA_SET
                ? '按模板已儲存的資料集與左側查詢條件取數；預覽、列印、下載 PDF 用同一次查詢結果，改了條件需重新預覽。'
                : '預覽、列印、下載 PDF 用同一份樣例資料，不向後端取數。'
            }}
            瀏覽器列印無法得知使用者是否真的列印；下載的 PDF 是柵格圖片，文字不可選。
          </div>
        </template>
      </div>
      <div v-loading="!!shareToken && previewLoading" class="aj-print-preview-page__canvas">
        <!-- 分享：沒有側欄，載入失敗、沒有資料的提示放在預覽上方 -->
        <template v-if="shareToken">
          <ElAlert
            v-if="loadError"
            class="mb-12px"
            type="error"
            :title="loadError"
            :closable="false"
            show-icon
          >
            <ElButton size="small" type="primary" plain @click="loadShare">重試</ElButton>
          </ElAlert>
          <ElAlert
            v-else-if="emptyResult"
            class="mb-12px"
            type="info"
            title="沒有可展示的資料，當前只顯示模板版式"
            :closable="false"
            show-icon
          />
        </template>
        <PrintPreview
          v-if="content && data"
          ref="previewRef"
          :key="renderKey"
          class="min-h-0 flex-1"
          :content="content"
          :data="data"
          @rendered="handleRendered"
          @error="handleError"
        />
        <ElEmpty
          v-else-if="!shareToken"
          :description="
            source === SOURCE.DATA_SET
              ? emptyResult
                ? '查詢結果為空，沒有可列印的資料，請調整查詢條件'
                : '填寫左側查詢條件後點選「查詢並預覽」'
              : '編輯左側樣例 JSON 後點選「按樣例預覽」'
          "
        />
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
// 整頁兩欄：左側樣例與統計、右側預覽，各自滾動
.aj-print-preview-page {
  display: flex;
  height: 100vh;
  flex-direction: column;
  background: var(--el-bg-color-page);

  &__toolbar {
    display: flex;
    height: 52px;
    padding: 0 16px;
    background: var(--el-bg-color);
    border-bottom: 1px solid var(--el-border-color-light);
    align-items: center;
    justify-content: space-between;
  }

  &__title {
    display: flex;
    font-size: 15px;
    font-weight: 600;
    align-items: center;
  }

  &__body {
    display: flex;
    min-height: 0;
    flex: 1;
  }

  &__side {
    width: 300px;
    padding: 12px 16px;
    overflow: auto;
    background: var(--el-bg-color);
    border-right: 1px solid var(--el-border-color-light);
  }

  &__canvas {
    display: flex;
    min-width: 0;
    padding: 12px;
    flex: 1;
    flex-direction: column;
  }
}

.side-label {
  margin: 12px 0 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.side-value {
  font-size: 13px;
  word-break: break-all;
}

.side-tip {
  margin-top: 16px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}
</style>
