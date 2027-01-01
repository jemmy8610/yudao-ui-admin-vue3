<!-- 資料集新增和編輯表單 -->
<script lang="ts" setup>
import type {
  AjDataSetParam,
  AjDataSetRespVO,
  AjDataSetSaveReqVO,
  AjDataSetTransform
} from '@/api/report/ajreport/data-set'
import type { AjDataSourceRespVO } from '@/api/report/ajreport/data-source'
import type { AjDataSourceFamily } from '@/utils/constants'
import type { SqlParamHint } from '@/views/report/ajreport/utils'
import type { FormInstance, FormRules } from 'element-plus'

import {
  createDataSet,
  getDataSet,
  testDataSet,
  updateDataSet
} from '@/api/report/ajreport/data-set'
import { getIntDictOptions } from '@/utils/dict'
import {
  AJ_CODE_PATTERN,
  AJ_DATA_SET_CACHE_TIME_MAX,
  AJ_DATA_SET_TYPE,
  AJ_DATA_SOURCE_FAMILY,
  AJ_HTTP_DATA_SOURCE_TYPES,
  AJ_MONGODB_DATA_SOURCE_TYPES,
  AJ_PAGE_PARAM_NAMES,
  AJ_QUERY_MAX_LENGTH,
  AJ_REDIS_DATA_SOURCE_TYPES,
  AJ_SAMPLE_RESULT_MAX_LENGTH,
  AJ_TRANSFORM_SCRIPT_MAX_LENGTH,
  AJ_VALIDATION_SCRIPT_MAX_LENGTH,
  CommonStatusEnum,
  DICT_TYPE
} from '@/utils/constants'
import {
  AJ_EDITOR_MODE,
  AJ_HTTP_METHOD_OPTIONS,
  AJ_LOGIN_PARAM_HINTS,
  AJ_MONGODB_QUERY_EXAMPLE,
  AJ_REDIS_QUERY_EXAMPLE
} from '@/views/report/ajreport/utils'

import { DataSourceSelect } from '../../data-source/components'
import DataSetParamTable from './param-table.vue'
import DataSetTransformList from './transform-list.vue'
import ScriptEditor from './script-editor.vue'

