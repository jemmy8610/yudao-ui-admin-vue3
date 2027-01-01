<template>
  <ContentWrap>
    <!-- 搜尋與操作工具列 -->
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
          <el-option v-for="store in storeNameOptions" :key="store" :label="store" :value="store" />
        </el-select>
      </el-form-item>
      <el-form-item label="商品分類" prop="categoryId">
        <el-select
          v-model="queryParams.categoryId"
          placeholder="請選擇商品分類"
          filterable
          clearable
          class="!w-180px"
          @change="handleQuery"
        >
          <el-option
            v-for="cat in categoryList"
            :key="cat.id"
            :label="cat.name"
            :value="cat.id!"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="商品名稱" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="請輸入商品名稱"
          clearable
          class="!w-200px"
          @keyup.enter="handleQuery"
          @clear="handleQuery"
        />
      </el-form-item>
      <el-form-item label="上架狀態" prop="status">
        <el-select
          v-model="queryParams.status"
          placeholder="請選擇上架狀態"
          clearable
          class="!w-140px"
          @change="handleQuery"
        >
          <el-option label="上架" :value="1" />
          <el-option label="下架" :value="0" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" plain @click="handleQuery">
          <Icon icon="ep:search" class="mr-5px" /> 搜尋
        </el-button>
        <el-button @click="resetQuery">
          <Icon icon="ep:refresh-left" class="mr-5px" /> 重設
        </el-button>
        <el-button
          type="primary"
          @click="openForm('create')"
          v-hasPermi="['orderfood:product:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 商品表格 -->
  <ContentWrap>
    <div ref="tableWrapRef" class="draggable-table-wrap">
      <el-table :key="tableKey" v-loading="loading" :data="list" row-key="id" stripe>
        <el-table-column
          v-for="col in columns"
          :key="col.key"
          :label="col.label"
          :prop="col.prop"
          :align="col.align"
          :width="col.width"
          :min-width="col.minWidth"
          :show-overflow-tooltip="col.showOverflowTooltip"
          label-class-name="col-draggable"
        >
          <template #default="scope">
            <template v-if="col.key === 'id'">
              <span>{{ scope.row.id }}</span>
            </template>
            <template v-else-if="col.key === 'picUrl'">
              <el-image
                v-if="scope.row.picUrl"
                :src="scope.row.picUrl"
                :preview-src-list="[scope.row.picUrl]"
                preview-teleported
                fit="cover"
                class="h-48px w-48px rounded"
              />
              <span v-else class="text-gray-400">-</span>
            </template>
            <template v-else-if="col.key === 'storeName'">
              <span>{{ scope.row.storeName || '-' }}</span>
            </template>
            <template v-else-if="col.key === 'name'">
              <div class="flex items-center">
                <el-tag
                  size="small"
                  :type="scope.row.specType === 1 ? 'warning' : 'info'"
                  effect="plain"
                  class="mr-6px shrink-0"
                >
                  {{ scope.row.specType === 1 ? '【多規格】' : '【單規格】' }}
                </el-tag>
                <span class="truncate">{{ scope.row.name }}</span>
              </div>
            </template>
            <template v-else-if="col.key === 'categoryName'">
              <span>{{ scope.row.categoryName || '-' }}</span>
            </template>
            <template v-else-if="col.key === 'price'">
              <span class="font-500 text-[var(--el-color-danger)]">
                ${{ formatPrice(scope.row.price) }}
              </span>
            </template>
            <template v-else-if="col.key === 'status'">
              <el-switch
                :model-value="scope.row.status === 1"
                :disabled="!canUpdateStatus"
                :loading="statusLoadingId === scope.row.id"
                inline-prompt
                active-text="上架"
                inactive-text="下架"
                @change="(val) => handleStatusChange(scope.row, val ? 1 : 0)"
              />
            </template>
            <template v-else-if="col.key === 'createTime'">
              <span>{{ formatDate(scope.row.createTime) }}</span>
            </template>
          </template>
        </el-table-column>

        <el-table-column label="操作" align="center" width="130" fixed="right">
          <template #default="scope">
            <el-button
              link
              type="primary"
              @click="openForm('update', scope.row.id)"
              v-hasPermi="['orderfood:product:update']"
            >
              編輯
            </el-button>
            <el-button
              link
              type="danger"
              @click="handleDelete(scope.row.id)"
              v-hasPermi="['orderfood:product:delete']"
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
  <ProductForm ref="formRef" @success="handleFormSuccess" />
