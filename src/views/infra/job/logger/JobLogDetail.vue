<template>
  <Dialog v-model="dialogVisible" title="任務詳細" width="700px">
    <el-descriptions :column="1" border>
      <el-descriptions-item label="日誌編號" min-width="60">
        {{ detailData.id }}
      </el-descriptions-item>
      <el-descriptions-item label="任務編號">
        {{ detailData.jobId }}
      </el-descriptions-item>
      <el-descriptions-item label="處理器的名字">
        {{ detailData.handlerName }}
      </el-descriptions-item>
      <el-descriptions-item label="處理器的引數">
        {{ detailData.handlerParam }}
      </el-descriptions-item>
      <el-descriptions-item label="第幾次執行">
        {{ detailData.executeIndex }}
      </el-descriptions-item>
      <el-descriptions-item label="執行時間">
        {{ formatDate(detailData.beginTime) + ' ~ ' + formatDate(detailData.endTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="執行時長">
        {{ detailData.duration + ' 毫秒' }}
      </el-descriptions-item>
      <el-descriptions-item label="任務狀態">
        <dict-tag :type="DICT_TYPE.INFRA_JOB_LOG_STATUS" :value="detailData.status" />
      </el-descriptions-item>
      <el-descriptions-item label="執行結果">
        {{ detailData.result }}
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import * as JobLogApi from '@/api/infra/jobLog'

defineOptions({ name: 'JobLogDetail' })

const dialogVisible = ref(false) // 彈窗的是否展示
const detailLoading = ref(false) // 表單的載入中
const detailData = ref({} as JobLogApi.JobLogVO) // 詳情資料

/** 開啟彈窗 */
const open = async (id: number) => {
  dialogVisible.value = true
  // 檢視，設定資料
  if (id) {
    detailLoading.value = true
    try {
      detailData.value = await JobLogApi.getJobLog(id)
    } finally {
      detailLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗
</script>
