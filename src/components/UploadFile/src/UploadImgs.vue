<template>
  <div class="upload-box" :style="uploadStyle">
    <el-upload
      v-model:file-list="fileList"
      :accept="fileType.join(',')"
      :action="uploadUrl"
      :before-upload="beforeUpload"
      :class="['upload', drag ? 'no-border' : '']"
      :disabled="disabled"
      :drag="drag"
      :http-request="httpRequest"
      :limit="limit"
      :multiple="true"
      :on-error="uploadError"
      :on-exceed="handleExceed"
      :on-success="uploadSuccess"
      list-type="picture-card"
    >
      <div class="upload-empty">
        <slot name="empty">
          <Icon icon="ep:plus" />
          <!-- <span>請上傳圖片</span> -->
        </slot>
      </div>
      <template #file="{ file }">
        <img :src="file.url" class="upload-image" />
        <div class="upload-handle" @click.stop>
          <div class="handle-icon" @click="imagePreview(file.url!)">
            <Icon icon="ep:zoom-in" />
            <span>檢視</span>
          </div>
          <div v-if="!disabled" class="handle-icon" @click="handleRemove(file)">
            <Icon icon="ep:delete" />
            <span>刪除</span>
          </div>
        </div>
      </template>
    </el-upload>
    <div class="el-upload__tip">
      <slot name="tip"></slot>
    </div>
  </div>
</template>
<script lang="ts" setup>
import type { UploadFile, UploadProps, UploadUserFile } from 'element-plus'
import { ElNotification } from 'element-plus'
import { createImageViewer } from '@/components/ImageViewer'

import type { PropType } from 'vue'
import { useUpload } from '@/components/UploadFile/src/useUpload'

defineOptions({ name: 'UploadImgs' })

const message = useMessage() // 訊息彈窗
// 檢視圖片
const imagePreview = (imgUrl: string) => {
  createImageViewer({
    zIndex: 9999999,
    urlList: [imgUrl]
  })
}

type FileTypes =
  | 'image/apng'
  | 'image/bmp'
  | 'image/gif'
  | 'image/jpeg'
  | 'image/pjpeg'
  | 'image/png'
  | 'image/svg+xml'
  | 'image/tiff'
  | 'image/webp'
  | 'image/x-icon'

const props = defineProps({
  modelValue: { type: [String, Array] as PropType<string | string[]>, required: true },
  drag: { type: Boolean, default: true }, // 是否支援拖拽上傳 ==> 非必傳（預設為 true）
  disabled: { type: Boolean, default: false }, // 是否禁用上傳元件 ==> 非必傳（預設為 false）
  limit: { type: Number, default: 5 }, // 最大圖片上傳數 ==> 非必傳（預設為 5張）
  fileSize: { type: Number, default: 5 }, // 圖片大小限制 ==> 非必傳（預設為 5M）
  fileType: { type: Array, default: () => ['image/jpeg', 'image/png', 'image/gif'] }, // 圖片型別限制 ==> 非必傳（預設為 ["image/jpeg", "image/png", "image/gif"]）
  height: { type: String, default: '150px' }, // 元件高度 ==> 非必傳（預設為 150px）
  width: { type: String, default: '150px' }, // 元件寬度 ==> 非必傳（預設為 150px）
  borderradius: { type: String, default: '8px' }, // 元件邊框圓角 ==> 非必傳（預設為 8px）
  directory: { type: String } // 上傳目錄 ==> 非必傳（預設為 undefined）
})

const uploadStyle = computed(() => ({
  '--upload-width': props.width,
  '--upload-height': props.height,
  '--upload-border-radius': props.borderradius
}))

const { uploadUrl, httpRequest } = useUpload(props.directory)

const fileList = ref<UploadUserFile[]>([])
let emittedModelValue: string[] | undefined // 區分自身回寫與切換表單後的外部重設
/**
 * @description 檔案上傳之前判斷
 * @param rawFile 上傳的檔案
 * */
const beforeUpload: UploadProps['beforeUpload'] = (rawFile) => {
  const imgSize = rawFile.size / 1024 / 1024 < props.fileSize
  const imgType = props.fileType
  const isValidType = imgType.includes(rawFile.type as FileTypes)
  const isValidSize = imgSize

  if (!isValidType)
    ElNotification({
      title: '溫馨提示',
      message: '上傳圖片不符合所需的格式！',
      type: 'warning'
    })
  if (!isValidSize)
    ElNotification({
      title: '溫馨提示',
      message: `上傳圖片大小不能超過 ${props.fileSize}M！`,
      type: 'warning'
    })

  return isValidType && isValidSize
}

