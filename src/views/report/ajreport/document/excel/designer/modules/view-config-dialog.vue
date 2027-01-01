<!--
 * Excel 報表的檢視設定（上游跟進 UP-F01、UP-F03、UP-F04）：查詢引數的中文標籤、控制元件型別、字典或固定選項、預設值，
 * 匯出與列印的 A4 紙張方向，檢視器隱藏行號列標、空白區域。確定後只改設計器裡的設定，隨“儲存”寫入報表。
 !-->
<script lang="ts" setup>
import type { DictTypeVO } from '@/api/system/dict/dict.type'
import type { AjDataSetCodeRespVO } from '@/api/report/ajreport/data-set'
import type { AjExcelParamConfig, AjExcelViewConfig } from '../../components/view-config'

import { getSimpleDictTypeList } from '@/api/system/dict/dict.type'
import { AJ_EXCEL_PARAM_TYPE } from '@/utils/constants'
import { AJ_EXCEL_PAGE_ORIENTATION, AJ_EXCEL_PAGE_SIZES } from '@/views/report/ajreport/utils'

defineOptions({ name: 'AjExcelViewConfigDialog' })

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    config: AjExcelViewConfig // 當前檢視設定
    dataSets: AjDataSetCodeRespVO[] // 可編輯引數的資料集（不含不可選的）
    sheets?: { id: string; name: string; hidden?: boolean }[] // 工作簿裡的工作表，展示分頁選擇用（隱藏的不列出）
  }>(),
  { sheets: () => [] }
)
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: [config: AjExcelViewConfig]
}>()

/** 表格的一行：一個資料集引數的設定 */
interface ParamRow {
  setCode: string
  name: string
  sampleValue: string
  label: string
  type: string
  multiple: boolean
  dictType: string
  optionsText: string
  defaultValue: string
}

const pageOrientation = ref('') // 空串為不設定
const hideHeaders = ref(false)
const hideBlank = ref(false)
const paginationEnabled = ref(false)
const paginationSheetId = ref<string | undefined>(undefined) // 為空時是第一個可見的工作表
const paginationHeaderRows = ref(1)
const paginationPageSize = ref<number>(AJ_EXCEL_PAGE_SIZES[0])
const rows = ref<ParamRow[]>([])
const dictTypes = ref<DictTypeVO[]>([])

/**
 * 展示分頁可選的工作表：去掉已隱藏的。檢視器只分頁可見的工作表，選了隱藏的會落到第一個可見的工作表上，
 * 見 sheetPagination#resolvePagedSheetId
 */
const visibleSheets = computed(() => props.sheets.filter((sheet) => !sheet.hidden))

/** 開啟時按當前設定與資料集引數重建表單；顯示名稱沒有設定時用引數描述 */
function reset() {
  const config = props.config
  pageOrientation.value = config.pageOrientation ?? ''
  hideHeaders.value = !!config.hideHeaders
  hideBlank.value = !!config.hideBlank
  paginationEnabled.value = !!config.pagination?.enabled
  // 選過的工作表已被刪除或隱藏時回到「第一個可見的工作表」，同檢視器的實際分頁；拿不到工作表列表時原樣保留
  const sheetId = config.pagination?.sheetId
  paginationSheetId.value =
    sheetId && (!props.sheets.length || visibleSheets.value.some((sheet) => sheet.id === sheetId))
      ? sheetId
      : undefined
  paginationHeaderRows.value = config.pagination?.headerRows ?? 1
  paginationPageSize.value = config.pagination?.pageSize ?? AJ_EXCEL_PAGE_SIZES[0]
  rows.value = props.dataSets.flatMap((dataSet) =>
    (dataSet.dataSetParams ?? []).map((param) => {
      const item = config.params?.[dataSet.code]?.[param.name] ?? {}
      return {
        setCode: dataSet.code,
        name: param.name,
        sampleValue: param.sampleValue == null ? '' : String(param.sampleValue),
        label: item.label ?? param.description ?? '',
        type: item.type ?? AJ_EXCEL_PARAM_TYPE.TEXT,
        multiple: !!item.multiple,
        dictType: item.dictType ?? '',
        optionsText: (item.options ?? [])
          .map((option) => option.value + '=' + option.label)
          .join('\n'),
        defaultValue: item.defaultValue ?? ''
      }
    })
  )
  if (!dictTypes.value.length) {
    // 字典型別只用於選擇；讀不到時仍可用固定選項
    getSimpleDictTypeList()
      .then((list) => (dictTypes.value = list ?? []))
      .catch(() => {})
  }
}

