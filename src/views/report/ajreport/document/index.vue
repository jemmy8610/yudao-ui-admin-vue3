<!-- 資料包表列表頁 -->
<script lang="ts" setup>
import type { AjReportPageReqVO, AjReportRespVO } from '@/api/report/ajreport/report'
import type { FormInstance } from 'element-plus'

import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import { deleteDocument, deleteDocumentList, getDocumentPage } from '@/api/report/ajreport/document'
import { DICT_TYPE, AJ_DOCUMENT_TYPES, AJ_PERMISSION, AJ_REPORT_TYPE } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import { getReportPagePath, getReportPermission } from '@/views/report/ajreport/utils'

import { ReportCard } from '../components'
import { ShareForm } from '../share/components'
import DocumentForm from './modules/form.vue'
import DocumentCopyForm from './modules/copy-form.vue'

/** 資料包表（Excel、Word、PDF）列表：基本資訊、可見範圍的增刪改，設計、預覽在新視窗開啟 */
defineOptions({ name: 'ReportAjDocument' })

const message = useMessage()
const router = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<AjReportRespVO[]>([])
const queryParams = reactive<AjReportPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  type: undefined,
  name: undefined,
  code: undefined,
  author: undefined
})
const queryFormRef = ref<FormInstance>()

const TYPE_ICONS: Record<string, string> = {
  [AJ_REPORT_TYPE.EXCEL]: 'fa-solid:file-excel',
  [AJ_REPORT_TYPE.WORD]: 'fa-solid:file-word',
  [AJ_REPORT_TYPE.PDF]: 'fa-solid:file-pdf'
} // 各型別在卡片上的圖示
const typeOptions = computed(() =>
  getStringDictOptions(DICT_TYPE.REPORT_AJ_REPORT_TYPE).filter((dict) =>
    AJ_DOCUMENT_TYPES.includes(dict.value)
  )
) // 型別篩選：只列 Excel、Word、PDF（字典裡還有大屏）

/** 重新整理列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDocumentPage(queryParams)
    list.value = data.list
    total.value = data.total
    // 只保留還在當前頁的勾選：翻頁、篩選、刪除之後，看不見的報表不會留在批次刪除裡
    checkedIds.value = checkedIds.value.filter((id) => data.list.some((row) => row.id === id))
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

const formRef = ref<InstanceType<typeof DocumentForm>>()
/** 新增或編輯資料包表 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 「更多」裡至少有一個有許可權的操作時才顯示 */
function hasMoreAction(row: AjReportRespVO) {
  return checkPermi([
    AJ_PERMISSION.DOCUMENT.update,
    AJ_PERMISSION.DOCUMENT.create,
    getReportPermission(row.type, 'share'),
    AJ_PERMISSION.DOCUMENT.delete
  ])
}

/** 在新視窗開啟預覽、設計頁（路由由宿主的靜態路由提供） */
function handleOpenPage(row: { code: string; type: string }, page: 'viewer' | 'designer') {
  const route = router.resolve({
    path: getReportPagePath(row.type, page),
    query: { reportCode: row.code }
  })
  openWindow(route.href)
}

const copyFormRef = ref<InstanceType<typeof DocumentCopyForm>>()
const shareFormRef = ref<InstanceType<typeof ShareForm>>()

/** 更多操作 */
function handleCommand(command: string, row: AjReportRespVO) {
  switch (command) {
    case 'update':
      handleForm(row.id)
      break
    case 'share':
      shareFormRef.value?.open({
        reportCode: row.code,
        reportName: row.name,
        reportType: row.type
      })
      break
    case 'copy':
      copyFormRef.value?.open(row)
      break
    case 'delete':
      return handleDelete(row.id!)
  }
}

/** 刪除資料包表 */
async function handleDelete(id: number) {
  try {
    // 後端會連帶刪除報表內容，並同時撤銷該報表的全部分享
    await message.delConfirm(
      '刪除報表會同時刪除報表內容，並同時撤銷該報表的全部分享，是否確認刪除？'
    )
  } catch {
    return
  }
  // 發起刪除
  await deleteDocument(id)
  message.success('刪除成功')
  // 重新整理列表
  await handleRefresh()
}

const canDelete = computed(() => checkPermi([AJ_PERMISSION.DOCUMENT.delete]))
const checkedIds = ref<number[]>([]) // 勾選的報表編號，只含當前頁的
const allChecked = computed(
  () => list.value.length > 0 && list.value.every((row) => checkedIds.value.includes(row.id!))
)
/** 勾選或取消勾選單個資料包表 */
function handleCheck(id: number, checked: boolean) {
  checkedIds.value = checked
    ? checkedIds.value.concat(id)
    : checkedIds.value.filter((item) => item !== id)
}

