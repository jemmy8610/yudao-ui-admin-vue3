<template>
  <Dialog v-model="dialogVisible" title="上傳檔案">
    <el-upload
      ref="uploadRef"
      v-model:file-list="fileList"
      :action="uploadUrl"
      :auto-upload="false"
      :data="data"
      :disabled="formLoading"
      :limit="1"
      :on-change="handleFileChange"
      :on-error="submitFormError"
      :on-exceed="handleExceed"
      :on-progress="handleProgress"
      :on-success="submitFormSuccess"
      :http-request="httpRequest"
      accept=".jpg, .png, .gif"
      drag
    >
      <i class="el-icon-upload"></i>
      <div class="el-upload__text"> 將檔案拖到此處，或 <em>點選上傳</em></div>
      <template #tip>
        <div class="el-upload__tip" style="color: red">
          提示：僅允許匯入 jpg、png、gif 格式檔案！
        </div>
      </template>
    </el-upload>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitFileForm">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import { useUpload } from '@/components/UploadFile/src/useUpload'
import { UploadFile, UploadProgressEvent } from 'element-plus/es/components/upload/src/upload'

defineOptions({ name: 'InfraFileForm' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const formLoading = ref(false) // 表單的載入中
const fileList = ref([]) // 檔案列表
const data = ref({ path: '' })
const uploadRef = ref()

const { uploadUrl, httpRequest } = useUpload()

/** 開啟彈窗 */
const open = async () => {
  dialogVisible.value = true
  resetForm()
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗

/** 處理上傳的檔案發生變化 */
const handleFileChange = (file: UploadFile) => {
  data.value.path = file.name
}

/** 處理檔案上傳進度顯示 */
const handleProgress = (upEvt: UploadProgressEvent, file: UploadFile) => {
  file.percentage = upEvt.percent
}

/** 提交表單 */
const submitFileForm = () => {
  if (fileList.value.length == 0) {
    message.error('請上傳檔案')
    return
  }
  formLoading.value = true
  unref(uploadRef)?.submit()
}

/** 檔案上傳成功處理 */
const emit = defineEmits(['success']) // 定義 success 事件，用於操作成功後的回撥
const submitFormSuccess = () => {
  // 清理
  dialogVisible.value = false
  formLoading.value = false
  unref(uploadRef)?.clearFiles()
  // 提示成功，並重新整理
  message.success(t('common.createSuccess'))
  emit('success')
}

/** 上傳錯誤提示 */
const submitFormError = (): void => {
  message.error('上傳失敗，請您重新上傳！')
  formLoading.value = false
}

/** 重設表單 */
const resetForm = () => {
  // 重設上傳狀態和檔案
  formLoading.value = false
  uploadRef.value?.clearFiles()
}

/** 檔案數超出提示 */
const handleExceed = (): void => {
  message.error('最多隻能上傳一個檔案！')
}
</script>
