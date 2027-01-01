<!-- 資料集列表頁 -->
<script lang="ts" setup>
import type { FormInstance, UploadRequestOptions } from 'element-plus'
import type { AjDataSetPageReqVO, AjDataSetRespVO } from '@/api/report/ajreport/data-set'

import { checkPermi } from '@/utils/permission'
import download from '@/utils/download'
import {
  deleteDataSet,
  deleteDataSetList,
  exportDataSet,
  getDataSetPage,
  importDataSet
} from '@/api/report/ajreport/data-set'
import { DICT_TYPE } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'

import { DataSourceSelect } from '../data-source/components'
import DataSetForm from './modules/form.vue'
import DataSetPreview from './modules/preview.vue'
import DataSetCopyForm from './modules/copy-form.vue'

defineOptions({ name: 'ReportAjDataSet' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<AjDataSetRespVO[]>([])
const queryParams = reactive<AjDataSetPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  sourceCode: undefined,
  type: undefined
})
const queryFormRef = ref<FormInstance>()

/** 重新整理列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDataSetPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜尋列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜尋條件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

const formRef = ref<InstanceType<typeof DataSetForm>>()
/** 新增或編輯資料集：新增時指定資料集型別（sql、http） */
function handleForm(id?: number, dataSetType?: string) {
  formRef.value?.open(id, dataSetType)
}

const previewRef = ref<InstanceType<typeof DataSetPreview>>() // 資料預覽、複製操作
const copyFormRef = ref<InstanceType<typeof DataSetCopyForm>>()

/** 更多操作 */
function handleCommand(command: string, row: AjDataSetRespVO) {
  switch (command) {
    case 'preview':
      previewRef.value?.open(row)
      break
    case 'copy':
      copyFormRef.value?.open(row)
      break
    case 'delete':
      return handleDelete(row.id!)
  }
}

/** 刪除資料集 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 發起刪除
  await deleteDataSet(id)
  message.success('刪除成功')
  // 重新整理列表
  await handleRefresh()
}

const checkedIds = ref<number[]>([])
/** 記錄勾選的資料集編號 */
function handleRowCheckboxChange(rows: AjDataSetRespVO[]) {
  checkedIds.value = rows.map((row) => row.id!)
}

/** 批次刪除資料集 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 發起批次刪除
  await deleteDataSetList(checkedIds.value)
  checkedIds.value = []
  message.success('刪除成功')
  // 重新整理列表
  await handleRefresh()
}

const importLoading = ref(false)
/** 匯入資料集定義：編碼已存在的跳過，其餘在同一事務裡新建，任一條不合法時全部不匯入 */
async function handleImport(options: UploadRequestOptions) {
  importLoading.value = true
  try {
    const { data } = await importDataSet(options.file)
    const tips = [`新建 ${data.createCodes.length} 個`]
    if (data.existCodes.length) {
      tips.push(`編碼已存在、跳過 ${data.existCodes.length} 個：${data.existCodes.join('、')}`)
    }
    message.success('匯入完成：' + tips.join('；'))
    await handleRefresh()
  } finally {
    importLoading.value = false
  }
}

const exportLoading = ref(false)
/** 匯出所選資料集的定義（含引數、轉換） */
async function handleExport() {
  exportLoading.value = true
  try {
    const data = await exportDataSet(checkedIds.value)
    download.json(data, 'dataset.json')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <!-- 搜尋工作欄 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="84px"
    >
      <ElFormItem label="資料集編碼" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="請輸入資料集編碼"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="資料集名稱" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="請輸入資料集名稱"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="資料來源" prop="sourceCode">
        <DataSourceSelect v-model="queryParams.sourceCode" clearable class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="資料集型別" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="請選擇資料集型別"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.REPORT_AJ_DATA_SET_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜尋</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElDropdown
          class="mr-12px"
          @command="(dataSetType) => handleForm(undefined, dataSetType)"
          v-hasPermi="['report:aj:data-set:create']"
        >
          <ElButton type="primary" plain>
            <Icon icon="ep:plus" class="mr-5px" /> 新增 <Icon icon="ep:arrow-down" class="ml-5px" />
          </ElButton>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem
                v-for="dict in getStringDictOptions(DICT_TYPE.REPORT_AJ_DATA_SET_TYPE)"
                :key="dict.value"
                :command="dict.value"
              >
                {{ dict.label }}
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
        <ElButton
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['report:aj:data-set:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批次刪除
        </ElButton>
        <!-- 匯入、匯出資料集定義：JSON 格式同大屏 ZIP 裡的 dataset.json，可在租戶、環境之間遷移 -->
        <ElUpload
          v-hasPermi="['report:aj:data-set:create']"
          class="mx-12px inline-block"
          accept=".json"
          :show-file-list="false"
          :http-request="handleImport"
        >
          <ElButton type="warning" plain :loading="importLoading">
            <Icon icon="ep:upload" class="mr-5px" /> 匯入
          </ElButton>
        </ElUpload>
        <ElButton
          type="success"
          plain
          :disabled="checkedIds.length === 0"
          :loading="exportLoading"
          @click="handleExport"
          v-hasPermi="['report:aj:data-set:query']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 匯出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <ElTableColumn type="selection" width="55" />
      <ElTableColumn label="ID" align="center" prop="id" width="80" />
      <ElTableColumn label="資料集編碼" align="center" prop="code" min-width="140" />
      <ElTableColumn label="資料集名稱" align="center" prop="name" min-width="140" />
      <ElTableColumn label="描述" align="center" prop="description" min-width="160" />
      <ElTableColumn label="資料來源編碼" align="center" prop="sourceCode" min-width="140" />
      <ElTableColumn label="資料集型別" align="center" prop="type" width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.REPORT_AJ_DATA_SET_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="狀態" align="center" prop="status" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="150" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['report:aj:data-set:update']"
          >
            編輯
          </ElButton>
          <ElDropdown
            @command="(command) => handleCommand(command, scope.row)"
            v-hasPermi="[
              'report:aj:data-set:query',
              'report:aj:data-set:copy',
              'report:aj:data-set:delete'
            ]"
          >
            <ElButton type="primary" link><Icon icon="ep:d-arrow-right" /> 更多</ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <ElDropdownItem command="preview" v-if="checkPermi(['report:aj:data-set:query'])">
                  資料預覽
                </ElDropdownItem>
                <ElDropdownItem command="copy" v-if="checkPermi(['report:aj:data-set:copy'])">
                  複製
                </ElDropdownItem>
                <ElDropdownItem command="delete" v-if="checkPermi(['report:aj:data-set:delete'])">
                  刪除
                </ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分頁 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表單彈窗：新增/修改 -->
  <DataSetForm ref="formRef" @success="handleRefresh" />
  <!-- 資料預覽彈窗 -->
  <DataSetPreview ref="previewRef" />
  <!-- 複製彈窗 -->
  <DataSetCopyForm ref="copyFormRef" @success="handleRefresh" />
</template>