/** 每次開啟都按當前設定重建表單。不用 el-dialog 的 open 事件：元件按需載入，首次掛載時已是開啟狀態，不會觸發 open */
watch(
  () => props.modelValue,
  (visible) => visible && reset(),
  { immediate: true }
)

/** 固定選項文字轉成選項：每行「值=顯示名」，沒有等號時顯示名同值 */
function parseOptions(text: string) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line)
    .map((line) => {
      const index = line.indexOf('=')
      const value = index < 0 ? line : line.slice(0, index).trim()
      return { value, label: index < 0 ? line : line.slice(index + 1).trim() || value }
    })
}

/** 確定：只寫入與預設不同的欄位；不可選資料集的引數設定原樣保留 */
function confirm() {
  const params: Record<string, Record<string, AjExcelParamConfig>> = {}
  const editableCodes = new Set(props.dataSets.map((dataSet) => dataSet.code))
  for (const [setCode, group] of Object.entries(props.config.params ?? {})) {
    if (!editableCodes.has(setCode)) {
      params[setCode] = group
    }
  }
  for (const row of rows.value) {
    const item: AjExcelParamConfig = {}
    if (row.label.trim()) {
      item.label = row.label.trim()
    }
    if (row.type !== AJ_EXCEL_PARAM_TYPE.TEXT) {
      item.type = row.type
    }
    if (row.type === AJ_EXCEL_PARAM_TYPE.SELECT) {
      if (row.multiple) {
        item.multiple = true
      }
      if (row.dictType) {
        item.dictType = row.dictType
      } else {
        item.options = parseOptions(row.optionsText)
      }
    }
    if (row.defaultValue.trim()) {
      item.defaultValue = row.defaultValue.trim()
    }
    if (Object.keys(item).length) {
      ;(params[row.setCode] ??= {})[row.name] = item
    }
  }
  const config: AjExcelViewConfig = {}
  if (Object.keys(params).length) {
    config.params = params
  }
  if (pageOrientation.value) {
    config.pageOrientation = pageOrientation.value
  }
  if (hideHeaders.value) {
    config.hideHeaders = true
  }
  if (hideBlank.value) {
    config.hideBlank = true
  }
  if (paginationEnabled.value) {
    config.pagination = {
      enabled: true,
      headerRows: paginationHeaderRows.value ?? 0,
      pageSize: paginationPageSize.value
    }
    if (paginationSheetId.value) {
      config.pagination.sheetId = paginationSheetId.value
    }
  }
  emit('confirm', config)
  emit('update:modelValue', false)
}
</script>