</template>

<script setup lang="ts">
import { formatDate } from '@/utils/formatTime'
import { checkPermi } from '@/utils/permission'
import * as CategoryApi from '@/api/orderfood/category'
import * as ProductApi from '@/api/orderfood/product'
import { useTableColumnDrag, type TableColumnOption } from '@/views/orderfood/useTableColumnDrag'
import ProductForm from './ProductForm.vue'

defineOptions({ name: 'OrderFoodProduct' })

const message = useMessage()
const { t } = useI18n()

const DEFAULT_COLUMNS: TableColumnOption[] = [
  { key: 'id', label: 'ID', prop: 'id', align: 'center', width: 75 },
  { key: 'picUrl', label: '商品圖片', prop: 'picUrl', align: 'center', width: 90 },
  { key: 'storeName', label: '所屬門店', prop: 'storeName', align: 'center', width: 110 },
  {
    key: 'name',
    label: '商品名稱',
    prop: 'name',
    minWidth: 210,
    showOverflowTooltip: true
  },
  { key: 'categoryName', label: '商品分類', prop: 'categoryName', align: 'center', width: 120 },
  { key: 'price', label: '商品價格', prop: 'price', align: 'center', width: 110 },
  { key: 'status', label: '狀態', prop: 'status', align: 'center', width: 100 },
  { key: 'createTime', label: '建立時間', prop: 'createTime', align: 'center', width: 170 }
]

const loading = ref(true)
const total = ref(0)
const list = ref<ProductApi.ProductVO[]>([])
const storeNameOptions = ref<string[]>([])
const categoryList = ref<CategoryApi.CategoryVO[]>([])
const statusLoadingId = ref<number | undefined>(undefined)
const queryFormRef = ref()
const tableWrapRef = ref<HTMLElement | null>(null)

const canUpdateStatus = computed(() => checkPermi(['orderfood:product:update']))

const { columns, tableKey } = useTableColumnDrag({
  tableWrapRef,
  defaultColumns: DEFAULT_COLUMNS,
  storageKey: 'orderfood:product:columns:v1'
})

const queryParams = reactive<ProductApi.ProductPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  storeName: undefined,
  categoryId: undefined,
  name: undefined,
  status: undefined
})

const formatPrice = (val?: number) => {
  const num = Number(val ?? 0)
  return Number.isNaN(num) ? '0.00' : num.toFixed(2)
}

/** 載入所屬門店選項 */
const loadStoreNameList = async () => {
  try {
    storeNameOptions.value = (await CategoryApi.getStoreNameList()) || []
  } catch {
    storeNameOptions.value = []
  }
}

/** 載入商品分類選項 */
const loadCategoryList = async () => {
  try {
    categoryList.value = (await CategoryApi.getSimpleCategoryList()) || []
  } catch {
    categoryList.value = []
  }
}

/** 查詢商品列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await ProductApi.getProductPage(queryParams)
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
  queryParams.categoryId = undefined
  queryParams.name = undefined
  queryParams.status = undefined
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 切換商品上下架狀態 */
const handleStatusChange = async (row: ProductApi.ProductVO, newStatus: number) => {
  if (!row.id) return
  const actionLabel = newStatus === 1 ? '上架' : '下架'
  try {
    await message.confirm(`確定要${actionLabel}商品「${row.name}」嗎？`)
    statusLoadingId.value = row.id
    await ProductApi.updateProductStatus({ id: row.id, status: newStatus })
    message.success(`已${actionLabel}`)
    await getList()
  } catch {
    // 取消或失敗時維持原狀態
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
  loadCategoryList()
  getList()
}

/** 刪除商品 */
const handleDelete = async (id: number) => {
  try {
    await message.delConfirm()
    await ProductApi.deleteProduct(id)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

onMounted(() => {
  loadStoreNameList()
  loadCategoryList()
  getList()
})
</script>

<style lang="scss" scoped>
.draggable-table-wrap {
  :deep(th.col-draggable) {
    cursor: move;
    user-select: none;
  }

  :deep(.col-drag-ghost) {
    opacity: 0.45;
    background-color: var(--el-color-primary-light-9) !important;
  }
}
</style>