defineOptions({ name: 'ReportAjDataSetForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

/** 引數行：key 僅用於前端，nameLocked 表示分頁引數名不可改 */
type ParamRow = AjDataSetParam & { nameLocked?: boolean }
/** 轉換行：key 僅用於列表渲染，提交時去掉 */
type TransformRow = AjDataSetTransform & { key: number }
/** HTTP 資料集請求，存成 query 的 JSON 字串 */
interface HttpConfig {
  apiUrl: string
  method: string
  header: string
  body: string
  raw?: string // 原文：query 不是標準 JSON 物件（AJ 的寬鬆寫法）時按原文編輯、儲存，不拆欄位
}

const HTTP_HEADER_PLACEHOLDER = 'JSON，如 {"Content-Type":"application/json"}'
const DEFAULT_HTTP_HEADER = '{"Content-Type":"application/json;charset=UTF-8"}'

/** 建立 HTTP 請求配置的初始值 */
function createHttpConfig(): HttpConfig {
  return {
    apiUrl: '',
    method: 'GET',
    header: DEFAULT_HTTP_HEADER,
    body: ''
  }
}

/** HTTP 請求欄位轉成可編輯的文字：AJ 的 header、body 可能存成 JSON 物件；null、缺失時用預設值 */
function toHttpText(value: unknown, defaultValue = ''): string {
  if (value === null || value === undefined) {
    return defaultValue
  }
  return typeof value === 'string' ? value : JSON.stringify(value)
}

/** 請求方式：去空格、轉大寫；為空時用 GET */
function normalizeHttpMethod(value: unknown): string {
  return toHttpText(value).trim().toUpperCase() || 'GET'
}

/** 是否標準 JSON 物件的文字 */
function isJsonObjectText(text: string): boolean {
  try {
    const value = JSON.parse(text)
    return value !== null && typeof value === 'object' && !Array.isArray(value)
  } catch {
    return false
  }
}

/**
 * 解析 HTTP 資料集的 query，拆到各欄位編輯。
 * 後端同 AJ 用 fastjson 寬鬆解析（單引號、鍵不帶引號等也合法），前端只認標準 JSON：
 * 解析不了或根不是物件時不拆欄位，保留原文按原文編輯、儲存，避免改名等操作把 query 清空。
 * 請求頭字串同理：AJ 的寬鬆寫法、未加引號的引數佔位符（如 {"X-Num":${num}}，後端先替換引數再解析）
 * 不是標準 JSON 物件時，也按原文編輯，不拆欄位
 */
function parseHttpConfig(query?: string): HttpConfig {
  if (!query || !query.trim()) {
    return {
      ...createHttpConfig(),
      header: ''
    }
  }
  let config: unknown
  try {
    config = JSON.parse(query)
  } catch {
    config = undefined
  }
  if (config === null || typeof config !== 'object' || Array.isArray(config)) {
    message.warning('HTTP 請求配置不是標準 JSON 物件，按原文編輯')
    return {
      ...createHttpConfig(),
      raw: query
    }
  }
  const { apiUrl, method, header, body } = config as Record<string, unknown>
  if (typeof header === 'string' && header.trim() && !isJsonObjectText(header)) {
    message.warning('HTTP 請求頭不是標準 JSON 物件，按原文編輯')
    return {
      ...createHttpConfig(),
      raw: query
    }
  }
  return {
    apiUrl: toHttpText(apiUrl),
    method: normalizeHttpMethod(method),
    header: toHttpText(header),
    body: toHttpText(body)
  }
}

/** 建立表單初始資料 */
function createFormData() {
  return {
    id: undefined as number | undefined,
    code: '',
    name: '',
    description: '',
    type: AJ_DATA_SET_TYPE.SQL,
    sourceCode: '',
    query: '',
    status: CommonStatusEnum.ENABLE,
    cacheTime: 0,
    version: undefined as number | undefined,
    http: createHttpConfig()
  }
}

const dialogVisible = ref(false)
const isUpdate = ref(false) // 開啟時按入口編號確定，詳情未返回或載入失敗時仍按編輯處理
const title = computed(
  () => `${isUpdate.value ? '編輯' : '新增'}資料集${isSql.value ? '（SQL）' : '（HTTP）'}`
)
const formLoading = ref(false)
const formData = ref(createFormData())
const formRef = ref<FormInstance>()
const activeTab = ref('params')
const params = ref<ParamRow[]>([])
const transforms = ref<TransformRow[]>([])

const isSql = computed(() => formData.value.type === AJ_DATA_SET_TYPE.SQL)
const dataSources = ref<AjDataSourceRespVO[]>([]) // 資料來源精簡列表，由資料來源下拉載入後回傳

/** 所選資料來源的執行方式：jdbc、http、mongodb、redis；未選擇、或不在精簡列表裡（如已停用）時為 undefined，只給通用說明 */
const sourceFamily = computed<AjDataSourceFamily | undefined>(() => {
  const type = dataSources.value.find((item) => item.code === formData.value.sourceCode)?.type
  if (!type) {
    return undefined
  }
  if (AJ_MONGODB_DATA_SOURCE_TYPES.includes(type)) {
    return AJ_DATA_SOURCE_FAMILY.MONGODB
  }
  if (AJ_REDIS_DATA_SOURCE_TYPES.includes(type)) {
    return AJ_DATA_SOURCE_FAMILY.REDIS
  }
  return AJ_HTTP_DATA_SOURCE_TYPES.includes(type)
    ? AJ_DATA_SOURCE_FAMILY.HTTP
    : AJ_DATA_SOURCE_FAMILY.JDBC
})

/** MongoDB、Redis 資料來源的查詢配置示例；其餘為 undefined，按 SQL 編輯 */
const queryExample = computed(() => {
  if (sourceFamily.value === AJ_DATA_SOURCE_FAMILY.MONGODB) {
    return AJ_MONGODB_QUERY_EXAMPLE
  }
  if (sourceFamily.value === AJ_DATA_SOURCE_FAMILY.REDIS) {
    return AJ_REDIS_QUERY_EXAMPLE
  }
  return undefined
})
const queryLabel = computed(() => (queryExample.value ? '查詢配置' : '查詢SQL'))

/** SQL 編輯器下方的說明：按所選資料來源的執行方式；型別未知時只給通用說明，不提登入使用者變數 */
const sqlEditorTip = computed(() => {
  if (sourceFamily.value === AJ_DATA_SOURCE_FAMILY.JDBC) {
    return (
      '輸入 $ 插入引數：普通引數按值繫結；型別為 sql 的引數由校驗指令碼返回 SQL 片段，需指令碼許可權配置；' +
      "登入使用者變數 ${loginUserId}、'${loginUsername}'、'${loginNickname}'、in (${loginRoleCodes}) 由服務端寫入；" +
      '標識欄位（如超出 JS 安全整數的 BIGINT 編號）在 SQL 裡轉成文字取數：MySQL 用 CAST(id AS CHAR)，' +
      'Oracle 用 CAST(id AS VARCHAR2(40))；測量、公式欄位保持資料庫數值'
    )
  }
  if (sourceFamily.value === AJ_DATA_SOURCE_FAMILY.MONGODB) {
    return (
      'JSON 查詢配置，只讀 find：collection 必填，filter、projection、sort 為物件，limit 為正整數；不支援 runCommand、聚合、$where 等指令碼。' +
      '引數寫在引號裡，整體是 "${引數}" 時按引數值的型別繫結（數字、文字、布林及其陣列），混寫時按文字替換；分頁時沒有 sort 則按 _id 排序'
    )
  }
  if (sourceFamily.value === AJ_DATA_SOURCE_FAMILY.REDIS) {
    return (
      'JSON 查詢配置，只讀單個 key：dataType 為 string、list、hash、set、zset，key 必填，hash 可加 field，zset 可加 reverse。' +
      'key、field 裡的 ${引數} 按文字替換；每個值一行，JSON 物件取其欄位，否則為 {"value": 值}，hash 行帶 field，zset 行帶 score'
    )
  }
  if (sourceFamily.value === AJ_DATA_SOURCE_FAMILY.HTTP) {
    return (
      '輸入 $ 插入引數：所選資料來源經 HTTP 請求執行（如 Elasticsearch SQL），引數值按文字替換進語句，不繫結、不轉義；' +
      '型別為 sql 的引數同樣替換為校驗指令碼的返回值；不提供登入使用者變數'
    )
  }
  return (
    '輸入 $ 插入引數：關係型資料庫資料來源的普通引數按值繫結，型別為 sql 的引數由校驗指令碼返回 SQL 片段（需指令碼許可權配置）；' +
    'HTTP 類資料來源（如 Elasticsearch SQL）按文字替換。選擇資料來源後顯示對應說明'
  )
})

const DYNAMIC_SQL_TIP =
  '動態 SQL：第一行寫 --#dynamic 開啟；--#if 引數（--#if !引數 為沒有值）、--#elseif、--#else、--#end ' +
  '按引數有沒有值保留對應的 SQL，可巢狀；--#for 項 in 列表引數 join , 按列表每一項重複，迴圈裡的 ${項} 同樣按值繫結。' +
  'null、空串、空列表算沒有值，0、false 算有值' // 關係型資料庫資料來源的動態 SQL 寫法說明（後端 AjSqlTemplate）

/**
 * 關係型資料庫資料來源的動態 SQL 示例（後端 AjSqlTemplate）：status 有值時按狀態過濾，否則沒傳 includeClosed 時排除已關閉；
 * minAmount 有值時按最低金額過濾，否則只取金額大於 0 的；ids（陣列或逗號分隔文字）有值時按 id 列表過濾，沒有值時整段不出現。
 * 只用常量比較，不用 current_date 等各庫寫法不同的函式
 */
const DYNAMIC_SQL_EXAMPLE = `--#dynamic
select id, status, amount, create_time from t_order
where 1 = 1
--#if status
  and status = \${status}
--#elseif !includeClosed
  and status <> 'closed'
--#end
--#if minAmount
  and amount >= \${minAmount}
--#else
  and amount > 0
--#end
--#if ids
  and id in (
  --#for item in ids join ,
    \${item}
  --#end
  )
--#end`

const MYBATIS_SQL_TIP =
  'MyBatis 標籤（相容 AJ-Report Pro 模板）：含 <if>、<where>、<trim>、<choose>、<foreach>、<bind> 或 #{引數} 時按標籤展開；' +
  'test 只支援引數、字面量、比較、and/or/not 與 size()、length()、isEmpty()、trim()，不能呼叫其他方法或類；' +
  '#{引數} 只寫引數名或 引數名.屬性，原樣繫結；不支援 jdbcType、typeHandler 等引數對映選項，逗號後的寫法不生效；' +
  '${引數} 仍按上面的規則繫結，值都不會拼進 SQL；小於號可直接寫，也可寫 &lt;' // 關係型資料庫資料來源的 MyBatis 動態標籤說明（後端 AjSqlXmlTemplate，相容 AJ-Report Pro 模板）

const MYBATIS_SQL_EXAMPLE = `select id, status, amount from t_order
<where>
  <if test="status != null and status != ''">and status = #{status}</if>
  <if test="minAmount != null">and amount >= #{minAmount}</if>
  <if test="ids != null and ids.size() > 0">
    and id in <foreach collection="ids" item="id" open="(" separator="," close=")">#{id}</foreach>
  </if>
  <choose>
    <when test="mine == 'yes'">and owner = #{loginUsername}</when>
    <otherwise>and amount > 0</otherwise>
  </choose>
</where>` // MyBatis 動態標籤示例：可選條件、空列表不過濾、登入使用者變數（合成的表名、欄位名）

const CACHE_TIME_TIP =
  '0 為不快取。只對關係型資料庫資料來源、不含 JS/Groovy 指令碼的資料集，在後臺登入使用者取數時生效；' +
  '按租戶、登入使用者與角色、引數、分頁分別快取，修改資料集或資料來源後失效。測試預覽、匿名分享不走快取' // 結果快取說明

const GENERIC_PARAM_USAGE = {
  value: '關係型資料庫資料來源按值繫結（?）；HTTP 類資料來源（如 Elasticsearch SQL）按文字替換',
  fragment:
    '引數型別為 sql 時：關係型資料庫資料來源把校驗指令碼返回的文字作為 SQL 片段拼入，只有指令碼許可權能配置；HTTP 類資料來源按文字替換'
} // 資料來源型別未知時的引數寫法說明：不按某一種執行方式下結論
const HTTP_PARAM_USAGE =
  '按文字替換進語句，不繫結、不轉義；引數型別為 sql 時同樣替換為校驗指令碼的返回值' // HTTP 類資料來源的引數寫法說明：所有引數（含型別為 sql 的校驗指令碼返回值）都按文字替換

/**
 * SQL 編輯器的引數補全：查詢參數列格裡的引數（含尚未寫進 SQL、尚未儲存的），隨表格的增刪改即時更新。
 * 關係型資料庫：型別為 sql 的是 SQL 片段（校驗指令碼返回的文字拼入，需指令碼許可權配置），其餘是值引數，再加登入使用者變數；
 * HTTP 類資料來源：引數都按文字替換，後端不寫入登入使用者變數；資料來源型別未知：通用說明，不提示登入使用者變數
 */
const sqlParamHints = computed<SqlParamHint[]>(() => {
  const family = sourceFamily.value
  const hints = params.value
    .filter((row) => row.name?.trim())
    .map((row): SqlParamHint => {
      const kind = row.type?.trim().toLowerCase() === 'sql' ? 'fragment' : 'value'
      return {
        name: row.name.trim(),
        kind: family === AJ_DATA_SOURCE_FAMILY.HTTP ? 'value' : kind,
        description: row.description || undefined,
        usage:
          family === AJ_DATA_SOURCE_FAMILY.HTTP
            ? HTTP_PARAM_USAGE
            : family
              ? undefined
              : GENERIC_PARAM_USAGE[kind]
      }
    })
  return family === AJ_DATA_SOURCE_FAMILY.JDBC ? [...hints, ...AJ_LOGIN_PARAM_HINTS] : hints
})

const formRules = reactive<FormRules>({
  code: [
    { required: true, message: '資料集編碼必填', trigger: 'blur' },
    { max: 50, message: '不超過50個字元', trigger: 'blur' },
    { pattern: AJ_CODE_PATTERN, message: '英文字母、數字或下劃線', trigger: 'blur' }
  ],
  name: [
    { required: true, whitespace: true, message: '資料集名稱必填', trigger: 'blur' },
    { max: 100, message: '不超過100個字元', trigger: 'blur' }
  ],
  description: [{ max: 255, message: '不超過255個字元', trigger: 'blur' }],
  sourceCode: [{ required: true, message: '資料來源必選', trigger: 'change' }],
  query: [
    { required: true, whitespace: true, message: '查詢內容必填', trigger: 'blur' },
    { max: AJ_QUERY_MAX_LENGTH, message: `不超過${AJ_QUERY_MAX_LENGTH}個字元`, trigger: 'blur' }
  ],
  'http.apiUrl': [{ required: true, whitespace: true, message: '請求路徑必填', trigger: 'blur' }],
  'http.raw': [
    { required: true, whitespace: true, message: '請求配置必填', trigger: 'blur' },
    { max: AJ_QUERY_MAX_LENGTH, message: `不超過${AJ_QUERY_MAX_LENGTH}個字元`, trigger: 'blur' }
  ],
  'http.header': [
    {
      validator: (_rule, value: unknown, callback) => {
        if (typeof value !== 'string' || !value.trim()) {
          return callback()
        }
        const text = value.trim()
        try {
          const header = JSON.parse(text)
          if (header === null || typeof header !== 'object' || Array.isArray(header)) {
            return callback(new Error('請求頭必須是 JSON 物件'))
          }
          callback()
        } catch {
          // 不是標準 JSON 但形如 {…} 的（AJ 寬鬆寫法、引數佔位符）放行，由後端替換引數後按 AJ 解析
          if (text.startsWith('{') && text.endsWith('}')) {
            return callback()
          }
          callback(new Error('請求頭不是合法的 JSON'))
        }
      },
      trigger: 'blur'
    }
  ]
})

/** 重置表單與明細 */
function resetForm() {
  formData.value = createFormData()
  params.value = []
  transforms.value = []
  activeTab.value = 'params'
  testing.value = false
  testResultText.value = '[]'
  testResultError.value = ''
  testColumns.value = []
  testPassed.value = false
  formRef.value?.clearValidate()
}

/** 生成資料集編碼：新增時可用，格式同複製資料集（字首 + 時間戳），滿足編碼規則 */
async function generateCode() {
  formData.value.code = 'dataset_' + Date.now()
  await formRef.value?.validateField('code', () => undefined)
}

/** 開啟彈窗：新增時指定資料集型別（sql、http）；修改時按 id 取詳情 */
async function open(id?: number, dataSetType?: string) {
  dialogVisible.value = true
  isUpdate.value = !!id
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      fillForm(await getDataSet(id))
    } finally {
      formLoading.value = false
    }
  } else {
    formData.value.type =
      dataSetType === AJ_DATA_SET_TYPE.HTTP ? AJ_DATA_SET_TYPE.HTTP : AJ_DATA_SET_TYPE.SQL
  }
  // 修改時測試結果要重新跑；填充資料觸發的失效監聽放到下一輪，這裡再確認一次
  await nextTick()
  testPassed.value = false
}

