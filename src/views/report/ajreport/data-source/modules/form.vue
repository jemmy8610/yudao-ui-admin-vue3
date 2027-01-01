<!-- 資料來源新增和編輯表單 -->
<script lang="ts" setup>
import type {
  AjDataSourceSaveReqVO,
  AjDataSourceTypeRespVO
} from '@/api/report/ajreport/data-source'
import type { FormInstance } from 'element-plus'

import {
  createDataSource,
  getDataSource,
  getDataSourceTypeList,
  testDataSourceConnection,
  updateDataSource
} from '@/api/report/ajreport/data-source'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'
import {
  AJ_CODE_PATTERN,
  AJ_DATA_SOURCE_INPUT_TYPE,
  CommonStatusEnum,
  DICT_TYPE
} from '@/utils/constants'

type TypeField = AjDataSourceTypeRespVO['fields'][number] // 連線表單的欄位

defineOptions({ name: 'ReportAjDataSourceForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const AJ_HTTP_TYPE = 'http' // HTTP 資料來源的型別值
const AUTH_HEADER_PLACEHOLDER = 'JSON 物件，例如說 {"Content-Type":"application/json"}'

/** 第三方鑑權：只有 HTTP 資料來源；開啟時提交為 config.auth，關閉時不提交 */
interface AuthFormData {
  enabled: boolean
  apiUrl: string
  method: string
  header: string
  body: string
  tokenPath: string
  tokenHeader: string
  tokenPrefix: string
}

/** 表單資料：config 是按型別動態渲染的連線項物件，鍵名為欄位的 name；提交時由 buildConfig 序列化成介面的 config 字串 */
interface FormData {
  id?: number
  code: string
  name: string
  description?: string
  type: string
  status?: number
  version?: number
  config: Record<string, string>
  auth: AuthFormData
}

const dialogVisible = ref(false)
const isUpdate = ref(false) // 開啟時按入口編號確定，詳情未返回或載入失敗時仍按編輯處理
const title = computed(() => `${isUpdate.value ? '編輯' : '新增'}資料來源`)
const formLoading = ref(false)
const testLoading = ref(false)
const testPassed = ref(false) // 當前連線配置是否已測試透過（同源：測試成功後方可儲存）

/** 建立表單初始資料 */
function createFormData(): FormData {
  return {
    id: undefined,
    code: '',
    name: '',
    description: '',
    type: '',
    status: CommonStatusEnum.ENABLE,
    version: undefined,
    config: {},
    auth: buildFormAuth()
  }
}

const formData = ref<FormData>(createFormData())
const formRules = reactive({
  type: [{ required: true, message: '資料來源型別必選', trigger: 'change' }],
  code: [
    { required: true, message: '資料來源編碼必填', trigger: 'blur' },
    { max: 100, message: '不超過100個字元', trigger: 'blur' },
    { pattern: AJ_CODE_PATTERN, message: '英文字母、數字或下劃線', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '資料來源名稱必填', trigger: 'blur' },
    { max: 100, message: '不超過100個字元', trigger: 'blur' }
  ],
  description: [{ max: 255, message: '不超過255個字元', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const typeList = ref<AjDataSourceTypeRespVO[]>([]) // 各資料來源型別的連線項定義：只按 type 查 fields，不作為型別下拉的來源

const typeOptions = computed(() => getStringDictOptions(DICT_TYPE.REPORT_AJ_DATA_SOURCE_TYPE)) // 型別下拉：宿主字典 report_aj_data_source_type 的啟用項，與列表的搜尋、展示一致

/** 指定型別的連線項定義 */
function getTypeFields(type: string) {
  return typeList.value.find((item) => item.type === type)?.fields || []
}

const currentFields = computed(() => getTypeFields(formData.value.type)) // 當前型別的連線項定義

const hasPasswordField = computed(() =>
  currentFields.value.some((field) => field.inputType === AJ_DATA_SOURCE_INPUT_TYPE.PASSWORD)
)

/** 連線項變化後，之前的測試結果作廢 */
watch(
  () => [formData.value.type, formData.value.config, formData.value.auth],
  () => {
    testPassed.value = false
  },
  { deep: true }
)

/** 按型別的欄位定義生成連線項：以欄位定義為準，回填已儲存的值，缺少的補預設值；口令一律置空，需重新輸入 */
function buildFormConfig(type: string, savedConfig?: string) {
  const saved: Record<string, any> = savedConfig ? JSON.parse(savedConfig) : {}
  const config: Record<string, string> = {}
  getTypeFields(type).forEach((field) => {
    const value = field.inputType === AJ_DATA_SOURCE_INPUT_TYPE.PASSWORD ? '' : saved[field.name]
    config[field.name] =
      value === undefined || value === null ? (field.defaultValue ?? '') : String(value)
  })
  return config
}

/** 按已儲存的鑑權配置生成鑑權表單：沒有時關閉；請求頭、請求體不回顯（介面已置空），需重新輸入 */
function buildFormAuth(savedAuth?: Record<string, any>): AuthFormData {
  return {
    enabled: !!savedAuth,
    apiUrl: savedAuth?.apiUrl ?? '',
    method: savedAuth?.method ?? 'POST',
    header: '',
    body: '',
    tokenPath: savedAuth?.tokenPath ?? '',
    tokenHeader: savedAuth?.tokenHeader ?? 'Authorization',
    tokenPrefix: savedAuth?.tokenPrefix ?? ''
  }
}

/** 切換型別：重置連線項為新型別的預設值 */
function handleTypeChange(type: string) {
  formData.value.config = buildFormConfig(type)
  formData.value.auth = buildFormAuth()
}

/** 鑑權項的必填校驗 */
function authRequiredRule(label: string) {
  return [{ required: true, message: label + '必填', trigger: 'blur' }]
}

/** 鑑權請求頭、請求體：同口令，已儲存的值不回顯 */
function getAuthSecretPlaceholder(placeholder: string) {
  return isUpdate.value ? '已儲存的值不回顯，請重新輸入；' + placeholder : placeholder
}

/** 口令框：同 infra 資料來源，已儲存的口令不回顯；修改時需重新輸入，留空即儲存為空口令 */
function getPasswordPlaceholder(field: TypeField) {
  return isUpdate.value
    ? '已儲存的' + field.label + '不回顯，請重新輸入；留空表示無' + field.label
    : field.placeholder || '請輸入' + field.label
}

/** 連線項的校驗規則 */
function getFieldRules(field: TypeField) {
  if (!field.required) {
    return []
  }
  return [{ required: true, message: field.label + '必填', trigger: 'blur' }]
}

/** 把連線項拼成 config 的 JSON 字串；口令之外的文字去掉首尾空格。HTTP 資料來源開啟鑑權時，另加 auth */
function buildConfig() {
  const config: Record<string, any> = {}
  currentFields.value.forEach((field) => {
    const value = formData.value.config[field.name] ?? ''
    config[field.name] =
      field.inputType === AJ_DATA_SOURCE_INPUT_TYPE.PASSWORD ? value : value.trim()
  })
  const auth = formData.value.auth
  if (formData.value.type === AJ_HTTP_TYPE && auth.enabled) {
    config.auth = {
      apiUrl: auth.apiUrl.trim(),
      method: auth.method.trim(),
      header: auth.header.trim(),
      body: auth.body,
      tokenPath: auth.tokenPath.trim(),
      tokenHeader: auth.tokenHeader.trim(),
      tokenPrefix: auth.tokenPrefix // 保留末尾空格，例如說「Bearer 」
    }
  }
  return JSON.stringify(config)
}

/** 開啟彈窗 */
async function open(id?: number) {
  dialogVisible.value = true
  isUpdate.value = !!id
  resetForm()
  formLoading.value = true
  try {
    // 載入各型別的連線項定義：型別下拉、名稱、排序、啟用狀態取自字典，這裡只用其中的 fields
    typeList.value = await getDataSourceTypeList()
    if (id) {
      // 修改時，設定資料
      const data = await getDataSource(id)
      if (!data) {
        message.warning('記錄不存在或已刪除')
        dialogVisible.value = false
        return
      }
      const savedAuth = data.config ? JSON.parse(data.config).auth : undefined
      formData.value = {
        ...data,
        config: buildFormConfig(data.type, data.config),
        auth: buildFormAuth(savedAuth || undefined)
      }
    } else if (typeOptions.value.length > 0) {
      // 新增時，預設選中字典的第一個型別（同源）
      const defaultType = typeOptions.value[0].value
      formData.value.type = defaultType
      formData.value.config = buildFormConfig(defaultType)
    }
  } finally {
    formLoading.value = false
    await nextTick()
    testPassed.value = false
  }
}

/** 測試連線中不能關閉彈窗（右上角關閉、Esc）：避免關閉後重開其他資料來源時，舊的測試結果解鎖儲存 */
function beforeClose(done: () => void) {
  if (!testLoading.value) {
    done()
  }
}

/** 測試連線 */
async function testConnection() {
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  testLoading.value = true
  try {
    await testDataSourceConnection({
      type: formData.value.type,
      config: buildConfig()
    })
    testPassed.value = true
    message.success('測試成功！')
  } catch {
    testPassed.value = false
  } finally {
    testLoading.value = false
  }
}

/** 提交表單 */
async function submitForm() {
  // 校驗表單
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!testPassed.value) {
    message.error('測試結果為成功後方可儲存！')
    return
  }
  // 提交請求
  formLoading.value = true
  try {
    const { auth: _auth, ...form } = formData.value // 鑑權已合併進 config
    const data: AjDataSourceSaveReqVO = { ...form, config: buildConfig() }
    if (isUpdate.value) {
      await updateDataSource(data)
    } else {
      await createDataSource(data)
    }
    message.success('操作成功')
    dialogVisible.value = false
    // 傳送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表單 */
function resetForm() {
  formData.value = createFormData()
  testPassed.value = false
  formRef.value?.resetFields()
}

/** 供父元件開啟表單彈窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :title="title"
    width="640"
    :close-on-press-escape="!testLoading"
    :before-close="beforeClose"
  >
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :disabled="testLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem label="資料來源型別" prop="type">
        <ElSelect
          v-model="formData.type"
          :disabled="isUpdate || testLoading"
          placeholder="請選擇資料來源型別"
          class="!w-full"
          @change="handleTypeChange"
        >
          <ElOption
            v-for="dict in typeOptions"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="資料來源編碼" prop="code">
        <ElInput
          v-model="formData.code"
          :disabled="isUpdate || testLoading"
          placeholder="唯一標識"
        />
      </ElFormItem>
      <ElFormItem label="資料來源名稱" prop="name">
        <ElInput v-model="formData.name" placeholder="請輸入資料來源名稱" />
      </ElFormItem>
      <ElFormItem label="資料來源描述" prop="description">
        <ElInput
          v-model="formData.description"
          type="textarea"
          :autosize="{ minRows: 2, maxRows: 4 }"
          placeholder="請輸入資料來源描述"
        />
      </ElFormItem>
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
      <ElAlert
        v-if="isUpdate && hasPasswordField"
        title="已儲存的密碼不回顯，修改時請重新輸入密碼，測試透過後儲存；留空表示該資料來源不使用密碼"
        type="info"
        :closable="false"
        show-icon
        class="mb-18px"
      />
      <!-- 連線項：按所選型別的表單定義動態渲染 -->
      <ElFormItem
        v-for="field in currentFields"
        :key="formData.type + ':' + field.name"
        :label="field.label"
        :prop="'config.' + field.name"
        :rules="getFieldRules(field)"
      >
        <ElSelect
          v-if="field.inputType === AJ_DATA_SOURCE_INPUT_TYPE.SELECT"
          v-model="formData.config[field.name]"
          :placeholder="field.placeholder || '請選擇' + field.label"
          class="!w-full"
        >
          <ElOption
            v-for="option in field.options || []"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </ElSelect>
        <ElInput
          v-else-if="field.inputType === AJ_DATA_SOURCE_INPUT_TYPE.PASSWORD"
          v-model="formData.config[field.name]"
          type="password"
          show-password
          autocomplete="new-password"
          :placeholder="getPasswordPlaceholder(field)"
        />
        <ElInput
          v-else-if="field.inputType === AJ_DATA_SOURCE_INPUT_TYPE.TEXTAREA"
          v-model="formData.config[field.name]"
          type="textarea"
          :autosize="{ minRows: 2, maxRows: 6 }"
          :placeholder="field.placeholder || '請輸入' + field.label"
        />
        <ElInput
          v-else
          v-model="formData.config[field.name]"
          :placeholder="field.placeholder || '請輸入' + field.label"
        />
      </ElFormItem>
      <!-- 第三方鑑權：只有 HTTP 資料來源；先請求令牌，再寫入業務請求的請求頭 -->
      <template v-if="formData.type === AJ_HTTP_TYPE">
        <ElFormItem label="第三方鑑權">
          <ElSwitch v-model="formData.auth.enabled" />
        </ElFormItem>
        <template v-if="formData.auth.enabled">
          <ElAlert
            title="取數前先發鑑權請求，從 JSON 響應中按令牌路徑取出令牌，寫入業務請求的令牌請求頭。鑑權請求不替換 ${引數}；賬號、金鑰請寫在鑑權請求頭或請求體中，它們同密碼一樣不回顯，修改時請重新輸入"
            type="info"
            :closable="false"
            show-icon
            class="mb-18px"
          />
          <ElFormItem label="鑑權路徑" prop="auth.apiUrl" :rules="authRequiredRule('鑑權路徑')">
            <ElInput
              v-model="formData.auth.apiUrl"
              type="textarea"
              :autosize="{ minRows: 2, maxRows: 6 }"
              placeholder="請輸入鑑權介面的地址"
            />
          </ElFormItem>
          <ElFormItem label="鑑權方式" prop="auth.method" :rules="authRequiredRule('鑑權方式')">
            <ElInput v-model="formData.auth.method" placeholder="請輸入請求方式，例如說 POST" />
          </ElFormItem>
          <ElFormItem label="鑑權請求頭">
            <ElInput
              v-model="formData.auth.header"
              type="textarea"
              :autosize="{ minRows: 2, maxRows: 6 }"
              :placeholder="getAuthSecretPlaceholder(AUTH_HEADER_PLACEHOLDER)"
            />
          </ElFormItem>
          <ElFormItem label="鑑權請求體">
            <ElInput
              v-model="formData.auth.body"
              type="textarea"
              :autosize="{ minRows: 2, maxRows: 6 }"
              :placeholder="getAuthSecretPlaceholder('請輸入鑑權請求體')"
            />
          </ElFormItem>
          <ElFormItem label="令牌路徑" prop="auth.tokenPath" :rules="authRequiredRule('令牌路徑')">
            <ElInput
              v-model="formData.auth.tokenPath"
              placeholder="令牌在 JSON 響應中的路徑，例如說 data.token"
            />
          </ElFormItem>
          <ElFormItem
            label="令牌請求頭"
            prop="auth.tokenHeader"
            :rules="authRequiredRule('令牌請求頭')"
          >
            <ElInput v-model="formData.auth.tokenHeader" placeholder="例如說 Authorization" />
          </ElFormItem>
          <ElFormItem label="令牌字首">
            <ElInput
              v-model="formData.auth.tokenPrefix"
              placeholder="可空，例如說「Bearer 」（含末尾空格）"
            />
          </ElFormItem>
        </template>
      </template>
    </ElForm>
    <template #footer>
      <ElButton
        type="warning"
        :disabled="formLoading || !formData.type"
        :loading="testLoading"
        @click="testConnection"
      >
        測 試
      </ElButton>
      <ElButton :disabled="formLoading || testLoading" type="primary" @click="submitForm">
        確 定
      </ElButton>
      <ElButton :disabled="testLoading" @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