/** 全選或取消全選當前頁的資料包表 */
function handleCheckAll(checked: boolean) {
  checkedIds.value = checked ? list.value.map((row) => row.id!) : []
}

/** 批次刪除資料包表 */
async function handleDeleteBatch() {
  try {
    // 後端會連帶刪除報表內容，並同時撤銷該報表的全部分享
    await message.delConfirm(
      '刪除報表會同時刪除報表內容，並同時撤銷該報表的全部分享，是否確認刪除？'
    )
  } catch {
    return
  }
  // 發起批次刪除
  await deleteDocumentList(checkedIds.value)
  checkedIds.value = []
  message.success('刪除成功')
  // 重新整理列表
  await handleRefresh()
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
      label-width="68px"
    >
      <ElFormItem label="報表型別" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="請選擇報表型別"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in typeOptions"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="報表名稱" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="請輸入報表名稱"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="報表編碼" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="請輸入報表編碼"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="製作人" prop="author">
        <ElInput
          v-model="queryParams.author"
          placeholder="請輸入製作人"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜尋</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['report:aj:document:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['report:aj:document:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批次刪除
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <!-- 全選當前頁：有刪除許可權時才有勾選；卡片列表中只有本頁開啟 ReportCard 的 checkable，是批次刪除（delete-list）的前端入口 -->
    <div v-if="canDelete && list.length > 0" class="mb-12px">
      <ElCheckbox
        :model-value="allChecked"
        :indeterminate="checkedIds.length > 0 && !allChecked"
        @change="(value) => handleCheckAll(!!value)"
      >
        全選當前頁
      </ElCheckbox>
      <span
        v-if="checkedIds.length > 0"
        class="ml-8px text-12px text-[var(--el-text-color-secondary)]"
      >
        已選 {{ checkedIds.length }} 項
      </span>
    </div>
    <div
      v-loading="loading"
      class="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] min-h-120px gap-20px"
    >
      <ReportCard
        v-for="item in list"
        :key="item.id"
        :title="item.name"
        :code="item.code"
        :icon="TYPE_ICONS[item.type] || 'ep:document'"
        :checkable="canDelete"
        :checked="checkedIds.includes(item.id!)"
        @update:checked="(value) => handleCheck(item.id!, value)"
      >
        <template #tags>
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="item.status!" />
        </template>
        <div v-if="item.author" class="truncate" :title="item.author">
          製作人：{{ item.author }}
        </div>
        <div v-if="item.description" class="truncate" :title="item.description">
          {{ item.description }}
        </div>
        <template #actions>
          <ElButton
            v-if="checkPermi([getReportPermission(item.type, 'query')])"
            link
            type="primary"
            @click="handleOpenPage(item, 'viewer')"
          >
            <Icon icon="ep:view" class="mr-3px" /> 預覽
          </ElButton>
          <ElButton
            v-if="checkPermi([getReportPermission(item.type, 'design')])"
            link
            type="primary"
            @click="handleOpenPage(item, 'designer')"
          >
            <Icon icon="ep:edit" class="mr-3px" /> 設計
          </ElButton>
          <ElDropdown
            v-if="hasMoreAction(item)"
            trigger="click"
            @command="(command) => handleCommand(command, item)"
          >
            <ElButton type="primary" link><Icon icon="ep:d-arrow-right" /> 更多</ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <ElDropdownItem command="update" v-if="checkPermi([AJ_PERMISSION.DOCUMENT.update])">
                  編輯
                </ElDropdownItem>
                <ElDropdownItem command="copy" v-if="checkPermi([AJ_PERMISSION.DOCUMENT.create])">
                  複製
                </ElDropdownItem>
                <ElDropdownItem
                  command="share"
                  v-if="checkPermi([getReportPermission(item.type, 'share')])"
                >
                  分享
                </ElDropdownItem>
                <ElDropdownItem command="delete" v-if="canDelete">刪除</ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>
        </template>
      </ReportCard>
    </div>
    <ElEmpty v-if="!loading && list.length === 0" description="暫無報表" />
    <!-- 分頁 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表單彈窗：新增/修改 -->
  <DocumentForm ref="formRef" @success="handleRefresh" />
  <!-- 複製彈窗 -->
  <DocumentCopyForm ref="copyFormRef" @success="handleRefresh" />
  <!-- 分享彈窗 -->
  <ShareForm ref="shareFormRef" />
</template>
