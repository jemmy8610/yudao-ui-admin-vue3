<template>
  <Dialog v-model="dialogVisible" :max-height="500" :scroll="true" title="詳情">
    <el-descriptions :column="1" border>
      <el-descriptions-item label="編號" min-width="120">
        {{ detailData.id }}
      </el-descriptions-item>
      <el-descriptions-item label="使用者型別">
        <dict-tag :type="DICT_TYPE.USER_TYPE" :value="detailData.userType" />
      </el-descriptions-item>
      <el-descriptions-item label="使用者編號">
        {{ detailData.userId }}
      </el-descriptions-item>
      <el-descriptions-item label="模版編號">
        {{ detailData.templateId }}
      </el-descriptions-item>
      <el-descriptions-item label="模板編碼">
        {{ detailData.templateCode }}
      </el-descriptions-item>
      <el-descriptions-item label="傳送人名稱">
        {{ detailData.templateNickname }}
      </el-descriptions-item>
      <el-descriptions-item label="模版內容">
        {{ detailData.templateContent }}
      </el-descriptions-item>
      <el-descriptions-item label="模版引數">
        {{ detailData.templateParams }}
      </el-descriptions-item>
      <el-descriptions-item label="模版型別">
        <dict-tag :type="DICT_TYPE.SYSTEM_NOTIFY_TEMPLATE_TYPE" :value="detailData.templateType" />
      </el-descriptions-item>
      <el-descriptions-item label="是否已讀">
        <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="detailData.readStatus" />
      </el-descriptions-item>
      <el-descriptions-item label="閱讀時間">
        {{ formatDate(detailData.readTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="建立時間">
        {{ formatDate(detailData.createTime) }}
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import * as NotifyMessageApi from '@/api/system/notify/message'

defineOptions({ name: 'SystemNotifyMessageDetail' })

const dialogVisible = ref(false) // 彈窗的是否展示
const detailLoading = ref(false) // 表單的載入中
const detailData = ref({} as NotifyMessageApi.NotifyMessageVO) // 詳情資料

/** 開啟彈窗 */
const open = async (data: NotifyMessageApi.NotifyMessageVO) => {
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