let rowKey = 0

/** 生成引數行的 key */
function nextKey() {
  return ++rowKey
}

/** 詳情回填 */
function fillForm(data: AjDataSetRespVO) {
  // HTTP 型別的 query 是請求配置 JSON，拆到 http 欄位編輯
  const isHttp = data.type === AJ_DATA_SET_TYPE.HTTP
  const http = isHttp ? parseHttpConfig(data.query) : createHttpConfig()
  formData.value = {
    ...createFormData(),
    ...data,
    description: data.description ?? '',
    sourceCode: data.sourceCode ?? '',
    cacheTime: data.cacheTime ?? 0,
    query: isHttp ? '' : (data.query ?? ''),
    http
  }
  params.value = (data.params ?? []).map((item) => ({
    ...item,
    validationScript: item.validationScript ?? '',
    required: item.required === true,
    nameLocked: AJ_PAGE_PARAM_NAMES.includes(item.name)
  }))
  transforms.value = (data.transforms ?? []).map((item) => ({
    ...item,
    key: nextKey()
  }))
}

// ==================== 測試預覽 ====================

const testing = ref(false)
const testPassed = ref(false) // 測試是否透過；配置有任何修改即失效
const testResultText = ref('[]') // 測試預覽的結果（JSON 文字，可編輯，儲存時解析後取第一行作為結果樣例）
const testResultError = ref('') // 測試預覽結果的 JSON 校驗錯誤
const testColumns = ref<string[]>([]) // 測試預覽的結果列名（JDBC 後設資料），查詢結果為空時用來生成只含欄位名的結果樣例

