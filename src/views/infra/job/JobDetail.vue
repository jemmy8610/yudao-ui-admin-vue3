<template>
  <Dialog v-model="dialogVisible" title="任務詳細" width="700px">
    <el-descriptions :column="1" border>
      <el-descriptions-item label="任務編號" min-width="60">
        {{ detailData.id }}
      </el-descriptions-item>
      <el-descriptions-item label="任務名稱">
        {{ detailData.name }}
      </el-descriptions-item>
      <el-descriptions-item label="任務狀態">
        <dict-tag :type="DICT_TYPE.INFRA_JOB_STATUS" :value="detailData.status" />
      </el-descriptions-item>
      <el-descriptions-item label="處理器的名字">
        {{ detailData.handlerName }}
      </el-descriptions-item>
      <el-descriptions-item label="處理器的引數">
        {{ detailData.handlerParam }}
      </el-descriptions-item>
      <el-descriptions-item label="Cron 表示式">
        {{ detailData.cronExpression }}
      </el-descriptions-item>
      <el-descriptions-item label="重試次數">
        {{ detailData.retryCount }}
      </el-descriptions-item>
      <el-descriptions-item label="重試間隔">
        {{ detailData.retryInterval + ' 毫秒' }}
      </el-descriptions-item>
      <el-descriptions-item label="監控超時時間">
        {{ detailData.monitorTimeout > 0 ? detailData.monitorTimeout + ' 毫秒' : '未開啟' }}
      </el-descriptions-item>
      <el-descriptions-item label="後續執行時間">
        <el-timeline>
          <el-timeline-item
            v-for="(nextTime, index) in nextTimes"
            :key="index"
            :timestamp="formatDate(nextTime)"
          >
            第 {{ index + 1 }} 次
          </el-timeline-item>
        </el-timeline>
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import * as JobApi from '@/api/infra/job'

defineOptions({ name: 'InfraJobDetail' })

const dialogVisible = ref(false) // 彈窗的是否展示
const detailLoading = ref(false) // 表單的載入中
const detailData = ref({} as JobApi.JobVO) // 詳情資料
const nextTimes = ref([]) // 下一輪執行時間的陣列

/** 開啟彈窗 */
const open = async (id: number) => {
  dialogVisible.value = true
  // 檢視，設定資料
  if (id) {
    detailLoading.value = true
    try {
      detailData.value = await JobApi.getJob(id)
      // 取得下一次執行時間
      nextTimes.value = await JobApi.getJobNextTimes(id)
    } finally {
      detailLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗
</script>
