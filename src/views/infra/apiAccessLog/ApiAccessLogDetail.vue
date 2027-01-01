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
      <el-descriptions-item label="使用者資訊">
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
      <el-descriptions-item label="請求結果">
        {{ detailData.responseBody }}
      </el-descriptions-item>
      <el-descriptions-item label="請求時間">
        {{ formatDate(detailData.beginTime) }} ~ {{ formatDate(detailData.endTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="請求耗時">{{ detailData.duration }} ms</el-descriptions-item>
      <el-descriptions-item label="操作結果">
        <div v-if="detailData.resultCode === 0">正常</div>
        <div v-else-if="detailData.resultCode > 0">
          失敗 | {{ detailData.resultCode }} | {{ detailData.resultMsg }}
        </div>
      </el-descriptions-item>
      <el-descriptions-item label="操作模組">
        {{ detailData.operateModule }}
      </el-descriptions-item>
      <el-descriptions-item label="操作名">
        {{ detailData.operateName }}
      </el-descriptions-item>
      <el-descriptions-item label="操作名">
        <dict-tag :type="DICT_TYPE.INFRA_OPERATE_TYPE" :value="detailData.operateType" />
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>

<script lang="ts" setup>
import { DICT_TYPE } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import * as ApiAccessLog from '@/api/infra/apiAccessLog'

defineOptions({ name: 'ApiAccessLogDetail' })

const dialogVisible = ref(false) // 彈窗的是否展示
const detailLoading = ref(false) // 表單地載入中
const detailData = ref({} as ApiAccessLog.ApiAccessLogVO) // 詳情資料

/** 開啟彈窗 */
const open = async (data: ApiAccessLog.ApiAccessLogVO) => {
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
