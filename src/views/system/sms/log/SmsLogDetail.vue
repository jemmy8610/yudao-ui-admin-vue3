<template>
  <Dialog v-model="dialogVisible" :max-height="500" :scroll="true" title="詳情" width="800">
    <el-descriptions :column="1" border>
      <el-descriptions-item label="日誌主鍵" min-width="120">
        {{ detailData.id }}
      </el-descriptions-item>
      <el-descriptions-item label="簡訊渠道">
        {{ channelList.find((channel) => channel.id === detailData.channelId)?.signature }}
        <dict-tag :type="DICT_TYPE.SYSTEM_SMS_CHANNEL_CODE" :value="detailData.channelCode" />
      </el-descriptions-item>
      <el-descriptions-item label="簡訊範本">
        {{ detailData.templateId }} | {{ detailData.templateCode }}
        <dict-tag :type="DICT_TYPE.SYSTEM_SMS_TEMPLATE_TYPE" :value="detailData.templateType!" />
      </el-descriptions-item>
      <el-descriptions-item label="API 的範本編號">
        {{ detailData.apiTemplateId }}
      </el-descriptions-item>
      <el-descriptions-item label="使用者資訊">
        {{ detailData.mobile }}
        <span v-if="detailData.userType && detailData.userId">
          <dict-tag :type="DICT_TYPE.USER_TYPE" :value="detailData.userType" />
          ({{ detailData.userId }})
        </span>
      </el-descriptions-item>
      <el-descriptions-item label="簡訊內容">
        {{ detailData.templateContent }}
      </el-descriptions-item>
      <el-descriptions-item label="簡訊引數">
        {{ detailData.templateParams }}
      </el-descriptions-item>
      <el-descriptions-item label="建立時間">
        {{ formatDate(detailData.createTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="傳送狀態">
        <dict-tag :type="DICT_TYPE.SYSTEM_SMS_SEND_STATUS" :value="detailData.sendStatus!" />
      </el-descriptions-item>
      <el-descriptions-item label="傳送時間">
        {{ formatDate(detailData.sendTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="API 傳送結果">
        {{ detailData.apiSendCode }} | {{ detailData.apiSendMsg }}
      </el-descriptions-item>
      <el-descriptions-item label="API 簡訊編號">
        {{ detailData.apiSerialNo }}
      </el-descriptions-item>
      <el-descriptions-item label="API 請求編號">
        {{ detailData.apiRequestId }}
      </el-descriptions-item>
      <el-descriptions-item label="API 接收狀態">
        <dict-tag :type="DICT_TYPE.SYSTEM_SMS_RECEIVE_STATUS" :value="detailData.receiveStatus!" />
        {{ formatDate(detailData.receiveTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="API 接收結果">
        {{ detailData.apiReceiveCode }} | {{ detailData.apiReceiveMsg }}
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import * as SmsLogApi from '@/api/system/sms/smsLog'
import * as SmsChannelApi from '@/api/system/sms/smsChannel'

defineOptions({ name: 'SystemSmsLogDetail' })

const dialogVisible = ref(false) // 彈窗的是否展示
const detailLoading = ref(false) // 表單的載入中
const detailData = ref<SmsLogApi.SmsLogVO>({} as SmsLogApi.SmsLogVO) // 詳情資料
const channelList = ref<SmsChannelApi.SmsChannelVO[]>([]) // 簡訊渠道列表

/** 開啟彈窗 */
const open = async (data: SmsLogApi.SmsLogVO) => {
  dialogVisible.value = true
  // 設定資料
  detailLoading.value = true
  try {
    detailData.value = data
  } finally {
    detailLoading.value = false
  }
  // 載入渠道列表
  channelList.value = await SmsChannelApi.getSimpleSmsChannelList()
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗
</script>