// 圖片上傳成功
interface UploadEmits {
  (e: 'update:modelValue', value: string[]): void
}

const emit = defineEmits<UploadEmits>()
const uploadSuccess: UploadProps['onSuccess'] = (res: any, uploadFile): void => {
  // 按上傳檔案定位；表單切換或檔案刪除後到達的舊回撥不能寫入新列表。
  const index = fileList.value.findIndex((item) => item.uid === uploadFile.uid)
  if (index < 0) {
    return
  }
  const response = res as { data: string }
  fileList.value[index] = {
    ...fileList.value[index],
    name: response.data,
    url: response.data,
    status: 'success'
  }
  message.success('上傳成功')
  emitUpdateModelValue()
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
    fileList.value.push(
      ...(val as string[]).map((url) => ({ name: url.substring(url.lastIndexOf('/') + 1), url }))
    )
  },
  { immediate: true, deep: true }
)
// 傳送圖片連結列表更新
const emitUpdateModelValue = () => {
  emittedModelValue = fileList.value
    .filter((file) => !file.status || file.status === 'success')
    .map((file) => file.url!)
  emit('update:modelValue', emittedModelValue)
}
// 刪除圖片
const handleRemove = (uploadFile: UploadFile) => {
  fileList.value = fileList.value.filter(
    (item) => item.url !== uploadFile.url || item.name !== uploadFile.name
  )
  emitUpdateModelValue()
}

// 圖片上傳錯誤提示
const uploadError = () => {
  ElNotification({
    title: '溫馨提示',
    message: '圖片上傳失敗，請您重新上傳！',
    type: 'error'
  })
}

// 檔案數超出提示
const handleExceed = () => {
  ElNotification({
    title: '溫馨提示',
    message: `目前最多隻能上傳 ${props.limit} 張圖片，請移除後上傳！`,
    type: 'warning'
  })
}
</script>

<style lang="scss" scoped>
.is-error {
  .upload {
    :deep(.el-upload--picture-card),
    :deep(.el-upload-dragger) {
      border: 1px dashed var(--el-color-danger) !important;

      &:hover {
        border-color: var(--el-color-primary) !important;
      }
    }
  }
}

:deep(.disabled) {
  .el-upload--picture-card,
  .el-upload-dragger {
    cursor: not-allowed;
    background: var(--el-disabled-bg-color) !important;
    border: 1px dashed var(--el-border-color-darker);

    &:hover {
      border-color: var(--el-border-color-darker) !important;
    }
  }
}

.upload-box {
  .no-border {
    :deep(.el-upload--picture-card) {
      border: none !important;
    }
  }

  :deep(.upload) {
    .el-upload-dragger {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      padding: 0;
      overflow: hidden;
      border: 1px dashed var(--el-border-color-darker);
      border-radius: var(--upload-border-radius);

      &:hover {
        border: 1px dashed var(--el-color-primary);
      }
    }

    .el-upload-dragger.is-dragover {
      background-color: var(--el-color-primary-light-9);
      border: 2px dashed var(--el-color-primary) !important;
    }

    .el-upload-list__item,
    .el-upload--picture-card {
      width: var(--upload-width);
      height: var(--upload-height);
      background-color: transparent;
      border-radius: var(--upload-border-radius);
    }

    .upload-image {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }

    .upload-handle {
      position: absolute;
      top: 0;
      right: 0;
      display: flex;
      width: 100%;
      height: 100%;
      cursor: pointer;
      background: rgb(0 0 0 / 60%);
      opacity: 0;
      box-sizing: border-box;
      transition: var(--el-transition-duration-fast);
      align-items: center;
      justify-content: center;

      .handle-icon {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 0 6%;
        color: aliceblue;

        .el-icon {
          margin-bottom: 15%;
          font-size: 140%;
        }

        span {
          font-size: 100%;
        }
      }
    }

    .el-upload-list__item {
      &:hover {
        .upload-handle {
          opacity: 1;
        }
      }
    }

    .upload-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      font-size: 12px;
      line-height: 30px;
      color: var(--el-color-info);

      .el-icon {
        font-size: 28px;
        color: var(--el-text-color-secondary);
      }
    }
  }

  .el-upload__tip {
    line-height: 15px;
    text-align: center;
  }
}
</style>
