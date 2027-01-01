<script lang="ts" setup>
import type { AjDataSetRespVO } from '@/api/report/ajreport/data-set'
import { getDataSet } from '@/api/report/ajreport/data-set'
import { JsonViewer } from '@/components/json-viewer'

defineOptions({ name: 'ReportAjDataSetPreview' })

const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const loading = ref(false)
const sampleResult = ref<any>({}) // 已儲存的結果案例

/** 開啟彈窗：展示已儲存的 sampleResult */
async function open(row: AjDataSetRespVO) {
  dialogVisible.value = true
  dialogTitle.value = row.name
  sampleResult.value = {}
  loading.value = true
  try {
    const data = await getDataSet(row.id!)
    if (data.sampleResult) {
      try {
        JSON.parse(data.sampleResult)
        // 傳原文給 JsonViewer 解析，較長的數字（如雪花編號）不丟精度
        sampleResult.value = data.sampleResult
      } catch {
        message.error('結果案例不是合法的 JSON')
      }
    }
  } finally {
    loading.value = false
  }
}

/** 供父元件開啟預覽彈窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="70%" :loading="loading">
    <!-- 只讀展示已儲存的結果案例：JSON 樹預設展開 3 層，可摺疊 -->
    <div class="h-420px overflow-auto">
      <JsonViewer :value="sampleResult" :expand-depth="3" copyable boxed />
    </div>
    <template #footer>
      <ElButton type="primary" @click="dialogVisible = false">關 閉</ElButton>
    </template>
  </Dialog>
</template>
