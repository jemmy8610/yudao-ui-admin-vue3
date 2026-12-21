<template>
  <Dialog v-model="dialogVisible" :max-height="500" :scroll="true" title="詳情" width="800">
    <el-descriptions v-loading="detailLoading" :column="1" border>
      <el-descriptions-item label="日誌主鍵" min-width="120">
        {{ detailData.id }}
      </el-descriptions-item>
      <el-descriptions-item label="郵箱帳號">
        {{ accountList.find((account) => account.id === detailData.accountId)?.mail }}
      </el-descriptions-item>
      <el-descriptions-item label="郵件模板">
        {{ detailData.templateId }} | {{ detailData.templateCode }}
      </el-descriptions-item>
      <el-descriptions-item label="模版傳送人名稱">
        {{ detailData.templateNickname }}
      </el-descriptions-item>
      <el-descriptions-item label="接收使用者">
        <span v-if="detailData.userType && detailData.userId">
          <dict-tag :type="DICT_TYPE.USER_TYPE" :value="detailData.userType" />
          ({{ detailData.userId }})
        </span>
        <span v-else>無</span>
      </el-descriptions-item>
      <el-descriptions-item label="接收資訊">
        <div>
          <div v-if="detailData.toMails && detailData.toMails.length > 0">
            收件：
            <span v-for="(mail, index) in detailData.toMails" :key="mail">
              {{ mail }}<span v-if="Number(index) < detailData.toMails.length - 1">、</span>
            </span>
          </div>
          <div v-if="detailData.ccMails && detailData.ccMails.length > 0">
            抄送：
            <span v-for="(mail, index) in detailData.ccMails" :key="mail">
              {{ mail }}<span v-if="Number(index) < detailData.ccMails.length - 1">、</span>
            </span>
          </div>
          <div v-if="detailData.bccMails && detailData.bccMails.length > 0">
            密送：
            <span v-for="(mail, index) in detailData.bccMails" :key="mail">
              {{ mail }}<span v-if="Number(index) < detailData.bccMails.length - 1">、</span>
            </span>
          </div>
        </div>
      </el-descriptions-item>
      <el-descriptions-item label="郵件標題">
        {{ detailData.templateTitle }}
      </el-descriptions-item>
      <el-descriptions-item label="郵件內容">
        <div v-dompurify-html="detailData.templateContent"></div>
      </el-descriptions-item>
      <el-descriptions-item label="郵件引數">
        {{ detailData.templateParams }}
      </el-descriptions-item>
      <el-descriptions-item label="建立時間">
        {{ formatDate(detailData.createTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="傳送狀態">
        <dict-tag :type="DICT_TYPE.SYSTEM_MAIL_SEND_STATUS" :value="detailData.sendStatus" />
      </el-descriptions-item>
      <el-descriptions-item label="傳送時間">
        {{ formatDate(detailData.sendTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="傳送返回的訊息編號">
        {{ detailData.sendMessageId }}
      </el-descriptions-item>
      <el-descriptions-item label="傳送異常">
        {{ detailData.sendException }}
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import * as MailLogApi from '@/api/system/mail/log'
import * as MailAccountApi from '@/api/system/mail/account'

defineOptions({ name: 'SystemMailLogDetail' })

const dialogVisible = ref(false) // 彈窗的是否展示
const detailLoading = ref(false) // 表單的載入中
const detailData = ref({} as MailLogApi.MailLogVO) // 詳情資料
const accountList = ref<MailAccountApi.MailAccountVO[]>([]) // 郵箱帳號列表

/** 開啟彈窗 */
const open = async (id: number) => {
  dialogVisible.value = true
  // 設定資料
  detailLoading.value = true
  try {
    detailData.value = {} as MailLogApi.MailLogVO
    detailData.value = await MailLogApi.getMailLog(id)
    accountList.value = await MailAccountApi.getSimpleMailAccountList()
  } finally {
    detailLoading.value = false
  }
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗
</script>
