<template>
  <ContentWrap>
    <!-- 搜尋與操作工具列 -->
    <div class="flex flex-wrap items-center justify-between gap-12px">
      <el-form
        ref="queryFormRef"
        :model="queryParams"
        :inline="true"
        class="-mb-15px"
        @submit.prevent
      >
        <el-form-item label="所屬門店" prop="storeName">
          <el-select
            v-model="queryParams.storeName"
            placeholder="請選擇所屬門店"
            filterable
            clearable
            class="!w-180px"
            @change="handleQuery"
          >
            <el-option
              v-for="store in storeNameOptions"
              :key="store"
              :label="store"
              :value="store"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="分類名稱" prop="name">
          <el-input
            v-model="queryParams.name"
            placeholder="請輸入分類名稱"
            clearable
            class="!w-200px"
            @keyup.enter="handleQuery"
            @clear="handleQuery"
          />
        </el-form-item>
        <el-form-item label="開啟狀態" prop="status">
          <el-select
            v-model="queryParams.status"
            placeholder="請選擇開啟狀態"
            clearable
            class="!w-140px"
            @change="handleQuery"
          >
            <el-option label="開啟" :value="0" />
            <el-option label="關閉" :value="1" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" plain @click="handleQuery">
            <Icon icon="ep:search" class="mr-5px" /> 搜尋
          </el-button>
          <el-button @click="resetQuery">
            <Icon icon="ep:refresh-left" class="mr-5px" /> 重設
          </el-button>
        </el-form-item>
      </el-form>

      <div class="flex items-center gap-8px">
        <el-button @click="handleRefresh">
          <Icon icon="ep:refresh" class="mr-5px" /> 重新整理
        </el-button>
        <el-button
          type="primary"
          @click="openForm('create')"
          v-hasPermi="['orderfood:category:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </div>
    </div>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <div ref="tableWrapRef" class="draggable-table-wrap">
      <el-table v-loading="loading" :data="list" row-key="id" stripe>
        <el-table-column label="分類名稱" prop="name" min-width="160">
          <template #default="scope">
            <div class="cell-content justify-start">
              <span
                v-if="canUpdateCategory"
                class="row-drag-handle"
                title="拖曳調整分類排序"
              >
                <Icon icon="ep:rank" />
              </span>
              <span>{{ scope.row.name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="分類圖片" prop="picUrl" align="center" width="110">
          <template #default="scope">
            <el-image
              v-if="scope.row.picUrl"
              :src="scope.row.picUrl"
              :preview-src-list="[scope.row.picUrl]"
              preview-teleported
              fit="cover"
              class="h-44px w-44px rounded"
            />
            <span v-else class="text-gray-400">-</span>
          </template>
        </el-table-column>
        <el-table-column label="所屬門店" prop="storeName" align="center" min-width="130">
          <template #default="scope">
            <span>{{ scope.row.storeName || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="分類排序" prop="sort" align="center" width="100">
          <template #default="scope">
            <span>{{ scope.row.sort ?? 0 }}</span>
          </template>
        </el-table-column>
        <el-table-column label="開啟狀態" prop="status" align="center" width="110">
          <template #default="scope">
            <el-switch
              v-model="scope.row.status"
              :active-value="0"
              :inactive-value="1"
              :disabled="!canUpdateCategory"
              :loading="statusLoadingId === scope.row.id"
              inline-prompt
              active-text="開啟"
              inactive-text="關閉"
              @change="(val) => handleStatusChange(scope.row, Number(val))"
            />
          </template>
        </el-table-column>
        <el-table-column label="建立時間" prop="createTime" align="center" width="180">
          <template #default="scope">
            <span>{{ formatDate(scope.row.createTime) }}</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" align="center" width="150" fixed="right">
          <template #default="scope">
            <el-button
              link
              type="primary"
              @click="openForm('update', scope.row.id)"
              v-hasPermi="['orderfood:category:update']"
            >
              編輯
            </el-button>
            <el-button
              link
              type="danger"
              @click="handleDelete(scope.row.id)"
              v-hasPermi="['orderfood:category:delete']"
            >
              刪除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 分頁 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 表單彈窗：新增/編輯 -->
  <CategoryForm ref="formRef" @success="handleFormSuccess" />
</template>

<script setup lang="ts">
import { formatDate } from '@/utils/formatTime'
import { checkPermi } from '@/utils/permission'
import * as CategoryApi from '@/api/orderfood/category'
import { useTableRowDrag } from '@/views/orderfood/useTableColumnDrag'
import CategoryForm from './CategoryForm.vue'

defineOptions({ name: 'OrderFoodCategory' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<CategoryApi.CategoryVO[]>([])
const storeNameOptions = ref<string[]>([])
const statusLoadingId = ref<number | undefined>(undefined)
const queryFormRef = ref()
const tableWrapRef = ref<HTMLElement | null>(null)

const canUpdateCategory = computed(() => checkPermi(['orderfood:category:update']))

const queryParams = reactive<CategoryApi.CategoryPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  storeName: undefined,
  name: undefined,
  status: undefined
})

/** 拖曳資料列後批次更新分類排序 */
const handleRowReorder = async (newList: CategoryApi.CategoryVO[]) => {
  const baseOffset = (queryParams.pageNo - 1) * queryParams.pageSize
  const items: CategoryApi.CategorySortItemVO[] = []
  newList.forEach((item, index) => {
    const nextSort = baseOffset + index + 1
    item.sort = nextSort
    if (item.id !== undefined) {
      items.push({ id: item.id, sort: nextSort })
    }
  })
  if (items.length === 0) return

  try {
    await CategoryApi.updateCategorySort(items)
    message.success('分類排序已更新')
    await getList()
  } catch {
    message.error('分類排序更新失敗，已還原')
    await getList()
  }
}

useTableRowDrag({
  tableWrapRef,
  list,
  onReorder: handleRowReorder
})

/** 載入所屬門店選項 */
const loadStoreNameList = async () => {
  try {
    storeNameOptions.value = (await CategoryApi.getStoreNameList()) || []
  } catch {
    storeNameOptions.value = []
  }
}

/** 查詢商品分類列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await CategoryApi.getCategoryPage(queryParams)
    list.value = data.list || []
    total.value = data.total || 0
  } finally {
    loading.value = false
  }
}

/** 搜尋按鈕操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 重設搜尋條件 */
const resetQuery = () => {
  queryParams.storeName = undefined
  queryParams.name = undefined
  queryParams.status = undefined
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 重新整理 */
const handleRefresh = () => {
  loadStoreNameList()
  getList()
}

/** 切換開啟狀態 */
const handleStatusChange = async (row: CategoryApi.CategoryVO, newStatus: number) => {
  if (!row.id) return
  const previousStatus = newStatus === 0 ? 1 : 0
  statusLoadingId.value = row.id
  try {
    await CategoryApi.updateCategoryStatus({ id: row.id, status: newStatus })
    message.success(newStatus === 0 ? '已開啟' : '已關閉')
  } catch {
    row.status = previousStatus
    message.error('開啟狀態更新失敗，已還原')
  } finally {
    statusLoadingId.value = undefined
  }
}

/** 開啟新增/編輯彈窗 */
const formRef = ref()
const openForm = (type: 'create' | 'update', id?: number) => {
  formRef.value?.open(type, id)
}

/** 表單提交成功後重新整理 */
const handleFormSuccess = () => {
  loadStoreNameList()
  getList()
}

/** 刪除商品分類 */
const handleDelete = async (id: number) => {
  try {
    await message.delConfirm()
    await CategoryApi.deleteCategory(id)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

onMounted(() => {
  loadStoreNameList()
  getList()
})
</script>

<style lang="scss" scoped>
.draggable-table-wrap {
  :deep(.row-drag-ghost) {
    opacity: 0.5;
    background-color: var(--el-color-primary-light-9) !important;
  }
}

.cell-content {
  display: flex;
  align-items: center;
  gap: 6px;
}

.row-drag-handle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--el-text-color-secondary);
  cursor: grab;
  transition: color 0.2s;

  &:hover {
    color: var(--el-color-primary);
  }

  &:active {
    cursor: grabbing;
  }
}
</style>
