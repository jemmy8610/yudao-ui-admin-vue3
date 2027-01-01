<template>
  <div v-if="!disabled" class="upload-file">
    <el-upload
      ref="uploadRef"
      v-model:file-list="fileList"
      :action="uploadUrl"
      :auto-upload="autoUpload"
      :before-upload="beforeUpload"
      :disabled="disabled"
      :drag="drag"
      :http-request="httpRequest"
      :limit="props.limit"
      :multiple="props.limit > 1"
      :on-error="excelUploadError"
      :on-exceed="handleExceed"
      :on-preview="handlePreview"
      :on-remove="handleRemove"
      :on-success="handleFileSuccess"
      :show-file-list="true"
      class="upload-file-uploader"
      name="file"
    >
      <el-button type="primary">
        <Icon icon="ep:upload-filled" />
        選取檔案
      </el-button>
      <template v-if="isShowTip" #tip>
        <div style="font-size: 8px">
          大小不超過 <b style="color: #f56c6c">{{ fileSize }}MB</b>
        </div>
        <div v-if="fileType.length" style="font-size: 8px">
          格式為 <b style="color: #f56c6c">{{ fileType.join('/') }}</b> 的檔案
        </div>
      </template>
      <template #file="row">
        <div class="flex items-center">
          <span>{{ row.file.name }}</span>
          <div class="ml-10px">
            <el-link
              :href="row.file.url"
              :underline="false"
              download
              target="_blank"
              type="primary"
            >
              下載
            </el-link>
          </div>
          <div class="ml-10px">
            <el-button link type="danger" @click="handleRemove(row.file)"> 刪除</el-button>
          </div>
        </div>
      </template>
    </el-upload>
  </div>

  <!-- 上傳操作禁用時 -->
  <div v-if="disabled" class="upload-file">
    <div v-for="(file, index) in fileList" :key="index" class="flex items-center file-list-item">
      <span>{{ file.name }}</span>
      <div class="ml-10px">
        <el-link :href="file.url" :underline="false" download target="_blank" type="primary">
          下載
        </el-link>
      </div>
    </div>
  </div>
</template>
<script lang="ts" setup>
import type { PropType } from 'vue'
import type { UploadProps, UploadRawFile, UploadUserFile } from 'element-plus'
import { isString } from '@/utils/is'
import { getFileNameFromUrl } from '@/utils/file'
import { useUpload } from '@/components/UploadFile/src/useUpload'
import { UploadFile } from 'element-plus/es/components/upload/src/upload'

defineOptions({ name: 'UploadFile' })

const message = useMessage() // 訊息彈窗
const emit = defineEmits(['update:modelValue', 'update:fileSize'])

const props = defineProps({
  modelValue: { type: [String, Array] as PropType<string | string[]>, required: true },
  fileType: { type: Array, default: () => ['doc', 'xls', 'ppt', 'txt', 'pdf'] }, // 檔案型別，空陣列表示不限制格式
  fileSize: { type: Number, default: 5 }, // 大小限制(MB)
  limit: { type: Number, default: 5 }, // 數量限制
  autoUpload: { type: Boolean, default: true }, // 自動上傳
  drag: { type: Boolean, default: false }, // 拖拽上傳
  isShowTip: { type: Boolean, default: true }, // 是否顯示提示
  disabled: { type: Boolean, default: false }, // 是否禁用上傳元件 ==> 非必傳（預設為 false）
  directory: { type: String } // 上傳目錄 ==> 非必傳（預設為 undefined）
})

// ========== 上傳相關 ==========
const fileList = ref<UploadUserFile[]>([])
let emittedModelValue: string | string[] | undefined // 區分自身回寫與切換表單後的外部重設

const { uploadUrl, httpRequest } = useUpload(props.directory)

// 移除驗證未透過的待上傳檔案
const removeRejectedFile = (file: UploadRawFile) => {
  const index = fileList.value.findIndex((item) => item.uid === file.uid)
  if (index > -1) {
    fileList.value.splice(index, 1)
  }
}

