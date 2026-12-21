<template>
  <Dialog v-model="dialogVisible" :max-height="500" :scroll="true" title="詳情" width="800">
    <el-descriptions :column="1" border>
      <el-descriptions-item label="日誌主鍵" min-width="120">
        {{ detailData.id }}
      </el-descriptions-item>
      <el-descriptions-item label="鏈路追蹤" v-if="detailData.traceId">
        {{ detailData.traceId }}
      </el-descriptions-item>
      <el-descriptions-item label="操作人編號">
        {{ detailData.userId }}
      </el-descriptions-item>
      <el-descriptions-item label="操作人名字">
        {{ detailData.userName }}
      </el-descriptions-item>
      <el-descriptions-item label="操作人 IP">
        {{ detailData.userIp }}
      </el-descriptions-item>
      <el-descriptions-item label="操作人 UA">
        {{ detailData.userAgent }}
      </el-descriptions-item>
      <el-descriptions-item label="操作模組">
        {{ detailData.type }}
      </el-descriptions-item>
      <el-descriptions-item label="操作名">
        {{ detailData.subType }}
      </el-descriptions-item>
      <el-descriptions-item label="操作內容">
        {{ detailData.action }}
      </el-descriptions-item>
      <el-descriptions-item v-if="detailData.extra" label="操作拓展引數">
        {{ detailData.extra }}
      </el-descriptions-item>
      <el-descriptions-item label="請求 URL">
        {{ detailData.requestMethod }} {{ detailData.requestUrl }}
      </el-descriptions-item>
      <el-descriptions-item label="操作時間">
        {{ formatDate(detailData.createTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="業務編號">
        {{ detailData.bizId }}
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>
<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'
import * as OperateLogApi from '@/api/system/operatelog'

defineOptions({ name: 'SystemOperateLogDetail' })

const dialogVisible = ref(false) // 彈窗的是否展示
const detailLoading = ref(false) // 表單的載入中
const detailData = ref({} as OperateLogApi.OperateLogVO) // 詳情資料

/** 開啟彈窗 */
const open = async (data: OperateLogApi.OperateLogVO) => {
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
