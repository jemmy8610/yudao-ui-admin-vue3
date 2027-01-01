<template>
  <ContentWrap>
    <!-- 搜尋工作列 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="名字" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="請輸入名字"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="性別" prop="sex">
        <el-select v-model="queryParams.sex" placeholder="請選擇性別" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_USER_SEX)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="建立時間" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="開始日期"
          end-placeholder="結束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-220px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜尋</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重設</el-button>
        <el-button
          type="primary"
          plain
          @click="openForm('create')"
          v-hasPermi="['infra:demo01-contact:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['infra:demo01-contact:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 匯出
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="isEmpty(checkedIds)"
          @click="handleDeleteBatch"
          v-hasPermi="['infra:demo01-contact:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批次刪除
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      row-key="id"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      @selection-change="handleRowCheckboxChange"
    >
      <el-table-column type="selection" width="55" />
      <el-table-column label="編號" align="center" prop="id" />
      <el-table-column label="名字" align="center" prop="name" />
      <el-table-column label="性別" align="center" prop="sex">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.SYSTEM_USER_SEX" :value="scope.row.sex" />
        </template>
      </el-table-column>
      <el-table-column
        label="出生年"
        align="center"
        prop="birthday"
        :formatter="dateFormatter"
        width="180px"
      />
      <el-table-column label="簡介" align="center" prop="description" />
      <el-table-column label="頭像" align="center" prop="avatar" />
      <el-table-column
        label="建立時間"
        align="center"
        prop="createTime"
        :formatter="dateFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" min-width="120px">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="openForm('update', scope.row.id)"
            v-hasPermi="['infra:demo01-contact:update']"
          >
            編輯
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['infra:demo01-contact:delete']"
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
  <Demo01ContactForm ref="formRef" @success="getList" />
</template>

<script setup lang="ts">
import { getIntDictOptions, DICT_TYPE } from '@/utils/dict'
import { isEmpty } from '@/utils/is'
import { dateFormatter } from '@/utils/formatTime'
import download from '@/utils/download'
import { Demo01ContactApi, Demo01Contact } from '@/api/infra/demo/demo01'
import Demo01ContactForm from './Demo01ContactForm.vue'

/** 示例聯絡人 列表 */
defineOptions({ name: 'Demo01Contact' })

const message = useMessage() // 訊息彈窗
const { t } = useI18n() // 國際化

const loading = ref(true) // 列表的載入中
const list = ref<Demo01Contact[]>([]) // 列表的資料
const total = ref(0) // 列表的總頁數
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  sex: undefined,
  createTime: []
})
const queryFormRef = ref() // 搜尋的表單
const exportLoading = ref(false) // 匯出的載入中

/** 查詢列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await Demo01ContactApi.getDemo01ContactPage(queryParams)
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

/** 刪除按鈕操作 */
const handleDelete = async (id: number) => {
  try {
    // 刪除的二次確認
    await message.delConfirm()
    // 發起刪除
    await Demo01ContactApi.deleteDemo01Contact(id)
    message.success(t('common.delSuccess'))
    // 重新整理列表
    await getList()
  } catch {}
}

/** 批次刪除示例聯絡人 */
const handleDeleteBatch = async () => {
  try {
    // 刪除的二次確認
    await message.delConfirm()
    await Demo01ContactApi.deleteDemo01ContactList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

const checkedIds = ref<number[]>([])
const handleRowCheckboxChange = (records: Demo01Contact[]) => {
  checkedIds.value = records.map((item) => item.id)
}

/** 匯出按鈕操作 */
const handleExport = async () => {
  try {
    // 匯出的二次確認
    await message.exportConfirm()
    // 發起匯出
    exportLoading.value = true
    const data = await Demo01ContactApi.exportDemo01Contact(queryParams)
    download.excel(data, '示例聯絡人.xls')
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
