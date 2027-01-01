<!-- 列印模板列表頁：獨立功能，不進報表管理；新建、編輯、複製、刪除都在本頁，設計、預覽在新視窗開啟 -->
<script lang="ts" setup>
import type { AjReportPageReqVO, AjReportRespVO } from '@/api/report/ajreport/report'
import type { FormInstance } from 'element-plus'

import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import { formatDateTime } from '@/utils/formatTime'
import { deletePrint, getPrintPage } from '@/api/report/ajreport/print'
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@/utils/constants'

import PrintForm from './modules/form.vue'
import PrintCopyForm from './modules/copy-form.vue'
import { ReportCard } from '../components'
import { ShareForm } from '../share/components'

/**
 * 列印模板（HiPrint 引擎）列表。本頁只呼叫列表介面，不載入任何列印元件資源；
 * 設計器、預覽列印頁是隱藏路由，進入後才按需載入執行時
 */
defineOptions({ name: 'ReportAjPrint' })

const message = useMessage()
const router = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<AjReportRespVO[]>([])
const queryParams = reactive<AjReportPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  code: undefined
})
const queryFormRef = ref<FormInstance>()

/** 重新整理列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPrintPage(queryParams)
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

const formRef = ref<InstanceType<typeof PrintForm>>()
/** 新增或編輯列印模板 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

const copyFormRef = ref<InstanceType<typeof PrintCopyForm>>()
/** 複製列印模板 */
function handleCopy(row: AjReportRespVO) {
  copyFormRef.value?.open(row)
}

/** 刪除列印模板 */
async function handleDelete(row: AjReportRespVO) {
  try {
    await message.delConfirm(`是否確認刪除列印模板「${row.name}」？`)
  } catch {
    return
  }
  await deletePrint(row.id!)
  message.success('刪除成功')
  await handleRefresh()
}

const shareFormRef = ref<InstanceType<typeof ShareForm>>()
/** 分享列印模板：編碼、型別傳給分享彈窗（需 report:aj:print:share） */
function handleShare(row: AjReportRespVO) {
  shareFormRef.value?.open({
    reportCode: row.code,
    reportName: row.name,
    reportType: AJ_REPORT_TYPE.PRINT
  })
}

/** 在新視窗開啟設計器、預覽列印頁 */
function handleOpenPage(row: AjReportRespVO, page: 'designer' | 'viewer') {
  const route = router.resolve({ path: `/report/aj/print/${page}`, query: { id: row.id } })
  openWindow(route.href)
}

const hasMoreAction = computed(() =>
  checkPermi([
    AJ_PERMISSION.PRINT.update,
    AJ_PERMISSION.PRINT.create,
    AJ_PERMISSION.PRINT.share,
    AJ_PERMISSION.PRINT.delete
  ])
) // 「更多」裡至少有一個有許可權的操作時才顯示

/** 更多操作 */
function handleCommand(command: string, row: AjReportRespVO) {
  switch (command) {
    case 'update':
      handleForm(row.id)
      break
    case 'share':
      handleShare(row)
      break
    case 'copy':
      handleCopy(row)
      break
    case 'delete':
      return handleDelete(row)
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
      label-width="68px"
    >
      <ElFormItem label="名稱" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="模板名稱"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="編碼" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="模板編碼"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 查詢</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['report:aj:print:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <div
      v-loading="loading"
      class="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] min-h-120px gap-20px"
    >
      <ReportCard
        v-for="item in list"
        :key="item.id"
        :title="item.name"
        :code="item.code"
        icon="ep:printer"
      >
        <div v-if="item.description" class="truncate" :title="item.description">
          {{ item.description }}
        </div>
        <div>版本 {{ item.version }} · {{ formatDateTime(item.updateTime) }}</div>
        <template #actions>
          <ElButton
            v-if="checkPermi([AJ_PERMISSION.PRINT.query, AJ_PERMISSION.PRINT.design])"
            link
            type="primary"
            @click="handleOpenPage(item, 'viewer')"
          >
            <Icon icon="ep:view" class="mr-3px" /> 預覽列印
          </ElButton>
          <ElButton
            link
            type="primary"
            @click="handleOpenPage(item, 'designer')"
            v-hasPermi="['report:aj:print:design']"
          >
            <Icon icon="ep:edit" class="mr-3px" /> 設計
          </ElButton>
          <ElDropdown
            v-if="hasMoreAction"
            trigger="click"
            @command="(command) => handleCommand(command, item)"
          >
            <ElButton type="primary" link><Icon icon="ep:d-arrow-right" /> 更多</ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <ElDropdownItem command="update" v-if="checkPermi([AJ_PERMISSION.PRINT.update])">
                  編輯
                </ElDropdownItem>
                <ElDropdownItem command="copy" v-if="checkPermi([AJ_PERMISSION.PRINT.create])">
                  複製
                </ElDropdownItem>
                <ElDropdownItem command="share" v-if="checkPermi([AJ_PERMISSION.PRINT.share])">
                  分享
                </ElDropdownItem>
                <ElDropdownItem command="delete" v-if="checkPermi([AJ_PERMISSION.PRINT.delete])">
                  刪除
                </ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>
        </template>
      </ReportCard>
    </div>
    <ElEmpty v-if="!loading && list.length === 0" description="暫無列印模板" />
    <!-- 分頁 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表單彈窗：新增、編輯、複製 -->
  <PrintForm ref="formRef" @success="handleRefresh" />
  <PrintCopyForm ref="copyFormRef" @success="handleRefresh" />
  <!-- 分享彈窗 -->
  <ShareForm ref="shareFormRef" />
</template>
