<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="680px">
    <el-table
      v-loading="loading"
      :data="logList"
      border
      stripe
      empty-text="暫無操作紀錄"
      max-height="420"
    >
      <el-table-column align="center" label="訂單 ID" prop="orderId" width="100" />
      <el-table-column label="操作紀錄" min-width="240" prop="content" show-overflow-tooltip />
      <el-table-column align="center" label="操作人" prop="operator" width="120" />
      <el-table-column
        :formatter="dateFormatter"
        align="center"
        label="操作時間"
        prop="createTime"
        width="170"
      />
    </el-table>
    <template #footer>
      <el-button @click="dialogVisible = false">關 閉</el-button>
    </template>
  </Dialog>
</template>

<script lang="ts" setup>
import { dateFormatter } from '@/utils/formatTime'
import * as PickupOrderApi from '@/api/orderfood/pickupOrder'

defineOptions({ name: 'OrderFoodPickupOrderLogDialog' })

const dialogVisible = ref(false)
const loading = ref(false)
const currentOrderNo = ref('')
const logList = ref<PickupOrderApi.PickupOrderLogVO[]>([])

const dialogTitle = computed(() =>
  currentOrderNo.value ? `訂單紀錄 - ${currentOrderNo.value}` : '訂單紀錄'
)

/** 開啟彈窗並載入操作紀錄 */
const open = async (orderId: number, orderNo?: string) => {
  currentOrderNo.value = orderNo || ''
  dialogVisible.value = true
  loading.value = true
  logList.value = []
  try {
    const data = await PickupOrderApi.getPickupOrderLogs(orderId)
    logList.value = data || []
  } finally {
    loading.value = false
  }
}

defineExpose({ open })
</script>
