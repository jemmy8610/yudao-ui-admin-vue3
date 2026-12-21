<template>
  <Dialog v-model="dialogVisible" title="詳情" width="800">
    <el-descriptions :column="1" border>
      <el-descriptions-item label="日誌編號" min-width="120">
        {{ detailData.id }}
      </el-descriptions-item>
      <el-descriptions-item label="登入型別">
        <dict-tag :type="DICT_TYPE.SYSTEM_LOGIN_TYPE" :value="detailData.logType" />
      </el-descriptions-item>
      <el-descriptions-item label="使用者名稱">
        {{ detailData.username }}
      </el-descriptions-item>
      <el-descriptions-item label="登入地址">
        {{ detailData.userIp }}
      </el-descriptions-item>
      <el-descriptions-item label="瀏覽器">
        {{ detailData.userAgent }}
      </el-descriptions-item>
      <el-descriptions-item label="登入結果">
        <dict-tag :type="DICT_TYPE.SYSTEM_LOGIN_RESULT" :value="detailData.result" />
      </el-descriptions-item>
      <el-descriptions-item label="登入日期">
        {{ formatDate(detailData.createTime) }}
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import * as LoginLogApi from '@/api/system/loginLog'

defineOptions({ name: 'SystemLoginLogDetail' })

const dialogVisible = ref(false) // 彈窗的是否展示
const detailLoading = ref(false) // 表單的載入中
const detailData = ref({} as LoginLogApi.LoginLogVO) // 詳情資料

/** 開啟彈窗 */
const open = async (data: LoginLogApi.LoginLogVO) => {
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
