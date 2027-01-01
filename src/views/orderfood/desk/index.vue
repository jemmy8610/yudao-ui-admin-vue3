<template>
  <ContentWrap>
    <!-- 搜尋與操作工具列（1:1 對應參考站 list-toolbar + 樓層管理入口） -->
    <div class="flex flex-wrap items-center justify-between gap-12px">
      <div class="flex flex-wrap items-center gap-8px">
        <el-input
          v-model="queryParams.number"
          placeholder="請輸入桌號"
          clearable
          class="!w-220px"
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
          v-hasPermi="['orderfood:desk:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>

        <el-button
          type="primary"
          plain
          @click="openBatchForm"
          v-hasPermi="['orderfood:desk:create']"
        >
          批次新增
        </el-button>

        <el-button
          type="primary"
          plain
          :loading="exportLoading"
          @click="handleExport"
          v-hasPermi="['orderfood:desk:export']"
        >
          匯出
        </el-button>

        <el-dropdown trigger="click" @command="handleMoreCommand">
          <el-button type="primary" plain>
            更多 <Icon icon="ep:arrow-down" class="ml-4px" />
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="batchQrcode">批次下載點餐碼</el-dropdown-item>
              <el-dropdown-item v-if="canImport" command="import">匯入</el-dropdown-item>
              <el-dropdown-item v-if="canImport" command="template">下載匯入範本</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>

      <div class="flex flex-wrap items-center gap-8px">
        <el-button
          v-if="floorSummary.hasActiveFloors && canUpdate"
          type="warning"
          plain
          @click="openBatchAssignFloor"
        >
          <Icon icon="ep:position" class="mr-5px" />
          批次指定樓層{{ selectedRows.length > 0 ? ` (${selectedRows.length})` : '' }}
        </el-button>

        <el-button
          plain
          @click="openFloorDialog"
          v-hasPermi="['orderfood:desk-floor:manage']"
        >
          <Icon icon="ep:office-building" class="mr-5px" /> 樓層管理
        </el-button>
      </div>
    </div>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <!-- 樓層頁籤：僅在門店有啟用中樓層時顯示，無樓層時完全隱藏 -->
    <el-tabs
      v-if="floorSummary.hasActiveFloors"
      v-model="activeFloorTab"
      class="mb-12px"
      @tab-change="handleFloorTabChange"
    >
      <el-tab-pane label="全部" name="ALL" />
      <el-tab-pane
        v-for="floor in floorSummary.floors"
        :key="floor.id"
        :name="String(floor.id)"
      >
        <template #label>
          <span>
            {{ queryParams.storeName ? floor.name : `${floor.storeName} - ${floor.name}` }}
            <span class="ml-4px text-12px text-gray-400">({{ floor.deskCount ?? 0 }})</span>
          </span>
        </template>
      </el-tab-pane>
      <el-tab-pane
        v-if="floorSummary.unassignedDeskCount > 0"
        name="UNASSIGNED"
      >
        <template #label>
          <span class="text-[var(--el-color-warning)]">
            未分樓層 ({{ floorSummary.unassignedDeskCount }})
          </span>
        </template>
      </el-tab-pane>
    </el-tabs>

    <el-table
      v-loading="loading"
      :data="list"
      row-key="id"
      stripe
      @selection-change="handleSelectionChange"
    >
      <el-table-column
        v-if="floorSummary.hasActiveFloors && canUpdate"
        type="selection"
        width="48"
        align="center"
      />
      <el-table-column label="ID" prop="id" align="center" width="84" />
      <el-table-column label="門店名稱" prop="storeName" align="center" width="130" />
      <el-table-column
        v-if="floorSummary.hasActiveFloors"
        label="樓層"
        prop="floorName"
        align="center"
        width="110"
      >
        <template #default="{ row }">
          <span v-if="row.floorName">{{ row.floorName }}</span>
          <el-tag v-else type="warning" size="small" effect="light">未分樓層</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="桌號分類" prop="categoryName" align="center" width="120">
        <template #default="{ row }">
          <span>{{ row.categoryName || '' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="桌號" prop="number" align="center" width="110" />
      <el-table-column label="桌號名稱" prop="name" align="center" min-width="120" />
      <el-table-column label="下單數" prop="orderCount" align="center" width="100">
        <template #default="{ row }">
          <span>{{ row.orderCount ?? 0 }}</span>
        </template>
      </el-table-column>
      <el-table-column label="消費金額" prop="consumeAmount" align="center" width="110">
        <template #default="{ row }">
          <span>{{ formatAmount(row.consumeAmount) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="上次下單時間" prop="lastOrderTime" align="center" width="170">
        <template #default="{ row }">
          <span>{{ row.lastOrderTime ? formatDate(row.lastOrderTime) : '無' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="狀態" prop="status" align="center" width="90">
        <template #default="{ row }">
          <span>{{ row.status === 1 ? '啟用' : '停用' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="新增時間" prop="createTime" align="center" width="170">
        <template #default="{ row }">
          <span>{{ formatDate(row.createTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="260" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openQrcode(row)">二維碼</el-button>
          <el-button link type="primary" @click="openOrders(row)">相關訂單</el-button>
          <el-button
            link
            type="primary"
            @click="openForm('update', row.id)"
            v-hasPermi="['orderfood:desk:update']"
          >
            編輯
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(row.id)"
            v-hasPermi="['orderfood:desk:delete']"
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
          @change="handleFilterStoreChange"
        >
          <el-option v-for="store in storeNameOptions" :key="store" :label="store" :value="store" />
        </el-select>
      </el-form-item>

      <el-form-item label="桌號分類">
        <el-select
          v-model="filterDraft.categoryId"
          placeholder="全部分類"
          clearable
          class="w-full"
        >
          <el-option
            v-for="cat in filterCategoryOptions"
            :key="cat.id"
            :label="cat.name"
            :value="cat.id!"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="狀態">
        <el-select v-model="filterDraft.status" placeholder="全部狀態" clearable class="w-full">
          <el-option label="啟用" :value="1" />
          <el-option label="停用" :value="0" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="warning" plain @click="resetAdvancedFilter">重設</el-button>
      <el-button type="primary" plain @click="applyAdvancedFilter">搜尋</el-button>
    </template>
  </Dialog>

  <!-- 所有彈窗皆為置中可拖曳 Dialog -->
  <DeskForm ref="formRef" @success="handleDataChanged" />
  <DeskBatchForm ref="batchFormRef" @success="handleDataChanged" />
  <DeskQrcodeDialog ref="qrcodeRef" />
  <DeskOrderDialog ref="orderRef" />
  <DeskImportDialog ref="importRef" @success="handleDataChanged" />
  <DeskFloorDialog ref="floorDialogRef" @changed="handleDataChanged" />
  <DeskFloorAssignDialog ref="floorAssignRef" @success="handleDataChanged" />
</template>

<script setup lang="ts">
import QRCode from 'qrcode'
import { formatDate } from '@/utils/formatTime'
import { checkPermi } from '@/utils/permission'
import download from '@/utils/download'
import * as CategoryApi from '@/api/orderfood/category'
import * as DeskCategoryApi from '@/api/orderfood/deskCategory'
import * as DeskFloorApi from '@/api/orderfood/deskFloor'
import * as DeskApi from '@/api/orderfood/desk'
import { formatAmount } from '@/api/orderfood/pickupOrder'
import DeskForm from './DeskForm.vue'
import DeskBatchForm from './DeskBatchForm.vue'
import DeskQrcodeDialog from './DeskQrcodeDialog.vue'
import DeskOrderDialog from './DeskOrderDialog.vue'
import DeskImportDialog from './DeskImportDialog.vue'
import DeskFloorDialog from './DeskFloorDialog.vue'
import DeskFloorAssignDialog from './DeskFloorAssignDialog.vue'

defineOptions({ name: 'OrderFoodDesk' })

const message = useMessage()
const { t } = useI18n()

const canUpdate = computed(() => checkPermi(['orderfood:desk:update']))
const canImport = computed(() => checkPermi(['orderfood:desk:import']))

const loading = ref(true)
const exportLoading = ref(false)
const total = ref(0)
const list = ref<DeskApi.DeskVO[]>([])
const selectedRows = ref<DeskApi.DeskVO[]>([])
const storeNameOptions = ref<string[]>([])
const filterCategoryOptions = ref<DeskCategoryApi.DeskCategoryVO[]>([])
const filterDialogVisible = ref(false)
const activeFloorTab = ref('ALL')

const floorSummary = ref<DeskFloorApi.DeskFloorSummaryVO>({
  hasActiveFloors: false,
  floors: [],
  unassignedDeskCount: 0
})

const queryParams = reactive<DeskApi.DeskPageReqVO>({
  pageNo: 1,
  pageSize: 20,
  storeName: undefined,
  categoryId: undefined,
  floorId: undefined,
  unassignedFloorOnly: undefined,
  number: undefined,
  status: undefined
})

const filterDraft = reactive<{ storeName?: string; categoryId?: number; status?: number }>({
  storeName: undefined,
  categoryId: undefined,
  status: undefined
})

const advancedFilterCount = computed(() => {
  let count = 0
  if (queryParams.storeName) count++
  if (queryParams.categoryId !== undefined) count++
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

const loadFloorSummary = async () => {
  try {
    floorSummary.value = await DeskFloorApi.getDeskFloorSummary(queryParams.storeName)
    // 若目前選中的樓層頁籤已不存在或已無未分樓層，切回全部
    if (!floorSummary.value.hasActiveFloors) {
      activeFloorTab.value = 'ALL'
      queryParams.floorId = undefined
      queryParams.unassignedFloorOnly = undefined
    } else if (
      activeFloorTab.value === 'UNASSIGNED' &&
      floorSummary.value.unassignedDeskCount === 0
    ) {
      activeFloorTab.value = 'ALL'
      queryParams.unassignedFloorOnly = undefined
    } else if (
      activeFloorTab.value !== 'ALL' &&
      activeFloorTab.value !== 'UNASSIGNED' &&
      !floorSummary.value.floors.some((f) => String(f.id) === activeFloorTab.value)
    ) {
      activeFloorTab.value = 'ALL'
      queryParams.floorId = undefined
    }
  } catch {
    floorSummary.value = { hasActiveFloors: false, floors: [], unassignedDeskCount: 0 }
  }
}

const getList = async () => {
  loading.value = true
  try {
    const data = await DeskApi.getDeskPage(queryParams)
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

const handleRefresh = async () => {
  await Promise.all([loadStoreNameList(), loadFloorSummary()])
  await getList()
}

const handleDataChanged = async () => {
  await Promise.all([loadStoreNameList(), loadFloorSummary()])
  await getList()
}

const handleFloorTabChange = (tabName: string | number) => {
  const key = String(tabName)
  if (key === 'ALL') {
    queryParams.floorId = undefined
    queryParams.unassignedFloorOnly = undefined
  } else if (key === 'UNASSIGNED') {
    queryParams.floorId = undefined
    queryParams.unassignedFloorOnly = true
  } else {
    queryParams.floorId = Number(key)
    queryParams.unassignedFloorOnly = undefined
  }
  handleQuery()
}

const handleSelectionChange = (rows: DeskApi.DeskVO[]) => {
  selectedRows.value = rows
}

const openFilterDialog = async () => {
  filterDraft.storeName = queryParams.storeName
  filterDraft.categoryId = queryParams.categoryId
  filterDraft.status = queryParams.status
  filterCategoryOptions.value =
    (await DeskCategoryApi.getSimpleDeskCategoryList(filterDraft.storeName).catch(() => [])) || []
  filterDialogVisible.value = true
}

const handleFilterStoreChange = async (storeName?: string) => {
  filterDraft.categoryId = undefined
  filterCategoryOptions.value =
    (await DeskCategoryApi.getSimpleDeskCategoryList(storeName).catch(() => [])) || []
}

const applyAdvancedFilter = async () => {
  queryParams.storeName = filterDraft.storeName || undefined
  queryParams.categoryId = filterDraft.categoryId
  queryParams.status = filterDraft.status
  activeFloorTab.value = 'ALL'
  queryParams.floorId = undefined
  queryParams.unassignedFloorOnly = undefined
  filterDialogVisible.value = false
  await loadFloorSummary()
  handleQuery()
}

const resetAdvancedFilter = async () => {
  filterDraft.storeName = undefined
  filterDraft.categoryId = undefined
  filterDraft.status = undefined
  queryParams.storeName = undefined
  queryParams.categoryId = undefined
  queryParams.status = undefined
  activeFloorTab.value = 'ALL'
  queryParams.floorId = undefined
  queryParams.unassignedFloorOnly = undefined
  filterDialogVisible.value = false
  await loadFloorSummary()
  handleQuery()
}

const formRef = ref<InstanceType<typeof DeskForm>>()
const batchFormRef = ref<InstanceType<typeof DeskBatchForm>>()
const qrcodeRef = ref<InstanceType<typeof DeskQrcodeDialog>>()
const orderRef = ref<InstanceType<typeof DeskOrderDialog>>()
const importRef = ref<InstanceType<typeof DeskImportDialog>>()
const floorDialogRef = ref<InstanceType<typeof DeskFloorDialog>>()
const floorAssignRef = ref<InstanceType<typeof DeskFloorAssignDialog>>()

const openForm = (type: 'create' | 'update', id?: number) => {
  formRef.value?.open(type, id, queryParams.storeName)
}

const openBatchForm = () => {
  batchFormRef.value?.open(queryParams.storeName)
}

const openQrcode = (row: DeskApi.DeskVO) => {
  qrcodeRef.value?.open(row)
}

const openOrders = (row: DeskApi.DeskVO) => {
  orderRef.value?.open(row)
}

const openFloorDialog = () => {
  floorDialogRef.value?.open(queryParams.storeName)
}

const openBatchAssignFloor = () => {
  floorAssignRef.value?.open(selectedRows.value, queryParams.storeName)
}

const handleDelete = async (id: number) => {
  try {
    await message.delConfirm()
    await DeskApi.deleteDesk(id)
    message.success(t('common.delSuccess'))
    await handleDataChanged()
  } catch {}
}

const handleExport = async () => {
  try {
    await message.exportConfirm()
    exportLoading.value = true
    const data = await DeskApi.exportDeskExcel(queryParams)
    download.excel(data, '桌號管理.xlsx')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

const handleBatchDownloadQrcode = async () => {
  const targets = selectedRows.value.length > 0 ? selectedRows.value : list.value
  if (targets.length === 0) {
    message.warning('目前列表沒有可下載的桌號')
    return
  }
  try {
    await message.confirm(
      `將為${selectedRows.value.length > 0 ? '已勾選的' : '本頁'} ${targets.length} 個桌號產生可列印的 H5 點餐碼頁面，確定繼續嗎？`,
      '系統提示'
    )
    const cards = await Promise.all(
      targets.map(async (desk) => {
        const url = `${window.location.origin}/food/#/pages/index/index?deskId=${desk.id ?? ''}&deskNo=${encodeURIComponent(desk.number)}&store=${encodeURIComponent(desk.storeName)}`
        const dataUrl = await QRCode.toDataURL(url, { width: 200, margin: 2 })
        const label = desk.floorName ? `${desk.floorName} · ${desk.number}` : desk.number
        return `<div class="card"><img src="${dataUrl}" /><div class="no">${label}</div><div class="sub">${desk.storeName} ${desk.name || ''}</div></div>`
      })
    )
    const html = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>批次點餐碼</title><style>body{font-family:sans-serif;padding:24px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px}.card{border:1px solid #dcdfe6;border-radius:8px;padding:16px;text-align:center;page-break-inside:avoid}.card img{width:180px;height:180px}.no{font-size:18px;font-weight:700;margin-top:8px}.sub{font-size:12px;color:#606266;margin-top:4px}</style></head><body><div class="grid">${cards.join('')}</div></body></html>`
    download.html(new Blob([html], { type: 'text/html;charset=utf-8' }), '批次點餐碼.html')
  } catch {}
}

const handleMoreCommand = async (command: string) => {
  if (command === 'batchQrcode') {
    await handleBatchDownloadQrcode()
  } else if (command === 'import') {
    importRef.value?.open()
  } else if (command === 'template') {
    const data = await DeskApi.downloadDeskImportTemplate()
    download.excel(data, '桌號匯入範本.xlsx')
  }
}

onMounted(async () => {
  await Promise.all([loadStoreNameList(), loadFloorSummary()])
  await getList()
})
</script>
