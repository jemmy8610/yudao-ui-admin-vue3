<template>
  <doc-alert title="排程任務" url="https://doc.iocoder.cn/job/" />
  <doc-alert title="非同步任務" url="https://doc.iocoder.cn/async-task/" />
  <doc-alert title="訊息佇列" url="https://doc.iocoder.cn/message-queue/" />

  <ContentWrap>
    <!-- 搜尋工作列 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="120px"
    >
      <el-form-item label="處理器的名字" prop="handlerName">
        <el-input
          v-model="queryParams.handlerName"
          placeholder="請輸入處理器的名字"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="開始執行時間" prop="beginTime">
        <el-date-picker
          v-model="queryParams.beginTime"
          type="date"
          value-format="YYYY-MM-DD HH:mm:ss"
          placeholder="選擇開始執行時間"
          clearable
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="結束執行時間" prop="endTime">
        <el-date-picker
          v-model="queryParams.endTime"
          type="date"
          value-format="YYYY-MM-DD HH:mm:ss"
          placeholder="選擇結束執行時間"
          clearable
          :default-time="new Date('1 23:59:59')"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="任務狀態" prop="status">
        <el-select
          v-model="queryParams.status"
          placeholder="請選擇任務狀態"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.INFRA_JOB_LOG_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜尋</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重設</el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['infra:job:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 匯出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="日誌編號" align="center" prop="id" />
      <el-table-column label="任務編號" align="center" prop="jobId" />
      <el-table-column label="處理器的名字" align="center" prop="handlerName" />
      <el-table-column label="處理器的引數" align="center" prop="handlerParam" />
      <el-table-column label="第幾次執行" align="center" prop="executeIndex" />
      <el-table-column label="執行時間" align="center" width="170s">
        <template #default="scope">
          <span>{{ formatDate(scope.row.beginTime) + ' ~ ' + formatDate(scope.row.endTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="執行時長" align="center" prop="duration">
        <template #default="scope">
          <span>{{ scope.row.duration + ' 毫秒' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="任務狀態" align="center" prop="status">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.INFRA_JOB_LOG_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <el-button
            type="primary"
            link
            @click="openDetail(scope.row.id)"
            v-hasPermi="['infra:job:query']"
          >
            詳細
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分頁元件 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 表單彈窗：檢視 -->
  <JobLogDetail ref="detailRef" />
</template>
<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import download from '@/utils/download'
import JobLogDetail from './JobLogDetail.vue'
import * as JobLogApi from '@/api/infra/jobLog'

defineOptions({ name: 'InfraJobLog' })

const message = useMessage() // 訊息彈窗
const { query } = useRoute() // 查詢引數

const loading = ref(true) // 列表的載入中
const total = ref(0) // 列表的總頁數
const list = ref([]) // 列表的資料
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  jobId: query.id,
  handlerName: undefined,
  beginTime: undefined,
  endTime: undefined,
  status: undefined
})
const queryFormRef = ref() // 搜尋的表單
const exportLoading = ref(false) // 匯出的載入中

/** 查詢列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await JobLogApi.getJobLogPage(queryParams)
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

/** 檢視操作 */
const detailRef = ref()
const openDetail = (rowId?: number) => {
  detailRef.value.open(rowId)
}

/** 匯出按鈕操作 */
const handleExport = async () => {
  try {
    // 匯出的二次確認
    await message.exportConfirm()
    // 發起匯出
    exportLoading.value = true
    const data = await JobLogApi.exportJobLog(queryParams)
    download.excel(data, '排程任務執行日誌.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