/** HTTP 型別把請求欄位合成 query 的 JSON 字串；按原文編輯時原樣提交，由後端按 AJ 寬鬆解析 */
function buildQuery() {
  if (isSql.value) {
    return formData.value.query
  }
  const { apiUrl, method, header, body, raw } = formData.value.http
  if (raw !== undefined) {
    return raw
  }
  return JSON.stringify({
    apiUrl: toHttpText(apiUrl).trim(),
    method: normalizeHttpMethod(method),
    header: toHttpText(header).trim(),
    body: toHttpText(body)
  })
}

const SAMPLE_RESULT_MAX_TEXT = 200
/**
 * 結果樣例：只取預覽結果的第一行（設計器和「資料預覽」據此列出欄位，後端也只保留一行）。
 * 第一行本身仍超過長度上限時（例如某個欄位是很長的文字），把過長的字串值截短，欄位名全部保留。
 * 預覽結果為空、但關係型資料庫返回了結果列名時，儲存只含欄位名（值為 null）的一行，同「欄位太多」的寫法，設計器仍能列出欄位
 */
function buildSampleResult(testResult: unknown): string {
  if (Array.isArray(testResult) && !testResult.length && testColumns.value.length) {
    return JSON.stringify([Object.fromEntries(testColumns.value.map((key) => [key, null]))])
  }
  const rows = Array.isArray(testResult) ? testResult.slice(0, 1) : testResult
  const json = JSON.stringify(rows)
  if (json === undefined || json.length <= AJ_SAMPLE_RESULT_MAX_LENGTH || !Array.isArray(rows)) {
    return json
  }
  const shorten = (val: any) =>
    typeof val === 'string' && val.length > SAMPLE_RESULT_MAX_TEXT
      ? val.slice(0, SAMPLE_RESULT_MAX_TEXT) + '…'
      : val
  const shortened = rows.map((row: any) =>
    row && typeof row === 'object'
      ? Object.fromEntries(Object.entries(row).map(([key, val]) => [key, shorten(val)]))
      : shorten(row)
  )
  const result = JSON.stringify(shortened)
  if (result.length <= AJ_SAMPLE_RESULT_MAX_LENGTH) {
    return result
  }
  // 欄位太多：只保留欄位名
  return JSON.stringify(
    shortened.map((row: any) =>
      row && typeof row === 'object'
        ? Object.fromEntries(Object.keys(row).map((key) => [key, null]))
        : null
    )
  )
}