// 檔案上傳之前判斷
const beforeUpload: UploadProps['beforeUpload'] = (file: UploadRawFile) => {
  if (fileList.value.length >= props.limit) {
    message.error(`上傳檔案數量不能超過${props.limit}個!`)
    removeRejectedFile(file)
    return false
  }
  let fileExtension = ''
  if (file.name.lastIndexOf('.') > -1) {
    fileExtension = file.name.slice(file.name.lastIndexOf('.') + 1)
  }
  const isAllowedType =
    props.fileType.length === 0 ||
    props.fileType.some((type: string) => {
      if (file.type.indexOf(type) > -1) return true
      return !!(fileExtension && fileExtension.indexOf(type) > -1)
    })
  const isLimit = file.size < props.fileSize * 1024 * 1024
  if (!isAllowedType) {
    message.error(`檔案格式不正確, 請上傳${props.fileType.join('/')}格式!`)
    removeRejectedFile(file)
    return false
  }
  if (!isLimit) {
    message.error(`上傳檔案大小不能超過${props.fileSize}MB!`)
    removeRejectedFile(file)
    return false
  }
  message.success('正在上傳檔案，請稍候...')
  return true
}
// 處理上傳的檔案發生變化
// const handleFileChange = (uploadFile: UploadFile): void => {
//   uploadRef.value.data.path = uploadFile.name
// }
// 檔案上傳成功
const handleFileSuccess: UploadProps['onSuccess'] = (res: any, uploadFile): void => {
  // 按上傳檔案定位；表單切換或檔案刪除後到達的舊回撥不能寫入新列表。
  const index = fileList.value.findIndex((item) => item.uid === uploadFile.uid)
  if (index < 0) {
    return
  }
  const response = res as { data: string }
  const fileSize = uploadFile.raw?.size
  fileList.value[index] = {
    ...fileList.value[index],
    name: uploadFile.name || getFileNameFromUrl(response.data),
    url: response.data,
    status: 'success'
  }
  message.success('上傳成功')
  emitUpdateModelValue()
  emit('update:fileSize', fileSize)
}
// 檔案數超出提示
const handleExceed: UploadProps['onExceed'] = (): void => {
  message.error(`上傳檔案數量不能超過${props.limit}個!`)
}
// 上傳錯誤提示
const excelUploadError: UploadProps['onError'] = (): void => {
  message.error('匯入資料失敗，請您重新上傳！')
}
// 刪除上傳檔案
const handleRemove = (file: UploadFile) => {
  const index = fileList.value.findIndex((item) => item.uid === file.uid)
  if (index > -1) {
    fileList.value.splice(index, 1)
    emitUpdateModelValue()
    emit('update:fileSize', undefined)
  }
}
const handlePreview: UploadProps['onPreview'] = (uploadFile) => {
  console.log(uploadFile)
}

// 監聽模型繫結值變動
watch(
  () => props.modelValue,
  (val: string | string[]) => {
    if (toRaw(val) === emittedModelValue) {
      emittedModelValue = undefined
      return // 保留同一批次尚未完成的上傳檔案
    }
    emittedModelValue = undefined
    if (!val) {
      fileList.value = [] // fix：處理掉快取，表單重設後上傳元件的內容並沒有重設
      return
    }

    fileList.value = [] // 保障資料為空
    // 情況1：字串
    if (isString(val)) {
      fileList.value.push(...val.split(',').map((url) => ({ name: getFileNameFromUrl(url), url })))
      return
    }
    // 情況2：陣列
    fileList.value.push(...(val as string[]).map((url) => ({ name: getFileNameFromUrl(url), url })))
  },
  { immediate: true, deep: true }
)
// 傳送檔案連結列表更新
const emitUpdateModelValue = () => {
  // 情況1：陣列結果
  let result: string | string[] = fileList.value
    .filter((file) => !file.status || file.status === 'success')
    .map((file) => file.url!)
  // 情況2：逗號分隔的字串
  if (props.limit === 1 || isString(props.modelValue)) {
    result = result.join(',')
  }
  emittedModelValue = result
  emit('update:modelValue', result)
}
</script>
<style lang="scss" scoped>
.upload-file-uploader {
  margin-bottom: 5px;
}

:deep(.upload-file-list .el-upload-list__item) {
  position: relative;
  margin-bottom: 10px;
  line-height: 2;
  border: 1px solid #e4e7ed;
}

:deep(.el-upload-list__item-file-name) {
  max-width: 250px;
}

:deep(.upload-file-list .ele-upload-list__item-content) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: inherit;
}

:deep(.ele-upload-list__item-content-action .el-link) {
  margin-right: 10px;
}

.file-list-item {
  border: 1px dashed var(--el-border-color-darker);
  border-radius: 8px;
}
</style>
