<!-- 大屏列表頁 -->
<script lang="ts" setup>
import type { AjReportPageReqVO, AjReportRespVO } from '@/api/report/ajreport/report'
import type { FormInstance } from 'element-plus'

import { formatDateTime } from '@/utils/formatTime'
import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import { deleteDashboard, getDashboardPage } from '@/api/report/ajreport/dashboard'
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@/utils/constants'

import { ReportCard } from '../components'
import { ShareForm } from '../share/components'
import DashboardForm from './modules/form.vue'
import DashboardCopyForm from './modules/copy-form.vue'

defineOptions({ name: 'ReportAjDashboard' })

const message = useMessage()
const router = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<AjReportRespVO[]>([])
const queryParams = reactive<AjReportPageReqVO>({
  pageNo: 1,
  pageSize: 8,
  name: undefined,
  code: undefined
})
const queryFormRef = ref<FormInstance>()

/** 重新整理列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDashboardPage({
      ...queryParams,
      type: AJ_REPORT_TYPE.DASHBOARD
    })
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

const formRef = ref<InstanceType<typeof DashboardForm>>()
/** 新增或編輯大屏 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

const copyFormRef = ref<InstanceType<typeof DashboardCopyForm>>()

/** 在新視窗開啟預覽、設計頁 */
function handleOpenPage(row: { code: string }, page: 'viewer' | 'designer') {
  const route = router.resolve({
    path: `/report/aj/dashboard/${page}`,
    query: { reportCode: row.code }
  })
  openWindow(route.href)
}

const hasMoreAction = computed(() =>
  checkPermi([
    AJ_PERMISSION.DASHBOARD.update,
    AJ_PERMISSION.DASHBOARD.create,
    AJ_PERMISSION.DASHBOARD.share,
    AJ_PERMISSION.DASHBOARD.delete
  ])
) // 「更多」裡至少有一個有許可權的操作時才顯示

/** 更多操作 */
function handleCommand(command: string, row: AjReportRespVO) {
  switch (command) {
    case 'update':
      handleForm(row.id)
      break
    case 'copy':
      copyFormRef.value?.open(row)
      break
    case 'share':
      handleShare(row)
      break
    case 'delete':
      return handleDelete(row)
  }
}

const shareFormRef = ref<InstanceType<typeof ShareForm>>()
/** 分享大屏 */
function handleShare(row: AjReportRespVO) {
  shareFormRef.value?.open({
    reportCode: row.code,
    reportName: row.name,
    reportType: AJ_REPORT_TYPE.DASHBOARD
  })
}

/** 刪除大屏 */
async function handleDelete(row: AjReportRespVO) {
  try {
    // 後端連帶刪除大屏內容，並同時撤銷該大屏的全部分享
    await message.delConfirm(
      `是否確認刪除大屏「${row.name}」？刪除會同時撤銷該大屏的全部分享，分享連結將無法訪問。`
    )
  } catch {
    return
  }
  // 發起刪除
  await deleteDashboard(row.id!)
  message.success('刪除成功')
  // 重新整理列表：刪除當前頁最後一張卡片時，回到上一頁
  if (list.value.length === 1 && queryParams.pageNo && queryParams.pageNo > 1) {
    queryParams.pageNo--
  }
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
      <ElFormItem label="名稱" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="名稱"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="報表編碼" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="報表編碼"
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
          v-hasPermi="['report:aj:dashboard:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 卡片列表 -->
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
        icon="ep:picture"
        :cover-url="item.picUrl"
      >
        {{ formatDateTime(item.updateTime) }}
        <template #actions>
          <ElButton
            link
            type="primary"
            @click="handleOpenPage(item, 'viewer')"
            v-hasPermi="['report:aj:dashboard:query']"
          >
            <Icon icon="ep:view" class="mr-3px" /> 預覽
          </ElButton>
          <ElButton
            link
            type="primary"
            @click="handleOpenPage(item, 'designer')"
            v-hasPermi="['report:aj:dashboard:design']"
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
                <ElDropdownItem
                  command="update"
                  v-if="checkPermi([AJ_PERMISSION.DASHBOARD.update])"
                >
                  編輯
                </ElDropdownItem>
                <ElDropdownItem command="copy" v-if="checkPermi([AJ_PERMISSION.DASHBOARD.create])">
                  複製
                </ElDropdownItem>
                <ElDropdownItem command="share" v-if="checkPermi([AJ_PERMISSION.DASHBOARD.share])">
                  分享
                </ElDropdownItem>
                <ElDropdownItem
                  command="delete"
                  v-if="checkPermi([AJ_PERMISSION.DASHBOARD.delete])"
                >
                  刪除
                </ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>
        </template>
      </ReportCard>
    </div>
    <ElEmpty v-if="!loading && list.length === 0" description="暫無報表" />
    <!-- 分頁 -->
    <ElPagination
      v-show="total > 0"
      v-model:current-page="queryParams.pageNo"
      v-model:page-size="queryParams.pageSize"
      :background="true"
      :page-sizes="[8, 20, 50, 100]"
      :total="total"
      class="float-right mb-15px mt-15px"
      layout="total, sizes, prev, pager, next, jumper"
      @size-change="handleQuery"
      @current-change="handleRefresh"
    />
  </ContentWrap>

  <!-- 表單彈窗：新增/修改 -->
  <DashboardForm ref="formRef" @success="handleRefresh" />
  <!-- 複製彈窗 -->
  <DashboardCopyForm ref="copyFormRef" @success="handleRefresh" />
  <!-- 分享彈窗 -->
  <ShareForm ref="shareFormRef" />
</template>