/** 提交時去掉前端欄位（nameLocked、key）和回填帶來的 sort：順序以列表為準，儲存時按提交順序重新編號 */
function buildParams(): AjDataSetParam[] {
  return params.value.map(({ nameLocked: _nameLocked, sort: _sort, ...row }) => ({
    ...row,
    name: row.name.trim(),
    validationScript: row.validationScript ?? ''
  }))
}

/** 提交的資料轉換：去掉前端的 key 和回填帶來的 sort */
function buildTransforms(): AjDataSetTransform[] {
  return transforms.value.map(({ key: _key, sort: _sort, ...row }) => row)
}

/** 取數相關的請求欄位：測試預覽、儲存共用；HTTP 型別不帶資料來源 */
function buildQueryReq() {
  return {
    sourceCode: isSql.value ? formData.value.sourceCode : undefined,
    query: buildQuery(),
    params: buildParams(),
    transforms: buildTransforms()
  }
}

/** 影響取數結果的配置有任何修改，測試結果失效，需要重新測試預覽 */
watch(
  () => JSON.stringify([formData.value.type, buildQueryReq()]),
  () => {
    testPassed.value = false
  }
)

/** 提交前和測試前的校驗：基本資訊、引數、轉換 */
async function validateAll() {
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return false
  }
  const names = new Set<string>()
  for (const [index, row] of params.value.entries()) {
    const name = row.name.trim()
    if (!name) {
      activeTab.value = 'params'
      message.error(`第 ${index + 1} 個查詢引數的引數名必填`)
      return false
    }
    if (names.has(name)) {
      activeTab.value = 'params'
      message.error(`查詢引數名重複：${name}`)
      return false
    }
    names.add(name)
    if ((row.validationScript?.length ?? 0) > AJ_VALIDATION_SCRIPT_MAX_LENGTH) {
      activeTab.value = 'params'
      message.error(`引數 ${name} 的校驗規則超過 ${AJ_VALIDATION_SCRIPT_MAX_LENGTH} 個字元`)
      return false
    }
  }
  for (const [index, row] of transforms.value.entries()) {
    if (!row.type || !row.transformScript || !row.transformScript.trim()) {
      activeTab.value = 'transform'
      message.error(`第 ${index + 1} 個資料轉換還沒有配置完整`)
      return false
    }
    if (row.transformScript.length > AJ_TRANSFORM_SCRIPT_MAX_LENGTH) {
      activeTab.value = 'transform'
      message.error(`第 ${index + 1} 個資料轉換的內容超過 ${AJ_TRANSFORM_SCRIPT_MAX_LENGTH} 個字元`)
      return false
    }
  }
  return true
}

