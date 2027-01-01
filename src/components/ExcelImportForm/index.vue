<!-- 通用 Excel 匯入彈窗：基礎資料匯入（建立/更新）與單據明細匯入（解析回填）共用 -->
<template>
  <Dialog v-model="dialogVisible" :title="title" width="400">
    <el-upload
      ref="uploadRef"
      v-model:file-list="fileList"
      :action="uploadAction + '?updateSupport=' + updateSupport"
      :auto-upload="false"
      :disabled="formLoading"
      :headers="uploadHeaders"
      :limit="1"
      :on-error="submitFormError"
      :on-exceed="handleExceed"
      :on-success="submitFormSuccess"
      accept=".xlsx, .xls"
      drag
    >
      <Icon icon="ep:upload" />
      <div class="el-upload__text">將檔案拖到此處，或<em>點選上傳</em></div>
      <template #tip>
        <div class="el-upload__tip text-center">
          <div v-if="showUpdateSupport" class="el-upload__tip">
            <el-checkbox v-model="updateSupport" />
            是否更新已經存在的{{ businessName }}資料
          </div>
          <span>僅允許匯入 xls、xlsx 格式檔案。</span>
          <el-link
            :underline="false"
            style="font-size: 12px; vertical-align: baseline"
            type="primary"
            @click="importTemplate"
          >
            下載範本
          </el-link>
        </div>
      </template>
    </el-upload>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import request from '@/config/axios'
import { getAccessToken, getTenantId } from '@/utils/auth'
import download from '@/utils/download'

defineOptions({ name: 'ExcelImportForm' })

const props = withDefaults(
  defineProps<{
    /** 匯入介面字首，例如 /erp/product/product */
    action: string
    /** 彈窗標題 */
    title?: string
    /** 業務名稱，用於提示文案 */
    businessName?: string
    /** 範本下載檔名 */
    templateFileName?: string
    /** 是否展示「更新已存在資料」勾選框 */
    showUpdateSupport?: boolean
    /** names：基礎資料；rows：單據明細解析回填 */
    mode?: 'names' | 'rows'
  }>(),
  {
    title: '匯入',
    businessName: '資料',
    templateFileName: '匯入範本.xls',
    showUpdateSupport: true,
    mode: 'names'
  }
)
const emits = defineEmits(['success'])

const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗是否展示
const formLoading = ref(false) // 表單載入中
const uploadRef = ref()
const uploadHeaders = ref<any>() // 上傳 Header
const fileList = ref<any[]>([]) // 檔案列表
const updateSupport = ref(0) // 是否更新已存在的資料
const uploadAction = computed(
  () => import.meta.env.VITE_BASE_URL + import.meta.env.VITE_API_URL + props.action + '/import'
)

/** 開啟彈窗 */
const open = () => {
  dialogVisible.value = true
  updateSupport.value = 0
  fileList.value = []
  resetForm()
}
defineExpose({ open })

/** 提交表單 */
const submitForm = async () => {
  if (fileList.value.length === 0) {
    message.error('請上傳檔案')
    return
  }
  uploadHeaders.value = {
    Authorization: 'Bearer ' + getAccessToken(),
    'tenant-id': getTenantId()
  }
  formLoading.value = true
  uploadRef.value!.submit()
}

/** 拼接失敗原因，最多展示 10 條，避免彈窗過大 */
const buildFailureText = (failureNames: Record<string, string>): string => {
  const keys = Object.keys(failureNames || {})
  if (keys.length === 0) {
    return ''
  }
  const items = keys.slice(0, 10).map((key) => `< ${key}: ${failureNames[key]} >`)
  return keys.length > 10 ? items.join('') + ' ...' : items.join('')
}

/** 檔案上傳成功 */
const submitFormSuccess = (response: any) => {
  if (response.code !== 0) {
    message.error(response.msg)
    resetForm()
    return
  }
  const data = response.data || {}
  if (props.mode === 'rows') {
    // 單據明細匯入：提示解析結果，並把明細行交給父元件回填
    const rows = data.rows || []
    const failureNames = data.failureNames || {}
    let text = '成功解析明細：' + rows.length + ' 條；'
    text += '失敗數量：' + Object.keys(failureNames).length + ' 條;'
    text += buildFailureText(failureNames)
    message.alert(text)
    formLoading.value = false
    dialogVisible.value = false
    if (rows.length > 0) {
      emits('success', rows)
    }
    return
  }
  // 基礎資料匯入：建立 / 更新 / 失敗
  const createNames: string[] = data.createNames || []
  const updateNames: string[] = data.updateNames || []
  const failureNames: Record<string, string> = data.failureNames || {}
  let text = '上傳成功數量：' + createNames.length + ';'
  text += createNames.map((name) => `< ${name} >`).join('')
  text += '更新成功數量：' + updateNames.length + ';'
  text += updateNames.map((name) => `< ${name} >`).join('')
  text += '更新失敗數量：' + Object.keys(failureNames).length + ';'
  text += buildFailureText(failureNames)
  message.alert(text)
  formLoading.value = false
  dialogVisible.value = false
  emits('success', data)
}

/** 上傳錯誤提示 */
const submitFormError = (): void => {
  message.error('上傳失敗，請您重新上傳！')
  formLoading.value = false
}

/** 重設表單 */
const resetForm = async (): Promise<void> => {
  formLoading.value = false
  await nextTick()
  uploadRef.value?.clearFiles()
}

/** 檔案數超出提示 */
const handleExceed = (): void => {
  message.error('最多隻能上傳一個檔案！')
}

/** 下載範本 */
const importTemplate = async () => {
  const res = await request.download({ url: props.action + '/get-import-template' })
  download.excel(res, props.templateFileName)
}
</script>
