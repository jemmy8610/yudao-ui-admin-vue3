<template>
  <ContentWrap>
    <!-- 搜尋與操作工具列（1:1 對應參考站 list-toolbar） -->
    <div class="flex flex-wrap items-center justify-between gap-12px">
      <div class="flex flex-wrap items-center gap-8px">
        <el-input
          v-model="queryParams.name"
          placeholder="請輸入分類名稱"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
          @clear="handleQuery"
        >
          <template #suffix>
            <Icon
              icon="ep:search"
              class="cursor-pointer text-gray-500 hover:text-[var(--el-color-primary)]"
              @click="handleQuery"
            />
          </template>
        </el-input>

        <el-badge :hidden="advancedFilterCount === 0" :value="advancedFilterCount">
          <el-button plain @click="openFilterDialog">
            <Icon icon="ep:filter" class="mr-5px" /> 進階篩選
          </el-button>
        </el-badge>

        <el-button plain @click="handleRefresh">
          <Icon icon="ep:refresh" class="mr-5px" /> 重新整理
        </el-button>

        <el-button
          type="primary"
          plain
          @click="openForm('create')"
          v-hasPermi="['orderfood:desk-category:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>

        <el-button
          type="primary"
          plain
          :loading="exportLoading"
          @click="handleExport"
          v-hasPermi="['orderfood:desk-category:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 匯出
        </el-button>
      </div>
    </div>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" row-key="id" stripe>
      <el-table-column label="分類編號" prop="id" align="center" width="108" />
      <el-table-column label="門店名稱" prop="storeName" align="center" min-width="138" />
      <el-table-column label="分類名稱" prop="name" align="center" min-width="138" />
      <el-table-column label="人數" prop="peopleCount" align="center" width="98" />
      <el-table-column label="分類排序" prop="sort" align="center" width="108" />
      <el-table-column label="開啟狀態" prop="status" align="center" width="108">
        <template #default="{ row }">
          <el-tag :type="row.status === 0 ? 'primary' : 'info'" effect="light">
            {{ row.status === 0 ? '開啟' : '關閉' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="建立時間" prop="createTime" align="center" width="178">
        <template #default="{ row }">
          <span>{{ formatDate(row.createTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="138" fixed="right">
        <template #default="{ row }">
          <el-button
            link
            type="primary"
            @click="openForm('update', row.id)"
            v-hasPermi="['orderfood:desk-category:update']"
          >
            編輯
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(row.id)"
            v-hasPermi="['orderfood:desk-category:delete']"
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

  <!-- 進階篩選彈窗（置中可拖曳 Dialog） -->
  <Dialog v-model="filterDialogVisible" title="進階篩選" width="440px">
    <el-form :model="filterDraft" label-position="top">
      <el-form-item label="選擇門店">
        <el-select
          v-model="filterDraft.storeName"
          placeholder="目前所有門店"
          clearable
          filterable
          class="w-full"
        >
          <el-option v-for="store in storeNameOptions" :key="store" :label="store" :value="store" />
        </el-select>
      </el-form-item>
      <el-form-item label="開啟狀態">
        <el-select
          v-model="filterDraft.status"
          placeholder="全部狀態"
          clearable
          class="w-full"
        >
          <el-option label="開啟" :value="0" />
          <el-option label="關閉" :value="1" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="warning" plain @click="resetAdvancedFilter">重設</el-button>
      <el-button type="primary" plain @click="applyAdvancedFilter">搜尋</el-button>
    </template>
  </Dialog>

  <!-- 新增/編輯表單彈窗（置中可拖曳 Dialog） -->
  <DeskCategoryForm ref="formRef" @success="handleFormSuccess" />
</template>

<script setup lang="ts">
import { formatDate } from '@/utils/formatTime'
import download from '@/utils/download'
import * as CategoryApi from '@/api/orderfood/category'
import * as DeskCategoryApi from '@/api/orderfood/deskCategory'
import DeskCategoryForm from './DeskCategoryForm.vue'

defineOptions({ name: 'OrderFoodDeskCategory' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const exportLoading = ref(false)
const total = ref(0)
const list = ref<DeskCategoryApi.DeskCategoryVO[]>([])
const storeNameOptions = ref<string[]>([])
const filterDialogVisible = ref(false)

const queryParams = reactive<DeskCategoryApi.DeskCategoryPageReqVO>({
  pageNo: 1,
  pageSize: 20,
  storeName: undefined,
  name: undefined,
  status: undefined
})

const filterDraft = reactive<{ storeName?: string; status?: number }>({
  storeName: undefined,
  status: undefined
})

const advancedFilterCount = computed(() => {
  let count = 0
  if (queryParams.storeName) count++
  if (queryParams.status !== undefined) count++
  return count
})

const loadStoreNameList = async () => {
  try {
    storeNameOptions.value = (await CategoryApi.getStoreNameList()) || ['總店']
  } catch {
    storeNameOptions.value = ['總店']
  }
}

const getList = async () => {
  loading.value = true
  try {
    const data = await DeskCategoryApi.getDeskCategoryPage(queryParams)
    list.value = data.list || []
    total.value = data.total || 0
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

const handleRefresh = () => {
  loadStoreNameList()
  getList()
}

const openFilterDialog = () => {
  filterDraft.storeName = queryParams.storeName
  filterDraft.status = queryParams.status
  filterDialogVisible.value = true
}

const applyAdvancedFilter = () => {
  queryParams.storeName = filterDraft.storeName || undefined
  queryParams.status = filterDraft.status
  filterDialogVisible.value = false
  handleQuery()
}

const resetAdvancedFilter = () => {
  filterDraft.storeName = undefined
  filterDraft.status = undefined
  queryParams.storeName = undefined
  queryParams.status = undefined
  filterDialogVisible.value = false
  handleQuery()
}

const formRef = ref<InstanceType<typeof DeskCategoryForm>>()
const openForm = (type: 'create' | 'update', id?: number) => {
  formRef.value?.open(type, id)
}

const handleFormSuccess = () => {
  loadStoreNameList()
  getList()
}

const handleDelete = async (id: number) => {
  try {
    await message.delConfirm()
    await DeskCategoryApi.deleteDeskCategory(id)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

const handleExport = async () => {
  try {
    await message.exportConfirm()
    exportLoading.value = true
    const data = await DeskCategoryApi.exportDeskCategoryExcel(queryParams)
    download.excel(data, '桌號分類.xlsx')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

onMounted(() => {
  loadStoreNameList()
  getList()
})
</script>