/** 測試預覽：切到該頁籤時呼叫 */
async function runTest() {
  testPassed.value = false
  if (!(await validateAll())) {
    // 引數、轉換校驗失敗時 validateAll 已切到對應頁籤；基本資訊校驗失敗時離開測試頁籤
    if (activeTab.value === 'test') {
      activeTab.value = 'params'
    }
    return
  }
  testing.value = true
  try {
    const data = await testDataSet({
      id: formData.value.id, // 修改時帶上編號：沒有指令碼許可權的人在指令碼未改動時也能測試
      type: formData.value.type,
      ...buildQueryReq()
    })
    testResultText.value = JSON.stringify(data.list ?? [], null, 2)
    testColumns.value = data.columns ?? []
    // 等配置失效監聽跑完再標記透過，避免被同一輪更新清掉
    await nextTick()
    testPassed.value = true
  } catch {
    testResultText.value = '[]'
    testColumns.value = []
  } finally {
    testing.value = false
  }
}

/** 切到測試頁籤時執行測試 */
function handleTabChange(name: string | number) {
  if (name === 'test') {
    runTest()
  }
}

// ==================== 提交 ====================

/** 提交表單 */
async function submitForm() {
  if (!(await validateAll())) {
    return
  }
  if (!testPassed.value) {
    message.error('請先測試預覽，測試透過後才能儲存')
    return
  }
  // 測試預覽的結果可以手工修改：解析成功才按物件、陣列生成結果樣例，避免儲存成帶引號的字串
  let testResult: unknown
  try {
    testResult = JSON.parse(testResultText.value)
  } catch (error) {
    activeTab.value = 'test'
    message.error(`測試預覽的結果不是合法的 JSON：${(error as Error).message}`)
    return
  }
  formLoading.value = true
  try {
    const { http: _http, ...form } = formData.value // http 已合成到 query，不單獨提交
    const data: AjDataSetSaveReqVO = {
      ...form,
      ...buildQueryReq(),
      name: form.name.trim(),
      sampleResult: buildSampleResult(testResult)
    }
    if (isUpdate.value) {
      await updateDataSet(data)
    } else {
      await createDataSet(data)
    }
    message.success('操作成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父元件開啟表單彈窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="80%" scroll max-height="62vh">
    <div v-loading="formLoading">
      <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <ElRow :gutter="10">
          <ElCol v-if="isSql" :span="8">
            <ElFormItem label="資料來源" prop="sourceCode">
              <DataSourceSelect
                v-model="formData.sourceCode"
                class="!w-full"
                @load="dataSources = $event"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="資料集編碼" prop="code">
              <ElInput
                v-model="formData.code"
                :disabled="isUpdate"
                placeholder="唯一標識，建立後不可修改"
              >
                <template v-if="!isUpdate" #append>
                  <ElButton @click="generateCode">生成</ElButton>
                </template>
              </ElInput>
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="資料集名稱" prop="name">
              <ElInput v-model="formData.name" placeholder="請輸入資料集名稱" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="16">
            <ElFormItem label="資料集描述" prop="description">
              <ElInput v-model="formData.description" placeholder="請輸入資料集描述" />
            </ElFormItem>
          </ElCol>
          <ElCol v-if="isSql" :span="8">
            <ElFormItem label="結果快取" prop="cacheTime">
              <ElInputNumber
                v-model="formData.cacheTime"
                :min="0"
                :max="AJ_DATA_SET_CACHE_TIME_MAX"
                :step="30"
                controls-position="right"
                class="!w-140px"
              />
              <span class="ml-6px text-[var(--el-text-color-secondary)]">秒</span>
              <ElTooltip placement="top" :content="CACHE_TIME_TIP">
                <Icon icon="ep:question-filled" class="ml-4px cursor-help" />
              </ElTooltip>
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="狀態" prop="status">
              <ElRadioGroup v-model="formData.status">
                <ElRadio
                  v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                  :key="dict.value"
                  :value="dict.value"
                >
                  {{ dict.label }}
                </ElRadio>
              </ElRadioGroup>
            </ElFormItem>
          </ElCol>
        </ElRow>
        <!-- SQL：查詢語句；MongoDB、Redis 資料來源是 JSON 查詢配置 -->
        <ElFormItem v-if="isSql" :label="queryLabel" prop="query">
          <ScriptEditor
            v-model="formData.query"
            :mode="queryExample ? AJ_EDITOR_MODE.JAVASCRIPT : AJ_EDITOR_MODE.SQL"
            height="220px"
            :param-hints="sqlParamHints"
          />
          <div class="text-12px leading-18px text-[var(--el-text-color-secondary)]">
            {{ sqlEditorTip }}
            <ElButton
              v-if="queryExample"
              link
              type="primary"
              @click="formData.query = queryExample"
            >
              填入示例
            </ElButton>
          </div>
          <!-- 動態 SQL 指令：只有關係型資料庫（JDBC）資料來源支援 -->
          <div
            v-if="sourceFamily === AJ_DATA_SOURCE_FAMILY.JDBC"
            class="text-12px leading-18px text-[var(--el-text-color-secondary)]"
          >
            {{ DYNAMIC_SQL_TIP }}
            <ElPopover placement="top-start" :width="460" trigger="click">
              <template #reference>
                <ElButton link type="primary">檢視示例</ElButton>
              </template>
              <pre class="m-0 whitespace-pre text-12px leading-18px">{{ DYNAMIC_SQL_EXAMPLE }}</pre>
            </ElPopover>
          </div>
          <!-- MyBatis 動態標籤（相容 AJ-Report Pro 模板）：只有關係型資料庫（JDBC）資料來源支援 -->
          <div
            v-if="sourceFamily === AJ_DATA_SOURCE_FAMILY.JDBC"
            class="text-12px leading-18px text-[var(--el-text-color-secondary)]"
          >
            {{ MYBATIS_SQL_TIP }}
            <ElPopover placement="top-start" :width="560" trigger="click">
              <template #reference>
                <ElButton link type="primary">檢視 Pro 模板示例</ElButton>
              </template>
              <pre class="m-0 whitespace-pre text-12px leading-18px">{{ MYBATIS_SQL_EXAMPLE }}</pre>
            </ElPopover>
          </div>
        </ElFormItem>
        <!-- HTTP：query 不是標準 JSON（AJ 的寬鬆寫法）時按原文編輯 -->
        <ElFormItem v-else-if="formData.http.raw !== undefined" label="請求配置" prop="http.raw">
          <ElInput v-model="formData.http.raw" type="textarea" :rows="6" />
          <div class="text-12px text-[var(--el-text-color-secondary)]">
            AJ 的寬鬆 JSON 寫法（如單引號、鍵不帶引號），按原文儲存，由後端按 AJ 解析
          </div>
        </ElFormItem>
        <!-- HTTP：請求欄位，儲存時合成 query 的 JSON 字串 -->
        <template v-else>
          <ElFormItem label="請求路徑" prop="http.apiUrl">
            <ElInput v-model="formData.http.apiUrl" placeholder="請輸入請求路徑">
              <template #prepend>
                <ElSelect v-model="formData.http.method" class="!w-110px">
                  <ElOption
                    v-for="item in AJ_HTTP_METHOD_OPTIONS"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </ElSelect>
              </template>
            </ElInput>
          </ElFormItem>
          <ElFormItem label="請求頭" prop="http.header">
            <ElInput v-model="formData.http.header" :placeholder="HTTP_HEADER_PLACEHOLDER" />
          </ElFormItem>
          <ElFormItem label="請求體" prop="http.body">
            <ElInput v-model="formData.http.body" placeholder="請輸入請求體" />
          </ElFormItem>
        </template>
      </ElForm>

      <ElTabs v-model="activeTab" type="card" @tab-change="handleTabChange">
        <!-- 查詢引數 -->
        <ElTabPane label="查詢引數" name="params">
          <DataSetParamTable v-model="params" :set-code="formData.code" />
        </ElTabPane>

        <!-- 資料轉換 -->
        <ElTabPane label="資料轉換" name="transform">
          <DataSetTransformList v-model="transforms" />
        </ElTabPane>

        <!-- 測試預覽 -->
        <ElTabPane label="測試預覽" name="test" lazy>
          <div v-loading="testing">
            <ScriptEditor
              v-model="testResultText"
              :mode="AJ_EDITOR_MODE.JSON"
              height="360px"
              @validate="testResultError = $event.valid ? '' : $event.message!"
            />
            <div v-if="testResultError" class="mt-4px text-12px text-[var(--el-color-danger)]">
              JSON 格式錯誤：{{ testResultError }}
            </div>
          </div>
        </ElTabPane>
      </ElTabs>
    </div>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">保 存</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
