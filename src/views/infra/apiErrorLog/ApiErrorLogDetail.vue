<template>
  <Dialog v-model="dialogVisible" :max-height="500" :scroll="true" title="詳情" width="800">
    <el-descriptions :column="1" border>
      <el-descriptions-item label="日誌主鍵" min-width="120">
        {{ detailData.id }}
      </el-descriptions-item>
      <el-descriptions-item label="鏈路追蹤">
        {{ detailData.traceId }}
      </el-descriptions-item>
      <el-descriptions-item label="應用名">
        {{ detailData.applicationName }}
      </el-descriptions-item>
      <el-descriptions-item label="使用者編號">
        {{ detailData.userId }}
        <dict-tag :type="DICT_TYPE.USER_TYPE" :value="detailData.userType" />
      </el-descriptions-item>
      <el-descriptions-item label="使用者 IP">
        {{ detailData.userIp }}
      </el-descriptions-item>
      <el-descriptions-item label="使用者 UA">
        {{ detailData.userAgent }}
      </el-descriptions-item>
      <el-descriptions-item label="請求資訊">
        {{ detailData.requestMethod }} {{ detailData.requestUrl }}
      </el-descriptions-item>
      <el-descriptions-item label="請求引數">
        {{ detailData.requestParams }}
      </el-descriptions-item>
      <el-descriptions-item label="異常時間">
        {{ formatDate(detailData.exceptionTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="異常名">
        {{ detailData.exceptionName }}
      </el-descriptions-item>
      <el-descriptions-item v-if="detailData.exceptionStackTrace" label="異常堆疊">
        <el-input
          v-model="detailData.exceptionStackTrace"
          :autosize="{ maxRows: 20 }"
          :readonly="true"
          type="textarea"
        />
      </el-descriptions-item>
      <el-descriptions-item label="處理狀態">
        <dict-tag
          :type="DICT_TYPE.INFRA_API_ERROR_LOG_PROCESS_STATUS"
          :value="detailData.processStatus"
        />
      </el-descriptions-item>
      <el-descriptions-item v-if="detailData.processUserId" label="處理人">
        {{ detailData.processUserId }}
      </el-descriptions-item>
      <el-descriptions-item v-if="detailData.processTime" label="處理時間">
        {{ formatDate(detailData.processTime) }}
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import * as ApiErrorLog from '@/api/infra/apiErrorLog'

defineOptions({ name: 'ApiErrorLogDetail' })

const dialogVisible = ref(false) // 彈窗的是否展示
const detailLoading = ref(false) // 表單的載入中
const detailData = ref({} as ApiErrorLog.ApiErrorLogVO) // 詳情資料

/** 開啟彈窗 */
const open = async (data: ApiErrorLog.ApiErrorLogVO) => {
  dialogVisible.value = true
  // 設定資料
  detailLoading.value = true
  try {
    detailData.value = data
  } finally {
    detailLoading.value = false
  }
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗
</script>
