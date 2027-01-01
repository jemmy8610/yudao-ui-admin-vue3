<template>
  <Dialog v-model="dialogVisible" title="匯入" width="460px">
    <el-upload
      ref="uploadRef"
      v-model:file-list="fileList"
      :auto-upload="false"
      :limit="1"
      :disabled="uploading"
      accept=".xls,.xlsx"
      drag
      :on-exceed="handleExceed"
    >
      <Icon icon="ep:upload-filled" class="mb-8px text-48px text-gray-400" />
      <div class="el-upload__text">將檔案拖曳到此處，或<em>點擊上傳</em></div>
      <template #tip>
        <div class="mt-8px flex items-center justify-center gap-6px text-12px text-gray-500">
          <span>僅允許匯入 xls、xlsx 格式檔案。</span>
          <el-link type="primary" :underline="false" @click="handleDownloadTemplate">
            下載範本
          </el-link>
        </div>
      </template>
    </el-upload>

    <template #footer>
      <el-button type="primary" :loading="uploading" @click="submitImport">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import type { UploadUserFile } from 'element-plus'
import download from '@/utils/download'
import * as DeskApi from '@/api/orderfood/desk'

defineOptions({ name: 'OrderFoodDeskImportDialog' })

const message = useMessage()
const emit = defineEmits(['success'])

const dialogVisible = ref(false)
const uploading = ref(false)
const fileList = ref<UploadUserFile[]>([])

const open = () => {
  fileList.value = []
  dialogVisible.value = true
}
defineExpose({ open })

const handleExceed = () => {
  message.warning('一次最多只能上傳一個檔案')
}

const handleDownloadTemplate = async () => {
  const data = await DeskApi.downloadDeskImportTemplate()
  download.excel(data, '桌號匯入範本.xlsx')
}

const submitImport = async () => {
  const rawFile = fileList.value[0]?.raw
  if (!rawFile) {
    message.warning('請先選擇要匯入的 Excel 檔案')
    return
  }

  uploading.value = true
  try {
    const res = await DeskApi.importDesks(rawFile)
    const createdCount = res.createNumbers?.length || 0
    const failedEntries = Object.entries(res.failureReasons || {})

    let summary = `匯入成功：${createdCount} 筆`
    if (failedEntries.length > 0) {
      summary += `；匯入失敗：${failedEntries.length} 筆`
      const details = failedEntries
        .slice(0, 10)
        .map(([k, reason]) => `${k}：${reason}`)
        .join('\n')
      await message.alert(`${summary}\n\n${details}`, '匯入結果')
    } else {
      message.success(summary)
    }

    dialogVisible.value = false
    emit('success')
  } finally {
    uploading.value = false
  }
}
</script>
