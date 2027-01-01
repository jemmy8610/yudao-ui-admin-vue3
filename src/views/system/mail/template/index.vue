<template>
  <doc-alert title="郵件配置" url="https://doc.iocoder.cn/mail" />

  <ContentWrap>
    <!-- 搜尋工作列 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="150px"
    >
      <el-form-item label="範本編碼" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="請輸入範本編碼"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="範本名稱" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="請輸入範本名稱"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="信箱帳號" prop="accountId">
        <el-select
          v-model="queryParams.accountId"
          placeholder="請選擇信箱帳號"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="account in accountList"
            :key="account.id"
            :value="account.id!"
            :label="account.mail"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="開啟狀態" prop="status">
        <el-select
          v-model="queryParams.status"
          placeholder="請選擇開啟狀態"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="建立時間" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="開始日期"
          end-placeholder="結束日期"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜尋</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重設</el-button>
        <el-button
          type="primary"
          plain
          @click="openForm('create')"
          v-hasPermi="['system:mail-template:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" />新增
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['system:mail-template:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" />批次刪除
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <el-table-column type="selection" width="55" />
      <el-table-column
        label="範本編碼"
        align="center"
        prop="code"
        width="120"
        :show-overflow-tooltip="true"
      />
      <el-table-column
        label="範本名稱"
        align="center"
        prop="name"
        width="120"
        :show-overflow-tooltip="true"
      />
      <el-table-column
        label="範本標題"
        align="center"
        prop="title"
        width="150"
        :show-overflow-tooltip="true"
      />
      <el-table-column
        label="範本內容"
        align="center"
        prop="content"
        min-width="200"
        :show-overflow-tooltip="true"
      />
      <el-table-column label="信箱帳號" align="center" prop="accountId" width="200">
        <template #default="scope">
          {{ getAccountMail(scope.row.accountId) }}
        </template>
      </el-table-column>
      <el-table-column
        label="傳送人名稱"
        align="center"
        prop="nickname"
        width="120"
        :show-overflow-tooltip="true"
      />
      <el-table-column label="開啟狀態" align="center" prop="status" width="80">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="建立時間"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateFormatter"
      />
      <el-table-column label="操作" align="center" width="210" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="openForm('update', scope.row.id)"
            v-hasPermi="['system:mail-template:update']"
          >
            修改
          </el-button>
          <el-button
            link
            type="primary"
            @click="openSendForm(scope.row.id)"
            v-hasPermi="['system:mail-template:send-mail']"
          >
            測試
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['system:mail-template:delete']"
          >
            刪除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分頁 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 表單彈窗：新增/修改 -->
  <MailTemplateForm ref="formRef" @success="getList" />
  <!-- 表單彈窗：測試傳送 -->
  <MailTemplateSendForm ref="sendFormRef" />
</template>
<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { dateFormatter } from '@/utils/formatTime'
import * as MailTemplateApi from '@/api/system/mail/template'
import * as MailAccountApi from '@/api/system/mail/account'
import MailTemplateForm from './MailTemplateForm.vue'
import MailTemplateSendForm from './MailTemplateSendForm.vue'

defineOptions({ name: 'SystemMailTemplate' })

const message = useMessage() // 訊息彈窗
const { t } = useI18n() // 國際化

const loading = ref(false) // 列表的載入中
const total = ref(0) // 列表的總頁數
const list = ref([]) // 列表的資料
const queryFormRef = ref() // 搜尋的表單
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  code: '',
  name: '',
  accountId: undefined,
  status: undefined,
  createTime: []
})
const accountList = ref<MailAccountApi.MailAccountVO[]>([]) // 信箱帳號列表

/** 查詢列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await MailTemplateApi.getMailTemplatePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜尋按鈕操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 重設按鈕操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 新增/修改操作 */
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id)
}

/** 傳送郵件按鈕 */
const sendFormRef = ref()
const openSendForm = (id: number) => {
  sendFormRef.value.open(id)
}

/** 刪除按鈕操作 */
const handleDelete = async (id: number) => {
  try {
    // 刪除的二次確認
    await message.delConfirm()
    // 發起刪除
    await MailTemplateApi.deleteMailTemplate(id)
    message.success(t('common.delSuccess'))
    // 重新整理列表
    await getList()
  } catch {}
}

/** 批次刪除按鈕操作 */
const checkedIds = ref<number[]>([])
const handleRowCheckboxChange = (rows: MailTemplateApi.MailTemplateVO[]) => {
  checkedIds.value = rows.map((row) => row.id!)
}

const handleDeleteBatch = async () => {
  try {
    // 刪除的二次確認
    await message.delConfirm()
    // 發起批次刪除
    await MailTemplateApi.deleteMailTemplateList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 重新整理列表
    await getList()
  } catch {}
}

/** 取得信箱帳號名稱 */
const getAccountMail = (accountId: number) => {
  const account = accountList.value.find((account) => account.id === accountId)
  return account?.mail || ''
}

/** 初始化 **/
onMounted(async () => {
  await getList()
  // 載入信箱帳號列表
  accountList.value = await MailAccountApi.getSimpleMailAccountList()
})
</script>