<template>
  <ElDialog
    :model-value="modelValue"
    title="檢視設定"
    width="980px"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <ElForm label-width="110px">
      <ElFormItem label="紙張方向">
        <ElRadioGroup v-model="pageOrientation">
          <ElRadio value="">不設定</ElRadio>
          <ElRadio :value="AJ_EXCEL_PAGE_ORIENTATION.PORTRAIT">A4 縱向</ElRadio>
          <ElRadio :value="AJ_EXCEL_PAGE_ORIENTATION.LANDSCAPE">A4 橫向</ElRadio>
        </ElRadioGroup>
        <div class="w-full text-12px text-[#909399]">
          用於匯出 Excel 的頁面設定、匯出 PDF 與列印；選擇後寬度縮放為一頁，超出的行分頁
        </div>
      </ElFormItem>
      <ElFormItem label="檢視器">
        <ElCheckbox v-model="hideHeaders">隱藏行號、列標</ElCheckbox>
        <ElCheckbox v-model="hideBlank">隱藏內容以外的空白行列</ElCheckbox>
      </ElFormItem>
      <!-- 展示分頁（上游跟進 AF.23）：檢視器把一個工作表按行切頁顯示，表頭行每頁重複；匯出、列印仍是完整工作簿 -->
      <ElFormItem label="展示分頁">
        <ElCheckbox v-model="paginationEnabled">檢視器分頁顯示</ElCheckbox>
        <template v-if="paginationEnabled">
          <span class="ml-16px mr-8px">工作表</span>
          <ElSelect
            v-model="paginationSheetId"
            class="!w-160px"
            placeholder="第一個可見的工作表"
            clearable
          >
            <ElOption
              v-for="sheet in visibleSheets"
              :key="sheet.id"
              :label="sheet.name"
              :value="sheet.id"
            />
          </ElSelect>
          <span class="ml-16px mr-8px">表頭行數</span>
          <ElInputNumber
            v-model="paginationHeaderRows"
            class="!w-100px"
            :min="0"
            :max="100"
            controls-position="right"
          />
          <span class="ml-16px mr-8px">每頁行數</span>
          <ElSelect v-model="paginationPageSize" class="!w-100px">
            <ElOption v-for="size in AJ_EXCEL_PAGE_SIZES" :key="size" :label="size" :value="size" />
          </ElSelect>
        </template>
        <div class="w-full text-12px text-[#909399]">
          隻影響檢視器：表頭行（從第 1 行起）每頁重複顯示，其後的行按行數切頁，最後一頁含表尾；
          其他工作表不分頁、仍可切換檢視；匯出、列印仍是完整工作簿
        </div>
      </ElFormItem>
    </ElForm>
    <ElTable :data="rows" max-height="50vh" empty-text="已加入的資料集沒有查詢引數">
      <ElTableColumn label="資料集" prop="setCode" width="120" show-overflow-tooltip />
      <ElTableColumn label="引數" prop="name" width="100" show-overflow-tooltip />
      <ElTableColumn label="顯示名稱" width="130">
        <template #default="{ row }">
          <ElInput v-model="row.label" :placeholder="row.name" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="控制元件" width="130">
        <template #default="{ row }">
          <ElSelect v-model="row.type">
            <ElOption label="文字" :value="AJ_EXCEL_PARAM_TYPE.TEXT" />
            <ElOption label="數字" :value="AJ_EXCEL_PARAM_TYPE.NUMBER" />
            <ElOption label="日期" :value="AJ_EXCEL_PARAM_TYPE.DATE" />
            <ElOption label="日期時間" :value="AJ_EXCEL_PARAM_TYPE.DATETIME" />
            <ElOption label="下拉" :value="AJ_EXCEL_PARAM_TYPE.SELECT" />
          </ElSelect>
        </template>
      </ElTableColumn>
      <ElTableColumn label="下拉選項" min-width="240">
        <template #default="{ row }">
          <template v-if="row.type === AJ_EXCEL_PARAM_TYPE.SELECT">
            <ElCheckbox v-model="row.multiple">多選</ElCheckbox>
            <ElSelect
              v-model="row.dictType"
              class="!w-full"
              placeholder="字典型別（不選則用固定選項）"
              clearable
              filterable
            >
              <ElOption
                v-for="dictType in dictTypes"
                :key="dictType.type"
                :label="dictType.name + '（' + dictType.type + '）'"
                :value="dictType.type"
              />
            </ElSelect>
            <ElInput
              v-if="!row.dictType"
              v-model="row.optionsText"
              class="mt-4px"
              type="textarea"
              :rows="2"
              placeholder="固定選項，每行一個：值=顯示名"
            />
          </template>
        </template>
      </ElTableColumn>
      <ElTableColumn label="預設值" width="140">
        <template #default="{ row }">
          <ElInput v-model="row.defaultValue" :placeholder="row.sampleValue" />
        </template>
      </ElTableColumn>
    </ElTable>
    <div class="mt-8px text-12px text-[#909399]">
      預設值不填時用資料集引數的示例值；多選的預設值用英文逗號分隔。確定後點選工具欄的“儲存”生效
    </div>
    <template #footer>
      <ElButton @click="emit('update:modelValue', false)">取 消</ElButton>
      <ElButton type="primary" @click="confirm">確 定</ElButton>
    </template>
  </ElDialog>
</template>
